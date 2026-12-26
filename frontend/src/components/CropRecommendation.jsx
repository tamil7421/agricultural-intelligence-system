import { useState, useEffect, useRef } from 'react';
import { getCropImage, CROP_PLACEHOLDER } from '../utils/cropImageRegistry';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';

// ============================================================================
// SOIL TYPES CATALOG & LOCALIZED LABELS
// ============================================================================
const SOIL_OPTIONS = [
  { id: 'clay', en: 'Clay Soil', ta: 'களிமண் (Clay Soil)', icon: '🟫', descEn: 'High water retention, nutrient dense', descTa: 'அதிக நீர் தேக்கும் திறன்' },
  { id: 'loamy', en: 'Loamy Soil', ta: 'வண்டல் மண் (Loamy Soil)', icon: '🌱', descEn: 'Balanced aeration & drainage', descTa: 'சமச்சீர் காற்று மற்றும் வடிகால்' },
  { id: 'black', en: 'Black Soil (Regur)', ta: 'கரிசல் மண் (Black Soil)', icon: '⬛', descEn: 'Deep montmorillonite clay', descTa: 'பருத்தி மற்றும் சோளத்திற்கு உகந்தது' },
  { id: 'red', en: 'Red Soil (Alfisols)', ta: 'செம்மண் (Red Soil)', icon: '🟥', descEn: 'Porous, rich in iron & potassium', descTa: 'இரும்புச்சத்து நிறைந்த இலகுவான மண்' },
  { id: 'alluvial', en: 'Alluvial Soil', ta: 'ஆற்று வண்டல் மண் (Alluvial)', icon: '🌾', descEn: 'Riverine silt renewal', descTa: 'டெல்டா பகுதி வளமான மண்' },
  { id: 'sandy', en: 'Sandy Soil', ta: 'மணற்பாங்கான மண் (Sandy Soil)', icon: '🏜️', descEn: 'Fast drainage, warm soil', descTa: 'விரைவான வடிகால் வசதி' },
  { id: 'laterite', en: 'Laterite Soil', ta: 'சரளை மண் (Laterite Soil)', icon: '🧱', descEn: 'Acidic, high iron & aluminium', descTa: 'மலைப்பாங்கான தோட்டக்கலை மண்' },
  { id: 'silty', en: 'Silty Soil', ta: 'வண்டல் சேறு மண் (Silty Soil)', icon: '🌊', descEn: 'Smooth texture, high fertility', descTa: 'மென்மையான வண்டல் அமைப்பு' }
];

const UI_TEXT = {
  en: {
    pageTitle: 'Crop Recommendation',
    needHelp: 'Need Help?',
    helpTitle: 'How Crop Recommendation Works',
    helpClose: 'Close',
    helpP1: 'Our Agricultural Intelligence engine evaluates your specific Soil Type against official Tamil Nadu Agricultural University (TNAU) and Indian Council of Agricultural Research (ICAR) production guidelines.',
    helpP2: 'Season, temperature normal, and rainfall ranges are assessed automatically from real-time calendar and regional agro-climatic databases, removing the need for manual guesswork.',
    helpP3: 'Click on any crop to view deep agronomic specifications (sowing depth, irrigation, and average yield) or transfer directly to the Fertilizer Planner.',
    selectSoilTitle: 'Select Soil Type',
    selectSoilLabel: 'Soil Type',
    autoAnalysisTitle: 'Analysis (Automatic)',
    season: 'Season',
    temp: 'Temperature',
    rain: 'Rainfall',
    sources: 'Agricultural Sources',
    autoAssessed: 'Auto-assessed',
    verifiedData: 'Verified data',
    reliableSources: 'Reliable sources',
    btnGetRecommendation: 'Get Crop Recommendation',
    btnLoading: 'Analyzing Soil & Agro-Climatic Data...',
    recommendedHeading: 'Recommended Crops for Your Field',
    topCropsBadge: 'Top crops based on AI analysis',
    bestMatch: 'Best Match',
    suitableSeason: 'Suitable Season',
    duration: 'Growing Duration',
    waterReq: 'Water Requirement',
    seedRate: 'Seed Rate',
    viewDetails: 'View Full Details',
    whyTheseCrops: 'Why These Crops?',
    suitableConditions: 'Suitable Conditions',
    growingGuidance: 'Growing Guidance',
    dataSources: 'Data Sources',
    disclaimerNote: 'Season, temperature and rainfall are assessed automatically from available verified agricultural information. If unavailable, the data will be reported clearly.',
    planFertilizerBtn: 'Plan Fertilizer for Selected Crop',
    modalSowingDepth: 'Sowing Depth / Method',
    modalIrrigation: 'Irrigation Management',
    modalHarvest: 'Expected Harvest Window',
    modalYield: 'Average Yield Potential',
    planForThisCrop: 'Plan Fertilizer for this Crop',
    errorSelectSoil: 'Please select a soil type to proceed.',
    sourcesLabel: 'TNAU / ICAR / State Agriculture Dept.',
    heroSub: 'Smart crop choices. Healthier soil. Better harvests.',
    featSoil: 'Soil-Specific',
    featSoilSub: 'Recommendations',
    featProd: 'Higher',
    featProdSub: 'Productivity',
    featSust: 'Sustainable',
    featSustSub: 'Farming',
    featFuture: 'Better',
    featFutureSub: 'Future',
    sloganLine1: 'Right Crop',
    sloganLine2: 'for Healthier Soil',
    sloganLine3: 'and Brighter Harvests'
  },
  ta: {
    pageTitle: 'பயிர் பரிந்துரை (Crop Recommendation)',
    needHelp: 'உதவி தேவையா?',
    helpTitle: 'பயிர் பரிந்துரை எவ்வாறு செயல்படுகிறது?',
    helpClose: 'மூடு',
    helpP1: 'உங்கள் மண் வகையை தமிழ்நாடு வேளாண்மைப் பல்கலைக்கழகம் (TNAU) மற்றும் இந்திய வேளாண் ஆராய்ச்சிக் கழகத்தின் (ICAR) அதிகாரப்பூர்வ உற்பத்தி வழிகாட்டுதல்களுடன் ஒப்பிட்டு இந்த அமைப்பு பகுப்பாய்வு செய்கிறது.',
    helpP2: 'பருவம், சராசரி வெப்பநிலை மற்றும் மழையளவு ஆகியவை நடப்பு நாள்காட்டி மற்றும் பிராந்திய தட்பவெப்பநிலை அடிப்படையில் தானாகவே கணக்கிடப்படுகின்றன.',
    helpP3: 'விரிவான சாகுபடி நுணுக்கங்களைக் காண எந்தப் பயிரையும் கிளிக் செய்யவும் அல்லது நேரடியாக உரப் பரிந்துரைக்கு மாற்றவும்.',
    selectSoilTitle: 'மண் வகையைத் தேர்ந்தெடுக்கவும்',
    selectSoilLabel: 'மண் வகை',
    autoAnalysisTitle: 'தானியங்கி பகுப்பாய்வு',
    season: 'பருவம்',
    temp: 'வெப்பநிலை',
    rain: 'மழையளவு',
    sources: 'வேளாண் ஆதாரங்கள்',
    autoAssessed: 'தானியங்கி மதிப்பீடு',
    verifiedData: 'சரிபார்க்கப்பட்ட தரவு',
    reliableSources: 'நம்பகமான ஆதாரங்கள்',
    btnGetRecommendation: 'பயிர் பரிந்துரையைப் பெறுங்கள்',
    btnLoading: 'மண் மற்றும் பருவநிலையை ஆராய்கிறது...',
    recommendedHeading: 'உங்கள் நிலத்திற்குப் பரிந்துரைக்கப்படும் பயிர்கள்',
    topCropsBadge: 'AI பகுப்பாய்வு அடிப்படையிலான சிறந்த பயிர்கள்',
    bestMatch: 'சிறந்த பொருத்தம்',
    suitableSeason: 'ஏற்ற பருவம்',
    duration: 'வளரும் காலம்',
    waterReq: 'நீர் தேவை',
    seedRate: 'விதை அளவு',
    viewDetails: 'முழு விவரங்களைக் காண்க',
    whyTheseCrops: 'ஏன் இந்தப் பயிர்கள்?',
    suitableConditions: 'உகந்த சூழல்',
    growingGuidance: 'சாகுபடி வழிகாட்டல்',
    dataSources: 'அங்கீகரிக்கப்பட்ட ஆதாரங்கள்',
    disclaimerNote: 'பருவம், வெப்பநிலை மற்றும் மழையளவு ஆகியவை அங்கீகரிக்கப்பட்ட வேளாண் தரவுகளிலிருந்து தானாகவே மதிப்பீடு செய்யப்படுகின்றன. தரவு இல்லையெனில் வெளிப்படையாக அறிவிக்கப்படும்.',
    planFertilizerBtn: 'தேர்ந்தெடுத்த பயிருக்கு உரமிடுதல் திட்டம்',
    modalSowingDepth: 'விதைப்பு ஆழம் / முறை',
    modalIrrigation: 'நீர்ப்பாசன மேலாண்மை',
    modalHarvest: 'அறுவடை காலம்',
    modalYield: 'சராசரி மகசூல் வாய்ப்பு',
    planForThisCrop: 'இந்தப் பயிருக்கு உரம் திட்டமிடு',
    errorSelectSoil: 'தொடர தயவுசெய்து ஒரு மண் வகையைத் தேர்ந்தெடுக்கவும்.',
    sourcesLabel: 'TNAU / ICAR / மாநில வேளாண்மை துறை',
    heroSub: 'வளமான மண். சிறந்த பயிர் தெரிவு. அதிக மகசூல்.',
    featSoil: 'மண் சார்ந்த',
    featSoilSub: 'பரிந்துரைகள்',
    featProd: 'அதிக',
    featProdSub: 'உற்பத்தித்திறன்',
    featSust: 'நிலையான',
    featSustSub: 'விவசாயம்',
    featFuture: 'சிறந்த',
    featFutureSub: 'எதிர்காலம்',
    sloganLine1: 'சரியான பயிர்',
    sloganLine2: 'வளமான மண்ணிற்கு',
    sloganLine3: 'செழிப்பான அறுவடைக்கு'
  }
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================
const CropRecommendation = ({
  lang: propLang,
  cropInputs: propInputs,
  setCropInputs: propSetInputs,
  cropResult: propResult,
  setCropResult: propSetResult,
  cropLoading: propLoading,
  setCropLoading: propSetLoading,
  onNavigateTab,
  onSelectCropForFertilizer,
  farmDetails,
  embeddedMode = false
}) => {
  // Local state fallbacks for standalone usage (AdminDashboard or direct route)
  const [localLang, setLocalLang] = useState(() => localStorage.getItem('language') || 'en');
  const [localInputs, setLocalInputs] = useState(() => ({
    soilType: farmDetails?.soilType || 'clay'
  }));
  const [localResult, setLocalResult] = useState(null);
  const [localLoading, setLocalLoading] = useState(false);
  const [selectedModalCrop, setSelectedModalCrop] = useState(null);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [activeSelectedCrop, setActiveSelectedCrop] = useState(null);

  const lang = propLang || localLang;
  const t = UI_TEXT[lang] || UI_TEXT.en;
  const cropInputs = propInputs !== undefined ? propInputs : localInputs;
  const setCropInputs = propSetInputs || setLocalInputs;
  const cropResult = propResult !== undefined ? propResult : localResult;
  const setCropResult = propSetResult || setLocalResult;
  const cropLoading = propLoading !== undefined ? propLoading : localLoading;
  const setCropLoading = propSetLoading || setLocalLoading;

  // Sync language with localStorage changes
  useEffect(() => {
    const handleStorage = () => {
      const stored = localStorage.getItem('language');
      if (stored && stored !== localLang) setLocalLang(stored);
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [localLang]);

  const [prevCropResult, setPrevCropResult] = useState(cropResult);
  if (cropResult !== prevCropResult) {
    setPrevCropResult(cropResult);
    if (cropResult?.rankedCrops && cropResult.rankedCrops.length > 0) {
      setActiveSelectedCrop(cropResult.rankedCrops[0]);
    }
  }

  // Execute recommendation request
  const handleGetRecommendation = async (overrideSoil) => {
    const targetSoil = overrideSoil || cropInputs.soilType || 'clay';
    setCropLoading(true);

    try {
      const token = localStorage.getItem('token') || localStorage.getItem('farmerToken');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await apiFetch(`${API_BASE_URL}/api/crop/recommend`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          soilType: targetSoil,
          language: lang
        })
      });

      const json = await res.json();
      if (json.success && json.data) {
        setCropResult(json.data);
        if (json.data.rankedCrops && json.data.rankedCrops.length > 0) {
          setActiveSelectedCrop(json.data.rankedCrops[0]);
        }
      }
    } catch (err) {
      console.error('Error fetching crop recommendation:', err);
    } finally {
      setCropLoading(false);
    }
  };

  const didAutoLoadRef = useRef(false);
  const initialAutoLoadRef = useRef(null);
  useEffect(() => {
    initialAutoLoadRef.current = () => {
      if (!didAutoLoadRef.current && !cropResult && !cropLoading) {
        didAutoLoadRef.current = true;
        handleGetRecommendation(cropInputs.soilType || 'clay');
      }
    };
  });

  // Initial auto-load if no result yet
  useEffect(() => {
    const timer = setTimeout(() => {
      initialAutoLoadRef.current?.();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Soil change handler
  const handleSoilSelect = (soilId) => {
    setCropInputs(prev => ({ ...prev, soilType: soilId }));
    handleGetRecommendation(soilId);
  };

  // Transfer to Fertilizer Recommendation
  const handlePlanFertilizer = (cropItem) => {
    const targetCrop = cropItem || activeSelectedCrop || cropResult?.rankedCrops?.[0];
    const cropName = targetCrop?.fertilizerCropKey || targetCrop?.cropNameEn || (lang === 'ta' ? targetCrop?.cropNameTa : targetCrop?.cropNameEn) || 'Rice';
    const soilType = cropInputs.soilType || 'clay';

    // Persist in sessionStorage with explicit pending flag for safe cross-tab and refresh handoff
    try {
      sessionStorage.setItem('selectedCropForFertilizer', cropName);
      sessionStorage.setItem('selectedSoilForFertilizer', soilType);
      sessionStorage.setItem('fertilizerHandoffPending', 'true');
    } catch { /* sessionStorage unavailable */ }

    if (onSelectCropForFertilizer) {
      onSelectCropForFertilizer(cropName, soilType);
    }

    if (onNavigateTab) {
      onNavigateTab('fertilizer');
    }
  };

  // Current or default auto-analysis data (Documented TNAU/IMD Normals)
  const autoAnalysis = cropResult?.autoAnalysis || {
    season: lang === 'ta' ? 'காரிஃப் / சம்பா (மழைக்காலம்)' : 'Kharif / Samba (Post-Monsoon)',
    seasonStatus: lang === 'ta' ? 'TNAU நாள்காட்டி' : 'TNAU Calendar Assessment',
    temperature: '26 - 32 °C (Agro-normal)',
    temperatureStatus: lang === 'ta' ? 'வரலாற்று சராசரி (TNAU / IMD)' : 'Climatological Normal',
    rainfall: '800 - 1200 mm (Annual normal)',
    rainfallStatus: lang === 'ta' ? 'வரலாற்று சராசரி (IMD / TNAU)' : 'Annual Normal',
    sources: lang === 'ta' ? 'TNAU பயிர் வழிகாட்டி / ICAR-CRIDA / IMD' : 'TNAU Agritech Portal / ICAR-CRIDA / IMD Normals',
    sourcesStatus: lang === 'ta' ? 'ஆவணப்படுத்தப்பட்ட வேளாண் தரவு' : 'Documented Agricultural Data'
  };

  return (
    <div
      style={embeddedMode ? {
        position: 'relative',
        width: '100%',
        padding: '0',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        boxSizing: 'border-box'
      } : {
        position: 'relative',
        width: '100%',
        minHeight: '100vh',
        backgroundImage: `
          linear-gradient(180deg, rgba(6, 78, 59, 0.45) 0%, rgba(6, 78, 59, 0.70) 350px, rgba(240, 253, 244, 0.96) 550px, #f8fafc 100%),
          url("/welcome_hero_bg.jpg")
        `,
        backgroundSize: '100% auto, cover',
        backgroundPosition: 'top center, top center',
        backgroundRepeat: 'no-repeat, no-repeat',
        padding: '24px 20px 80px',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        boxSizing: 'border-box'
      }}
    >
      {/* Decorative leaf overlays */}
      {!embeddedMode && (
        <>
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '260px',
              height: '260px',
              pointerEvents: 'none',
              opacity: 0.15,
              background: 'radial-gradient(circle at 0% 0%, #34d399 0%, transparent 70%)'
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              width: '260px',
              height: '260px',
              pointerEvents: 'none',
              opacity: 0.15,
              background: 'radial-gradient(circle at 100% 0%, #6ee7b7 0%, transparent 70%)'
            }}
          />
        </>
      )}

      {/* Main Container Card */}
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          backgroundColor: '#ffffff',
          borderRadius: '24px',
          boxShadow: '0 20px 40px -15px rgba(6, 78, 59, 0.15), 0 0 1px 1px rgba(6, 78, 59, 0.08)',
          overflow: 'hidden',
          border: '1px solid rgba(226, 232, 240, 0.9)'
        }}
      >
        {/* ================================================================= */}
        {/* HERO BANNER SECTION (Matching Crop Recommendation reference design) */}
        {/* ================================================================= */}
          <>
            <style>{`
              @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@700&display=swap');

              @keyframes agriRecScanRotate {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
              }
              @keyframes agriRecPulseGlow {
                0%, 100% { transform: scale(1); opacity: 0.85; }
                50% { transform: scale(1.15); opacity: 1; }
              }
              .crop-rec-hero-container {
                position: relative;
                background: #032F23;
                border-radius: 20px;
                overflow: hidden;
                min-height: 275px;
                margin: 20px 24px 8px 24px;
                color: #ffffff;
                box-shadow: 0 12px 36px rgba(3, 47, 35, 0.25), 0 2px 8px rgba(0, 0, 0, 0.1);
                border: 1px solid rgba(16, 185, 129, 0.28);
                display: flex;
                align-items: stretch;
              }
              .crop-rec-hero-left {
                flex: 0 0 57%;
                max-width: 57%;
                padding: 26px 20px 26px 30px;
                z-index: 5;
                display: flex;
                flex-direction: column;
                justifyContent: center;
                position: relative;
                background: #032F23;
              }
              .crop-rec-hero-right {
                flex: 0 0 43%;
                max-width: 43%;
                position: relative;
                overflow: hidden;
                min-height: 275px;
                background-image: url("/crop_recommendation_seedling_hero.jpg");
                background-size: cover;
                background-position: center right;
              }
              .crop-rec-hero-ribbon {
                position: absolute;
                top: 0;
                bottom: 0;
                left: -1px;
                width: 65px;
                height: 100%;
                z-index: 4;
                pointer-events: none;
              }
              .crop-rec-benefit-items {
                display: flex;
                gap: 8px;
                align-items: center;
                width: 100%;
                flex-wrap: nowrap;
                justify-content: space-between;
              }
              .crop-rec-benefit-item {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                flex: 1 1 0;
                min-width: 0;
              }
              .crop-rec-divider {
                width: 1px;
                height: 22px;
                background-color: rgba(255, 255, 255, 0.2);
                flex-shrink: 0;
                margin: 0 2px;
              }
              .crop-rec-help-btn {
                position: absolute;
                top: 16px;
                right: 20px;
                z-index: 10;
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 7px 16px;
                background-color: #ffffff;
                border: 1px solid rgba(226, 232, 240, 0.8);
                border-radius: 24px;
                color: #064E3B;
                font-size: 12.5px;
                font-weight: 700;
                cursor: pointer;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15), 0 1px 3px rgba(0, 0, 0, 0.1);
                transition: all 0.2s ease;
              }
              @media (max-width: 1120px) {
                .crop-rec-hero-container {
                  flex-direction: column;
                }
                .crop-rec-hero-left {
                  flex: 1 1 auto;
                  max-width: 100%;
                  padding: 24px 20px;
                }
                .crop-rec-hero-right {
                  flex: 1 1 auto;
                  max-width: 100%;
                  min-height: 260px;
                }
                .crop-rec-hero-ribbon {
                  display: none;
                }
              }
              @media (max-width: 640px) {
                .crop-rec-hero-container {
                  margin: 12px 12px 0 12px;
                  border-radius: 16px;
                }
                .crop-rec-help-btn {
                  top: 12px;
                  right: 12px;
                  padding: 5px 12px;
                  font-size: 11px;
                }
                .crop-rec-hero-left {
                  padding: 44px 16px 20px 16px;
                }
                .crop-rec-title {
                  font-size: 22px !important;
                }
                .crop-rec-benefit-items {
                  display: grid;
                  grid-template-columns: 1fr 1fr;
                  gap: 10px;
                }
                .crop-rec-divider {
                  display: none;
                }
              }
            `}</style>

            <div className="crop-rec-hero-container">
              {/* Subtle background foliage silhouettes */}
              <svg style={{ position: 'absolute', left: '-10px', top: '-10px', opacity: 0.15, pointerEvents: 'none', zIndex: 1 }} width="90" height="90" viewBox="0 0 24 24" fill="#10b981">
                <path d="M11 20A7 7 0 0 1 4 13C4 6 11 3 20 3c0 9-3 16-10 17Z" />
              </svg>
              <svg style={{ position: 'absolute', left: '42%', top: '15px', opacity: 0.18, pointerEvents: 'none', zIndex: 1 }} width="45" height="45" viewBox="0 0 24 24" fill="#34d399">
                <path d="M11 20A7 7 0 0 1 4 13C4 6 11 3 20 3c0 9-3 16-10 17Z" />
              </svg>

              {/* Top-Right "Need Help?" Pill Button matching reference */}
              <button
                onClick={() => setShowHelpModal(true)}
                className="crop-rec-help-btn"
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f0fdf4';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 6px 16px rgba(16, 185, 129, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#ffffff';
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15), 0 1px 3px rgba(0, 0, 0, 0.1)';
                }}
              >
                <span style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  backgroundColor: '#10B981',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '11px',
                  fontWeight: '800'
                }}>
                  ?
                </span>
                <span>{t.needHelp}</span>
              </button>

              {/* Left Section: Title, Subtitle, Four Benefit Items */}
              <div className="crop-rec-hero-left">
                {/* Brand Row: Seedling Mound Icon + Heading */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '8px' }}>
                  <div style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '14px',
                    backgroundColor: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.15)',
                    flexShrink: 0
                  }}>
                    <svg width="34" height="34" viewBox="0 0 32 32" fill="none">
                      <path d="M16 23V14" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" />
                      <path d="M16 14C12 11 11 6 16 4C19 6 19 11 16 14Z" fill="#22c55e" stroke="#16a34a" strokeWidth="1.2" />
                      <path d="M16 16C19 13 23 12 25 14C24 17 20 18 16 16Z" fill="#4ade80" stroke="#16a34a" strokeWidth="1.2" />
                      <path d="M8 26C8 23 11.5 21.5 16 21.5C20.5 21.5 24 23 24 26" fill="#854d0e" />
                      <ellipse cx="16" cy="26" rx="8" ry="1.5" fill="#713f12" />
                    </svg>
                  </div>

                  <div>
                    <h1
                      className="crop-rec-title"
                      style={{
                        margin: 0,
                        fontSize: '30px',
                        fontWeight: '800',
                        letterSpacing: '-0.5px',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px'
                      }}
                    >
                      <span>
                        {lang === 'ta' ? (
                          <>பயிர் <span style={{ color: '#84CC16' }}>பரிந்துரை</span></>
                        ) : (
                          <>Crop <span style={{ color: '#84CC16' }}>Recommendation</span></>
                        )}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="#84cc16" style={{ filter: 'drop-shadow(0 2px 5px rgba(132, 204, 22, 0.5))' }}>
                          <path d="M11 20A7 7 0 0 1 4 13C4 6 11 3 20 3c0 9-3 16-10 17Z" />
                          <path d="M16 11a4.5 4.5 0 0 1-2.5-4C13.5 4.5 16 3 19 3c0 3-1.5 5.5-3 8Z" fill="#4ade80" />
                        </svg>
                      </span>
                    </h1>

                    <p style={{
                      margin: '5px 0 0 0',
                      fontSize: '13.5px',
                      color: '#E2E8F0',
                      fontWeight: '500',
                      letterSpacing: '-0.1px'
                    }}>
                      {t.heroSub}
                    </p>
                  </div>
                </div>

                <div style={{ height: '18px' }} />

                {/* Four Horizontally Aligned Benefit Items */}
                <div className="crop-rec-benefit-items">
                  {/* Benefit 1: Soil-Specific Recommendations */}
                  <div className="crop-rec-benefit-item" title="Soil-Specific Recommendations">
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #92400e 0%, #78350f 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 0 10px rgba(180, 83, 9, 0.65)',
                      flexShrink: 0
                    }}>
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 10v6" />
                        <path d="M9 13a3 3 0 0 1 6 0" />
                        <path d="M5 20c2-2 4-2 7-2s5 0 7 2" />
                      </svg>
                    </div>
                    <span style={{ fontSize: '10.5px', fontWeight: '700', color: '#ffffff', lineHeight: '1.25' }}>
                      {t.featSoil}<br />{t.featSoilSub}
                    </span>
                  </div>

                  <div className="crop-rec-divider" />

                  {/* Benefit 2: Higher Productivity */}
                  <div className="crop-rec-benefit-item" title="Higher Productivity">
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 0 10px rgba(16, 185, 129, 0.65)',
                      flexShrink: 0
                    }}>
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 22v-8" />
                        <path d="M7 10c0-3.5 2.5-6 5-6s5 2.5 5 6-2.5 5-5 5" />
                        <path d="M4 14c2-1 4-1 6 0" />
                      </svg>
                    </div>
                    <span style={{ fontSize: '10.5px', fontWeight: '700', color: '#ffffff', lineHeight: '1.25' }}>
                      {t.featProd}<br />{t.featProdSub}
                    </span>
                  </div>

                  <div className="crop-rec-divider" />

                  {/* Benefit 3: Sustainable Farming */}
                  <div className="crop-rec-benefit-item" title="Sustainable Farming">
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 0 10px rgba(245, 158, 11, 0.65)',
                      flexShrink: 0
                    }}>
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="20" x2="18" y2="10" />
                        <line x1="12" y1="20" x2="12" y2="4" />
                        <line x1="6" y1="20" x2="6" y2="14" />
                      </svg>
                    </div>
                    <span style={{ fontSize: '10.5px', fontWeight: '700', color: '#ffffff', lineHeight: '1.25' }}>
                      {t.featSust}<br />{t.featSustSub}
                    </span>
                  </div>

                  <div className="crop-rec-divider" />

                  {/* Benefit 4: Better Future */}
                  <div className="crop-rec-benefit-item" title="Better Future">
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 0 10px rgba(13, 148, 136, 0.65)',
                      flexShrink: 0
                    }}>
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 20A7 7 0 0 1 4 13C4 6 11 3 20 3c0 9-3 16-10 17Z" />
                        <path d="M4 21c4-4 8-7 13-11" />
                      </svg>
                    </div>
                    <span style={{ fontSize: '10.5px', fontWeight: '700', color: '#ffffff', lineHeight: '1.25' }}>
                      {t.featFuture}<br />{t.featFutureSub}
                    </span>
                  </div>
                </div>
              </div>

              {/* Center/Right Section: Photographic Seedling + Diagnostic HUD + Far-Right Slogan */}
              <div className="crop-rec-hero-right">
                {/* Sweeping emerald green curved transition ribbon */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="crop-rec-hero-ribbon"
                  style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '65px', height: '100%', zIndex: 4, pointerEvents: 'none' }}
                >
                  <path d="M0,0 Q40,45 12,75 T42,100 L0,100 Z" fill="#032F23" />
                  <path d="M0,0 Q40,45 12,75 T42,100" fill="none" stroke="#10b981" strokeWidth="2.8" />
                  <path d="M3,0 Q43,45 15,75 T45,100" fill="none" stroke="#34d399" strokeWidth="1" opacity="0.6" />
                </svg>

                {/* Subtle dark vignette on right for slogan legibility */}
                <div style={{
                  position: 'absolute',
                  right: 0,
                  top: 0,
                  bottom: 0,
                  width: '65%',
                  background: 'linear-gradient(270deg, rgba(3, 47, 35, 0.92) 0%, rgba(3, 47, 35, 0.65) 50%, transparent 100%)',
                  pointerEvents: 'none',
                  zIndex: 3
                }} />

                {/* Diagnostic HUD Rings & 4 Sensor Badges over the seedling */}
                <div style={{
                  position: 'absolute',
                  left: '34%',
                  top: '56%',
                  transform: 'translate(-50%, -50%)',
                  width: '180px',
                  height: '180px',
                  pointerEvents: 'none',
                  zIndex: 3
                }}>
                  {/* Rotating dashed HUD reticle */}
                  <svg width="180" height="180" viewBox="0 0 100 100" style={{ animation: 'agriRecScanRotate 24s linear infinite' }}>
                    <circle cx="50" cy="50" r="46" fill="none" stroke="#10b981" strokeWidth="1.2" strokeDasharray="3 4" opacity="0.8" />
                    <circle cx="50" cy="50" r="38" fill="none" stroke="#34d399" strokeWidth="0.8" strokeDasharray="6 6" opacity="0.5" />
                    <circle cx="50" cy="50" r="28" fill="rgba(16, 185, 129, 0.05)" stroke="#6ee7b7" strokeWidth="0.9" />
                    {/* Crosshair ticks */}
                    <line x1="50" y1="2" x2="50" y2="8" stroke="#34d399" strokeWidth="1.6" />
                    <line x1="50" y1="92" x2="50" y2="98" stroke="#34d399" strokeWidth="1.6" />
                    <line x1="2" y1="50" x2="8" y2="50" stroke="#34d399" strokeWidth="1.6" />
                    <line x1="92" y1="50" x2="98" y2="50" stroke="#34d399" strokeWidth="1.6" />
                  </svg>

                  {/* Satellite 1 (Top-Left): Water Droplet 💧 */}
                  <div style={{
                    position: 'absolute',
                    top: '8px',
                    left: '8px',
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(2, 132, 199, 0.85)',
                    border: '1.5px solid #38bdf8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 10px rgba(56, 189, 248, 0.8)'
                  }}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="#ffffff">
                      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                    </svg>
                  </div>

                  {/* Satellite 2 (Top-Right): Sun Radiance ☀️ */}
                  <div style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(217, 119, 6, 0.85)',
                    border: '1.5px solid #fbbf24',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 10px rgba(251, 191, 36, 0.8)'
                  }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round">
                      <circle cx="12" cy="12" r="4" fill="#ffffff" />
                      <line x1="12" y1="2" x2="12" y2="4" />
                      <line x1="12" y1="20" x2="12" y2="22" />
                      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                      <line x1="2" y1="12" x2="4" y2="12" />
                      <line x1="20" y1="12" x2="22" y2="12" />
                    </svg>
                  </div>

                  {/* Satellite 3 (Bottom-Left): Temperature 🌡️ */}
                  <div style={{
                    position: 'absolute',
                    bottom: '8px',
                    left: '8px',
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(13, 148, 136, 0.85)',
                    border: '1.5px solid #34d399',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 10px rgba(52, 211, 153, 0.8)'
                  }}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
                    </svg>
                  </div>

                  {/* Satellite 4 (Bottom-Right): N-P-K Nutrients ⚗️ */}
                  <div style={{
                    position: 'absolute',
                    bottom: '8px',
                    right: '8px',
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(16, 185, 129, 0.85)',
                    border: '1.5px solid #6ee7b7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 10px rgba(110, 231, 183, 0.8)'
                  }}>
                    <span style={{ fontSize: '8.5px', fontWeight: '900', color: '#ffffff', letterSpacing: '-0.5px' }}>NPK</span>
                  </div>
                </div>

                {/* Far-Right Slogan matching reference typography and layout */}
                <div style={{
                  position: 'absolute',
                  right: '24px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  textAlign: 'right',
                  zIndex: 4,
                  maxWidth: '260px'
                }}>
                  <div style={{
                    fontFamily: "'Caveat', 'Segoe Script', 'Brush Script MT', cursive, sans-serif",
                    fontSize: '26px',
                    fontWeight: '700',
                    lineHeight: '1.22',
                    textShadow: '0 2px 10px rgba(0, 0, 0, 0.95), 0 1px 3px rgba(0, 0, 0, 0.9)',
                    letterSpacing: '0.2px'
                  }}>
                    <div style={{ color: '#ffffff' }}>{t.sloganLine1}</div>
                    <div style={{ color: '#ffffff' }}>{t.sloganLine2}</div>
                    <div style={{ color: '#84CC16', display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end', marginTop: '2px' }}>
                      <span>{t.sloganLine3}</span>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="#84cc16" style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.6))' }}>
                        <path d="M11 20A7 7 0 0 1 4 13C4 6 11 3 20 3c0 9-3 16-10 17Z" />
                        <path d="M4 21c4-4 8-7 13-11" stroke="#032F23" strokeWidth="1.5" />
                      </svg>
                    </div>
                  </div>
                  {/* Subtle curved underline flourish */}
                  <svg width="140" height="12" viewBox="0 0 140 12" style={{ marginTop: '3px', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.6))' }}>
                    <path d="M5,4 Q70,12 135,2" fill="none" stroke="#84cc16" strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
            </div>
          </>

        {/* ================================================================= */}
        {/* TOP SECTION: Soil Selector + Automatic Analysis Cards */}
        {/* ================================================================= */}
        <div style={{ padding: '28px 32px 24px', backgroundColor: '#fcfdfd' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(280px, 340px) 1fr',
              gap: '24px',
              alignItems: 'stretch'
            }}
            className="crop-top-grid"
          >
            {/* Left Card: Soil Type Selector */}
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1.5px solid #e2e8f0',
                borderRadius: '18px',
                padding: '20px 22px',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.03)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                  <span style={{ fontSize: '18px' }}>🪴</span>
                  <span style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b' }}>
                    {t.selectSoilTitle}
                  </span>
                </div>

                <div style={{ position: 'relative' }}>
                  <select
                    value={cropInputs.soilType || 'clay'}
                    onChange={(e) => handleSoilSelect(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      fontSize: '14px',
                      fontWeight: '700',
                      color: '#0f172a',
                      backgroundColor: '#ffffff',
                      border: '2px solid #10b981',
                      borderRadius: '12px',
                      outline: 'none',
                      cursor: 'pointer',
                      appearance: 'none',
                      backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23059669' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e")`,
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'right 14px center',
                      backgroundSize: '16px'
                    }}
                  >
                    {SOIL_OPTIONS.map((soil) => (
                      <option key={soil.id} value={soil.id}>
                        {soil.icon} {lang === 'ta' ? soil.ta : soil.en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                style={{
                  marginTop: '16px',
                  padding: '10px 14px',
                  backgroundColor: '#f0fdf4',
                  borderRadius: '10px',
                  border: '1px solid #bbf7d0',
                  fontSize: '12px',
                  color: '#166534',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <span>ℹ️</span>
                <span>
                  {SOIL_OPTIONS.find(s => s.id === (cropInputs.soilType || 'clay'))?.[lang === 'ta' ? 'descTa' : 'descEn']}
                </span>
              </div>
            </div>

            {/* Right Card: Automatic Analysis (Season, Temperature, Rainfall, Sources) */}
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1.5px solid #e2e8f0',
                borderRadius: '18px',
                padding: '20px 22px',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.03)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <span style={{ fontSize: '18px' }}>🤖</span>
                <span style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b' }}>
                  {t.autoAnalysisTitle}
                </span>
                <span style={{ fontSize: '11px', fontWeight: '600', color: '#059669', backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '12px' }}>
                  {lang === 'ta' ? 'வேளாண் சராசரிகள்' : 'Agro-Climatic Normals'}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '14px'
                }}
              >
                {/* 1. Season Card (Blue Theme) */}
                <div
                  style={{
                    backgroundColor: '#f8fafc',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <span style={{ fontSize: '16px' }}>📅</span>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>
                      {t.season}
                    </span>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', marginBottom: '8px' }}>
                    {autoAnalysis.season}
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: '700',
                      color: '#059669',
                      backgroundColor: '#ecfdf5',
                      padding: '3px 8px',
                      borderRadius: '8px',
                      width: 'fit-content'
                    }}
                  >
                    ✓ {autoAnalysis.seasonStatus || t.autoAssessed}
                  </div>
                </div>

                {/* 2. Temperature Card (Warm Amber Theme) */}
                <div
                  style={{
                    backgroundColor: '#fffbeb',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    border: '1px solid #fef3c7',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <span style={{ fontSize: '16px' }}>🌡️</span>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#92400e' }}>
                      {t.temp}
                    </span>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: '800', color: '#78350f', marginBottom: '8px' }}>
                    {autoAnalysis.temperature}
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: '700',
                      color: '#059669',
                      backgroundColor: '#ecfdf5',
                      padding: '3px 8px',
                      borderRadius: '8px',
                      width: 'fit-content'
                    }}
                  >
                    ✓ {autoAnalysis.temperatureStatus || t.verifiedData}
                  </div>
                </div>

                {/* 3. Rainfall Card (Teal Theme) */}
                <div
                  style={{
                    backgroundColor: '#f0fdfa',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    border: '1px solid #ccfbf1',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <span style={{ fontSize: '16px' }}>🌧️</span>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#115e59' }}>
                      {t.rain}
                    </span>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: '800', color: '#134e4a', marginBottom: '8px' }}>
                    {autoAnalysis.rainfall}
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: '700',
                      color: '#059669',
                      backgroundColor: '#ecfdf5',
                      padding: '3px 8px',
                      borderRadius: '8px',
                      width: 'fit-content'
                    }}
                  >
                    ✓ {autoAnalysis.rainfallStatus || t.verifiedData}
                  </div>
                </div>

                {/* 4. Agricultural Sources (Soft Purple Theme) */}
                <div
                  style={{
                    backgroundColor: '#faf5ff',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    border: '1px solid #f3e8ff',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <span style={{ fontSize: '16px' }}>📖</span>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#6b21a8' }}>
                      {t.sources}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#581c87', marginBottom: '8px', lineHeight: 1.3 }}>
                    {autoAnalysis.sources || t.sourcesLabel}
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: '700',
                      color: '#059669',
                      backgroundColor: '#ecfdf5',
                      padding: '3px 8px',
                      borderRadius: '8px',
                      width: 'fit-content'
                    }}
                  >
                    ✓ {autoAnalysis.sourcesStatus || t.reliableSources}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Prominent Get Crop Recommendation Button */}
          <div style={{ marginTop: '22px' }}>
            <button
              onClick={() => handleGetRecommendation()}
              disabled={cropLoading}
              style={{
                width: '100%',
                padding: '16px 24px',
                borderRadius: '14px',
                backgroundColor: '#047857',
                backgroundImage: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                color: '#ffffff',
                border: 'none',
                fontSize: '16px',
                fontWeight: '800',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                cursor: cropLoading ? 'not-allowed' : 'pointer',
                boxShadow: '0 8px 20px -4px rgba(5, 150, 105, 0.4)',
                transition: 'all 0.2s ease',
                letterSpacing: '0.01em'
              }}
              onMouseEnter={(e) => { if (!cropLoading) e.currentTarget.style.filter = 'brightness(1.08)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.filter = 'brightness(1)'; }}
            >
              {cropLoading ? (
                <>
                  <div
                    style={{
                      width: '18px',
                      height: '18px',
                      border: '2.5px solid rgba(255,255,255,0.4)',
                      borderTopColor: '#ffffff',
                      borderRadius: '50%',
                      animation: 'spin 0.8s linear infinite'
                    }}
                  />
                  <span>{t.btnLoading}</span>
                </>
              ) : (
                <>
                  <span style={{ fontSize: '18px' }}>🌱</span>
                  <span>{t.btnGetRecommendation} &gt;</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* RANKED CROPS SECTION (3 Cards from Reference Image) */}
        {/* ================================================================= */}
        {cropResult?.rankedCrops && cropResult.rankedCrops.length > 0 && (
          <div style={{ padding: '32px 32px 24px', borderTop: '1px solid #f1f5f9' }}>
            {/* Header row */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '22px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '20px' }}>🍃</span>
                <h2 style={{ margin: 0, fontSize: '19px', fontWeight: '800', color: '#0f172a' }}>
                  {t.recommendedHeading}
                </h2>
              </div>

              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  padding: '6px 14px',
                  borderRadius: '20px',
                  color: '#065f46',
                  fontSize: '12.5px',
                  fontWeight: '700'
                }}
              >
                <span>📊</span>
                <span>★ {t.topCropsBadge}</span>
              </div>
            </div>

            {/* 3 Ranked Cards Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
                gap: '22px'
              }}
            >
              {cropResult.rankedCrops.slice(0, 3).map((crop, idx) => {
                const isSelected = activeSelectedCrop?.cropNameEn === crop.cropNameEn;
                const isRankOne = crop.rank === 1;

                return (
                  <div
                    key={crop.cropNameEn || idx}
                    onClick={() => setActiveSelectedCrop(crop)}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '18px',
                      border: isSelected
                        ? '2.5px solid #10b981'
                        : isRankOne
                        ? '2px solid #facc15'
                        : '1.5px solid #e2e8f0',
                      boxShadow: isSelected
                        ? '0 12px 28px -6px rgba(16, 185, 129, 0.25)'
                        : '0 4px 16px rgba(15, 23, 42, 0.05)',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      cursor: 'pointer',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
                  >
                    {/* Rank Badge Header */}
                    <div
                      style={{
                        padding: '12px 18px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: isRankOne ? '#fefce8' : '#f8fafc',
                        borderBottom: '1px solid #f1f5f9'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '50%',
                            backgroundColor: isRankOne ? '#eab308' : idx === 1 ? '#0284c7' : '#059669',
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '13px',
                            fontWeight: '900'
                          }}
                        >
                          {crop.rank}
                        </div>
                        {isRankOne && (
                          <span style={{ fontSize: '12.5px', fontWeight: '800', color: '#854d0e' }}>
                            👑 {t.bestMatch}
                          </span>
                        )}
                      </div>

                      {isSelected && (
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#059669',
                            backgroundColor: '#ecfdf5',
                            padding: '2px 8px',
                            borderRadius: '10px'
                          }}
                        >
                          ✓ Selected
                        </span>
                      )}
                    </div>

                    {/* Crop Image */}
                    {(() => {
                      const imgMeta = getCropImage(crop.cropNameEn || crop.cropNameTa, lang);
                      const finalImageSrc = crop.image || imgMeta.imageSrc || CROP_PLACEHOLDER.imageSrc;
                      const finalAlt = lang === 'ta' ? (crop.cropNameTa || imgMeta.alt) : (crop.cropNameEn || imgMeta.alt);
                      return (
                        <div style={{ position: 'relative', width: '100%', height: '160px', overflow: 'hidden' }}>
                          <img
                            src={finalImageSrc}
                            alt={finalAlt}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              transition: 'transform 0.4s ease'
                            }}
                            onError={(e) => {
                              if (e.currentTarget.src !== CROP_PLACEHOLDER.imageSrc) {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = CROP_PLACEHOLDER.imageSrc;
                              }
                            }}
                          />
                          <div
                            style={{
                              position: 'absolute',
                              bottom: 0,
                              left: 0,
                              right: 0,
                              height: '40px',
                              background: 'linear-gradient(transparent, rgba(0,0,0,0.4))'
                            }}
                          />
                          <span
                            style={{
                              position: 'absolute',
                              top: '8px',
                              right: '8px',
                              fontSize: '10px',
                              fontWeight: '700',
                              color: '#ffffff',
                              backgroundColor: 'rgba(6, 78, 59, 0.75)',
                              padding: '2px 7px',
                              borderRadius: '4px',
                              pointerEvents: 'none',
                              backdropFilter: 'blur(3px)',
                              letterSpacing: '0.3px'
                            }}
                          >
                            📷 Verified Photo
                          </span>
                        </div>
                      );
                    })()}

                    {/* Card Body */}
                    <div style={{ padding: '16px 18px 20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <h3
                        style={{
                          margin: '0 0 6px',
                          fontSize: '18px',
                          fontWeight: '800',
                          color: '#0f172a',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between'
                        }}
                      >
                        <span>{lang === 'ta' ? crop.cropNameTa : crop.cropNameEn}</span>
                        <span style={{ color: '#059669', fontSize: '15px' }}>&gt;</span>
                      </h3>

                      <p
                        style={{
                          margin: '0 0 16px',
                          fontSize: '12.5px',
                          color: '#475569',
                          lineHeight: 1.45,
                          minHeight: '36px'
                        }}
                      >
                        {lang === 'ta' ? crop.reasonTa : crop.reasonEn}
                      </p>

                      {/* 4 Structured Spec Rows */}
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                          marginBottom: '18px',
                          backgroundColor: '#f8fafc',
                          borderRadius: '12px',
                          padding: '12px 14px',
                          border: '1px solid #f1f5f9'
                        }}
                      >
                        {/* 1. Suitable Season */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                          <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            📅 {t.suitableSeason}:
                          </span>
                          <strong style={{ color: '#0f172a' }}>
                            {lang === 'ta' ? crop.suitableSeasonTa : crop.suitableSeasonEn}
                          </strong>
                        </div>

                        {/* 2. Growing Duration */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                          <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            🍃 {t.duration}:
                          </span>
                          <strong style={{ color: '#0f172a' }}>
                            {lang === 'ta' ? crop.growingDurationTa : crop.growingDurationEn}
                          </strong>
                        </div>

                        {/* 3. Water Requirement */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                          <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            💧 {t.waterReq}:
                          </span>
                          <strong style={{ color: '#0f172a' }}>
                            {lang === 'ta' ? crop.waterRequirementTa : crop.waterRequirementEn}
                          </strong>
                        </div>

                        {/* 4. Seed Rate */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                          <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            🪴 {t.seedRate}:
                          </span>
                          <strong style={{ color: '#0f172a' }}>
                            {lang === 'ta' ? crop.seedRateTa : crop.seedRateEn}
                          </strong>
                        </div>
                      </div>

                      {/* View Full Details Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedModalCrop(crop);
                        }}
                        style={{
                          marginTop: 'auto',
                          width: '100%',
                          padding: '10px 14px',
                          backgroundColor: '#ffffff',
                          border: '1.5px solid #cbd5e1',
                          borderRadius: '10px',
                          color: '#334155',
                          fontSize: '13px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.borderColor = '#94a3b8'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
                      >
                        {t.viewDetails} &gt;
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 4 AGRONOMIC INFORMATION CARDS (Why, Suitable, Guidance, Sources) */}
        {/* ================================================================= */}
        {cropResult && (
          <div style={{ padding: '24px 32px 28px', backgroundColor: '#fcfdfd', borderTop: '1px solid #f1f5f9' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '20px'
              }}
            >
              {/* 1. Why These Crops? (Green Theme) */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  padding: '20px',
                  border: '1.5px solid #a7f3d0',
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.05)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                  <span style={{ fontSize: '18px' }}>🍃</span>
                  <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: '#065f46' }}>
                    {t.whyTheseCrops}
                  </h4>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(lang === 'ta' ? (cropResult.whyTheseCropsTa || cropResult.whyTheseCrops) : cropResult.whyTheseCropsEn || cropResult.whyTheseCrops)?.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12.5px', color: '#166534', lineHeight: 1.4 }}>
                      <span style={{ color: '#059669', fontWeight: 'bold' }}>✓</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Suitable Conditions (Blue Theme) */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  padding: '20px',
                  border: '1.5px solid #bae6fd',
                  boxShadow: '0 4px 12px rgba(14, 165, 233, 0.05)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                  <span style={{ fontSize: '18px' }}>⚙️</span>
                  <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: '#0369a1' }}>
                    {t.suitableConditions}
                  </h4>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(lang === 'ta' ? (cropResult.suitableConditionsTa || cropResult.suitableConditions) : cropResult.suitableConditionsEn || cropResult.suitableConditions)?.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12.5px', color: '#075985', lineHeight: 1.4 }}>
                      <span style={{ color: '#0284c7', fontWeight: 'bold' }}>✓</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Growing Guidance (Warm Amber Theme) */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  padding: '20px',
                  border: '1.5px solid #fde68a',
                  boxShadow: '0 4px 12px rgba(245, 158, 11, 0.05)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                  <span style={{ fontSize: '18px' }}>💡</span>
                  <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: '#92400e' }}>
                    {t.growingGuidance}
                  </h4>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(lang === 'ta' ? (cropResult.growingGuidanceTa || cropResult.growingGuidance) : cropResult.growingGuidanceEn || cropResult.growingGuidance)?.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12.5px', color: '#78350f', lineHeight: 1.4 }}>
                      <span style={{ color: '#d97706', fontWeight: 'bold' }}>✓</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4. Data Sources (Soft Purple Theme) */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  padding: '20px',
                  border: '1.5px solid #e9d5ff',
                  boxShadow: '0 4px 12px rgba(168, 85, 247, 0.05)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                  <span style={{ fontSize: '18px' }}>📖</span>
                  <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: '#6b21a8' }}>
                    {t.dataSources}
                  </h4>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {cropResult.dataSources?.map((ds, idx) => (
                    <a
                      key={idx}
                      href={ds.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px',
                        fontSize: '12.5px',
                        color: '#6b21a8',
                        textDecoration: 'none',
                        lineHeight: 1.4
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.textDecoration = 'underline'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.textDecoration = 'none'; }}
                    >
                      <span style={{ color: '#9333ea', fontWeight: 'bold' }}>✓</span>
                      <span>{ds.name}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* BOTTOM INFO & ACTION BAR (Matching reference image) */}
        {/* ================================================================= */}
        <div
          style={{
            padding: '20px 32px',
            backgroundColor: '#f8fafc',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px'
          }}
        >
          {/* Informational Message */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              flex: '1 1 450px'
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: '#e0f2fe',
                color: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '16px',
                flexShrink: 0
              }}
            >
              ℹ️
            </div>
            <p style={{ margin: 0, fontSize: '12.5px', color: '#475569', lineHeight: 1.45 }}>
              {t.disclaimerNote}
            </p>
          </div>

          {/* Plan Fertilizer Orange Button */}
          <button
            onClick={() => handlePlanFertilizer()}
            style={{
              padding: '12px 24px',
              borderRadius: '12px',
              backgroundColor: '#ea580c',
              backgroundImage: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
              color: '#ffffff',
              border: 'none',
              fontSize: '14px',
              fontWeight: '800',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px rgba(234, 88, 12, 0.35)',
              transition: 'all 0.2s ease',
              whiteSpace: 'nowrap'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.filter = 'brightness(1.08)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.filter = 'brightness(1)'; }}
          >
            <span>🌱</span>
            <span>{t.planFertilizerBtn} &gt;</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* MODAL: VIEW FULL DETAILS */}
      {/* ================================================================= */}
      {selectedModalCrop && (
        <div
          onClick={() => setSelectedModalCrop(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '560px',
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
              border: '1px solid #e2e8f0',
              animation: 'fadeIn 0.2s ease-out'
            }}
          >
            {/* Modal Header */}
            {(() => {
              const modalMeta = getCropImage(selectedModalCrop.cropNameEn || selectedModalCrop.cropNameTa, lang);
              const modalImageSrc = selectedModalCrop.image || modalMeta.imageSrc || CROP_PLACEHOLDER.imageSrc;
              const modalAlt = lang === 'ta' ? (selectedModalCrop.cropNameTa || modalMeta.alt) : (selectedModalCrop.cropNameEn || modalMeta.alt);
              return (
                <div style={{ position: 'relative', height: '180px' }}>
                  <img
                    src={modalImageSrc}
                    alt={modalAlt}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={(e) => {
                      if (e.currentTarget.src !== CROP_PLACEHOLDER.imageSrc) {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = CROP_PLACEHOLDER.imageSrc;
                      }
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 60%)'
                    }}
                  />
                  <button
                    onClick={() => setSelectedModalCrop(null)}
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(0,0,0,0.5)',
                      color: '#ffffff',
                      border: 'none',
                      fontSize: '16px',
                      cursor: 'pointer'
                    }}
                  >
                    ✕
                  </button>
                  <div style={{ position: 'absolute', bottom: '16px', left: '20px', right: '20px' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: '800',
                        color: '#ffffff',
                        backgroundColor: 'rgba(5, 150, 105, 0.85)',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}
                    >
                      {selectedModalCrop.isBestMatch ? t.bestMatch : `#${selectedModalCrop.rank}`} • 📷 Verified Photo
                    </span>
                    <h2 style={{ margin: '6px 0 0', fontSize: '22px', fontWeight: '800', color: '#ffffff' }}>
                      {lang === 'ta' ? selectedModalCrop.cropNameTa : selectedModalCrop.cropNameEn}
                    </h2>
                  </div>
                </div>
              );
            })()}


            {/* Modal Content */}
            <div style={{ padding: '20px 24px' }}>
              <p style={{ margin: '0 0 18px', fontSize: '13.5px', color: '#475569', lineHeight: 1.5 }}>
                {lang === 'ta' ? selectedModalCrop.reasonTa : selectedModalCrop.reasonEn}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div style={{ backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '700' }}>{t.suitableSeason}</div>
                  <div style={{ fontSize: '13px', color: '#0f172a', fontWeight: '800', marginTop: '2px' }}>
                    {lang === 'ta' ? selectedModalCrop.suitableSeasonTa : selectedModalCrop.suitableSeasonEn}
                  </div>
                </div>

                <div style={{ backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '700' }}>{t.duration}</div>
                  <div style={{ fontSize: '13px', color: '#0f172a', fontWeight: '800', marginTop: '2px' }}>
                    {lang === 'ta' ? selectedModalCrop.growingDurationTa : selectedModalCrop.growingDurationEn}
                  </div>
                </div>

                <div style={{ backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '700' }}>{t.waterReq}</div>
                  <div style={{ fontSize: '13px', color: '#0f172a', fontWeight: '800', marginTop: '2px' }}>
                    {lang === 'ta' ? selectedModalCrop.waterRequirementTa : selectedModalCrop.waterRequirementEn}
                  </div>
                </div>

                <div style={{ backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '700' }}>{t.seedRate}</div>
                  <div style={{ fontSize: '13px', color: '#0f172a', fontWeight: '800', marginTop: '2px' }}>
                    {lang === 'ta' ? selectedModalCrop.seedRateTa : selectedModalCrop.seedRateEn}
                  </div>
                </div>
              </div>

              {selectedModalCrop.fullDetails && (
                <div style={{ backgroundColor: '#f0fdf4', padding: '12px 14px', borderRadius: '12px', border: '1px solid #bbf7d0', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontSize: '12.5px', color: '#166534' }}>
                    <strong>🌱 {t.modalSowingDepth}:</strong> {lang === 'ta' ? selectedModalCrop.fullDetails.sowingDepthTa : selectedModalCrop.fullDetails.sowingDepthEn}
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#166534' }}>
                    <strong>💧 {t.modalIrrigation}:</strong> {lang === 'ta' ? selectedModalCrop.fullDetails.irrigationTa : selectedModalCrop.fullDetails.irrigationEn}
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#166534' }}>
                    <strong>🌾 {t.modalYield}:</strong> {lang === 'ta' ? selectedModalCrop.fullDetails.averageYieldTa : selectedModalCrop.fullDetails.averageYieldEn}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={() => setSelectedModalCrop(null)}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '10px',
                    backgroundColor: '#f1f5f9',
                    border: 'none',
                    color: '#475569',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  {t.helpClose}
                </button>
                <button
                  onClick={() => {
                    handlePlanFertilizer(selectedModalCrop);
                    setSelectedModalCrop(null);
                  }}
                  style={{
                    flex: 2,
                    padding: '12px',
                    borderRadius: '10px',
                    backgroundColor: '#ea580c',
                    border: 'none',
                    color: '#ffffff',
                    fontWeight: '800',
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  🌱 {t.planForThisCrop} &gt;
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: NEED HELP? */}
      {/* ================================================================= */}
      {showHelpModal && (
        <div
          onClick={() => setShowHelpModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '520px',
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              padding: '24px 28px',
              border: '1px solid #e2e8f0'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '22px' }}>🌱</span>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>
                  {t.helpTitle}
                </h3>
              </div>
              <button
                onClick={() => setShowHelpModal(false)}
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  backgroundColor: '#f1f5f9',
                  border: 'none',
                  fontSize: '14px',
                  color: '#475569',
                  cursor: 'pointer'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13.5px', color: '#334155', lineHeight: 1.55 }}>
              <p style={{ margin: 0 }}>{t.helpP1}</p>
              <p style={{ margin: 0 }}>{t.helpP2}</p>
              <p style={{ margin: 0 }}>{t.helpP3}</p>
            </div>

            <div style={{ marginTop: '22px', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowHelpModal(false)}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#047857',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: '700',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                {t.helpClose}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Responsive Stylesheet */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.96); }
          to { opacity: 1; transform: scale(1); }
        }
        @media (max-width: 900px) {
          .crop-top-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default CropRecommendation;
