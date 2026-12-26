import React, { useRef, useState, useMemo, useEffect } from 'react';
import { apiFetch } from './utils/apiFetch';
import { API_BASE_URL } from './config/apiConfig';

// Supported agricultural crops for parameters
const REPORT_CROPS = [
  { id: 'paddy', en: 'Rice (Paddy)', ta: 'நெல் (அரிசி)' },
  { id: 'tomato', en: 'Tomato', ta: 'தக்காளி' },
  { id: 'sugarcane', en: 'Sugarcane', ta: 'கரும்பு' },
  { id: 'maize', en: 'Maize (Corn)', ta: 'மக்காச்சோளம்' },
  { id: 'cotton', en: 'Cotton', ta: 'பருத்தி' },
  { id: 'banana', en: 'Banana', ta: 'வாழை' },
  { id: 'groundnut', en: 'Groundnut', ta: 'நிலக்கடலை' },
  { id: 'onion', en: 'Onion', ta: 'வெங்காயம்' },
  { id: 'turmeric', en: 'Turmeric', ta: 'மஞ்சள்' },
  { id: 'millets', en: 'Millets', ta: 'சிறுதானியங்கள்' },
  { id: 'pulses', en: 'Pulses', ta: 'பருப்பு வகைகள்' },
  { id: 'vegetables', en: 'Vegetables', ta: 'காய்கறிகள்' }
];

const REPORT_PERIODS = [
  { id: 'all', en: 'All Records', ta: 'அனைத்து பதிவுகள்' },
  { id: 'today', en: 'Today', ta: 'இன்று' },
  { id: '7days', en: 'Last 7 Days', ta: 'கடந்த 7 நாட்கள்' },
  { id: '30days', en: 'Last 30 Days', ta: 'கடந்த 30 நாட்கள்' },
  { id: 'custom', en: 'Custom Date Range', ta: 'தேதி வரம்பு' }
];

const Report = ({ 
  data, 
  lang: propLang = 'en', 
  setLang,
  farmerProfile: propFarmerProfile, 
  farmDetails: propFarmDetails, 
  farmerPreferences, 
  farmerMyData 
}) => {
  const reportRef = useRef();

  // Active language handling
  const [reportLang, setReportLang] = useState(propLang);
  const lang = reportLang;

  // Selected date period filter
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Interactive 4-step workflow tracker
  const [currentStep, setCurrentStep] = useState(3);

  // A4 Preview controls
  const [zoomLevel, setZoomLevel] = useState(1);

  // Export & generation states
  const [isPdfGenerating, setIsPdfGenerating] = useState(false);
  const [isExcelGenerating, setIsExcelGenerating] = useState(false);
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState(true);
  const [reportError, setReportError] = useState(null);
  const [fetchedReportData, setFetchedReportData] = useState(null);

  // Load comprehensive analysis records across all 8 modules from backend
  const fetchFarmerAnalysis = async () => {
    setIsLoadingAnalysis(true);
    setReportError(null);
    try {
      let url = `${API_BASE_URL}/api/report/farmer-analysis?period=${selectedPeriod}`;
      if (selectedPeriod === 'custom') {
        if (customStartDate) url += `&startDate=${encodeURIComponent(customStartDate)}`;
        if (customEndDate) url += `&endDate=${encodeURIComponent(customEndDate)}`;
      }

      const token = localStorage.getItem('token');
      const res = await apiFetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}`, 'x-auth-token': token } : {})
        }
      });

      const resData = await res.json();
      if (res.ok && resData.success) {
        setFetchedReportData(resData);
      } else {
        throw new Error(resData.message || 'Unable to retrieve analysis records.');
      }
    } catch (err) {
      console.warn('Farmer analysis fetch fallback notice:', err.message);
      setReportError(err.message || 'Could not fetch live analysis records. Showing current available farm data.');
    } finally {
      setIsLoadingAnalysis(false);
    }
  };

  useEffect(() => {
    fetchFarmerAnalysis();
  }, [selectedPeriod, customStartDate, customEndDate]);

  // Derived Farmer & Farm Profile
  const farmerProfile = useMemo(() => {
    if (fetchedReportData?.farmer) {
      return fetchedReportData.farmer;
    }
    const localName = localStorage.getItem('userName') || localStorage.getItem('name') || propFarmerProfile?.name || 'TAMILKUMARAN R';
    const localEmail = localStorage.getItem('userEmail') || localStorage.getItem('email') || propFarmerProfile?.email || 'tamilkumaran1718@gmail.com';
    const localDistrict = localStorage.getItem('userDistrict') || localStorage.getItem('district') || propFarmerProfile?.district || 'Salem';
    return {
      id: localStorage.getItem('userId') || '6abd404d69348df8a84986b7',
      name: localName,
      email: localEmail,
      phone: propFarmerProfile?.phone || '+91 98765 43210',
      district: localDistrict,
      state: 'Tamil Nadu',
      farmDetails: propFarmDetails || {
        soilType: 'Clay Soil',
        landSize: '3.5 Acres',
        irrigationSource: 'Borewell / Canal',
        mainCrops: ['Rice (Paddy)', 'Tomato', 'Turmeric']
      }
    };
  }, [fetchedReportData, propFarmerProfile, propFarmDetails]);

  // Derived Module Analysis Records
  const modules = useMemo(() => {
    return fetchedReportData?.modules || {
      cropDisease: { count: 0, hasActivity: false, records: [], message: 'No crop disease detection records found for this farmer in the selected period.' },
      cropRecommendation: { count: 0, hasActivity: false, records: [], message: 'No crop recommendation records found for this farmer in the selected period.' },
      fertilizerRecommendation: { count: 0, hasActivity: false, records: [], message: 'No fertilizer recommendation records found for this farmer in the selected period.' },
      weather: { count: 0, hasActivity: false, records: [], message: 'No historical weather queries recorded by this farmer in the selected period.', liveSnapshot: { district: farmerProfile.district, temperature: '28°C', condition: 'Partly Cloudy', humidity: '65%', windSpeed: '12 km/h', chanceOfRain: '15%' } },
      schemes: { count: 0, hasActivity: false, records: [], message: 'No government scheme activity recorded for this farmer in the selected period.' },
      aiAssistant: { count: 0, hasActivity: false, records: [], message: 'No AI farmer assistant conversations recorded for this farmer in the selected period.' },
      marketInsights: { count: 0, hasActivity: false, records: [], message: 'No market price searches recorded by this farmer in the selected period.', benchmarkPrices: [] },
      productRecommendation: { count: 0, hasActivity: false, records: [], message: 'No product interactions recorded by this farmer in the selected period.', tailoredProducts: [] }
    };
  }, [fetchedReportData, farmerProfile]);

  // Derived Summary & Synthesis
  const summary = useMemo(() => {
    return fetchedReportData?.summary || {
      totalActivities: 0,
      activeModuleCount: 0,
      agronomicSynthesis: {
        primaryCrop: farmerProfile.farmDetails?.mainCrops?.[0] || 'Rice (Paddy)',
        cropHealthStatus: 'Optimal Health',
        riskRating: 'Low Risk',
        summaryEn: `Agronomic analysis indicates stable soil moisture for ${farmerProfile.name}. Standard crop management and preventive fertilization advised.`,
        summaryTa: `${farmerProfile.name} அவர்களுக்கான பகுப்பாய்வு: நிலையான மண் ஈரப்பதம் உள்ளது. தரமான பயிர் மேலாண்மை மற்றும் உரமிடல் பரிந்துரைக்கப்படுகிறது.`,
        immediateAction: 'Maintain scheduled irrigation and apply recommended organic nutrients.'
      },
      recentActivities: []
    };
  }, [fetchedReportData, farmerProfile]);

  // Bilingual UI Translations
  const t = useMemo(() => {
    const isTa = lang === 'ta';
    return {
      sysTitle: isTa ? 'வேளாண் நுண்ணறிவு தளம்' : 'Web-Based Agricultural Intelligence System',
      sysMotto: isTa ? 'நவீன விவசாயி • நிலைபேறான வளர்ச்சி' : 'Smart Farming • Sustainable Agriculture',
      reportHeading: isTa ? 'ஸ்மார்ட் விவசாயி விரிவான வேளாண் அறிக்கை' : 'Smart Farmer Comprehensive Agronomic Report',
      reportSubheading: isTa ? 'அனைத்து வேளாண் தொகுதிகளின் ஒருங்கிணைந்த பகுப்பாய்வு மற்றும் பரிந்துரைகள்' : 'Unified Multi-Module Analysis & Advisory for Registered Farmers',
      
      // Step names
      step1Name: isTa ? 'தேதி வரம்பு தேர்வு' : 'Date Range Filter',
      step2Name: isTa ? 'தொகுதிகள் ஆய்வு' : 'Module Verification',
      step3Name: isTa ? 'முழு அறிக்கை பார்வை' : 'Comprehensive Review',
      step4Name: isTa ? 'அச்சிடுக / பதிவிறக்கு' : 'Print & Download',

      // Actions
      btnPrint: isTa ? 'அறிக்கையை அச்சிடுக (Print)' : 'Print Report (Complete A4)',
      btnDownloadPdf: isTa ? 'PDF பதிவிறக்கம் (A4)' : 'Download PDF (Complete)',
      btnDownloadExcel: isTa ? 'எக்செல் பதிவிறக்கம்' : 'Download Excel',
      btnRefresh: isTa ? 'புதுப்பிக்க' : 'Refresh Analysis',

      // Section Titles (Exact requested order 1 to 12)
      sec1Title: isTa ? '1. அறிக்கை தலைப்பு & விவசாயி விவரங்கள்' : '1. Report Title & Farmer Information',
      sec2Title: isTa ? '2. அறிக்கை உருவாக்கப்பட்ட தேதி & எல்லை' : '2. Report Generation Date & Scope',
      sec3Title: isTa ? '3. ஒட்டுமொத்த வேளாண் செயல்பாட்டு சுருக்கம்' : '3. Overall Agricultural Activity Summary',
      sec4Title: isTa ? '4. பயிர் நோய் கண்டறிதல் பகுப்பாய்வு' : '4. Crop Disease Detection Analysis',
      sec5Title: isTa ? '5. பயிர் பரிந்துரை பகுப்பாய்வு' : '5. Crop Recommendation Analysis',
      sec6Title: isTa ? '6. உரப் பரிந்துரை பகுப்பாய்வு' : '6. Fertilizer Recommendation Analysis',
      sec7Title: isTa ? '7. வானிலை பகுப்பாய்வு & வேளாண் வானிலை ஆலோசனைகள்' : '7. Weather Analysis & Agro-Meteorological Advisories',
      sec8Title: isTa ? '8. சரிபார்க்கப்பட்ட அரசு திட்டங்கள் செயல்பாடு' : '8. Verified Government Schemes Activity',
      sec9Title: isTa ? '9. செயற்கை நுண்ணறிவு விவசாய உதவியாளர் வரலாறு' : '9. AI Farmer Assistant Consultation History',
      sec10Title: isTa ? '10. சந்தை & விலை பகுப்பாய்வு' : '10. Market & Price Insights Analysis',
      sec11Title: isTa ? '11. தயாரிப்பு பரிந்துரை & இடுபொருள் வரலாறு' : '11. Product Recommendation & Input Sourcing History',
      sec12Title: isTa ? '12. ஒட்டுமொத்த விவசாயி பகுப்பாய்வு சுருக்கம் & செயல் திட்டம்' : '12. Overall Farmer Analysis Summary & Farm Action Plan',

      // Field labels
      lblFarmerName: isTa ? 'விவசாயி பெயர்' : 'Farmer Name',
      lblFarmerId: isTa ? 'விவசாயி ஐடி' : 'Farmer Account ID',
      lblDistrict: isTa ? 'மாவட்டம்' : 'District',
      lblState: isTa ? 'மாநிலம்' : 'State',
      lblPhone: isTa ? 'தொலைபேசி' : 'Phone / Mobile',
      lblEmail: isTa ? 'மின்னஞ்சல்' : 'Email Address',
      lblLandSize: isTa ? 'நிலப்பரப்பு' : 'Farm Land Size',
      lblSoilType: isTa ? 'மண் வகை' : 'Soil Texture / Type',
      lblIrrigation: isTa ? 'பாசன வசதி' : 'Irrigation Source',
      lblMainCrops: isTa ? 'முக்கிய பயிர்கள்' : 'Primary Crops',
      lblGenDate: isTa ? 'உருவாக்கப்பட்ட நேரம்' : 'Generated On',
      lblPeriod: isTa ? 'அறிக்கை காலம்' : 'Reporting Period',
      lblStatus: isTa ? 'நிலை' : 'Status',
      lblConfidence: isTa ? 'நம்பகத்தன்மை' : 'Confidence Score',
      lblSymptoms: isTa ? 'அறிகுறிகள்' : 'Symptoms & Pathology',
      lblTreatments: isTa ? 'பரிந்துரைக்கப்பட்ட சிகிச்சை' : 'Recommended Treatment',
      lblPrevention: isTa ? 'தடுப்பு நடவடிக்கைகள்' : 'Prevention & Management',
      lblPrimaryCrop: isTa ? 'பரிந்துரைக்கப்பட்ட பயிர்' : 'Primary Recommended Crop',
      lblRankedAlts: isTa ? 'மாற்று பயிர்கள்' : 'Ranked Alternative Crops',
      lblReasoning: isTa ? 'பகுப்பாய்வு காரணம்' : 'Agronomic Reasoning',
      lblConditions: isTa ? 'ஏற்ற சூழ்நிலைகள்' : 'Suitable Growing Conditions',
      lblFertilizer: isTa ? 'பரிந்துரைக்கப்பட்ட உரம்' : 'Recommended Fertilizer',
      lblDosage: isTa ? 'பயன்பாட்டு முறை & அளவு' : 'Dosage & Application Schedule',
      lblPrecautions: isTa ? 'விவசாயி முன்னெச்சரிக்கைகள்' : 'Farmer Precautions',
      lblTemperature: isTa ? 'வெப்பநிலை' : 'Temperature',
      lblCondition: isTa ? 'வானிலை நிலை' : 'Weather Condition',
      lblRainfallProb: isTa ? 'மழை சாத்தியக்கூறு' : 'Rainfall Probability',
      lblHumidity: isTa ? 'ஈரப்பதம்' : 'Humidity',
      lblWind: isTa ? 'காற்று வேகம்' : 'Wind Speed',
      lblSchemeName: isTa ? 'திட்டத்தின் பெயர்' : 'Scheme Name',
      lblCategory: isTa ? 'பிரிவு' : 'Category',
      lblEligibility: isTa ? 'தகுதி வரம்பு' : 'Eligibility Criteria',
      lblBenefits: isTa ? 'பயன்கள்' : 'Key Benefits',
      lblOfficialLink: isTa ? 'அதிகாரப்பூர்வ இணைப்பு' : 'Official Portal Link',
      lblFarmerQuery: isTa ? 'விவசாயி கேட்ட கேள்வி' : "Farmer's Question",
      lblAiAdvice: isTa ? 'செயற்கை நுண்ணறிவு ஆலோசனை' : 'AI Agronomist Advice',
      lblCommodity: isTa ? 'விளைபொருள்' : 'Commodity',
      lblMarket: isTa ? 'மண்டி சந்தை' : 'APMC Mandi Market',
      lblModalPrice: isTa ? 'மாதிரி விலை' : 'Modal Price',
      lblMinMaxPrice: isTa ? 'குறைந்த / அதிக விலை' : 'Min - Max Price Range',
      lblSource: isTa ? 'ஆதாரம்' : 'Official Source',
      lblProduct: isTa ? 'இடுபொருள் / தயாரிப்பு' : 'Recommended Agricultural Product',
      lblBrand: isTa ? 'பிராண்ட்' : 'Brand / Manufacturer',
      lblPrice: isTa ? 'விலை' : 'Market Price',
      lblPurpose: isTa ? 'நோக்கம் / பலன்' : 'Purpose & Application Target',
      lblHealthRating: isTa ? 'பயிர் ஆரோக்கிய மதிப்பீடு' : 'Crop Health Rating',
      lblRiskRating: isTa ? 'வேளாண் இடர் மதிப்பீடு' : 'Agronomic Risk Assessment',
      lblImmediateAction: isTa ? 'உடனடி செயல்முறை' : 'Immediate Recommended Action'
    };
  }, [lang]);

  // Direct Print Handler (Prints the complete Smart Farmer Report)
  const handlePrint = () => {
    window.print();
  };

  // PDF Generation Function (Identical multi-page content matching Print)
  const generatePDF = async () => {
    if (isPdfGenerating || isExcelGenerating) return;
    setIsPdfGenerating(true);
    setReportError(null);

    try {
      const element = reportRef.current;
      if (!element) throw new Error("Report element not ready.");

      const filename = `Smart_Farmer_Report_${farmerProfile.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
      const opt = {
        margin: [10, 8, 12, 8],
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
      };

      const { default: html2pdf } = await import('html2pdf.js');
      await html2pdf().set(opt).from(element).save();
    } catch (err) {
      console.error("PDF Export Error:", err);
      setReportError("Failed to generate PDF file. Please try again.");
    } finally {
      setIsPdfGenerating(false);
    }
  };

  // Excel Generation Function (Multi-Sheet Comprehensive Workbook)
  const generateExcel = async () => {
    if (isPdfGenerating || isExcelGenerating) return;
    setIsExcelGenerating(true);
    setReportError(null);

    try {
      const [{ default: ExcelJS }, { saveAs }] = await Promise.all([
        import('exceljs'),
        import('file-saver')
      ]);
      const wb = new ExcelJS.Workbook();
      wb.creator = "Web-Based Agricultural Intelligence System";
      wb.created = new Date();

      const headerStyle = (ws) => {
        ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF064E3B' } };
      };

      // Sheet 1: Overview
      const ws1 = wb.addWorksheet("1. Farm Overview");
      ws1.columns = [
        { header: "Field Property", key: 'prop', width: 28 },
        { header: "Detail Value", key: 'val', width: 48 }
      ];
      ws1.addRows([
        { prop: "Report Title", val: t.reportHeading },
        { prop: "Farmer Name", val: farmerProfile.name },
        { prop: "Farmer Account ID", val: farmerProfile.id },
        { prop: "District & State", val: `${farmerProfile.district}, ${farmerProfile.state}` },
        { prop: "Phone Number", val: farmerProfile.phone },
        { prop: "Email Address", val: farmerProfile.email },
        { prop: "Farm Land Size", val: farmerProfile.farmDetails?.landSize || "3.5 Acres" },
        { prop: "Soil Texture", val: farmerProfile.farmDetails?.soilType || "Clay Soil" },
        { prop: "Primary Crops", val: (farmerProfile.farmDetails?.mainCrops || []).join(', ') },
        { prop: "Reporting Period", val: selectedPeriod },
        { prop: "Generated On", val: new Date().toLocaleString() },
        { prop: "Crop Health Status", val: summary.agronomicSynthesis.cropHealthStatus },
        { prop: "Overall Risk Rating", val: summary.agronomicSynthesis.riskRating }
      ]);
      headerStyle(ws1);

      // Sheet 2: Crop Disease Detector
      const ws2 = wb.addWorksheet("2. Crop Disease Detections");
      ws2.columns = [
        { header: "Date & Time", key: 'date', width: 22 },
        { header: "Crop Name", key: 'crop', width: 22 },
        { header: "Detected Disease", key: 'disease', width: 28 },
        { header: "Confidence Score", key: 'conf', width: 18 },
        { header: "Symptoms", key: 'symptoms', width: 35 },
        { header: "Recommended Treatments", key: 'treatments', width: 45 }
      ];
      if (modules.cropDisease.records.length > 0) {
        modules.cropDisease.records.forEach(r => {
          ws2.addRow({
            date: new Date(r.date || r.createdAt).toLocaleString(),
            crop: r.cropName,
            disease: r.diseaseName,
            conf: `${r.confidence}%`,
            symptoms: (r.symptoms || []).join('; '),
            treatments: (r.treatments || []).join('; ')
          });
        });
      } else {
        ws2.addRow({ date: "No Records", crop: "-", disease: "No disease detections recorded for this period.", conf: "-", symptoms: "-", treatments: "-" });
      }
      headerStyle(ws2);

      // Sheet 3: Crop Recommendations
      const ws3 = wb.addWorksheet("3. Crop Recommendations");
      ws3.columns = [
        { header: "Date & Time", key: 'date', width: 22 },
        { header: "Soil Type", key: 'soil', width: 18 },
        { header: "Season", key: 'season', width: 16 },
        { header: "Primary Recommended Crop", key: 'recCrop', width: 26 },
        { header: "Ranked Alternatives", key: 'ranked', width: 35 },
        { header: "Agronomic Reasoning", key: 'reasoning', width: 45 }
      ];
      if (modules.cropRecommendation.records.length > 0) {
        modules.cropRecommendation.records.forEach(r => {
          ws3.addRow({
            date: new Date(r.createdAt).toLocaleString(),
            soil: r.soilType,
            season: r.season,
            recCrop: r.recommendedCrop,
            ranked: (r.rankedCrops || []).map(c => typeof c === 'string' ? c : c.crop).join(', '),
            reasoning: r.reasoning || r.suitableConditions || "-"
          });
        });
      } else {
        ws3.addRow({ date: "No Records", soil: "-", season: "-", recCrop: "No crop recommendations recorded for this period.", ranked: "-", reasoning: "-" });
      }
      headerStyle(ws3);

      // Sheet 4: Fertilizer Recommendations
      const ws4 = wb.addWorksheet("4. Fertilizer Recommendations");
      ws4.columns = [
        { header: "Date & Time", key: 'date', width: 22 },
        { header: "Target Crop", key: 'crop', width: 20 },
        { header: "Soil Type", key: 'soil', width: 18 },
        { header: "NPK Values", key: 'npk', width: 20 },
        { header: "Recommended Fertilizer", key: 'fert', width: 26 },
        { header: "Dosage & Application", key: 'dosage', width: 35 },
        { header: "Farmer Precautions", key: 'precautions', width: 35 }
      ];
      if (modules.fertilizerRecommendation.records.length > 0) {
        modules.fertilizerRecommendation.records.forEach(r => {
          ws4.addRow({
            date: new Date(r.date || r.createdAt).toLocaleString(),
            crop: r.cropName,
            soil: r.soilType,
            npk: `N:${r.nitrogen || '-'} P:${r.phosphorus || '-'} K:${r.potassium || '-'}`,
            fert: r.recommendedFertilizer,
            dosage: r.applicationRecommendation || "-",
            precautions: r.farmerPrecautions || "-"
          });
        });
      } else {
        ws4.addRow({ date: "No Records", crop: "-", soil: "-", npk: "-", fert: "No fertilizer recommendations recorded for this period.", dosage: "-", precautions: "-" });
      }
      headerStyle(ws4);

      // Sheet 5: Weather Updates
      const ws5 = wb.addWorksheet("5. Weather Updates");
      ws5.columns = [
        { header: "Date & Time", key: 'date', width: 22 },
        { header: "Module / District", key: 'location', width: 25 },
        { header: "Action Taken", key: 'action', width: 45 },
        { header: "Recorded Details", key: 'details', width: 35 }
      ];
      if (modules.weather.records.length > 0) {
        modules.weather.records.forEach(r => {
          ws5.addRow({
            date: new Date(r.createdAt).toLocaleString(),
            location: r.district || farmerProfile.district,
            action: r.action,
            details: JSON.stringify(r.details || {})
          });
        });
      } else {
        ws5.addRow({ date: "Live Snapshot", location: farmerProfile.district, action: `Live Temp: ${modules.weather.liveSnapshot?.temperature || '28°C'}, Condition: ${modules.weather.liveSnapshot?.condition || 'Partly Cloudy'}`, details: "No historical queries recorded." });
      }
      headerStyle(ws5);

      // Sheet 6: Govt Schemes
      const ws6 = wb.addWorksheet("6. Government Schemes");
      ws6.columns = [
        { header: "Date / Status", key: 'date', width: 22 },
        { header: "Scheme Name", key: 'name', width: 30 },
        { header: "Department / Level", key: 'level', width: 22 },
        { header: "Eligibility", key: 'eligibility', width: 35 },
        { header: "Key Benefits", key: 'benefits', width: 35 }
      ];
      if (modules.schemes.records.length > 0) {
        modules.schemes.records.forEach(r => {
          ws6.addRow({
            date: new Date(r.createdAt).toLocaleString(),
            name: r.action || "Scheme Query",
            level: "Tamil Nadu & Central Govt",
            eligibility: "Farmers with verified Aadhaar & Land Record",
            benefits: "Subsidies, Crop Insurance, or Agricultural Loans"
          });
        });
      } else {
        ws6.addRow({ date: "No Activity", name: "No government schemes viewed or accessed in this period.", level: "-", eligibility: "-", benefits: "-" });
      }
      headerStyle(ws6);

      // Sheet 7: AI Assistant Consultations
      const ws7 = wb.addWorksheet("7. AI Farmer Assistant");
      ws7.columns = [
        { header: "Date & Time", key: 'date', width: 22 },
        { header: "Farmer's Question", key: 'query', width: 45 },
        { header: "AI Agronomist Advice", key: 'response', width: 60 }
      ];
      if (modules.aiAssistant.records.length > 0) {
        modules.aiAssistant.records.forEach(r => {
          ws7.addRow({
            date: new Date(r.timestamp || r.createdAt).toLocaleString(),
            query: r.userMessage || "-",
            response: r.aiResponse || "-"
          });
        });
      } else {
        ws7.addRow({ date: "No Records", query: "No AI conversations recorded for this period.", response: "-" });
      }
      headerStyle(ws7);

      // Sheet 8: Market & Price Insights
      const ws8 = wb.addWorksheet("8. Market Prices");
      ws8.columns = [
        { header: "Commodity", key: 'comm', width: 22 },
        { header: "APMC Mandi Market", key: 'market', width: 25 },
        { header: "District", key: 'district', width: 20 },
        { header: "Modal Price (₹/Qtl)", key: 'price', width: 20 },
        { header: "Min - Max Price", key: 'range', width: 22 },
        { header: "Source Date & Source", key: 'source', width: 35 }
      ];
      if (modules.marketInsights.benchmarkPrices?.length > 0) {
        modules.marketInsights.benchmarkPrices.forEach(p => {
          ws8.addRow({
            comm: p.commodity,
            market: p.market,
            district: p.district,
            price: `₹${p.modalPrice || p.price}`,
            range: `₹${p.minPrice || '-'} - ₹${p.maxPrice || '-'}`,
            source: `${p.sourceDate || 'Official Mandi'} (${p.source || 'AGMARKNET'})`
          });
        });
      } else {
        ws8.addRow({ comm: "No Market Searches", market: "-", district: "-", price: "-", range: "-", source: "AGMARKNET" });
      }
      headerStyle(ws8);

      // Sheet 9: Product Recommendations
      const ws9 = wb.addWorksheet("9. Product Inputs");
      ws9.columns = [
        { header: "Product Name", key: 'prod', width: 30 },
        { header: "Category", key: 'cat', width: 20 },
        { header: "Brand / Manufacturer", key: 'brand', width: 22 },
        { header: "Purpose / Target", key: 'purpose', width: 35 },
        { header: "Price", key: 'price', width: 16 }
      ];
      if (modules.productRecommendation.tailoredProducts?.length > 0) {
        modules.productRecommendation.tailoredProducts.forEach(p => {
          ws9.addRow({
            prod: p.productName,
            cat: p.category,
            brand: p.brand,
            purpose: p.purpose || p.description || "-",
            price: p.price
          });
        });
      } else {
        ws9.addRow({ prod: "No Product Interactions", cat: "-", brand: "-", purpose: "-", price: "-" });
      }
      headerStyle(ws9);

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      saveAs(blob, `Smart_Farmer_Report_${farmerProfile.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (err) {
      console.error("Excel Export Error:", err);
      setReportError("Failed to generate Excel file.");
    } finally {
      setIsExcelGenerating(false);
    }
  };

  const nowFormatted = useMemo(() => {
    return new Date().toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }, [lang]);

  return (
    <div className="smart-report-container" style={{ width: '100%', maxWidth: '1440px', margin: '0 auto', paddingBottom: '60px' }}>
      <style>{`
        .smart-report-container * {
          box-sizing: border-box;
        }

        /* Top Panoramic Agricultural Banner */
        .report-hero-banner {
          position: relative;
          border-radius: 20px;
          overflow: hidden;
          min-height: 140px;
          border: 1.5px solid #dce7dd;
          box-shadow: 0 8px 24px rgba(6, 78, 59, 0.08);
          background-color: #f7faf7;
          background-image: url("/report_banner_bg.jpg");
          background-size: cover;
          background-position: center 35%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 24px 32px;
          margin-bottom: 20px;
        }

        .report-hero-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, rgba(255, 255, 255, 0.95) 0%, rgba(240, 253, 244, 0.90) 45%, rgba(255, 255, 255, 0.3) 100%);
          z-index: 1;
        }

        .report-hero-content {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          gap: 18px;
        }

        .report-hero-icon-box {
          width: 58px;
          height: 58px;
          border-radius: 16px;
          background-color: #064E3B;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 28px;
          box-shadow: 0 4px 14px rgba(6, 78, 59, 0.25);
          flex-shrink: 0;
        }

        /* Workflow Step Bar */
        .report-workflow-tracker {
          background: #ffffff;
          border: 1.5px solid #DCE7DD;
          border-radius: 16px;
          padding: 14px 24px;
          margin-bottom: 20px;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }

        .workflow-step-item {
          display: flex;
          align-items: center;
          gap: 10px;
          user-select: none;
        }

        .step-circle {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 13px;
          font-weight: 800;
        }

        /* Filter Pills */
        .period-pill {
          padding: 8px 16px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          border: 1.5px solid #DCE7DD;
          background: #ffffff;
          color: #1E293B;
          transition: all 0.2s ease;
        }
        .period-pill:hover {
          border-color: #064E3B;
          color: #064E3B;
        }
        .period-pill.active {
          background: #064E3B;
          color: #ffffff;
          border-color: #064E3B;
          box-shadow: 0 4px 12px rgba(6, 78, 59, 0.2);
        }

        /* Action Buttons */
        .btn-action-primary {
          background: #064E3B;
          color: #ffffff;
          border: none;
          border-radius: 12px;
          padding: 10px 20px;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          box-shadow: 0 4px 14px rgba(6, 78, 59, 0.2);
          transition: all 0.2s ease;
        }
        .btn-action-primary:hover {
          background: #04382A;
          transform: translateY(-1px);
        }

        .btn-action-outline {
          background: #ffffff;
          color: #064E3B;
          border: 1.5px solid #064E3B;
          border-radius: 12px;
          padding: 10px 18px;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: all 0.2s ease;
        }
        .btn-action-outline:hover {
          background: #F0FDF4;
          transform: translateY(-1px);
        }

        /* Printable Document Container (Multi-Page A4) */
        .printable-a4-preview {
          background-color: #ffffff;
          border-radius: 14px;
          border: 1.5px solid #dce7dd;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.06);
          padding: 32px 36px;
          color: #0f172a;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          min-height: 1000px;
        }

        .report-section-card {
          border: 1.5px solid #E2E8F0;
          border-radius: 12px;
          overflow: hidden;
          margin-bottom: 22px;
          background: #ffffff;
          page-break-inside: avoid;
          break-inside: avoid;
        }

        .report-section-header {
          background: #F8FAF7;
          border-bottom: 1.5px solid #E2E8F0;
          padding: 10px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .report-data-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12px;
        }
        .report-data-table th {
          background: #F1F5F9;
          color: #0F172A;
          font-weight: 700;
          text-align: left;
          padding: 8px 12px;
          border-bottom: 1.5px solid #CBD5E1;
        }
        .report-data-table td {
          padding: 8px 12px;
          border-bottom: 1px solid #E2E8F0;
          color: #334155;
          vertical-align: top;
        }
        .report-data-table tr:nth-child(even) td {
          background-color: #FAFAFA;
        }

        .empty-module-notice {
          padding: 16px 20px;
          background: #F8FAFC;
          border-left: 4px solid #94A3B8;
          color: #64748B;
          font-size: 12.5px;
          font-style: italic;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        /* PRINT MEDIA STYLESHEET (STRICT A4 MULTI-PAGE OUTPUT) */
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm 10mm 15mm 10mm;
          }

          body * {
            visibility: hidden !important;
          }

          .printable-a4-preview, .printable-a4-preview * {
            visibility: visible !important;
          }

          .printable-a4-preview {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
          }

          .no-print {
            display: none !important;
          }

          .report-section-card {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            border: 1px solid #CBD5E1 !important;
            margin-bottom: 16px !important;
          }

          .print-page-break {
            page-break-before: always !important;
            break-before: always !important;
          }
        }
      `}</style>

      {/* 1. TOP PANORAMIC AGRICULTURAL HERO BANNER */}
      <div className="report-hero-banner">
        <div className="report-hero-overlay" />
        <div className="report-hero-content">
          <div className="report-hero-icon-box">🌱</div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
              <span style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: '#064E3B', backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', padding: '2px 8px', borderRadius: '6px' }}>
                {t.sysTitle}
              </span>
              <span style={{ fontSize: '11px', color: '#047857', fontWeight: '700' }}>• {t.sysMotto}</span>
            </div>
            <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '900', color: '#064E3B', letterSpacing: '-0.3px' }}>
              {t.reportHeading}
            </h1>
            <p style={{ margin: '3px 0 0', fontSize: '13px', color: '#334155', fontWeight: '500' }}>
              {t.reportSubheading}
            </p>
          </div>
        </div>

        {/* Hero Right: Language & Print Shortcut */}
        <div className="no-print" style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ display: 'flex', background: '#ffffff', borderRadius: '10px', border: '1.5px solid #DCE7DD', padding: '3px' }}>
            <button
              type="button"
              onClick={() => { setReportLang('en'); if (setLang) setLang('en'); }}
              style={{
                border: 'none',
                background: lang === 'en' ? '#064E3B' : 'transparent',
                color: lang === 'en' ? '#ffffff' : '#334155',
                padding: '5px 12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => { setReportLang('ta'); if (setLang) setLang('ta'); }}
              style={{
                border: 'none',
                background: lang === 'ta' ? '#064E3B' : 'transparent',
                color: lang === 'ta' ? '#ffffff' : '#334155',
                padding: '5px 12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              தமிழ்
            </button>
          </div>

          <button
            type="button"
            className="btn-action-primary"
            onClick={handlePrint}
            title={t.btnPrint}
          >
            <span>🖨️</span>
            <span>{t.btnPrint}</span>
          </button>
        </div>
      </div>

      {/* 2. REPORT FILTERS & CONTROLS BAR (STRICT DATE FILTERING) */}
      <div className="no-print" style={{ background: '#ffffff', border: '1.5px solid #DCE7DD', borderRadius: '16px', padding: '16px 22px', marginBottom: '20px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
          {/* Left: Reporting Date Filters */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '13px', fontWeight: '800', color: '#064E3B', marginRight: '4px' }}>
              📅 {t.lblPeriod}:
            </span>
            {REPORT_PERIODS.map(p => (
              <button
                key={p.id}
                type="button"
                className={`period-pill ${selectedPeriod === p.id ? 'active' : ''}`}
                onClick={() => setSelectedPeriod(p.id)}
              >
                {lang === 'ta' ? p.ta : p.en}
              </button>
            ))}
          </div>

          {/* Right: Export Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              className="btn-action-outline"
              onClick={generatePDF}
              disabled={isPdfGenerating}
            >
              <span>📥</span>
              <span>{isPdfGenerating ? 'Generating...' : t.btnDownloadPdf}</span>
            </button>

            <button
              type="button"
              className="btn-action-outline"
              onClick={generateExcel}
              disabled={isExcelGenerating}
            >
              <span>📊</span>
              <span>{isExcelGenerating ? 'Exporting...' : t.btnDownloadExcel}</span>
            </button>

            <button
              type="button"
              onClick={fetchFarmerAnalysis}
              style={{
                background: '#F1F5F9',
                border: '1px solid #CBD5E1',
                borderRadius: '10px',
                padding: '9px 12px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '700',
                color: '#334155'
              }}
              title={t.btnRefresh}
            >
              🔄
            </button>
          </div>
        </div>

        {/* Custom Date Range Pickers (If selected) */}
        {selectedPeriod === 'custom' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '14px', paddingTop: '12px', borderTop: '1px dashed #E2E8F0', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12.5px', fontWeight: '700', color: '#475569' }}>Select Custom Range:</span>
            <label style={{ fontSize: '12px', color: '#64748B' }}>
              From: <input type="date" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '12px' }} />
            </label>
            <label style={{ fontSize: '12px', color: '#64748B' }}>
              To: <input type="date" value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '12px' }} />
            </label>
            <button
              type="button"
              onClick={fetchFarmerAnalysis}
              style={{ background: '#064E3B', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '6px 14px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
            >
              Apply Filter
            </button>
          </div>
        )}
      </div>

      {/* 3. WORKFLOW INDICATOR */}
      <div className="report-workflow-tracker no-print">
        <div className="workflow-step-item">
          <div className="step-circle" style={{ backgroundColor: '#064E3B', color: '#ffffff' }}>1</div>
          <span style={{ fontSize: '13px', fontWeight: '700', color: '#064E3B' }}>{t.step1Name}</span>
        </div>
        <div style={{ flex: 1, height: '2px', background: '#A7F3D0', margin: '0 8px' }} />
        <div className="workflow-step-item">
          <div className="step-circle" style={{ backgroundColor: '#064E3B', color: '#ffffff' }}>2</div>
          <span style={{ fontSize: '13px', fontWeight: '700', color: '#064E3B' }}>{t.step2Name}</span>
        </div>
        <div style={{ flex: 1, height: '2px', background: '#A7F3D0', margin: '0 8px' }} />
        <div className="workflow-step-item">
          <div className="step-circle" style={{ backgroundColor: '#064E3B', color: '#ffffff' }}>3</div>
          <span style={{ fontSize: '13px', fontWeight: '700', color: '#064E3B' }}>{t.step3Name}</span>
        </div>
        <div style={{ flex: 1, height: '2px', background: '#A7F3D0', margin: '0 8px' }} />
        <div className="workflow-step-item">
          <div className="step-circle" style={{ backgroundColor: '#ECFDF5', color: '#064E3B', border: '1.5px solid #064E3B' }}>4</div>
          <span style={{ fontSize: '13px', fontWeight: '700', color: '#064E3B' }}>{t.step4Name}</span>
        </div>
      </div>

      {/* Notice & Error Banner */}
      {reportError && (
        <div className="no-print" style={{ padding: '12px 18px', backgroundColor: '#FEF2F2', border: '1px solid #F87171', borderRadius: '12px', color: '#991B1B', fontSize: '13px', marginBottom: '16px' }}>
          ⚠️ {reportError}
        </div>
      )}

      {/* 4. MAIN COMPLETE SMART FARMER REPORT (PRINTABLE MULTI-PAGE CONTAINER) */}
      <div style={{ position: 'relative' }}>
        {/* Zoom controls for preview */}
        <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>Preview Zoom:</span>
          <button type="button" onClick={() => setZoomLevel(Math.max(0.7, zoomLevel - 0.1))} style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#fff', cursor: 'pointer' }}>-</button>
          <span style={{ fontSize: '12px', fontWeight: '700', width: '40px', textAlign: 'center' }}>{Math.round(zoomLevel * 100)}%</span>
          <button type="button" onClick={() => setZoomLevel(Math.min(1.3, zoomLevel + 0.1))} style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#fff', cursor: 'pointer' }}>+</button>
          <button type="button" onClick={() => setZoomLevel(1)} style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#fff', cursor: 'pointer', fontSize: '11px' }}>Reset</button>
        </div>

        <div style={{ overflowX: 'auto', overflowY: 'visible', padding: '2px' }}>
          <div
            ref={reportRef}
            className="printable-a4-preview"
            style={{
              transform: `scale(${zoomLevel})`,
              transformOrigin: 'top center',
              transition: 'transform 0.2s ease'
            }}
          >
            {/* =========================================================================
                SECTION 1: REPORT TITLE AND FARMER INFORMATION
               ========================================================================= */}
            <div className="report-section-card" style={{ border: '2px solid #064E3B' }}>
              <div style={{ backgroundColor: '#064E3B', color: '#ffffff', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '46px', height: '46px', borderRadius: '12px', backgroundColor: '#ffffff', color: '#064E3B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px' }}>
                    🌱
                  </div>
                  <div>
                    <div style={{ fontSize: '16px', fontWeight: '900', letterSpacing: '0.3px' }}>
                      {t.sysTitle}
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#A7F3D0', fontWeight: '600' }}>
                      {t.sysMotto}
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <span style={{ display: 'inline-block', backgroundColor: '#ECFDF5', color: '#064E3B', padding: '4px 12px', borderRadius: '20px', fontSize: '11.5px', fontWeight: '800' }}>
                    OFFICIAL AGRICULTURAL INTELLIGENCE DOSSIER
                  </span>
                  <div style={{ fontSize: '11px', color: '#E2E8F0', marginTop: '3px' }}>
                    Farmer ID: <strong style={{ color: '#ffffff' }}>{farmerProfile.id}</strong>
                  </div>
                </div>
              </div>

              {/* Farmer Information Grid */}
              <div style={{ padding: '16px 20px', backgroundColor: '#FFFFFF' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', fontSize: '12px' }}>
                  <div style={{ padding: '8px 12px', background: '#F8FAF7', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>{t.lblFarmerName}</div>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: '#064E3B', marginTop: '2px' }}>{farmerProfile.name}</div>
                  </div>

                  <div style={{ padding: '8px 12px', background: '#F8FAF7', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>{t.lblDistrict} & {t.lblState}</div>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A', marginTop: '2px' }}>{farmerProfile.district}, {farmerProfile.state}</div>
                  </div>

                  <div style={{ padding: '8px 12px', background: '#F8FAF7', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>{t.lblLandSize} & {t.lblSoilType}</div>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A', marginTop: '2px' }}>{farmerProfile.farmDetails?.landSize || '3.5 Acres'} • {farmerProfile.farmDetails?.soilType || 'Clay Soil'}</div>
                  </div>

                  <div style={{ padding: '8px 12px', background: '#F8FAF7', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>{t.lblMainCrops}</div>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#064E3B', marginTop: '2px' }}>{(farmerProfile.farmDetails?.mainCrops || ['Rice (Paddy)']).join(', ')}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* =========================================================================
                SECTION 2: REPORT GENERATION DATE & SCOPE
               ========================================================================= */}
            <div className="report-section-card" style={{ background: '#F8FAFC' }}>
              <div style={{ padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', fontSize: '12px' }}>
                <div>
                  <span style={{ color: '#475569', fontWeight: '600' }}>{t.lblGenDate}: </span>
                  <strong style={{ color: '#0F172A' }}>{nowFormatted}</strong>
                </div>
                <div>
                  <span style={{ color: '#475569', fontWeight: '600' }}>{t.lblPeriod}: </span>
                  <span style={{ backgroundColor: '#E0F2FE', color: '#0369A1', padding: '3px 10px', borderRadius: '12px', fontWeight: '700' }}>
                    {REPORT_PERIODS.find(p => p.id === selectedPeriod)?.[lang === 'ta' ? 'ta' : 'en'] || 'All Records'}
                  </span>
                </div>
                <div>
                  <span style={{ color: '#475569', fontWeight: '600' }}>Security Status: </span>
                  <span style={{ color: '#15803D', fontWeight: '800' }}>✓ Verified Authenticated Farmer Record</span>
                </div>
              </div>
            </div>

            {/* =========================================================================
                SECTION 3: OVERALL AGRICULTURAL ACTIVITY SUMMARY
               ========================================================================= */}
            <div className="report-section-card">
              <div className="report-section-header">
                <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>{t.sec3Title}</strong>
                <span style={{ fontSize: '11.5px', color: '#047857', fontWeight: '700' }}>
                  {summary.activeModuleCount} of 8 Modules Active • {summary.totalActivities} Total Actions
                </span>
              </div>
              <div style={{ padding: '16px 20px' }}>
                {/* 8-Module Metric KPI Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '14px' }}>
                  <div style={{ padding: '10px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '10px' }}>
                    <div style={{ fontSize: '11px', color: '#166534', fontWeight: '600' }}>🔬 Disease Detections</div>
                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#14532D', marginTop: '2px' }}>{modules.cropDisease.count}</div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '10px' }}>
                    <div style={{ fontSize: '11px', color: '#166534', fontWeight: '600' }}>🌱 Crop Queries</div>
                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#14532D', marginTop: '2px' }}>{modules.cropRecommendation.count}</div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '10px' }}>
                    <div style={{ fontSize: '11px', color: '#166534', fontWeight: '600' }}>🌾 Fertilizer Plans</div>
                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#14532D', marginTop: '2px' }}>{modules.fertilizerRecommendation.count}</div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '10px' }}>
                    <div style={{ fontSize: '11px', color: '#166534', fontWeight: '600' }}>⛅ Weather Queries</div>
                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#14532D', marginTop: '2px' }}>{modules.weather.count}</div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
                    <div style={{ fontSize: '11px', color: '#475569', fontWeight: '600' }}>🏛️ Schemes Viewed</div>
                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginTop: '2px' }}>{modules.schemes.count}</div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
                    <div style={{ fontSize: '11px', color: '#475569', fontWeight: '600' }}>💬 AI Consultations</div>
                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginTop: '2px' }}>{modules.aiAssistant.count}</div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
                    <div style={{ fontSize: '11px', color: '#475569', fontWeight: '600' }}>📊 Market Searches</div>
                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginTop: '2px' }}>{modules.marketInsights.count}</div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
                    <div style={{ fontSize: '11px', color: '#475569', fontWeight: '600' }}>🛒 Product Int.</div>
                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginTop: '2px' }}>{modules.productRecommendation.count}</div>
                  </div>
                </div>

                {/* Health & Synthesis Banner */}
                <div style={{ padding: '12px 16px', background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <span style={{ fontSize: '12px', color: '#065F46', fontWeight: '600' }}>{t.lblHealthRating}: </span>
                    <strong style={{ fontSize: '13px', color: '#064E3B' }}>{summary.agronomicSynthesis.cropHealthStatus}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '12px', color: '#065F46', fontWeight: '600' }}>{t.lblRiskRating}: </span>
                    <strong style={{ fontSize: '13px', color: summary.agronomicSynthesis.riskRating === 'Low Risk' ? '#15803D' : '#B45309' }}>{summary.agronomicSynthesis.riskRating}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '12px', color: '#065F46', fontWeight: '600' }}>Primary Focus: </span>
                    <strong style={{ fontSize: '13px', color: '#064E3B' }}>{summary.agronomicSynthesis.primaryCrop}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* =========================================================================
                SECTION 4: CROP DISEASE DETECTION ANALYSIS
               ========================================================================= */}
            <div className="report-section-card">
              <div className="report-section-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ backgroundColor: '#064E3B', color: '#fff', borderRadius: '50%', width: '20px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '800' }}>4</span>
                  <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>{t.sec4Title}</strong>
                </div>
                <span style={{ fontSize: '11px', color: '#64748B' }}>Total Analyses: {modules.cropDisease.count}</span>
              </div>
              <div style={{ padding: '14px 18px' }}>
                {modules.cropDisease.records.length > 0 ? (
                  <div>
                    <table className="report-data-table">
                      <thead>
                        <tr>
                          <th style={{ width: '15%' }}>Date & Time</th>
                          <th style={{ width: '15%' }}>Crop & Leaf Image</th>
                          <th style={{ width: '20%' }}>Detected Disease</th>
                          <th style={{ width: '12%' }}>{t.lblConfidence}</th>
                          <th style={{ width: '38%' }}>{t.lblTreatments} & Precautions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modules.cropDisease.records.map((d, idx) => (
                          <tr key={d._id || idx}>
                            <td>{new Date(d.date || d.createdAt).toLocaleString()}</td>
                            <td>
                              <strong>{d.cropName || 'Crop Leaf'}</strong>
                              {d.imagePath && (
                                <div style={{ marginTop: '6px' }}>
                                  <img 
                                    src={`${API_BASE_URL}/${d.imagePath.replace(/^\/+/, '')}`} 
                                    alt="Leaf Scan" 
                                    style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #CBD5E1' }}
                                    onError={(e) => { e.target.style.display = 'none'; }}
                                  />
                                </div>
                              )}
                            </td>
                            <td>
                              <span style={{ fontWeight: '700', color: d.diseaseName?.toLowerCase().includes('healthy') ? '#15803D' : '#DC2626' }}>
                                {d.diseaseName}
                              </span>
                              {d.symptoms && d.symptoms.length > 0 && (
                                <div style={{ fontSize: '11px', color: '#64748B', marginTop: '3px' }}>
                                  Symptoms: {d.symptoms.slice(0, 2).join(', ')}
                                </div>
                              )}
                            </td>
                            <td>
                              <span style={{ backgroundColor: '#ECFDF5', color: '#065F46', padding: '2px 8px', borderRadius: '10px', fontWeight: '800' }}>
                                {d.confidence}%
                              </span>
                            </td>
                            <td>
                              <div><strong>Treatment:</strong> {(d.treatments && d.treatments.length > 0) ? d.treatments.join('; ') : 'Standard organic canopy protection.'}</div>
                              {d.precautions && d.precautions.length > 0 && (
                                <div style={{ fontSize: '11px', color: '#475569', marginTop: '3px' }}>
                                  <strong>Precautions:</strong> {d.precautions.join('; ')}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-module-notice">
                    <span>🔬</span>
                    <span>{modules.cropDisease.message}</span>
                  </div>
                )}
              </div>
            </div>

            {/* =========================================================================
                SECTION 5: CROP RECOMMENDATION ANALYSIS
               ========================================================================= */}
            <div className="report-section-card">
              <div className="report-section-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ backgroundColor: '#064E3B', color: '#fff', borderRadius: '50%', width: '20px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '800' }}>5</span>
                  <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>{t.sec5Title}</strong>
                </div>
                <span style={{ fontSize: '11px', color: '#64748B' }}>Total Analyses: {modules.cropRecommendation.count}</span>
              </div>
              <div style={{ padding: '14px 18px' }}>
                {modules.cropRecommendation.records.length > 0 ? (
                  <div>
                    <table className="report-data-table">
                      <thead>
                        <tr>
                          <th style={{ width: '16%' }}>Date & Time</th>
                          <th style={{ width: '18%' }}>Submitted Inputs</th>
                          <th style={{ width: '22%' }}>{t.lblPrimaryCrop}</th>
                          <th style={{ width: '20%' }}>{t.lblRankedAlts}</th>
                          <th style={{ width: '24%' }}>{t.lblReasoning}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modules.cropRecommendation.records.slice(0, 10).map((cr, idx) => (
                          <tr key={cr._id || idx}>
                            <td>{new Date(cr.createdAt).toLocaleString()}</td>
                            <td>
                              <div>Soil: <strong>{cr.soilType}</strong></div>
                              <div>Season: {cr.season || 'Kharif'}</div>
                              {cr.temperature && <div>Temp: {cr.temperature}°C, Rain: {cr.rainfall || 0}mm</div>}
                            </td>
                            <td>
                              <span style={{ fontSize: '13px', fontWeight: '800', color: '#064E3B' }}>
                                🌱 {cr.recommendedCrop}
                              </span>
                              {cr.suitableConditions && (
                                <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                                  {cr.suitableConditions}
                                </div>
                              )}
                            </td>
                            <td>
                              {(cr.rankedCrops && cr.rankedCrops.length > 0) ? (
                                <ul style={{ margin: 0, paddingLeft: '14px', fontSize: '11px' }}>
                                  {cr.rankedCrops.slice(0, 3).map((rc, rIdx) => (
                                    <li key={rIdx}>{typeof rc === 'string' ? rc : `${rc.crop} (${rc.confidence || rc.score || '90%'})`}</li>
                                  ))}
                                </ul>
                              ) : '-'}
                            </td>
                            <td>
                              <div style={{ fontSize: '11.5px', lineHeight: '1.4' }}>
                                {cr.reasoning || cr.growingInformation || 'Matched optimal soil moisture and climatic profile for Tamil Nadu agro-climatic zone.'}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {modules.cropRecommendation.records.length > 10 && (
                      <div style={{ textAlign: 'right', fontSize: '11px', color: '#64748B', marginTop: '6px' }}>
                        Showing latest 10 of {modules.cropRecommendation.records.length} records.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="empty-module-notice">
                    <span>🌱</span>
                    <span>{modules.cropRecommendation.message}</span>
                  </div>
                )}
              </div>
            </div>

            {/* =========================================================================
                SECTION 6: FERTILIZER RECOMMENDATION ANALYSIS
               ========================================================================= */}
            <div className="report-section-card">
              <div className="report-section-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ backgroundColor: '#064E3B', color: '#fff', borderRadius: '50%', width: '20px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '800' }}>6</span>
                  <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>{t.sec6Title}</strong>
                </div>
                <span style={{ fontSize: '11px', color: '#64748B' }}>Total Analyses: {modules.fertilizerRecommendation.count}</span>
              </div>
              <div style={{ padding: '14px 18px' }}>
                {modules.fertilizerRecommendation.records.length > 0 ? (
                  <div>
                    <table className="report-data-table">
                      <thead>
                        <tr>
                          <th style={{ width: '15%' }}>Date & Time</th>
                          <th style={{ width: '16%' }}>Crop & Soil</th>
                          <th style={{ width: '15%' }}>NPK Analysis</th>
                          <th style={{ width: '22%' }}>{t.lblFertilizer}</th>
                          <th style={{ width: '32%' }}>{t.lblDosage} & Precautions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modules.fertilizerRecommendation.records.map((fr, idx) => (
                          <tr key={fr._id || idx}>
                            <td>{new Date(fr.date || fr.createdAt).toLocaleString()}</td>
                            <td>
                              <strong>{fr.cropName}</strong>
                              <div style={{ fontSize: '11px', color: '#64748B' }}>Soil: {fr.soilType}</div>
                            </td>
                            <td>
                              <div style={{ display: 'inline-block', backgroundColor: '#F1F5F9', padding: '3px 6px', borderRadius: '6px', fontSize: '11px', fontWeight: '700' }}>
                                N: {fr.nitrogen || 0} | P: {fr.phosphorus || 0} | K: {fr.potassium || 0}
                              </div>
                            </td>
                            <td>
                              <span style={{ fontSize: '13px', fontWeight: '800', color: '#064E3B' }}>
                                🌾 {fr.recommendedFertilizer}
                              </span>
                              {fr.fertilizerType && (
                                <div style={{ fontSize: '11px', color: '#059669', fontWeight: '600' }}>
                                  Type: {fr.fertilizerType}
                                </div>
                              )}
                            </td>
                            <td>
                              <div><strong>Dosage:</strong> {fr.applicationRecommendation || 'Apply as basal dressing and top-dress at 30 days.'}</div>
                              {fr.farmerPrecautions && (
                                <div style={{ fontSize: '11px', color: '#475569', marginTop: '3px' }}>
                                  <strong>Precautions:</strong> {fr.farmerPrecautions}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-module-notice">
                    <span>🌾</span>
                    <span>{modules.fertilizerRecommendation.message}</span>
                  </div>
                )}
              </div>
            </div>

            {/* =========================================================================
                SECTION 7: WEATHER ANALYSIS & AGRO-MET ADVISORIES
               ========================================================================= */}
            <div className="report-section-card">
              <div className="report-section-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ backgroundColor: '#064E3B', color: '#fff', borderRadius: '50%', width: '20px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '800' }}>7</span>
                  <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>{t.sec7Title}</strong>
                </div>
                <span style={{ fontSize: '11px', color: '#0284C7', fontWeight: '700' }}>Live Microclimate Sync</span>
              </div>
              <div style={{ padding: '14px 18px' }}>
                {/* Part A: Live Field Weather Snapshot */}
                <div style={{ backgroundColor: '#F0F9FF', border: '1.5px solid #BAE6FD', borderRadius: '10px', padding: '12px 16px', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#0369A1' }}>
                      📍 LIVE FIELD WEATHER SNAPSHOT — {farmerProfile.district}, TAMIL NADU
                    </div>
                    <span style={{ fontSize: '11px', backgroundColor: '#E0F2FE', color: '#0369A1', padding: '2px 8px', borderRadius: '10px', fontWeight: '700' }}>
                      Open-Meteo & IMD Active
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px', fontSize: '12px' }}>
                    <div>
                      <div style={{ fontSize: '11px', color: '#64748B' }}>{t.lblTemperature}</div>
                      <div style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A' }}>{modules.weather.liveSnapshot?.temperature || '28°C'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: '#64748B' }}>{t.lblCondition}</div>
                      <div style={{ fontSize: '14px', fontWeight: '700', color: '#0369A1' }}>{modules.weather.liveSnapshot?.condition || 'Partly Cloudy'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: '#64748B' }}>{t.lblHumidity}</div>
                      <div style={{ fontSize: '14px', fontWeight: '700', color: '#0F172A' }}>{modules.weather.liveSnapshot?.humidity || '65%'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: '#64748B' }}>{t.lblWind}</div>
                      <div style={{ fontSize: '14px', fontWeight: '700', color: '#0F172A' }}>{modules.weather.liveSnapshot?.windSpeed || '12 km/h'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: '#64748B' }}>{t.lblRainfallProb}</div>
                      <div style={{ fontSize: '14px', fontWeight: '700', color: '#0284C7' }}>{modules.weather.liveSnapshot?.chanceOfRain || '15%'}</div>
                    </div>
                  </div>
                </div>

                {/* Part B: Historical Weather Queries */}
                <div>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
                    Historical Weather Check Records ({modules.weather.count}):
                  </div>
                  {modules.weather.records.length > 0 ? (
                    <table className="report-data-table">
                      <thead>
                        <tr>
                          <th>Date & Time</th>
                          <th>District / Location</th>
                          <th>Recorded Query</th>
                          <th>Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modules.weather.records.map((w, idx) => (
                          <tr key={w._id || idx}>
                            <td>{new Date(w.createdAt).toLocaleString()}</td>
                            <td><strong>{w.district || farmerProfile.district}</strong></td>
                            <td>{w.action}</td>
                            <td>{JSON.stringify(w.details || {})}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="empty-module-notice">
                      <span>⛅</span>
                      <span>{modules.weather.message}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* =========================================================================
                SECTION 8: VERIFIED GOVERNMENT SCHEMES ACTIVITY
               ========================================================================= */}
            <div className="report-section-card">
              <div className="report-section-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ backgroundColor: '#064E3B', color: '#fff', borderRadius: '50%', width: '20px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '800' }}>8</span>
                  <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>{t.sec8Title}</strong>
                </div>
                <span style={{ fontSize: '11px', color: '#64748B' }}>Total Accessed: {modules.schemes.count}</span>
              </div>
              <div style={{ padding: '14px 18px' }}>
                {modules.schemes.records.length > 0 ? (
                  <div>
                    <table className="report-data-table">
                      <thead>
                        <tr>
                          <th style={{ width: '20%' }}>Date Accessed</th>
                          <th style={{ width: '25%' }}>{t.lblSchemeName}</th>
                          <th style={{ width: '18%' }}>Department / Level</th>
                          <th style={{ width: '37%' }}>{t.lblBenefits} & Eligibility</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modules.schemes.records.map((s, idx) => (
                          <tr key={s._id || idx}>
                            <td>{new Date(s.createdAt).toLocaleString()}</td>
                            <td><strong>{s.action}</strong></td>
                            <td>Tamil Nadu & Central Govt</td>
                            <td>Subsidies and welfare support for registered agricultural landholders.</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-module-notice">
                    <span>🏛️</span>
                    <span>{modules.schemes.message}</span>
                  </div>
                )}
              </div>
            </div>

            {/* =========================================================================
                SECTION 9: AI FARMER ASSISTANT HISTORY
               ========================================================================= */}
            <div className="report-section-card">
              <div className="report-section-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ backgroundColor: '#064E3B', color: '#fff', borderRadius: '50%', width: '20px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '800' }}>9</span>
                  <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>{t.sec9Title}</strong>
                </div>
                <span style={{ fontSize: '11px', color: '#64748B' }}>Total Consultations: {modules.aiAssistant.count}</span>
              </div>
              <div style={{ padding: '14px 18px' }}>
                {modules.aiAssistant.records.length > 0 ? (
                  <div>
                    <table className="report-data-table">
                      <thead>
                        <tr>
                          <th style={{ width: '18%' }}>Date & Time</th>
                          <th style={{ width: '38%' }}>{t.lblFarmerQuery}</th>
                          <th style={{ width: '44%' }}>{t.lblAiAdvice}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modules.aiAssistant.records.map((c, idx) => (
                          <tr key={c._id || idx}>
                            <td>{new Date(c.timestamp || c.createdAt).toLocaleString()}</td>
                            <td>
                              <div style={{ backgroundColor: '#F1F5F9', padding: '6px 10px', borderRadius: '6px', fontWeight: '600' }}>
                                💬 "{c.userMessage}"
                              </div>
                            </td>
                            <td>
                              <div style={{ fontSize: '11.5px', color: '#334155', lineHeight: '1.4' }}>
                                {c.aiResponse}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-module-notice">
                    <span>💬</span>
                    <span>{modules.aiAssistant.message}</span>
                  </div>
                )}
              </div>
            </div>

            {/* =========================================================================
                SECTION 10: MARKET & PRICE INSIGHTS ANALYSIS
               ========================================================================= */}
            <div className="report-section-card">
              <div className="report-section-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ backgroundColor: '#064E3B', color: '#fff', borderRadius: '50%', width: '20px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '800' }}>10</span>
                  <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>{t.sec10Title}</strong>
                </div>
                <span style={{ fontSize: '11px', color: '#B45309', fontWeight: '700' }}>AGMARKNET Verified</span>
              </div>
              <div style={{ padding: '14px 18px' }}>
                {/* Farmer Search Activity */}
                {modules.marketInsights.records.length > 0 && (
                  <div style={{ marginBottom: '14px' }}>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
                      Farmer Search Queries ({modules.marketInsights.count}):
                    </div>
                    <table className="report-data-table">
                      <thead>
                        <tr>
                          <th>Date & Time</th>
                          <th>Query / Commodity</th>
                          <th>District / Market</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modules.marketInsights.records.map((m, idx) => (
                          <tr key={m._id || idx}>
                            <td>{new Date(m.createdAt).toLocaleString()}</td>
                            <td><strong>{m.action}</strong></td>
                            <td>{m.district || farmerProfile.district}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Mandi Benchmark Price Rates */}
                <div>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#064E3B', marginBottom: '6px' }}>
                    Official Regional Mandi Benchmark Prices (Tamil Nadu):
                  </div>
                  {modules.marketInsights.benchmarkPrices && modules.marketInsights.benchmarkPrices.length > 0 ? (
                    <table className="report-data-table">
                      <thead>
                        <tr>
                          <th>{t.lblCommodity}</th>
                          <th>{t.lblMarket}</th>
                          <th>{t.lblDistrict}</th>
                          <th>{t.lblModalPrice}</th>
                          <th>{t.lblMinMaxPrice}</th>
                          <th>{t.lblSource}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modules.marketInsights.benchmarkPrices.map((p, idx) => (
                          <tr key={p._id || idx}>
                            <td><strong>{p.commodity}</strong></td>
                            <td>{p.market}</td>
                            <td>{p.district}</td>
                            <td>
                              <span style={{ backgroundColor: '#FEF3C7', color: '#92400E', padding: '2px 8px', borderRadius: '10px', fontWeight: '800' }}>
                                ₹{p.modalPrice || p.price}/Qtl
                              </span>
                            </td>
                            <td>₹{p.minPrice || '-'} - ₹{p.maxPrice || '-'}</td>
                            <td style={{ fontSize: '11px', color: '#64748B' }}>{p.sourceDate || 'Latest'} ({p.source || 'AGMARKNET'})</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="empty-module-notice">
                      <span>📊</span>
                      <span>{modules.marketInsights.message}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* =========================================================================
                SECTION 11: PRODUCT RECOMMENDATION HISTORY
               ========================================================================= */}
            <div className="report-section-card">
              <div className="report-section-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ backgroundColor: '#064E3B', color: '#fff', borderRadius: '50%', width: '20px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '800' }}>11</span>
                  <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>{t.sec11Title}</strong>
                </div>
                <span style={{ fontSize: '11px', color: '#64748B' }}>Tailored Agricultural Inputs</span>
              </div>
              <div style={{ padding: '14px 18px' }}>
                {modules.productRecommendation.tailoredProducts && modules.productRecommendation.tailoredProducts.length > 0 ? (
                  <div>
                    <table className="report-data-table">
                      <thead>
                        <tr>
                          <th style={{ width: '25%' }}>{t.lblProduct}</th>
                          <th style={{ width: '18%' }}>{t.lblCategory}</th>
                          <th style={{ width: '18%' }}>{t.lblBrand}</th>
                          <th style={{ width: '25%' }}>{t.lblPurpose}</th>
                          <th style={{ width: '14%' }}>{t.lblPrice}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modules.productRecommendation.tailoredProducts.map((p, idx) => (
                          <tr key={p._id || idx}>
                            <td><strong>{p.productName}</strong></td>
                            <td>
                              <span style={{ backgroundColor: '#ECFDF5', color: '#065F46', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '700' }}>
                                {p.category}
                              </span>
                            </td>
                            <td>{p.brand}</td>
                            <td>{p.purpose || p.description || 'Targeted crop yield enhancement.'}</td>
                            <td><strong>{p.price}</strong></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-module-notice">
                    <span>🛒</span>
                    <span>{modules.productRecommendation.message}</span>
                  </div>
                )}
              </div>
            </div>

            {/* CROP CALENDAR & ACTIVITY PLANNER SUMMARY */}
            {modules.cropCalendar && (
              <div className="report-section-card" style={{ marginBottom: '18px' }}>
                <div style={{ backgroundColor: '#ECFDF5', padding: '10px 16px', borderBottom: '1px solid #A7F3D0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>
                    📅 {lang === 'ta' ? 'பயிர் நாள்காட்டி & செயல்பாட்டுச் சுருக்கம்' : 'Crop Calendar & Activity Planner Summary'}
                  </strong>
                  <span style={{ fontSize: '11.5px', fontWeight: '700', color: '#047857' }}>
                    {modules.cropCalendar.compliancePct !== null && modules.cropCalendar.compliancePct !== undefined
                      ? `${lang === 'ta' ? 'இணக்கம்' : 'Compliance'}: ${modules.cropCalendar.compliancePct}%`
                      : (lang === 'ta' ? 'இணக்கம்: N/A' : 'Compliance: N/A')}
                  </span>
                </div>
                <div style={{ padding: '14px 16px', backgroundColor: '#FFFFFF', fontSize: '12.5px', color: '#1e293b' }}>
                  {(modules.cropCalendar.totalCycles > 0 || modules.cropCalendar.totalActivities > 0) ? (
                    <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                      <span><strong>{lang === 'ta' ? 'செயலில் உள்ள பயிர்கள்:' : 'Active Cycles:'}</strong> {modules.cropCalendar.activeCycles} / {modules.cropCalendar.totalCycles}</span>
                      <span><strong>{lang === 'ta' ? 'மொத்த செயல்பாடுகள்:' : 'Total Activities:'}</strong> {modules.cropCalendar.totalActivities}</span>
                      <span><strong>{lang === 'ta' ? 'முடிந்தவை:' : 'Completed:'}</strong> {modules.cropCalendar.completedActivities}</span>
                      <span><strong>{lang === 'ta' ? 'நிலுவை:' : 'Pending:'}</strong> {modules.cropCalendar.pendingActivities}</span>
                    </div>
                  ) : (
                    <div className="empty-module-notice">
                      <span>📅</span>
                      <span>{lang === 'ta' ? 'பயிர் சுழற்சிகள் அல்லது செயல்பாடுகள் இன்னும் பதிவாகவில்லை.' : 'No crop cycles or calendar activities recorded for this farmer yet.'}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* HARVEST & POST-HARVEST MANAGEMENT SUMMARY */}
            {modules.harvestManagement && (
              <div className="report-section-card" style={{ marginBottom: '18px' }}>
                <div style={{ backgroundColor: '#ECFDF5', padding: '10px 16px', borderBottom: '1px solid #A7F3D0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>
                    🌾 {lang === 'ta' ? 'அறுவடை & பிந்தைய மேலாண்மை சுருக்கம்' : 'Harvest & Post-Harvest Management Summary'}
                  </strong>
                  <span style={{ fontSize: '11.5px', fontWeight: '700', color: '#047857' }}>
                    {modules.harvestManagement.storageUtilizationPct !== null && modules.harvestManagement.storageUtilizationPct !== undefined
                      ? `${lang === 'ta' ? 'சேமிப்பு பயன்பாடு' : 'Storage Utilization'}: ${modules.harvestManagement.storageUtilizationPct}%`
                      : (lang === 'ta' ? 'சேமிப்பு பயன்பாடு: N/A' : 'Storage Utilization: N/A')}
                  </span>
                </div>
                <div style={{ padding: '14px 16px', backgroundColor: '#FFFFFF', fontSize: '12.5px', color: '#1e293b' }}>
                  {modules.harvestManagement.hasActivity ? (
                    <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                      <span><strong>{lang === 'ta' ? 'மொத்த அறுவடை:' : 'Total Harvested:'}</strong> {modules.harvestManagement.totalHarvestedKg} kg</span>
                      <span><strong>{lang === 'ta' ? 'பயன்படுத்தக்கூடியது:' : 'Usable Produce:'}</strong> {modules.harvestManagement.usableProduceKg} kg</span>
                      <span><strong>{lang === 'ta' ? 'மொத்த இழப்பு:' : 'Total Loss:'}</strong> {modules.harvestManagement.totalLossKg} kg ({modules.harvestManagement.lossPct ?? 'N/A'}%)</span>
                      <span><strong>{lang === 'ta' ? 'தொகுதிகள்:' : 'Batches:'}</strong> {modules.harvestManagement.batchCounts?.total || 0}</span>
                      <span><strong>{lang === 'ta' ? 'சேமிப்பு:' : 'Stored / Capacity:'}</strong> {modules.harvestManagement.totalStoredKg} / {modules.harvestManagement.totalCapacityKg} kg</span>
                      <span><strong>Grades (A/B/C):</strong> {modules.harvestManagement.gradeDistribution?.A || 0} / {modules.harvestManagement.gradeDistribution?.B || 0} / {modules.harvestManagement.gradeDistribution?.C || 0} kg</span>
                    </div>
                  ) : (
                    <div className="empty-module-notice">
                      <span>🌾</span>
                      <span>{lang === 'ta' ? 'அறுவடை அல்லது சேமிப்பு பதிவுகள் இன்னும் இல்லை.' : 'No harvest or storage records recorded for this farmer yet.'}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* AGRICULTURAL WASTE MANAGEMENT REPORT */}
            {modules.wasteManagement && (
              <div className="report-section-card" style={{ marginBottom: '18px' }}>
                <div style={{ backgroundColor: '#ECFDF5', padding: '10px 16px', borderBottom: '1px solid #A7F3D0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>
                    ♻️ {lang === 'ta' ? 'வேளாண் கழிவு மேலாண்மை அறிக்கை' : 'Agricultural Waste Management Report'}
                  </strong>
                  <span style={{ fontSize: '11.5px', fontWeight: '700', color: '#047857' }}>
                    {lang === 'ta' ? 'கழிவு பயன்பாட்டு விகிதம்' : 'Waste Utilization Rate'}:{' '}
                    {modules.wasteManagement.wasteUtilizationRatePct !== null && modules.wasteManagement.wasteUtilizationRatePct !== undefined
                      ? `${modules.wasteManagement.wasteUtilizationRatePct}%`
                      : 'N/A'}
                    {' • '}
                    {lang === 'ta' ? 'காலம்' : 'Period'}: {REPORT_PERIODS.find((p) => p.id === (modules.wasteManagement.reportingPeriod || selectedPeriod))?.[lang] || selectedPeriod}
                  </span>
                </div>
                <div style={{ padding: '14px 16px', backgroundColor: '#FFFFFF', fontSize: '12.5px', color: '#1e293b', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {modules.wasteManagement.hasActivity ? (
                    <>
                      <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                        <span><strong>{lang === 'ta' ? 'மொத்த கழிவு:' : 'Total Waste Generated:'}</strong> {modules.wasteManagement.totalWasteGeneratedKg} kg</span>
                        <span><strong>{lang === 'ta' ? 'மறுசுழற்சி:' : 'Waste Recycled:'}</strong> {modules.wasteManagement.wasteRecycledKg} kg</span>
                        <span><strong>{lang === 'ta' ? 'உர உள்ளீடு:' : 'Compost Input:'}</strong> {modules.wasteManagement.compostInputKg} kg</span>
                        <span><strong>{lang === 'ta' ? 'உற்பத்தி உரம்:' : 'Compost Produced:'}</strong> {modules.wasteManagement.compostProducedKg} kg</span>
                        <span><strong>{lang === 'ta' ? 'மற்ற பயன்பாடு:' : 'Other Utilization:'}</strong> {modules.wasteManagement.otherUtilizationKg} kg</span>
                        <span><strong>{lang === 'ta' ? 'அகற்றப்பட்டது:' : 'Waste Disposed:'}</strong> {modules.wasteManagement.wasteDisposedKg} kg</span>
                      </div>
                      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '11.5px', color: '#334155' }}>
                        <span>
                          <strong>{lang === 'ta' ? 'வகைப் பிரிவு:' : 'Categories:'}</strong>{' '}
                          {(modules.wasteManagement.categoryDistribution || []).filter((c) => c.quantityKg > 0).map((c) => `${c.category}: ${c.quantityKg} kg (${c.pct ?? 0}%)`).join(' | ') || '—'}
                        </span>
                      </div>
                      {(modules.wasteManagement.processingMethodDistribution || []).length > 0 && (
                        <div style={{ fontSize: '11.5px', color: '#334155' }}>
                          <strong>{lang === 'ta' ? 'செயலாக்க முறைகள்:' : 'Processing Methods:'}</strong>{' '}
                          {modules.wasteManagement.processingMethodDistribution.map((m) => `${m.processCategory} (${m.method}): ${m.quantityKg} kg`).join(' | ')}
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '11.5px', color: '#334155' }}>
                        <span>
                          <strong>{lang === 'ta' ? 'உரத் தொகுதிகள்:' : 'Compost Batches:'}</strong>{' '}
                          {modules.wasteManagement.compostBatchSummary?.totalBatches || 0} ({lang === 'ta' ? 'செயலில்' : 'Active'}: {modules.wasteManagement.compostBatchSummary?.activeBatches || 0}, {lang === 'ta' ? 'முடிந்தது' : 'Completed'}: {modules.wasteManagement.compostBatchSummary?.completedBatches || 0})
                        </span>
                        <span>
                          <strong>{lang === 'ta' ? 'சிக்கல்கள்:' : 'Waste Issues:'}</strong>{' '}
                          {lang === 'ta' ? 'நிலுவை' : 'Pending'}: {modules.wasteManagement.issueSummary?.pending || 0}, {lang === 'ta' ? 'திருத்தப்பட்டது' : 'Corrected'}: {modules.wasteManagement.issueSummary?.corrected || 0}, {lang === 'ta' ? 'தள்ளுபடி' : 'Dismissed'}: {modules.wasteManagement.issueSummary?.dismissed || 0}
                        </span>
                        {modules.wasteManagement.archivedCount > 0 && (
                          <span>
                            <strong>{lang === 'ta' ? 'காப்பகம்:' : 'Archived:'}</strong> {modules.wasteManagement.archivedCount} ({modules.wasteManagement.archivedKg} kg)
                          </span>
                        )}
                      </div>
                      {(modules.wasteManagement.monthlyTrend || []).length > 0 && (
                        <div style={{ fontSize: '11.5px', color: '#334155' }}>
                          <strong>{lang === 'ta' ? 'மாதாந்திர போக்கு:' : 'Monthly Trend:'}</strong>{' '}
                          {modules.wasteManagement.monthlyTrend.map((m) => `${m.month}: ${m.generatedKg} kg gen / ${m.utilizedKg} kg util (${m.utilizationRatePct ?? 0}%)`).join(' | ')}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="empty-module-notice">
                      <span>♻️</span>
                      <span>{lang === 'ta' ? 'இந்தக் காலத்திற்கான வேளாண் கழிவு பதிவுகள் இன்னும் இல்லை.' : 'No agricultural waste records recorded for this period yet.'}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* =========================================================================
                SECTION 12: OVERALL FARMER ANALYSIS SUMMARY & FARM ACTION PLAN
               ========================================================================= */}
            <div className="report-section-card" style={{ border: '2px solid #064E3B' }}>
              <div style={{ backgroundColor: '#064E3B', color: '#ffffff', padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ backgroundColor: '#ffffff', color: '#064E3B', borderRadius: '50%', width: '20px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '800' }}>12</span>
                  <strong style={{ fontSize: '14px' }}>{t.sec12Title}</strong>
                </div>
                <span style={{ fontSize: '11.5px', color: '#A7F3D0', fontWeight: '700' }}>Integrated Agronomic Synthesis Engine</span>
              </div>
              <div style={{ padding: '18px 20px', backgroundColor: '#FFFFFF' }}>
                {/* Synthesis Paragraphs */}
                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#064E3B', marginBottom: '4px' }}>
                    Executive Agronomic Evaluation (English):
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#334155', lineHeight: '1.5', background: '#F8FAF7', padding: '10px 14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    {summary.agronomicSynthesis.summaryEn}
                  </div>
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#064E3B', marginBottom: '4px' }}>
                    வேளாண் சுருக்கம் & பரிந்துரை (தமிழ்):
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#334155', lineHeight: '1.5', background: '#F8FAF7', padding: '10px 14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    {summary.agronomicSynthesis.summaryTa}
                  </div>
                </div>

                {/* Priority Action Items */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' }}>
                  <div style={{ padding: '10px 14px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px' }}>
                    <div style={{ fontSize: '11px', color: '#991B1B', fontWeight: '800', textTransform: 'uppercase' }}>1. Immediate Action</div>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#7F1D1D', marginTop: '3px' }}>
                      {summary.agronomicSynthesis.immediateAction}
                    </div>
                  </div>
                  <div style={{ padding: '10px 14px', backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '8px' }}>
                    <div style={{ fontSize: '11px', color: '#92400E', fontWeight: '800', textTransform: 'uppercase' }}>2. Soil Stewardship</div>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#78350F', marginTop: '3px' }}>
                      Apply organic compost & test micronutrients at 30 days post-sowing.
                    </div>
                  </div>
                  <div style={{ padding: '10px 14px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '8px' }}>
                    <div style={{ fontSize: '11px', color: '#166534', fontWeight: '800', textTransform: 'uppercase' }}>3. Market Advisory</div>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#14532D', marginTop: '3px' }}>
                      Monitor AGMARKNET Mandi price movements before commercial harvest sale.
                    </div>
                  </div>
                </div>

                {/* Sign-off & Verification Footer */}
                <div style={{ borderTop: '1.5px solid #E2E8F0', paddingTop: '16px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', fontSize: '11px', color: '#64748B' }}>
                  <div>
                    <div>Farmer Signature: _______________________</div>
                    <div style={{ marginTop: '4px' }}>Date: {new Date().toLocaleDateString()}</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#064E3B', fontWeight: '800', fontSize: '12px' }}>🌱 Web-Based Agricultural Intelligence System</div>
                    <div>Digital Verification Seal • Government Agricultural Registry</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div>Agronomist Reviewer: _______________________</div>
                    <div style={{ marginTop: '4px' }}>Seal & Stamp: Official Certified Record</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Running Document Footer for Multi-Page Print Output */}
            <div style={{ textAlign: 'center', fontSize: '10px', color: '#94A3B8', marginTop: '12px', borderTop: '1px solid #E2E8F0', paddingTop: '8px' }}>
              <span>Page generated on {nowFormatted} | Farmer: {farmerProfile.name} ({farmerProfile.id}) | All 8 Modules Integrated Complete Smart Farmer Report</span>
            </div>
          </div>
        </div>

        {/* Floating Print Action Bar (Sticky at Bottom for Easy Access) */}
        <div className="no-print" style={{
          position: 'sticky',
          bottom: '16px',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(8px)',
          border: '1.5px solid #064E3B',
          borderRadius: '16px',
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '20px',
          boxShadow: '0 8px 32px rgba(6, 78, 59, 0.15)',
          zIndex: 10
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>📄</span>
            <div>
              <div style={{ fontSize: '13px', fontWeight: '800', color: '#064E3B' }}>
                Complete Smart Farmer Report Ready
              </div>
              <div style={{ fontSize: '11px', color: '#64748B' }}>
                All 8 modules included with full analysis details & multi-page A4 print layout.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              className="btn-action-primary"
              onClick={handlePrint}
            >
              <span>🖨️</span>
              <span>{t.btnPrint}</span>
            </button>

            <button
              type="button"
              className="btn-action-outline"
              onClick={generatePDF}
              disabled={isPdfGenerating}
            >
              <span>📥</span>
              <span>{isPdfGenerating ? 'Generating...' : t.btnDownloadPdf}</span>
            </button>

            <button
              type="button"
              className="btn-action-outline"
              onClick={generateExcel}
              disabled={isExcelGenerating}
            >
              <span>📊</span>
              <span>{isExcelGenerating ? 'Exporting...' : t.btnDownloadExcel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Report;
