import { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';

const FertilizerRecommendation = ({
  lang: propLang,
  fertInputs: propInputs,
  setFertInputs: propSetInputs,
  fertResult: propResult,
  setFertResult: propSetResult,
  fertLoading: propLoading,
  setFertLoading: propSetLoading,
  cropResult,
  onNavigateTab,
  embeddedMode = false,
  onUserManualEdit
}) => {
  // Local state fallbacks for standalone usage (AdminDashboard or direct)
  const [localLang, setLocalLang] = useState(() => localStorage.getItem('language') || 'en');
  const [localInputs, setLocalInputs] = useState({
    cropName: '',
    soilType: 'loamy',
    nitrogen: '',
    phosphorus: '',
    potassium: '',
    farmArea: '',
    areaUnit: 'acre',
    season: '',
    cropStage: '',
    irrigation: ''
  });
  const [localResult, setLocalResult] = useState(null);
  const [localLoading, setLocalLoading] = useState(false);
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [isCropDropdownOpen, setIsCropDropdownOpen] = useState(false);
  const [cropSearchQuery, setCropSearchQuery] = useState('');
  const dropdownRef = useRef(null);

  const lang = propLang || localLang;
  const fertInputs = propInputs !== undefined ? propInputs : localInputs;
  const setFertInputs = propSetInputs || setLocalInputs;
  const fertResult = propResult !== undefined ? propResult : localResult;
  const setFertResult = propSetResult || setLocalResult;
  const fertLoading = propLoading !== undefined ? propLoading : localLoading;
  const setFertLoading = propSetLoading || setLocalLoading;

  // Listen to global language changes if prop is not passed
  useEffect(() => {
    const handleStorage = () => {
      const stored = localStorage.getItem('language');
      if (stored && stored !== localLang) setLocalLang(stored);
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [localLang]);

  // Close crop dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsCropDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Helper: Clear transferred sessionStorage keys so stale values never overwrite newer farmer selections
  const clearTransferredSessionStorage = () => {
    try {
      sessionStorage.removeItem('selectedCropForFertilizer');
      sessionStorage.removeItem('selectedSoilForFertilizer');
      sessionStorage.removeItem('fertilizerHandoffPending');
    } catch { /* sessionStorage unavailable */ }
  };

  const setFertInputsRef = useRef(setFertInputs);
  useEffect(() => {
    setFertInputsRef.current = setFertInputs;
  }, [setFertInputs]);

  // Safe sessionStorage handoff & page-refresh restoration
  useEffect(() => {
    try {
      const pending = sessionStorage.getItem('fertilizerHandoffPending');
      const storedCrop = sessionStorage.getItem('selectedCropForFertilizer');
      const storedSoil = sessionStorage.getItem('selectedSoilForFertilizer');

      if (pending === 'true' && (storedCrop || storedSoil)) {
        setFertInputsRef.current(prev => ({
          ...prev,
          ...(storedCrop ? { cropName: storedCrop } : {}),
          ...(storedSoil ? { soilType: storedSoil } : {})
        }));
        sessionStorage.removeItem('fertilizerHandoffPending');
      } else if (storedCrop || storedSoil) {
        // Preserve transferred selection across browser refresh on /fertilizer-recommendation
        setFertInputsRef.current(prev => {
          if (prev.cropName) return prev;
          return {
            ...prev,
            ...(storedCrop ? { cropName: storedCrop } : {}),
            ...(storedSoil ? { soilType: storedSoil } : {})
          };
        });
      }
    } catch { /* sessionStorage unavailable */ }
  }, []);

  // Sync auto-linked crop if provided and no manual or transferred crop is set
  useEffect(() => {
    let hasStoredCrop = false;
    try {
      hasStoredCrop = Boolean(sessionStorage.getItem('selectedCropForFertilizer'));
    } catch { /* sessionStorage unavailable */ }
    if (!hasStoredCrop && cropResult && (cropResult.rankedCrops?.[0]?.fertilizerCropKey || cropResult.recommendedCropEn || cropResult.cropNameEn || cropResult.recommendedCrop)) {
      const autoCrop = cropResult.rankedCrops?.[0]?.fertilizerCropKey || cropResult.recommendedCropEn || cropResult.cropNameEn || cropResult.recommendedCrop;
      setFertInputsRef.current(prev => (prev.cropName ? prev : { ...prev, cropName: autoCrop }));
    }
  }, [cropResult]);

  // Verified agricultural crop catalog
  const supportedCrops = [
    { en: 'Rice / Paddy', ta: 'நெல்', key: 'Rice', category: 'Cereals' },
    { en: 'Wheat', ta: 'கோதுமை', key: 'Wheat', category: 'Cereals' },
    { en: 'Maize / Corn', ta: 'மக்காச்சோளம்', key: 'Maize', category: 'Cereals' },
    { en: 'Sorghum / Jowar', ta: 'சோளம்', key: 'Sorghum', category: 'Millets' },
    { en: 'Pearl Millet / Bajra', ta: 'கம்பு', key: 'Pearl Millet', category: 'Millets' },
    { en: 'Finger Millet / Ragi', ta: 'கேழ்வரகு', key: 'Finger Millet', category: 'Millets' },
    { en: 'Sugarcane', ta: 'கரும்பு', key: 'Sugarcane', category: 'Cash Crops' },
    { en: 'Cotton', ta: 'பருத்தி', key: 'Cotton', category: 'Cash Crops' },
    { en: 'Groundnut / Peanut', ta: 'நிலக்கடலை', key: 'Groundnut', category: 'Oilseeds' },
    { en: 'Soybean', ta: 'சோயாபீன்', key: 'Soybean', category: 'Oilseeds' },
    { en: 'Sunflower', ta: 'சூரியகாந்தி', key: 'Sunflower', category: 'Oilseeds' },
    { en: 'Black Gram / Urad', ta: 'உளுந்து', key: 'Black Gram', category: 'Pulses' },
    { en: 'Green Gram / Moong', ta: 'பாசிப்பயறு', key: 'Green Gram', category: 'Pulses' },
    { en: 'Tomato', ta: 'தக்காளி', key: 'Tomato', category: 'Vegetables' },
    { en: 'Onion', ta: 'வெங்காயம்', key: 'Onion', category: 'Vegetables' },
    { en: 'Chilli', ta: 'மிளகாய்', key: 'Chilli', category: 'Vegetables' },
    { en: 'Brinjal / Eggplant', ta: 'கத்தரிக்காய்', key: 'Brinjal', category: 'Vegetables' },
    { en: 'Potato', ta: 'உருளைக்கிழங்கு', key: 'Potato', category: 'Vegetables' },
    { en: 'Cabbage', ta: 'முட்டைக்கோஸ்', key: 'Cabbage', category: 'Vegetables' },
    { en: 'Carrot', ta: 'கேரட்', key: 'Carrot', category: 'Vegetables' },
    { en: 'Banana', ta: 'வாழை', key: 'Banana', category: 'Fruits' },
    { en: 'Coconut', ta: 'தென்னை', key: 'Coconut', category: 'Plantation' },
    { en: 'Mango', ta: 'மாமரம்', key: 'Mango', category: 'Fruits' },
    { en: 'Turmeric', ta: 'மஞ்சள்', key: 'Turmeric', category: 'Spices' },
    { en: 'Ginger', ta: 'இஞ்சி', key: 'Ginger', category: 'Spices' }
  ];

  // 8 Strict Interactive Text-Only Soil Types (Matching reference image)
  const soilOptions = [
    {
      id: 'loamy',
      nameEn: 'Loamy Soil',
      nameTa: 'வண்டல் மண்',
      bg: '#e8f5e9',
      border: '#c8e6c9',
      text: '#1b5e20',
      activeBorder: '#16a34a'
    },
    {
      id: 'sandy',
      nameEn: 'Sandy Soil',
      nameTa: 'மணல் மண்',
      bg: '#fff3e0',
      border: '#ffe0b2',
      text: '#e65100',
      activeBorder: '#ea580c'
    },
    {
      id: 'clay',
      nameEn: 'Clay Soil',
      nameTa: 'களிமண்',
      bg: '#ffebee',
      border: '#ffcdd2',
      text: '#c62828',
      activeBorder: '#dc2626'
    },
    {
      id: 'silty',
      nameEn: 'Silty Soil',
      nameTa: 'வண்டல் நிலம்',
      bg: '#e3f2fd',
      border: '#bbdefb',
      text: '#1565c0',
      activeBorder: '#2563eb'
    },
    {
      id: 'red',
      nameEn: 'Red Soil',
      nameTa: 'செம்மண்',
      bg: '#fce4ec',
      border: '#f8bbd0',
      text: '#ad1457',
      activeBorder: '#db2777'
    },
    {
      id: 'black',
      nameEn: 'Black Soil',
      nameTa: 'கரிசல் மண்',
      bg: '#e0f2f1',
      border: '#b2dfdb',
      text: '#004d40',
      activeBorder: '#0d9488'
    },
    {
      id: 'laterite',
      nameEn: 'Laterite Soil',
      nameTa: 'சரளை மண்',
      bg: '#f3e5f5',
      border: '#e1bee7',
      text: '#6a1b9a',
      activeBorder: '#9333ea'
    },
    {
      id: 'alluvial',
      nameEn: 'Alluvial Soil',
      nameTa: 'ஆற்றுப் படுகை வண்டல்',
      bg: '#e0f7fa',
      border: '#b2ebf2',
      text: '#006064',
      activeBorder: '#0891b2'
    }
  ];

  const t = {
    en: {
      moduleTitle: "Fertilizer Recommendation",
      bannerSubtitle: "Get crop-specific fertilizer guidance for healthier soil and better yields.",
      bannerSlogan1: "Healthy Soil",
      bannerSlogan2: "Healthy Crops",
      bannerSlogan3: "Better Tomorrow",
      featCropSpecific: "Crop-Specific Guidance",
      featSoilHealth: "Soil Health Improvement",
      featProductivity: "Higher Productivity",
      featSustainable: "Sustainable Farming",
      needHelp: "Need Help?",
      badgeHealthierSoil: "Healthier Soil",
      badgeHealthierCrops: "Healthier Crops",
      badgeBetterTomorrow: "Better Tomorrow",
      npkNitrogen: "Nitrogen",
      npkPhosphorus: "Phosphorus",
      npkPotassium: "Potassium",
      step1Title: "1. Select Crop",
      step1Sub: "Choose the crop you want a fertilizer recommendation for.",
      searchPlaceholder: "Search or select crop name...",
      step2Title: "2. Select Soil Type",
      step2Sub: "Choose the soil type of your field.",
      btnGenerate: "Generate Recommendation",
      btnCalculating: "Retrieving Verified Agricultural Guidance...",
      resultsTitle: "Fertilizer Recommendation Results",
      resultsSub: "Based on the selected crop and soil type, here is the recommended fertilizer guidance.",
      lblCrop: "Crop:",
      lblSoil: "Soil Type:",
      lblGeneratedOn: "Generated On:",
      tabFertilizerProduct: "Fertilizer Product",
      tabCalculatedQty: "Calculated Quantity",
      tabApplicationStage: "Application Stage",
      tabStage: "Stage",
      tabTiming: "Application Timing",
      tabDetails: "Details",
      cardRecommendedFert: "Recommended Fertilizer",
      cardRecommendedFertSub: "Fertilizer products and quantities based on crop and soil condition.",
      cardSchedule: "Application Schedule",
      cardScheduleSub: "How and when to apply for best results.",
      cardWhy: "Why This Recommendation?",
      cardWhySub: "Based on the analysis of selected crop and soil type.",
      cardSource: "Recommendation Source",
      cardSourceSub: "Details of the agricultural reference used.",
      cardFarmerGuidance: "Farmer Guidance",
      cardFarmerGuidanceSub: "Important tips for better results.",
      lblSourceName: "Source Name",
      lblRegion: "Applicable Region",
      lblConditions: "Crop Conditions",
      lblLastVerified: "Last Verified",
      bottomDisclaimer: "The above values are based on verified agricultural references for the selected crop and soil type. Actual recommendations may vary based on crop variety, season, soil-test results, and local conditions.",
      optionalToggle: "Optional Farm Details (Cultivated Area, Season, Crop Stage, Irrigation, Soil Test)",
      optionalArea: "Cultivated Area",
      optionalSeason: "Season",
      optionalStage: "Crop Stage",
      optionalIrrigation: "Irrigation Method",
      optSoilTestTitle: "Optional: Soil Health Card Readings (kg/ha)",
      unsupportedTitle: "No Verified Recommendation Available",
      unsupportedMsg: "No verified fertilizer recommendation is currently available for this crop and soil combination. Please select a supported agricultural crop from the catalog.",
      errSelectCropSoil: "Please select both a crop name and a soil type."
    },
    ta: {
      moduleTitle: "உரப் பரிந்துரை",
      bannerSubtitle: "ஆரோக்கியமான மண் மற்றும் சிறந்த மகசூலுக்கு பயிர் வாரியான உர வழிகாட்டுதலைப் பெறுங்கள்.",
      bannerSlogan1: "ஆரோக்கியமான மண்",
      bannerSlogan2: "செழிப்பான பயிர்கள்",
      bannerSlogan3: "சிறந்த எதிர்காலம்",
      featCropSpecific: "பயிர் வாரியான வழிகாட்டுதல்",
      featSoilHealth: "மண் வள மேம்பாடு",
      featProductivity: "அதிக மகசூல்",
      featSustainable: "நிலையான விவசாயம்",
      needHelp: "உதவி தேவையா?",
      badgeHealthierSoil: "ஆரோக்கியமான மண்",
      badgeHealthierCrops: "செழிப்பான பயிர்கள்",
      badgeBetterTomorrow: "சிறந்த எதிர்காலம்",
      npkNitrogen: "நைட்ரஜன்",
      npkPhosphorus: "பாஸ்பரஸ்",
      npkPotassium: "பொட்டாசியம்",
      step1Title: "1. பயிரைத் தேர்ந்தெடுக்கவும்",
      step1Sub: "உரப் பரிந்துரை பெற விரும்பும் பயிரைத் தேர்ந்தெடுக்கவும்.",
      searchPlaceholder: "பயிர் பெயரைத் தேடவும் அல்லது தேர்ந்தெடுக்கவும்...",
      step2Title: "2. மண் வகையைத் தேர்ந்தெடுக்கவும்",
      step2Sub: "உங்கள் வயலின் மண் வகையைத் தேர்ந்தெடுக்கவும்.",
      btnGenerate: "உரப் பரிந்துரையைப் பெறுக",
      btnCalculating: "சரிபார்க்கப்பட்ட வேளாண் தரவுகள் திரட்டப்படுகின்றன...",
      resultsTitle: "உரப் பரிந்துரை முடிவுகள்",
      resultsSub: "தேர்ந்தெடுக்கப்பட்ட பயிர் மற்றும் மண் வகையின் அடிப்படையில் பரிந்துரைக்கப்பட்ட உர வழிகாட்டுதல்.",
      lblCrop: "பயிர்:",
      lblSoil: "மண் வகை:",
      lblGeneratedOn: "உருவாக்கப்பட்ட தேதி:",
      tabFertilizerProduct: "உரத்தின் பெயர்",
      tabCalculatedQty: "கணக்கிடப்பட்ட அளவு",
      tabApplicationStage: "பயன்பாட்டு வளர்ச்சி நிலை",
      tabStage: "நிலை",
      tabTiming: "பயன்படுத்தும் காலம்",
      tabDetails: "விவரங்கள்",
      cardRecommendedFert: "பரிந்துரைக்கப்படும் உரம்",
      cardRecommendedFertSub: "பயிர் மற்றும் மண் நிலைக்கு ஏற்ப உரப் பொருட்கள் மற்றும் அளவுகள்.",
      cardSchedule: "உரமிடும் கால அட்டவணை",
      cardScheduleSub: "சிறந்த பலன்களைப் பெற எப்போது மற்றும் எவ்வாறு இட வேண்டும்.",
      cardWhy: "இந்தப் பரிந்துரைக்கான காரணம்?",
      cardWhySub: "பயிர் மற்றும் மண் வகையின் அறிவியல் பகுப்பாய்வு அடிப்படையில்.",
      cardSource: "பரிந்துரை ஆதாரம்",
      cardSourceSub: "பயன்படுத்தப்பட்ட அதிகாரப்பூர்வ வேளாண் குறிப்பு விவரங்கள்.",
      cardFarmerGuidance: "விவசாயிகளுக்கான வழிகாட்டுதல்",
      cardFarmerGuidanceSub: "சிறந்த மகசூலுக்கான முக்கிய குறிப்புகள்.",
      lblSourceName: "ஆதார நிறுவனம்",
      lblRegion: "பொருந்தும் மண்டலம்",
      lblConditions: "பயிர் சூழல்",
      lblLastVerified: "சரிபார்க்கப்பட்ட ஆண்டு",
      bottomDisclaimer: "மேலே உள்ள அளவுகள் தேர்ந்தெடுக்கப்பட்ட பயிர் மற்றும் மண் வகையின் சரிபார்க்கப்பட்ட வேளாண் குறிப்புகளை அடிப்படையாகக் கொண்டவை. பயிர் ரகம், பருவம், மண் பரிசோதனை முடிவுகள் மற்றும் உள்ளூர் சூழலுக்கு ஏற்ப உண்மையான பரிந்துரைகள் மாறுபடலாம்.",
      optionalToggle: "கூடுதல் பண்ணை விவரங்கள் (பரப்பளவு, பருவம், வளர்ச்சி நிலை, பாசனம், மண் பரிசோதனை)",
      optionalArea: "சாகுபடி பரப்பு",
      optionalSeason: "பருவம்",
      optionalStage: "பயிர் வளர்ச்சி நிலை",
      optionalIrrigation: "நீர்ப்பாசன முறை",
      optSoilTestTitle: "மண் பரிசோதனை அட்டை அளவுகள் (கிலோ/ஹெக்டேர்)",
      unsupportedTitle: "சரிபார்க்கப்பட்ட பரிந்துரை இல்லை",
      unsupportedMsg: "இந்த பயிர் மற்றும் மண் வகைக்கு சரிபார்க்கப்பட்ட உரப் பரிந்துரை தற்போது கிடைக்கவில்லை. அட்டவணையில் உள்ள பயிர்களில் ஒன்றைத் தேர்ந்தெடுக்கவும்.",
      errSelectCropSoil: "தயவுசெய்து பயிர் பெயர் மற்றும் மண் வகை இரண்டையும் தேர்ந்தெடுக்கவும்."
    }
  };

  const text = t[lang] || t.en;

  // Filter crops based on search query
  const filteredCrops = supportedCrops.filter(c => {
    const q = cropSearchQuery.toLowerCase().trim();
    if (!q) return true;
    return c.en.toLowerCase().includes(q) || c.ta.includes(q) || c.key.toLowerCase().includes(q);
  });

  const handleSelectCrop = (cropKey) => {
    clearTransferredSessionStorage();
    if (typeof onUserManualEdit === 'function') onUserManualEdit();
    setFertInputs(prev => ({ ...prev, cropName: cropKey }));
    setCropSearchQuery('');
    setIsCropDropdownOpen(false);
  };

  const handleSelectSoil = (soilId) => {
    clearTransferredSessionStorage();
    if (typeof onUserManualEdit === 'function') onUserManualEdit();
    setFertInputs(prev => ({ ...prev, soilType: soilId }));
  };

  // Submit recommendation request
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!fertInputs.cropName?.trim() || !fertInputs.soilType) {
      setFertResult({ error: text.errSelectCropSoil });
      return;
    }

    // Validate optional numeric inputs (non-negative)
    const numFields = [
      { key: 'nitrogen', label: 'Nitrogen (N)' },
      { key: 'phosphorus', label: 'Phosphorus (P)' },
      { key: 'potassium', label: 'Potassium (K)' },
      { key: 'farmArea', label: text.optionalArea || 'Cultivated Area' }
    ];
    for (const f of numFields) {
      const raw = fertInputs[f.key];
      if (raw !== undefined && raw !== '' && (isNaN(Number(raw)) || Number(raw) < 0)) {
        setFertResult({
          error: lang === 'ta'
            ? `${f.label} மதிப்பு 0 அல்லது அதற்கு மேல் இருக்க வேண்டும்.`
            : `${f.label} must be a valid non-negative number.`
        });
        return;
      }
    }

    setFertLoading(true);
    setFertResult(null);

    const payload = {
      cropName: fertInputs.cropName.trim(),
      soilType: fertInputs.soilType,
      language: lang
    };

    // Attach optional farm details if provided
    if (fertInputs.nitrogen !== '' && !isNaN(fertInputs.nitrogen)) payload.nitrogen = Number(fertInputs.nitrogen);
    if (fertInputs.phosphorus !== '' && !isNaN(fertInputs.phosphorus)) payload.phosphorus = Number(fertInputs.phosphorus);
    if (fertInputs.potassium !== '' && !isNaN(fertInputs.potassium)) payload.potassium = Number(fertInputs.potassium);
    if (fertInputs.farmArea) payload.farmArea = fertInputs.farmArea;
    if (fertInputs.season) payload.season = fertInputs.season;
    if (fertInputs.cropStage) payload.cropStage = fertInputs.cropStage;
    if (fertInputs.irrigation) payload.irrigation = fertInputs.irrigation;

    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const response = await apiFetch(`${API_BASE_URL}/api/fertilizer/recommend`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setFertResult(data.data);
      } else if (data.isUnsupported) {
        setFertResult({
          isUnsupported: true,
          message: data.message || text.unsupportedMsg,
          cropName: fertInputs.cropName,
          soilType: fertInputs.soilType
        });
      } else {
        setFertResult({ error: data.message || 'Error generating recommendation.' });
      }
    } catch {
      setFertResult({ error: 'Failed to connect to backend server. Please verify backend service on port 5000.' });
    } finally {
      setFertLoading(false);
    }
  };

  // Find active soil object
  const activeSoil = soilOptions.find(s => s.id === (fertInputs.soilType || 'loamy')) || soilOptions[0];

  return (
    <div style={{
      maxWidth: embeddedMode ? '100%' : '1280px',
      width: '100%',
      margin: '0 auto',
      display: 'flex',
      flexDirection: 'column',
      gap: '22px',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    }}>
      
      {/* ========================================================================= */}
      {/* A. AGRICULTURAL BANNER (MATCHING REFERENCE IMAGE)                          */}
      <style>{`
        .fert-hero-banner {
          position: relative;
          border-radius: 24px;
          overflow: hidden;
          min-height: 180px;
          display: flex;
          align-items: center;
          justifyContent: space-between;
          padding: 24px 32px;
          box-shadow: 0 8px 30px rgba(16, 185, 129, 0.12);
          border: 1.5px solid #86efac;
          background: #f0fdf4 url(/fertilizer_hero_bg.jpg) center center / cover no-repeat;
          gap: 20px;
        }
        .fert-hero-left {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          gap: 20px;
          max-width: 680px;
        }
        .fert-feature-pill {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px 6px 8px;
          border-radius: 30px;
          background-color: rgba(255, 255, 255, 0.94);
          border: 1px solid rgba(22, 163, 74, 0.22);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          white-space: nowrap;
        }
        .fert-hero-npk-group {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .fert-npk-badge {
          display: flex;
          flex-direction: column;
          align-items: center;
          justifyContent: center;
          width: 52px;
          height: 52px;
          border-radius: 14px;
          border: 2px solid rgba(255, 255, 255, 0.95);
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          transition: transform 0.2s ease;
        }
        .fert-hero-right-col {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 10px;
        }
        .fert-benefit-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 5px 14px 5px 6px;
          border-radius: 30px;
          background-color: rgba(255, 255, 255, 0.92);
          border: 1px solid rgba(22, 163, 74, 0.25);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          white-space: nowrap;
        }
        @media (max-width: 1200px) {
          .fert-hero-banner {
            flex-wrap: wrap;
            padding: 20px 24px;
          }
          .fert-hero-npk-group {
            display: none;
          }
        }
        @media (max-width: 900px) {
          .fert-hero-banner {
            flex-direction: column;
            align-items: stretch;
            gap: 18px;
            padding: 18px 20px;
          }
          .fert-hero-left {
            max-width: 100%;
          }
          .fert-hero-right-col {
            align-items: flex-start;
            flex-direction: row;
            flex-wrap: wrap;
            gap: 8px;
          }
        }
        @media (max-width: 640px) {
          .fert-hero-left {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
          }
        }
      `}</style>

      <div className="fert-hero-banner">
        {/* Soft Left High-Readability Gradient Overlay */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(90deg, rgba(255, 255, 255, 0.97) 0%, rgba(255, 255, 255, 0.93) 42%, rgba(255, 255, 255, 0.55) 60%, rgba(255, 255, 255, 0.1) 80%, rgba(255, 255, 255, 0) 100%)',
          pointerEvents: 'none',
          zIndex: 1
        }} />

        {/* Top-Left Decorative Natural Green Leaves SVG */}
        <div style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', zIndex: 2, opacity: 0.85 }}>
          <svg width="120" height="90" viewBox="0 0 120 90" fill="none">
            <path d="M0,0 Q35,15 65,5 Q90,-2 110,8" stroke="#15803d" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M15,5 Q30,-5 42,4 Q28,14 15,5 Z" fill="#22c55e" opacity="0.9" />
            <path d="M35,9 Q55,2 62,15 Q46,20 35,9 Z" fill="#16a34a" opacity="0.95" />
            <path d="M60,6 Q80,2 86,16 Q72,21 60,6 Z" fill="#4ade80" opacity="0.85" />
            <path d="M85,7 Q104,8 108,22 Q94,24 85,7 Z" fill="#15803d" opacity="0.9" />
            <path d="M5,12 Q20,25 12,38 Q0,32 5,12 Z" fill="#16a34a" opacity="0.85" />
            <path d="M22,18 Q40,32 30,46 Q16,36 22,18 Z" fill="#22c55e" opacity="0.8" />
          </svg>
        </div>

        {/* Curved Green Ribbon Wave Graphic separating left area and field */}
        <div style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: '42%',
          width: '80px',
          pointerEvents: 'none',
          zIndex: 1,
          opacity: 0.4
        }}>
          <svg viewBox="0 0 80 180" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
            <path d="M0,0 Q40,90 80,180 L80,0 Z" fill="url(#fertGreenWave)" />
            <defs>
              <linearGradient id="fertGreenWave" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4ade80" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#16a34a" stopOpacity="0.1" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Left Section: Fertilizer Sack Icon + Title + 4 Feature Cards */}
        <div className="fert-hero-left">
          {/* Fertilizer Sack Illustration Icon Card */}
          <div style={{
            width: '74px',
            height: '74px',
            minWidth: '74px',
            borderRadius: '20px',
            backgroundColor: '#ffffff',
            border: '1.5px solid #86efac',
            boxShadow: '0 6px 18px rgba(16, 185, 129, 0.16)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '4px',
            flexShrink: 0,
            position: 'relative'
          }}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              {/* Burlap Sack Body */}
              <path d="M12 18 C10 24 9 38 12 40 C15 42 33 42 36 40 C39 38 38 24 36 18 Z" fill="#ca8a04" />
              <path d="M13 19 C11 25 10 37 13 39 C16 41 32 41 35 39 C38 37 37 25 35 19 Z" fill="#eab308" />
              {/* Tied neck folds */}
              <path d="M15 13 C14 16 16 18 24 18 C32 18 34 16 33 13 C32 10 30 11 24 11 C18 11 16 10 15 13 Z" fill="#ca8a04" stroke="#a16207" strokeWidth="1" />
              {/* Tie ribbon */}
              <rect x="18" y="16" width="12" height="3" rx="1.5" fill="#15803d" />
              {/* Green leaf emblem on bag face */}
              <circle cx="24" cy="28" r="8" fill="#15803d" />
              <path d="M22 25 Q24 23 26 25 Q28 28 24 31 Q22 28 22 25 Z" fill="#86efac" />
              <path d="M22 29 Q24 28 26 30" stroke="#15803d" strokeWidth="1" strokeLinecap="round" />
              {/* Soil mound at base */}
              <ellipse cx="24" cy="41" rx="15" ry="3" fill="#3f2e18" opacity="0.4" />
              {/* Fertilizer granules scattered */}
              <circle cx="11" cy="41" r="1.8" fill="#38bdf8" />
              <circle cx="14" cy="42" r="1.5" fill="#ffffff" />
              <circle cx="34" cy="41" r="1.8" fill="#fb923c" />
              <circle cx="37" cy="42" r="1.5" fill="#38bdf8" />
            </svg>
          </div>

          {/* Heading, Subtitle & 4 Feature Pills */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <h1 style={{ margin: 0, lineHeight: '1.2' }}>
              <span style={{ color: '#064e3b', fontSize: '28px', fontWeight: '800', letterSpacing: '-0.3px' }}>
                Fertilizer{' '}
              </span>
              <span style={{ color: '#16a34a', fontSize: '28px', fontWeight: '800', letterSpacing: '-0.3px' }}>
                Recommendation{' '}
              </span>
              <span style={{ color: '#15803d', fontSize: '24px', display: 'inline-flex' }}>🍃</span>
            </h1>

            <p style={{ margin: '4px 0 14px 0', color: '#166534', fontSize: '14.5px', fontWeight: '600', letterSpacing: '-0.1px' }}>
              {text.bannerSubtitle}
            </p>

            {/* Four Feature Indicators */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
              {/* 1. Crop-Specific Guidance */}
              <div className="fert-feature-pill">
                <div style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 4px rgba(22, 163, 74, 0.3)',
                  flexShrink: 0
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2a10 10 0 0 1 10 10c0 5.523-4.477 10-10 10S2 17.523 2 12A10 10 0 0 1 12 2z" opacity="0.2" fill="currentColor"/>
                    <path d="M7 20h10" />
                    <path d="M10 20c0-4 1-7 2-10" />
                    <path d="M9.5 9.5c-2 0-3.5 1.5-3.5 3.5s2 3 4 3" />
                    <path d="M14.5 9.5c2 0 3.5 1.5 3.5 3.5s-2 3-4 3" />
                  </svg>
                </div>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a' }}>
                  {text.featCropSpecific || "Crop-Specific Guidance"}
                </span>
              </div>

              {/* 2. Soil Health Improvement */}
              <div className="fert-feature-pill">
                <div style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  backgroundColor: '#ea580c',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 4px rgba(234, 88, 12, 0.3)',
                  flexShrink: 0
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" opacity="0.2" fill="currentColor" />
                    <path d="M12 7v10" />
                    <path d="M8 12h8" />
                    <circle cx="8" cy="16" r="1" fill="currentColor" />
                    <circle cx="16" cy="16" r="1" fill="currentColor" />
                    <circle cx="12" cy="16" r="1" fill="currentColor" />
                  </svg>
                </div>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a' }}>
                  {text.featSoilHealth || "Soil Health Improvement"}
                </span>
              </div>

              {/* 3. Higher Productivity */}
              <div className="fert-feature-pill">
                <div style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 4px rgba(2, 132, 199, 0.3)',
                  flexShrink: 0
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 3v18h18" />
                    <path d="m19 9-5 5-4-4-3 3" />
                  </svg>
                </div>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a' }}>
                  {text.featProductivity || "Higher Productivity"}
                </span>
              </div>

              {/* 4. Sustainable Farming */}
              <div className="fert-feature-pill">
                <div style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  backgroundColor: '#0d9488',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 4px rgba(13, 148, 136, 0.3)',
                  flexShrink: 0
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                    <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                  </svg>
                </div>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a' }}>
                  {text.featSustainable || "Sustainable Farming"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Center Section: Floating Glowing N-P-K Hexagonal Indicators */}
        <div className="fert-hero-npk-group">
          {/* N - Nitrogen */}
          <div
            className="fert-npk-badge"
            style={{
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.95) 0%, rgba(5, 150, 105, 0.95) 100%)',
              boxShadow: '0 0 16px rgba(16, 185, 129, 0.55)',
              transform: 'translateY(-14px)'
            }}
            title="Nitrogen (N) for vegetative growth and green foliage"
          >
            <span style={{ color: '#ffffff', fontSize: '17px', fontWeight: '900', lineHeight: '1' }}>N</span>
            <span style={{ color: '#dcfce7', fontSize: '8.5px', fontWeight: '700', marginTop: '2px' }}>
              {text.npkNitrogen || "Nitrogen"}
            </span>
          </div>

          {/* P - Phosphorus */}
          <div
            className="fert-npk-badge"
            style={{
              background: 'linear-gradient(135deg, rgba(234, 88, 12, 0.95) 0%, rgba(194, 65, 12, 0.95) 100%)',
              boxShadow: '0 0 16px rgba(234, 88, 12, 0.55)',
              transform: 'translateY(12px)'
            }}
            title="Phosphorus (P) for strong root development and flowering"
          >
            <span style={{ color: '#ffffff', fontSize: '17px', fontWeight: '900', lineHeight: '1' }}>P</span>
            <span style={{ color: '#ffedd5', fontSize: '8.5px', fontWeight: '700', marginTop: '2px' }}>
              {text.npkPhosphorus || "Phosphorus"}
            </span>
          </div>

          {/* K - Potassium */}
          <div
            className="fert-npk-badge"
            style={{
              background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.95) 0%, rgba(3, 105, 161, 0.95) 100%)',
              boxShadow: '0 0 16px rgba(2, 132, 199, 0.55)',
              transform: 'translateY(-8px)'
            }}
            title="Potassium (K) for disease resistance, water regulation, and fruit quality"
          >
            <span style={{ color: '#ffffff', fontSize: '17px', fontWeight: '900', lineHeight: '1' }}>K</span>
            <span style={{ color: '#e0f2fe', fontSize: '8.5px', fontWeight: '700', marginTop: '2px' }}>
              {text.npkPotassium || "Potassium"}
            </span>
          </div>
        </div>

        {/* Right Section: Need Help? button + 3 Benefit Badges */}
        <div className="fert-hero-right-col">
          {/* Top-Right: Need Help? Action Button */}
          <button
            type="button"
            onClick={() => {
              if (typeof onNavigateTab === 'function') {
                onNavigateTab('chatbot');
              } else {
                const el = document.getElementById('chat-trigger-btn');
                if (el) el.click();
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 16px 6px 8px',
              borderRadius: '24px',
              backgroundColor: '#ffffff',
              border: '1.5px solid #86efac',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
              cursor: 'pointer',
              outline: 'none',
              transition: 'all 0.15s ease'
            }}
            title="Get AI assistance with fertilizer planning"
          >
            <div style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: '#16a34a',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '13px',
              fontWeight: '900'
            }}>
              ?
            </div>
            <span style={{ fontSize: '13px', fontWeight: '800', color: '#166534' }}>
              {text.needHelp || "Need Help?"}
            </span>
          </button>

          {/* Three Benefit Badges */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-start' }}>
            {/* Badge 1: Healthier Soil */}
            <div className="fert-benefit-badge">
              <div style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                backgroundColor: '#16a34a',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 4px rgba(22, 163, 74, 0.3)',
                flexShrink: 0
              }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 10v6M9 13l3-3 3 3" />
                  <path d="M5 20h14" />
                </svg>
              </div>
              <span style={{ fontSize: '12px', fontWeight: '800', color: '#15803d' }}>
                {text.badgeHealthierSoil || "Healthier Soil"}
              </span>
            </div>

            {/* Badge 2: Healthier Crops */}
            <div className="fert-benefit-badge">
              <div style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                backgroundColor: '#16a34a',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 4px rgba(22, 163, 74, 0.3)',
                flexShrink: 0
              }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 20h10" />
                  <path d="M10 20c0-4 1-7 2-10" />
                  <path d="M9.5 9.5c-2 0-3.5 1.5-3.5 3.5s2 3 4 3" />
                  <path d="M14.5 9.5c2 0 3.5 1.5 3.5 3.5s-2 3-4 3" />
                </svg>
              </div>
              <span style={{ fontSize: '12px', fontWeight: '800', color: '#15803d' }}>
                {text.badgeHealthierCrops || "Healthier Crops"}
              </span>
            </div>

            {/* Badge 3: Better Tomorrow */}
            <div className="fert-benefit-badge">
              <div style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                backgroundColor: '#16a34a',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 4px rgba(22, 163, 74, 0.3)',
                flexShrink: 0
              }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 3v18h18" />
                  <path d="m19 9-5 5-4-4-3 3" />
                </svg>
              </div>
              <span style={{ fontSize: '12px', fontWeight: '800', color: '#15803d' }}>
                {text.badgeBetterTomorrow || "Better Tomorrow"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* INTERACTIVE WORKFLOW: 1. SELECT CROP & 2. TEXT-ONLY SOIL SELECTOR         */}
      {/* ========================================================================= */}
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '24px',
        padding: '28px 32px',
        boxShadow: '0 4px 24px rgba(0, 0, 0, 0.04)',
        border: '1.5px solid #dcfce7'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '28px',
          alignItems: 'start'
        }}>
          
          {/* --------------------------------------------------------------------- */}
          {/* B. CROP SELECTOR (SEARCHABLE DROPDOWN)                                 */}
          {/* --------------------------------------------------------------------- */}
          <div ref={dropdownRef} style={{ position: 'relative' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <span style={{ fontSize: '20px' }}>🌱</span>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: '#14532d' }}>
                {text.step1Title}
              </h3>
            </div>
            <p style={{ margin: '0 0 14px 0', fontSize: '13px', color: '#4b5563', fontWeight: '500' }}>
              {text.step1Sub}
            </p>

            {/* Searchable input box */}
            <div
              onClick={() => setIsCropDropdownOpen(!isCropDropdownOpen)}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '13px 16px',
                borderRadius: '12px',
                border: isCropDropdownOpen ? '2px solid #16a34a' : '1.5px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: isCropDropdownOpen ? '0 0 0 3px rgba(22, 163, 74, 0.15)' : 'none'
              }}
            >
              <span style={{ fontSize: '16px', color: '#64748b', marginRight: '10px' }}>🔍</span>
              <input
                type="text"
                placeholder={text.searchPlaceholder}
                value={isCropDropdownOpen ? cropSearchQuery : (fertInputs.cropName ? (supportedCrops.find(c => c.key.toLowerCase() === fertInputs.cropName.toLowerCase()) ? (lang === 'ta' ? supportedCrops.find(c => c.key.toLowerCase() === fertInputs.cropName.toLowerCase()).ta : supportedCrops.find(c => c.key.toLowerCase() === fertInputs.cropName.toLowerCase()).en) : fertInputs.cropName) : '')}
                onChange={(e) => {
                  clearTransferredSessionStorage();
                  if (typeof onUserManualEdit === 'function') onUserManualEdit();
                  setCropSearchQuery(e.target.value);
                  setFertInputs(prev => ({ ...prev, cropName: e.target.value }));
                  if (!isCropDropdownOpen) setIsCropDropdownOpen(true);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsCropDropdownOpen(true);
                }}
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  backgroundColor: 'transparent',
                  fontSize: '14.5px',
                  fontWeight: '600',
                  color: '#0f172a'
                }}
              />
              <span style={{
                fontSize: '12px',
                color: '#64748b',
                transform: isCropDropdownOpen ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.2s ease'
              }}>
                ▼
              </span>
            </div>

            {/* Dropdown list */}
            {isCropDropdownOpen && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                marginTop: '6px',
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                border: '1.5px solid #cbd5e1',
                boxShadow: '0 12px 32px rgba(0,0,0,0.12)',
                maxHeight: '260px',
                overflowY: 'auto',
                zIndex: 50,
                padding: '6px'
              }}>
                {filteredCrops.length > 0 ? (
                  filteredCrops.map((c, idx) => {
                    const isSelected = fertInputs.cropName.toLowerCase() === c.key.toLowerCase();
                    return (
                      <div
                        key={idx}
                        onClick={() => handleSelectCrop(c.key)}
                        style={{
                          padding: '10px 14px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          backgroundColor: isSelected ? '#ecfdf5' : 'transparent',
                          color: isSelected ? '#15803d' : '#1e293b',
                          fontSize: '13.5px',
                          fontWeight: isSelected ? '700' : '500',
                          transition: 'background-color 0.12s ease'
                        }}
                        onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.backgroundColor = '#f1f5f9'; }}
                        onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        <span>{lang === 'ta' ? `${c.ta} (${c.en})` : c.en}</span>
                        <span style={{ fontSize: '11px', color: '#64748b', backgroundColor: '#e2e8f0', padding: '2px 8px', borderRadius: '10px' }}>
                          {c.category}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ padding: '12px', textAlign: 'center', fontSize: '13px', color: '#64748b' }}>
                    Press Enter to query "{cropSearchQuery}"
                  </div>
                )}
              </div>
            )}
          </div>

          {/* --------------------------------------------------------------------- */}
          {/* C. TEXT-ONLY SOIL SELECTOR (STRICT: NO PHOTOS OR THUMBNAILS)          */}
          {/* --------------------------------------------------------------------- */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <span style={{ fontSize: '20px' }}>🗂️</span>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: '#14532d' }}>
                {text.step2Title}
              </h3>
            </div>
            <p style={{ margin: '0 0 14px 0', fontSize: '13px', color: '#4b5563', fontWeight: '500' }}>
              {text.step2Sub}
            </p>

            {/* 8 TEXT-ONLY SOIL BUTTONS GRID (2 rows x 4 columns on desktop) */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '10px'
            }}>
              {soilOptions.map((soil) => {
                const isSelected = (fertInputs.soilType || 'loamy').toLowerCase() === soil.id;
                return (
                  <button
                    key={soil.id}
                    type="button"
                    onClick={() => handleSelectSoil(soil.id)}
                    style={{
                      padding: '13px 8px',
                      borderRadius: '12px',
                      backgroundColor: soil.bg,
                      border: isSelected ? `2.5px solid ${soil.activeBorder}` : `1.5px solid ${soil.border}`,
                      color: soil.text,
                      fontSize: '13px',
                      fontWeight: isSelected ? '800' : '600',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.15s ease',
                      boxShadow: isSelected ? `0 4px 12px ${soil.border}` : '0 1px 3px rgba(0,0,0,0.02)',
                      outline: 'none',
                      transform: isSelected ? 'translateY(-1px)' : 'none'
                    }}
                  >
                    {lang === 'ta' ? soil.nameTa : soil.nameEn}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* --------------------------------------------------------------------- */}
        {/* D. OPTIONAL FARM DETAILS ACCORDION                                    */}
        {/* --------------------------------------------------------------------- */}
        <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
          <button
            type="button"
            onClick={() => setShowOptionalDetails(!showOptionalDetails)}
            style={{
              background: 'none',
              border: 'none',
              color: '#047857',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: 0
            }}
          >
            <span>{showOptionalDetails ? '▼' : '►'}</span>
            <span>{text.optionalToggle}</span>
          </button>

          {showOptionalDetails && (
            <div style={{
              marginTop: '14px',
              padding: '18px',
              backgroundColor: '#f8fafc',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    {text.optionalArea}
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 1"
                    value={fertInputs.farmArea || ''}
                    onChange={(e) => setFertInputs(prev => ({ ...prev, farmArea: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    {text.optionalSeason}
                  </label>
                  <select
                    value={fertInputs.season || ''}
                    onChange={(e) => setFertInputs(prev => ({ ...prev, season: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  >
                    <option value="">Standard</option>
                    <option value="kharif">Kharif / Samba</option>
                    <option value="rabi">Rabi / Navarai</option>
                    <option value="summer">Summer / Zaid</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    {text.optionalStage}
                  </label>
                  <select
                    value={fertInputs.cropStage || ''}
                    onChange={(e) => setFertInputs(prev => ({ ...prev, cropStage: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  >
                    <option value="">Basal / Sowing</option>
                    <option value="tillering">Vegetative / Tillering</option>
                    <option value="flowering">Flowering / Panicle</option>
                    <option value="fruiting">Fruiting / Grain Filling</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    {text.optionalIrrigation}
                  </label>
                  <select
                    value={fertInputs.irrigation || ''}
                    onChange={(e) => setFertInputs(prev => ({ ...prev, irrigation: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  >
                    <option value="">Standard Irrigated</option>
                    <option value="drip">Drip Fertigation</option>
                    <option value="flood">Flood / Canal</option>
                    <option value="rainfed">Rainfed</option>
                  </select>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '12px', fontWeight: '700', color: '#166534', marginBottom: '6px' }}>
                  {text.optSoilTestTitle}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
                  <input
                    type="number"
                    placeholder="Nitrogen (N)"
                    value={fertInputs.nitrogen || ''}
                    onChange={(e) => setFertInputs(prev => ({ ...prev, nitrogen: e.target.value }))}
                    style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #86efac', fontSize: '13px' }}
                  />
                  <input
                    type="number"
                    placeholder="Phosphorus (P)"
                    value={fertInputs.phosphorus || ''}
                    onChange={(e) => setFertInputs(prev => ({ ...prev, phosphorus: e.target.value }))}
                    style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #93c5fd', fontSize: '13px' }}
                  />
                  <input
                    type="number"
                    placeholder="Potassium (K)"
                    value={fertInputs.potassium || ''}
                    onChange={(e) => setFertInputs(prev => ({ ...prev, potassium: e.target.value }))}
                    style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #fde68a', fontSize: '13px' }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* --------------------------------------------------------------------- */}
        {/* E. PROMINENT ACTION BUTTON: "Generate Recommendation"                  */}
        {/* --------------------------------------------------------------------- */}
        <div style={{ textAlign: 'center', marginTop: '24px' }}>
          <button
            type="button"
            disabled={fertLoading}
            onClick={handleSubmit}
            style={{
              padding: '14px 44px',
              borderRadius: '30px',
              background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
              color: '#ffffff',
              border: 'none',
              fontWeight: '800',
              fontSize: '16px',
              cursor: fertLoading ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 8px 24px rgba(22, 163, 74, 0.32)',
              transition: 'all 0.2s ease',
              outline: 'none'
            }}
            onMouseOver={(e) => { if (!fertLoading) e.currentTarget.style.boxShadow = '0 10px 28px rgba(22, 163, 74, 0.42)'; }}
            onMouseOut={(e) => { if (!fertLoading) e.currentTarget.style.boxShadow = '0 8px 24px rgba(22, 163, 74, 0.32)'; }}
          >
            <span style={{ fontSize: '18px' }}>🌱</span>
            <span>{fertLoading ? text.btnCalculating : text.btnGenerate}</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ERROR OR UNSUPPORTED CROP STATE (NO FAKE DATA)                            */}
      {/* ========================================================================= */}
      {fertResult?.isUnsupported && (
        <div style={{
          backgroundColor: '#fffbeb',
          border: '1.5px solid #fef08a',
          borderRadius: '18px',
          padding: '20px 26px',
          color: '#854d0e'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <span style={{ fontSize: '22px' }}>⚠️</span>
            <h4 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#92400e' }}>
              {text.unsupportedTitle}
            </h4>
          </div>
          <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.5', fontWeight: '500' }}>
            {fertResult.message || text.unsupportedMsg}
          </p>
        </div>
      )}

      {fertResult?.error && (
        <div style={{
          backgroundColor: '#fef2f2',
          border: '1.5px solid #fecaca',
          borderRadius: '18px',
          padding: '18px 24px',
          color: '#991b1b',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontWeight: '700',
          fontSize: '14px'
        }}>
          <span style={{ fontSize: '20px' }}>⚠️</span>
          <span>{fertResult.error}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. RECOMMENDATION RESULTS (EXACT MATCH TO REFERENCE IMAGE)                */}
      {/* ========================================================================= */}
      {fertResult && !fertResult.error && !fertResult.isUnsupported && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          
          {/* Results Header + Crop / Soil / Date Metadata Badges */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            padding: '4px 6px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: '#ecfdf5',
                color: '#15803d',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                border: '1px solid #bbf7d0'
              }}>
                🌱
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '900', color: '#064e3b' }}>
                  {text.resultsTitle}
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#4b5563', fontWeight: '500' }}>
                  {text.resultsSub}
                </p>
              </div>
            </div>

            {/* Badges: Crop, Soil Type, Generated On */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{
                padding: '6px 14px',
                borderRadius: '20px',
                backgroundColor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                fontSize: '12.5px',
                fontWeight: '700',
                color: '#166534',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <span>🌱</span>
                <span>{text.lblCrop} <strong>{fertResult.cropDetails?.crop || fertInputs.cropName}</strong></span>
              </div>
              <div style={{
                padding: '6px 14px',
                borderRadius: '20px',
                backgroundColor: '#fefce8',
                border: '1px solid #fef08a',
                fontSize: '12.5px',
                fontWeight: '700',
                color: '#854d0e',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <span>🪴</span>
                <span>{text.lblSoil} <strong>{lang === 'ta' ? (fertResult.cropDetails?.soilTypeTa || activeSoil.nameTa) : (fertResult.cropDetails?.soilType || activeSoil.nameEn)}</strong></span>
              </div>
              <div style={{
                padding: '6px 14px',
                borderRadius: '20px',
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                fontSize: '12.5px',
                fontWeight: '700',
                color: '#1e40af',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <span>📅</span>
                <span>{text.lblGeneratedOn} <strong>{fertResult.generatedOn || new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</strong></span>
              </div>
            </div>
          </div>

          {/* --------------------------------------------------------------------- */}
          {/* THREE NPK REQUIREMENT CARDS (PALE MINT, PALE BLUE, PALE AMBER)         */}
          {/* --------------------------------------------------------------------- */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '18px'
          }}>
            
            {/* 1. Nitrogen (N) — Pale Mint Green */}
            <div style={{
              backgroundColor: '#f0fdf4',
              borderRadius: '18px',
              border: '1.5px solid #bbf7d0',
              padding: '20px 22px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '20px' }}>🍃</span>
                    <span style={{ fontSize: '15px', fontWeight: '800', color: '#166534' }}>
                      {lang === 'ta' ? 'தழைச்சத்து (N)' : 'Nitrogen (N)'}
                    </span>
                  </div>
                  <span style={{
                    padding: '3px 10px',
                    borderRadius: '10px',
                    backgroundColor: '#dcfce7',
                    border: '1px solid #86efac',
                    fontSize: '11px',
                    fontWeight: '800',
                    color: '#15803d'
                  }}>
                    kg N/ha
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '14px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '32px', fontWeight: '900', color: '#14532d' }}>
                    {fertResult.npkRequirements?.nitrogen?.value || (fertResult.soilNutrientStatus?.nitrogen?.value ? `${fertResult.soilNutrientStatus.nitrogen.value} kg/ha` : '—')}
                  </span>
                  <span style={{
                    padding: '4px 12px',
                    borderRadius: '14px',
                    backgroundColor: '#dcfce7',
                    color: '#15803d',
                    fontSize: '12px',
                    fontWeight: '800'
                  }}>
                    {lang === 'ta' ? (fertResult.soilNutrientStatus?.nitrogen?.statusTa || 'மிதமான') : (fertResult.soilNutrientStatus?.nitrogen?.statusEn || 'Moderate')}
                  </span>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: '12.5px', color: '#166534', lineHeight: '1.45', fontWeight: '500' }}>
                {lang === 'ta' ? fertResult.npkRequirements?.nitrogen?.descTa || 'இலை வளர்ச்சி மற்றும் பயிரின் ஒட்டுமொத்த வளர்ச்சியை ஆதரிக்கிறது.' : fertResult.npkRequirements?.nitrogen?.descEn || 'Supports leaf growth, green colour and overall vegetative development.'}
              </p>
            </div>

            {/* 2. Phosphorus (P) — Pale Blue */}
            <div style={{
              backgroundColor: '#eff6ff',
              borderRadius: '18px',
              border: '1.5px solid #bfdbfe',
              padding: '20px 22px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '20px' }}>💧</span>
                    <span style={{ fontSize: '15px', fontWeight: '800', color: '#1e40af' }}>
                      {lang === 'ta' ? 'மணிச்சத்து (P)' : 'Phosphorus (P)'}
                    </span>
                  </div>
                  <span style={{
                    padding: '3px 10px',
                    borderRadius: '10px',
                    backgroundColor: '#dbeafe',
                    border: '1px solid #93c5fd',
                    fontSize: '11px',
                    fontWeight: '800',
                    color: '#1d4ed8'
                  }}>
                    kg P₂O₅/ha
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '14px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '32px', fontWeight: '900', color: '#1e3a8a' }}>
                    {fertResult.npkRequirements?.phosphorus?.value || (fertResult.soilNutrientStatus?.phosphorus?.value ? `${fertResult.soilNutrientStatus.phosphorus.value} kg/ha` : '—')}
                  </span>
                  <span style={{
                    padding: '4px 12px',
                    borderRadius: '14px',
                    backgroundColor: '#fef3c7',
                    color: '#b45309',
                    fontSize: '12px',
                    fontWeight: '800'
                  }}>
                    {lang === 'ta' ? (fertResult.soilNutrientStatus?.phosphorus?.statusTa || 'தேவையான அளவு') : (fertResult.soilNutrientStatus?.phosphorus?.statusEn || 'Optimal')}
                  </span>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: '12.5px', color: '#1d4ed8', lineHeight: '1.45', fontWeight: '500' }}>
                {lang === 'ta' ? fertResult.npkRequirements?.phosphorus?.descTa || 'வேர் வளர்ச்சி, ஆரம்ப பயிர் வளர்ச்சி மற்றும் விரைவான நிலைநிறுத்தத்தை ஆதரிக்கிறது.' : fertResult.npkRequirements?.phosphorus?.descEn || 'Supports root development, early growth and better establishment.'}
              </p>
            </div>

            {/* 3. Potassium (K) — Pale Amber */}
            <div style={{
              backgroundColor: '#fffbeb',
              borderRadius: '18px',
              border: '1.5px solid #fde68a',
              padding: '20px 22px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '20px' }}>🌾</span>
                    <span style={{ fontSize: '15px', fontWeight: '800', color: '#92400e' }}>
                      {lang === 'ta' ? 'சாம்பல் சத்து (K)' : 'Potassium (K)'}
                    </span>
                  </div>
                  <span style={{
                    padding: '3px 10px',
                    borderRadius: '10px',
                    backgroundColor: '#fef3c7',
                    border: '1px solid #fcd34d',
                    fontSize: '11px',
                    fontWeight: '800',
                    color: '#b45309'
                  }}>
                    kg K₂O/ha
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '14px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '32px', fontWeight: '900', color: '#78350f' }}>
                    {fertResult.npkRequirements?.potassium?.value || (fertResult.soilNutrientStatus?.potassium?.value ? `${fertResult.soilNutrientStatus.potassium.value} kg/ha` : '—')}
                  </span>
                  <span style={{
                    padding: '4px 12px',
                    borderRadius: '14px',
                    backgroundColor: '#dcfce7',
                    color: '#15803d',
                    fontSize: '12px',
                    fontWeight: '800'
                  }}>
                    {lang === 'ta' ? (fertResult.soilNutrientStatus?.potassium?.statusTa || 'மிதமான') : (fertResult.soilNutrientStatus?.potassium?.statusEn || 'Moderate')}
                  </span>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: '12.5px', color: '#b45309', lineHeight: '1.45', fontWeight: '500' }}>
                {lang === 'ta' ? fertResult.npkRequirements?.potassium?.descTa || 'பயிர் தரம், நோய் எதிர்ப்பு சக்தி மற்றும் வறட்சி தாங்கும் திறனை மேம்படுத்துகிறது.' : fertResult.npkRequirements?.potassium?.descEn || 'Improves crop quality, disease resistance and stress tolerance.'}
              </p>
            </div>
          </div>

          {/* --------------------------------------------------------------------- */}
          {/* FOUR DETAILED PANELS: RECOMMENDED FERT, SCHEDULE, WHY, SOURCE & GUIDANCE */}
          {/* --------------------------------------------------------------------- */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: '18px'
          }}>
            
            {/* Panel 1: Recommended Fertilizer (Table) */}
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              padding: '22px',
              border: '1.5px solid #dcfce7',
              boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                <span style={{ fontSize: '20px' }}>🧪</span>
                <h4 style={{ margin: 0, fontSize: '15.5px', fontWeight: '800', color: '#14532d' }}>
                  {text.cardRecommendedFert}
                </h4>
              </div>
              <p style={{ margin: '0 0 14px 0', fontSize: '12.5px', color: '#64748b', fontWeight: '500' }}>
                {text.cardRecommendedFertSub}
              </p>

              <div style={{ overflowX: 'auto', flex: 1 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                      <th style={{ padding: '8px 6px', fontWeight: '700' }}>{text.tabFertilizerProduct}</th>
                      <th style={{ padding: '8px 6px', fontWeight: '700' }}>{text.tabCalculatedQty}</th>
                      <th style={{ padding: '8px 6px', fontWeight: '700' }}>{text.tabApplicationStage}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.isArray(fertResult.commercialTable) && fertResult.commercialTable.length > 0 ? (
                      fertResult.commercialTable.map((row, rIdx) => (
                        <tr key={rIdx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '10px 6px', fontWeight: '700', color: '#15803d' }}>
                            {lang === 'ta' && row.productTa ? row.productTa : row.product}
                          </td>
                          <td style={{ padding: '10px 6px', fontWeight: '600', color: '#0f172a' }}>
                            {lang === 'ta' && row.quantityTa ? row.quantityTa : row.quantity}
                          </td>
                          <td style={{ padding: '10px 6px', color: '#64748b' }}>
                            {lang === 'ta' && row.stageTa ? row.stageTa : row.stage}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="3" style={{ padding: '16px 6px', textAlign: 'center', color: '#64748b' }}>
                          {lang === 'ta' ? 'உர அட்டவணை விவரங்கள் கிடைக்கவில்லை' : 'Commercial fertilizer formulations unavailable'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Panel 2: Application Schedule (Table) */}
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              padding: '22px',
              border: '1.5px solid #e0f2fe',
              boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                <span style={{ fontSize: '20px' }}>📅</span>
                <h4 style={{ margin: 0, fontSize: '15.5px', fontWeight: '800', color: '#0369a1' }}>
                  {text.cardSchedule}
                </h4>
              </div>
              <p style={{ margin: '0 0 14px 0', fontSize: '12.5px', color: '#64748b', fontWeight: '500' }}>
                {text.cardScheduleSub}
              </p>

              <div style={{ overflowX: 'auto', flex: 1 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                      <th style={{ padding: '8px 6px', fontWeight: '700' }}>{text.tabStage}</th>
                      <th style={{ padding: '8px 6px', fontWeight: '700' }}>{text.tabTiming}</th>
                      <th style={{ padding: '8px 6px', fontWeight: '700' }}>{text.tabDetails}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.isArray(fertResult.scheduleTable) && fertResult.scheduleTable.length > 0 ? (
                      fertResult.scheduleTable.map((sRow, sIdx) => (
                        <tr key={sIdx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '10px 6px', fontWeight: '700', color: '#0369a1' }}>
                            {lang === 'ta' && sRow.stageTa ? sRow.stageTa : sRow.stage}
                          </td>
                          <td style={{ padding: '10px 6px', fontWeight: '600', color: '#0f172a' }}>
                            {lang === 'ta' && sRow.timingTa ? sRow.timingTa : sRow.timing}
                          </td>
                          <td style={{ padding: '10px 6px', color: '#64748b' }}>
                            {lang === 'ta' && sRow.detailsTa ? sRow.detailsTa : sRow.details}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="3" style={{ padding: '16px 6px', textAlign: 'center', color: '#64748b' }}>
                          {lang === 'ta' ? 'பயன்பாட்டு அட்டவணை விவரங்கள் கிடைக்கவில்லை' : 'Application schedule unavailable'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Panel 3: Why This Recommendation? (Checklist) */}
            <div style={{
              backgroundColor: '#fff1f2',
              borderRadius: '20px',
              padding: '22px',
              border: '1.5px solid #fecdd3',
              boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                <span style={{ fontSize: '20px' }}>💡</span>
                <h4 style={{ margin: 0, fontSize: '15.5px', fontWeight: '800', color: '#be123c' }}>
                  {text.cardWhy}
                </h4>
              </div>
              <p style={{ margin: '0 0 14px 0', fontSize: '12.5px', color: '#9f1239', fontWeight: '500' }}>
                {text.cardWhySub}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                {(fertResult.whyRecommendationChecklist || [
                  { en: 'Based on verified agricultural guidance.', ta: 'சரிபார்க்கப்பட்ட வேளாண் வழிகாட்டுதலின் அடிப்படையில்.' },
                  { en: 'Supports balanced nutrient management.', ta: 'சமச்சீர் சத்து மேலாண்மையை உறுதி செய்கிறது.' },
                  { en: 'Helps improve yield and crop quality.', ta: 'மகசூல் மற்றும் பயிர் தரத்தை அதிகரிக்க உதவுகிறது.' },
                  { en: 'Follows the stated application timing.', ta: 'குறிப்பிட்ட வளர்ச்சி பருவ கால அட்டவணையை பின்பற்றுகிறது.' },
                  { en: 'Uses appropriate fertilizer products.', ta: 'சரியான தரமான உர தயாரிப்புகளை பயன்படுத்துகிறது.' },
                  { en: 'Helps maintain long-term soil health.', ta: 'நீண்ட கால மண் வளத்தை பாதுகாக்க உதவுகிறது.' }
                ]).map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12.5px', color: '#881337', fontWeight: '500' }}>
                    <span style={{
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      backgroundColor: '#15803d',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '10px',
                      flexShrink: 0,
                      marginTop: '2px'
                    }}>
                      ✓
                    </span>
                    <span>{lang === 'ta' ? item.ta : item.en}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Panel 4: Recommendation Source & Farmer Guidance */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}>
              
              {/* Recommendation Source Card */}
              <div style={{
                backgroundColor: '#f0fdfa',
                borderRadius: '18px',
                padding: '16px 18px',
                border: '1.5px solid #99f6e4',
                boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '18px' }}>📄</span>
                  <h5 style={{ margin: 0, fontSize: '14px', fontWeight: '800', color: '#0f766e' }}>
                    {text.cardSource}
                  </h5>
                </div>
                <p style={{ margin: '0 0 10px 0', fontSize: '11.5px', color: '#115e59' }}>
                  {text.cardSourceSub}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #ccfbf1', paddingBottom: '3px' }}>
                    <span style={{ color: '#64748b' }}>{text.lblSourceName}</span>
                    <strong style={{ color: '#0f766e' }}>{fertResult.sourceMetadata?.sourceName || fertResult.tnauReference?.authority || 'TNAU / ICAR Guide'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #ccfbf1', paddingBottom: '3px' }}>
                    <span style={{ color: '#64748b' }}>{text.lblRegion}</span>
                    <strong style={{ color: '#0f766e' }}>{lang === 'ta' ? (fertResult.sourceMetadata?.applicableRegionTa || 'தமிழ்நாடு') : (fertResult.sourceMetadata?.applicableRegion || 'Tamil Nadu')}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #ccfbf1', paddingBottom: '3px' }}>
                    <span style={{ color: '#64748b' }}>{text.lblConditions}</span>
                    <strong style={{ color: '#0f766e' }}>{lang === 'ta' ? (fertResult.sourceMetadata?.cropConditionsTa || 'நிலையான பாசனம்') : (fertResult.sourceMetadata?.cropConditions || 'Standard Irrigated')}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>{text.lblLastVerified}</span>
                    <strong style={{ color: '#0f766e' }}>{fertResult.sourceMetadata?.lastVerified || '2026'}</strong>
                  </div>
                </div>
              </div>

              {/* Farmer Guidance Card */}
              <div style={{
                backgroundColor: '#f0fdf4',
                borderRadius: '18px',
                padding: '16px 18px',
                border: '1.5px solid #bbf7d0',
                boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '18px' }}>🌱</span>
                  <h5 style={{ margin: 0, fontSize: '14px', fontWeight: '800', color: '#166534' }}>
                    {text.cardFarmerGuidance}
                  </h5>
                </div>
                <p style={{ margin: '0 0 10px 0', fontSize: '11.5px', color: '#15803d' }}>
                  {text.cardFarmerGuidanceSub}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {(fertResult.farmerGuidanceChecklist || [
                    { en: 'Use soil-test results when available.', ta: 'கிடைக்கும்போது மண் பரிசோதனை முடிவுகளைப் பயன்படுத்தவும்.' },
                    { en: 'Apply fertilizers at the recommended stages.', ta: 'பரிந்துரைக்கப்பட்ட வளர்ச்சி நிலைகளில் உரங்களை இடவும்.' },
                    { en: 'Use organic manures to improve soil health.', ta: 'மண் வளத்தை மேம்படுத்த இயற்கை எருக்களை பயன்படுத்தவும்.' },
                    { en: 'Follow integrated nutrient management.', ta: 'ஒருங்கிணைந்த ஊட்டச்சத்து மேலாண்மையை பின்பற்றவும்.' },
                    { en: 'Keep the field well-managed and irrigated.', ta: 'வயலை சரியான நீர்ப்பாசனத்துடன் பராமரிக்கவும்.' }
                  ]).map((gItem, gIdx) => (
                    <div key={gIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '11.5px', color: '#14532d' }}>
                      <span style={{ color: '#15803d', fontWeight: '800' }}>✓</span>
                      <span>{lang === 'ta' ? gItem.ta : gItem.en}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>

          {/* --------------------------------------------------------------------- */}
          {/* GEMINI / TNAU AGRONOMIC INSIGHTS & PER-HECTARE QUANTITIES             */}
          {/* --------------------------------------------------------------------- */}
          {fertResult.geminiAdvisory && (
            <div style={{
              backgroundColor: '#f8fafc',
              borderRadius: '20px',
              padding: '22px 24px',
              border: '1.5px solid #cbd5e1',
              boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '20px' }}>{fertResult.geminiAdvisory.isGeminiPowered ? '✨' : '📘'}</span>
                  <h4 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>
                    {lang === 'ta' ? 'வேளாண் ஆலோசனை & மண் மேலாண்மை' : 'Agronomic AI & Soil Management Insights'}
                  </h4>
                </div>
                <span style={{
                  padding: '4px 12px',
                  borderRadius: '16px',
                  fontSize: '11.5px',
                  fontWeight: '700',
                  backgroundColor: fertResult.geminiAdvisory.isGeminiPowered ? '#ecfdf5' : '#eff6ff',
                  color: fertResult.geminiAdvisory.isGeminiPowered ? '#047857' : '#1d4ed8',
                  border: `1px solid ${fertResult.geminiAdvisory.isGeminiPowered ? '#a7f3d0' : '#bfdbfe'}`
                }}>
                  {fertResult.geminiAdvisory.isGeminiPowered
                    ? `Gemini AI (${fertResult.geminiAdvisory.model || 'gemini'})`
                    : (lang === 'ta' ? 'TNAU வேளாண் இயந்திரம்' : (fertResult.geminiAdvisory.model || 'TNAU-Agronomic-Engine'))}
                </span>
              </div>

              {fertResult.geminiAdvisory.agronomicAdvice && (
                <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '14px 16px', border: '1px solid #e2e8f0', fontSize: '13.5px', color: '#1e293b', lineHeight: 1.55 }}>
                  {fertResult.geminiAdvisory.agronomicAdvice}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
                {fertResult.geminiAdvisory.soilManagement && (
                  <div style={{ backgroundColor: '#f0fdf4', borderRadius: '12px', padding: '12px 14px', border: '1px solid #bbf7d0', fontSize: '12.5px', color: '#166534', lineHeight: 1.45 }}>
                    <strong style={{ display: 'block', marginBottom: '4px' }}>
                      {lang === 'ta' ? '🪴 மண் மேலாண்மை:' : '🪴 Soil Management:'}
                    </strong>
                    <span>{fertResult.geminiAdvisory.soilManagement}</span>
                  </div>
                )}
                {fertResult.geminiAdvisory.bioFertilizerSynergy && (
                  <div style={{ backgroundColor: '#eff6ff', borderRadius: '12px', padding: '12px 14px', border: '1px solid #bfdbfe', fontSize: '12.5px', color: '#1e40af', lineHeight: 1.45 }}>
                    <strong style={{ display: 'block', marginBottom: '4px' }}>
                      {lang === 'ta' ? '🧬 உயிர் உர இணைப்பு:' : '🧬 Bio-Fertilizer Synergy:'}
                    </strong>
                    <span>{fertResult.geminiAdvisory.bioFertilizerSynergy}</span>
                  </div>
                )}
                {fertResult.commercialQuantities?.perHectare && (
                  <div style={{ backgroundColor: '#fefce8', borderRadius: '12px', padding: '12px 14px', border: '1px solid #fef08a', fontSize: '12.5px', color: '#854d0e', lineHeight: 1.45 }}>
                    <strong style={{ display: 'block', marginBottom: '4px' }}>
                      {lang === 'ta' ? '📏 ஹெக்டேருக்கு அளவு (kg/ha):' : '📏 Per-Hectare Benchmark (kg/ha):'}
                    </strong>
                    <span>
                      Urea: {fertResult.commercialQuantities.perHectare.ureaKg} kg/ha • DAP: {fertResult.commercialQuantities.perHectare.dapKg} kg/ha • MOP: {fertResult.commercialQuantities.perHectare.mopKg} kg/ha
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* --------------------------------------------------------------------- */}
          {/* BOTTOM DISCLAIMER BAR (MATCHING REFERENCE IMAGE)                       */}
          {/* --------------------------------------------------------------------- */}
          <div style={{
            backgroundColor: '#fffbeb',
            borderRadius: '14px',
            border: '1.5px solid #fde68a',
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontSize: '12.5px',
            color: '#92400e',
            lineHeight: '1.5',
            fontWeight: '500'
          }}>
            <span style={{ fontSize: '18px', flexShrink: 0 }}>⚠️</span>
            <span>{text.bottomDisclaimer}</span>
          </div>

        </div>
      )}

    </div>
  );
};

export default FertilizerRecommendation;
