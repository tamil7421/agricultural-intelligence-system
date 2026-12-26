import { useState } from 'react';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';

const CropDiseaseDetector = ({ 
  lang = 'en', 
  selectedFile: propSelectedFile, 
  setSelectedFile: propSetSelectedFile, 
  result: propResult, 
  setResult: propSetResult, 
  loading: propLoading, 
  setLoading: propSetLoading,
  onNavigateTab
}) => {
  // Self-managed state if not supplied by parent
  const [localFile, setLocalFile] = useState(null);
  const [localResult, setLocalResult] = useState(null);
  const [localLoading, setLocalLoading] = useState(false);

  const selectedFile = propSelectedFile !== undefined ? propSelectedFile : localFile;
  const setSelectedFile = propSetSelectedFile || setLocalFile;
  const result = propResult !== undefined ? propResult : localResult;
  const setResult = propSetResult || setLocalResult;
  const loading = propLoading !== undefined ? propLoading : localLoading;
  const setLoading = propSetLoading || setLocalLoading;

  const t = {
    en: {
      tabDetection: "Crop Disease Detector",
      heroSub: "Detect Diseases Early | Get Expert Recommendations | Increase Yield",
      featAI: "AI-Powered Detection",
      featInstant: "Instant Analysis",
      featExpert: "Expert Solutions",
      featYield: "Higher Yield Better Profit",
      heroMotto1: "Healthy Plants",
      heroMotto2: "Prosperous Farmers",
      heroMotto3: "Brighter Tomorrow",
      uploadLeaf: "Upload Leaf Image for Analysis",
      uploadSub: "Upload a clear image of the affected leaf (JPG, PNG). Our AI will analyze the disease and provide instant recommendations.",
      dragDrop: "Drag & Drop an Image Here",
      lblOr: "or",
      btnChooseFile: "Choose File",
      lblSelected: "Selected",
      supportsText: "Supports: JPG, PNG | Max size: 5MB",
      aiNote: "Our AI will detect the disease and show detailed results",
      btnAnalyze: "Analyze Leaf",
      btnAnalyzing: "Analyzing Leaf...",
      lblCropName: "Crop Affected",
      lblStatus: "Status / Disease",
      lblCropConfidence: "Crop Match",
      lblDiseaseConfidence: "Disease Confidence",
      lblHealthConfidence: "Plant Health Score",
      statusHealthy: "Healthy Plant",
      statusDiseaseDetected: "Disease Detected",
      statusAmbiguous: "Ambiguous Disease Symptoms",
      statusLowConfidence: "Low Confidence Detection",
      statusInconclusive: "Inconclusive Plant Health",
      statusNonPlant: "Non-Plant Subject",
      statusUncertainCrop: "Uncertain Crop Identity",
      lblScientificName: "Botanical / Scientific Name",
      lblAlternativeCandidates: "Other Botanical Possibilities",
      lblCompetingDiseases: "Other Competing Disease Hypotheses",
      lblAmbiguousNotice: "Multiple diseases match these visual symptoms. Please inspect the field in person before applying fungicides.",
      lblLowConfNotice: "Visual features are below high-confidence diagnostic threshold. Check additional leaves before taking action.",
      lblInconclusiveNotice: "Leaf may exhibit nutrient deficiency or physiological stress without confirmed pathogens.",
      lblUnmappedDiseaseNotice: "Official crop protection guidelines for this pathogen are currently being updated in our agronomic database.",
      errDetectionTitle: "Diagnostic Notice",
      lblSymptoms: "Symptoms",
      lblCauses: "Possible Causes",
      lblTreatments: "Treatment Recommendations",
      lblPrevention: "Prevention Methods",
      lblPrecautions: "Farmer Precautions",
      needTreatments: "Need trusted treatments and solutions for this diagnosis?",
      btnViewRecommendedProducts: "View Recommended Products",
      proTip: "Pro-Tip: Early diagnosis and prompt cultural management can preserve up to 30% of total harvest yield!"
    },
    ta: {
      tabDetection: "பயிர் நோய் கண்டறிதல்",
      heroSub: "நோய்களை முன்கூட்டியே கண்டறிதல் | நிபுணர் பரிந்துரைகள் | அதிக மகசூல்",
      featAI: "AI மூலம் கண்டறிதல்",
      featInstant: "உடனடி பகுப்பாய்வு",
      featExpert: "நிபுணர் தீர்வுகள்",
      featYield: "அதிக மகசூல் சிறந்த லாபம்",
      heroMotto1: "ஆரோக்கியமான பயிர்கள்",
      heroMotto2: "வளமான விவசாயிகள்",
      heroMotto3: "சிறந்த எதிர்காலம்",
      uploadLeaf: "பகுப்பாய்வுக்கான இலை படத்தை பதிவேற்றவும்",
      uploadSub: "பாதிக்கப்பட்ட இலையின் தெளிவான படத்தை பதிவேற்றவும் (JPG, PNG). எங்கள் AI நோயைப் பகுப்பாய்வு செய்து உடனடி பரிந்துரைகளை வழங்கும்.",
      dragDrop: "படத்தை இங்கே இழுத்துப் போடவும்",
      lblOr: "அல்லது",
      btnChooseFile: "கோப்பைத் தேர்ந்தெடுக்கவும்",
      lblSelected: "தேர்ந்தெடுக்கப்பட்டது",
      supportsText: "ஆதரிக்கப்படும் வடிவங்கள்: JPG, PNG | அதிகபட்ச அளவு: 5MB",
      aiNote: "எங்கள் AI நோயைக் கண்டறிந்து விரிவான முடிவுகளைக் காண்பிக்கும்",
      btnAnalyze: "இலையை பகுப்பாய்வு செய்க",
      btnAnalyzing: "பகுப்பாய்வு செய்யப்படுகிறது...",
      lblCropName: "பாதிக்கப்பட்ட பயிர்",
      lblStatus: "நிலை / நோய்",
      lblCropConfidence: "பயிர் பொருத்தம்",
      lblDiseaseConfidence: "நோய் உறுதித்தன்மை",
      lblHealthConfidence: "ஆரோக்கிய அளவு",
      statusHealthy: "ஆரோக்கியமான பயிர்",
      statusDiseaseDetected: "நோய் கண்டறியப்பட்டது",
      statusAmbiguous: "தெளிவற்ற நோய் அறிகுறிகள்",
      statusLowConfidence: "குறைந்த நம்பிக்கை அளவு",
      statusInconclusive: "முடிவு செய்ய முடியாத தாவர ஆரோக்கியம்",
      statusNonPlant: "தாவரம் அல்லாத பொருள்",
      statusUncertainCrop: "பயிர் அடையாளம் நிச்சயமற்றது",
      lblScientificName: "தாவரவியல் / அறிவியல் பெயர்",
      lblAlternativeCandidates: "பிற தாவரவியல் சாத்தியங்கள்",
      lblCompetingDiseases: "ஒப்பிடக்கூடிய பிற நோய்கள்",
      lblAmbiguousNotice: "ஒத்த காட்சி அறிகுறிகளைக் கொண்ட பல நோய்கள் கண்டறியப்பட்டுள்ளன. மருந்தடிப்பதற்கு முன் வயலை நேரடியாகப் பரிசோதிக்கவும்.",
      lblLowConfNotice: "காட்சி ஆதாரங்கள் நோயறிதல் அளவுக்குக் குறைவாக உள்ளன. நடவடிக்கை எடுப்பதற்கு முன் கூடுதல் இலைகளைப் பரிசோதிக்கவும்.",
      lblInconclusiveNotice: "இலையில் சத்து குறைபாடு அல்லது சுற்றுச்சூழல் பாதிப்பு இருக்கலாம், ஆனால் குறிப்பிட்ட நோய் எதுவும் உறுதிப்படுத்தப்படவில்லை.",
      lblUnmappedDiseaseNotice: "இந்த நோய்க்கான அங்கீகரிக்கப்பட்ட பயிர் பாதுகாப்பு வழிகாட்டுதல் உள்ளூர் தரவுத்தளத்தில் தற்போது இல்லை. அங்கீகரிக்கப்படாத மருந்துகளைப் பயன்படுத்த வேண்டாம்.",
      errDetectionTitle: "பகுப்பாய்வு அறிவிப்பு",
      lblSymptoms: "அறிகுறிகள்",
      lblCauses: "சாத்தியமான காரணங்கள்",
      lblTreatments: "சிகிச்சை பரிந்துரைகள்",
      lblPrevention: "தடுப்பு முறைகள்",
      lblPrecautions: "விவசாய முன்னெச்சரிக்கைகள்",
      needTreatments: "இந்த நோய்க்கான சரியான மருந்துகளை வாங்க வேண்டுமா?",
      btnViewRecommendedProducts: "பரிந்துரைக்கப்பட்ட தயாரிப்புகளைக் காண்க",
      proTip: "சிறப்புக் குறிப்பு: முன்கூட்டியே கண்டறிதல் மற்றும் சரியான நிர்வாகம் மூலம் உங்கள் பயிர் மகசூலை 30% வரை அதிகரிக்கலாம்!"
    }
  };

  const text = t[lang] || t.en;

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setResult(null);
    }
  };

  const handleDetectionSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append('image', selectedFile);
    setLoading(true);
    setResult(null);

    try {
      const token = localStorage.getItem('token');
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
        headers['x-auth-token'] = token;
      }
      const response = await apiFetch(`${API_BASE_URL}/api/detection/analyze`, {
        method: 'POST',
        headers,
        body: formData
      });
      const data = await response.json();
      if (data.success || response.ok) {
        setResult(data);
      } else {
        setResult({
          error: data.message || (lang === 'ta' ? 'இலை படத்தை பகுப்பாய்வு செய்வதில் பிழை ஏற்பட்டது.' : 'Error analyzing crop leaf image.')
        });
      }
    } catch {
      setResult({
        error: lang === 'ta' ? 'சேவையகத்தை தொடர்பு கொள்ள முடியவில்லை.' : 'Failed to connect to backend server.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', backgroundColor: '#eaf8f0', borderRadius: '24px', padding: '36px', boxShadow: '0 10px 30px rgba(6, 78, 59, 0.08)', border: '1.5px solid #a7f3d0' }}>
      {/* Premium Hero Banner matching reference image */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@700&display=swap');

        @keyframes agriScanRotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes agriPulseGlow {
          0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.85; }
          50% { transform: translate(-50%, -50%) scale(1.18); opacity: 1; }
        }
        .crop-hero-container {
          position: relative;
          background: #032F23;
          border-radius: 20px;
          overflow: hidden;
          min-height: 270px;
          margin-bottom: 30px;
          color: #ffffff;
          box-shadow: 0 10px 32px rgba(3, 47, 35, 0.25), 0 2px 6px rgba(0, 0, 0, 0.1);
          border: 1px solid rgba(16, 185, 129, 0.28);
          display: flex;
          align-items: stretch;
        }
        .crop-hero-left {
          flex: 0 0 57%;
          max-width: 57%;
          padding: 28px 24px 28px 32px;
          z-index: 5;
          display: flex;
          flex-direction: column;
          justifyContent: center;
          position: relative;
          background: #032F23;
        }
        .crop-hero-right {
          flex: 0 0 43%;
          max-width: 43%;
          position: relative;
          overflow: hidden;
          min-height: 270px;
          background-image: url("/crop_disease_hero_banner.jpg");
          background-size: cover;
          background-position: center right;
        }
        .crop-hero-ribbon {
          position: absolute;
          top: 0;
          bottom: 0;
          left: -1px;
          width: 60px;
          height: 100%;
          z-index: 4;
          pointer-events: none;
        }
        .crop-feature-tiles {
          display: flex;
          gap: 8px;
          flex-wrap: nowrap;
          align-items: center;
          width: 100%;
        }
        .crop-feature-tile {
          flex: 1 1 0;
          min-width: 0;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 7px 8px;
          border-radius: 12px;
          background: rgba(4, 46, 35, 0.72);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          border: 1px solid rgba(16, 185, 129, 0.32);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
          transition: all 0.25s ease;
        }
        .crop-feature-tile:hover {
          transform: translateY(-2px);
          border-color: #34d399;
          box-shadow: 0 6px 16px rgba(16, 185, 129, 0.35);
        }
        @media (max-width: 1120px) {
          .crop-feature-tile {
            padding: 6px 6px;
            gap: 5px;
          }
        }
        @media (max-width: 1024px) {
          .crop-hero-container {
            flex-direction: column;
          }
          .crop-hero-left {
            flex: 1 1 auto;
            max-width: 100%;
            padding: 24px 20px;
          }
          .crop-hero-right {
            flex: 1 1 auto;
            max-width: 100%;
            min-height: 260px;
          }
          .crop-hero-ribbon {
            display: none;
          }
        }
        @media (max-width: 640px) {
          .crop-feature-tiles {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
          }
          .crop-hero-left {
            padding: 20px 16px;
          }
        }
      `}</style>
      <div className="crop-hero-container">
        {/* Decorative corner foliage accent */}
        <svg style={{ position: 'absolute', left: '-10px', bottom: '-15px', opacity: 0.22, pointerEvents: 'none', zIndex: 6 }} width="75" height="75" viewBox="0 0 24 24" fill="#10b981">
          <path d="M11 20A7 7 0 0 1 4 13C4 6 11 3 20 3c0 9-3 16-10 17Z" />
        </svg>

        {/* Left Section: Title, Subtitle, Four Feature Tiles */}
        <div className="crop-hero-left">
          <h1 style={{ margin: '0 0 8px 0', fontSize: '32px', fontWeight: '800', letterSpacing: '-0.5px', color: '#ffffff', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ color: '#ffffff' }}>
              {lang === 'ta' ? (
                <>பயிர் நோய் <span style={{ color: '#4ADE80' }}>கண்டறிதல்</span></>
              ) : (
                <>Crop Disease <span style={{ color: '#4ADE80' }}>Detector</span></>
              )}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center' }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="#4ade80" style={{ filter: 'drop-shadow(0 2px 6px rgba(74,222,128,0.4))' }}>
                <path d="M11 20A7 7 0 0 1 4 13C4 6 11 3 20 3c0 9-3 16-10 17Z" />
                <path d="M4 21c4-4 8-7 13-11" stroke="#032F23" strokeWidth="1.5" />
                <path d="M15 12c1.5-1.5 3-2 5-2-.5 2-1 3.5-2.5 5" fill="#86efac" />
              </svg>
            </span>
          </h1>

          <p style={{ margin: '0 0 20px 0', fontSize: '13.5px', color: '#D1FAE5', opacity: 0.95, fontWeight: '500', letterSpacing: '-0.1px', whiteSpace: 'normal' }}>
            {text.heroSub}
          </p>

          {/* Four compact feature tiles */}
          <div className="crop-feature-tiles">
            {/* Tile 1 — AI-Powered Detection */}
            <div className="crop-feature-tile" title="AI-Powered Detection">
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 12px rgba(16, 185, 129, 0.65)',
                flexShrink: 0
              }}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m21 21-4.3-4.3" />
                  <path d="M11 8v6M8 11h6" />
                </svg>
              </div>
              <span style={{ fontSize: '11px', fontWeight: '700', color: '#ffffff', lineHeight: '1.2' }}>
                {lang === 'ta' ? text.featAI : <>AI-Powered<br />Detection</>}
              </span>
            </div>

            {/* Tile 2 — Instant Analysis */}
            <div className="crop-feature-tile" title="Instant Analysis">
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 12px rgba(245, 158, 11, 0.65)',
                flexShrink: 0
              }}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="#ffffff" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
              </div>
              <span style={{ fontSize: '11px', fontWeight: '700', color: '#ffffff', lineHeight: '1.2' }}>
                {lang === 'ta' ? text.featInstant : <>Instant<br />Analysis</>}
              </span>
            </div>

            {/* Tile 3 — Expert Solutions */}
            <div className="crop-feature-tile" title="Expert Solutions">
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #0284C7 0%, #0D9488 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 12px rgba(2, 132, 199, 0.65)',
                flexShrink: 0
              }}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </div>
              <span style={{ fontSize: '11px', fontWeight: '700', color: '#ffffff', lineHeight: '1.2' }}>
                {lang === 'ta' ? text.featExpert : <>Expert<br />Solutions</>}
              </span>
            </div>

            {/* Tile 4 — Higher Yield Better Profit */}
            <div className="crop-feature-tile" title="Higher Yield Better Profit">
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #10B981 0%, #0D9488 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 12px rgba(16, 185, 129, 0.65)',
                flexShrink: 0
              }}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 20h18" />
                  <path d="M7 16v-4" />
                  <path d="M12 16V9" />
                  <path d="M17 16V5" />
                  <path d="m14 7 3-3 3 3" />
                </svg>
              </div>
              <span style={{ fontSize: '11px', fontWeight: '700', color: '#ffffff', lineHeight: '1.2' }}>
                {lang === 'ta' ? text.featYield : <>Higher Yield<br />Better Profit</>}
              </span>
            </div>
          </div>
        </div>

        {/* Center/Right Section: Crop Photograph, Scanning Reticle, Far-Right Slogan */}
        <div className="crop-hero-right">
          {/* Sweeping emerald green curved transition ribbon */}
          <svg 
            viewBox="0 0 100 100" 
            preserveAspectRatio="none" 
            className="crop-hero-ribbon"
            style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '65px', height: '100%', zIndex: 4, pointerEvents: 'none' }}
          >
            <path d="M0,0 Q40,45 12,75 T42,100 L0,100 Z" fill="#032F23" />
            <path d="M0,0 Q40,45 12,75 T42,100" fill="none" stroke="#10b981" strokeWidth="2.8" />
            <path d="M3,0 Q43,45 15,75 T45,100" fill="none" stroke="#34d399" strokeWidth="1" opacity="0.6" />
          </svg>

          {/* Decorative Diagnostic Leaf Scan Reticle */}
          <div style={{
            position: 'absolute',
            left: '32%',
            top: '52%',
            transform: 'translate(-50%, -50%)',
            width: '130px',
            height: '130px',
            pointerEvents: 'none',
            zIndex: 3
          }}>
            <svg width="130" height="130" viewBox="0 0 100 100" style={{ animation: 'agriScanRotate 12s linear infinite' }}>
              <circle cx="50" cy="50" r="45" fill="none" stroke="#10b981" strokeWidth="1.2" strokeDasharray="4 4" opacity="0.8" />
              <circle cx="50" cy="50" r="36" fill="none" stroke="#34d399" strokeWidth="0.9" opacity="0.55" />
              <circle cx="50" cy="50" r="26" fill="rgba(16, 185, 129, 0.08)" stroke="#6ee7b7" strokeWidth="1" strokeDasharray="6 6" />
              <line x1="50" y1="2" x2="50" y2="10" stroke="#34d399" strokeWidth="1.8" />
              <line x1="50" y1="90" x2="50" y2="98" stroke="#34d399" strokeWidth="1.8" />
              <line x1="2" y1="50" x2="10" y2="50" stroke="#34d399" strokeWidth="1.8" />
              <line x1="90" y1="50" x2="98" y2="50" stroke="#34d399" strokeWidth="1.8" />
            </svg>
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              backgroundColor: '#34d399',
              boxShadow: '0 0 10px #10b981',
              animation: 'agriPulseGlow 2s ease-in-out infinite'
            }} />
          </div>

          {/* Far-Right Slogan with Dark Vignette & Script Typography */}
          <div style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: '65%',
            background: 'linear-gradient(270deg, rgba(3, 47, 35, 0.9) 0%, rgba(3, 47, 35, 0.65) 50%, transparent 100%)',
            pointerEvents: 'none',
            zIndex: 3
          }} />

          <div style={{
            position: 'absolute',
            right: '28px',
            top: '50%',
            transform: 'translateY(-50%)',
            textAlign: 'right',
            zIndex: 4,
            maxWidth: '280px'
          }}>
            <div style={{
              fontFamily: "'Caveat', 'Segoe Script', 'Brush Script MT', cursive, sans-serif",
              fontSize: '27px',
              fontWeight: '700',
              lineHeight: '1.25',
              textShadow: '0 2px 10px rgba(0, 0, 0, 0.95), 0 1px 3px rgba(0, 0, 0, 0.9)',
              letterSpacing: '0.2px'
            }}>
              <div style={{ color: '#ffffff' }}>{text.heroMotto1}</div>
              <div style={{ color: '#ffffff' }}>{text.heroMotto2}</div>
              <div style={{ color: '#4ade80', display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end', marginTop: '2px' }}>
                <span>{text.heroMotto3}</span>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="#4ade80" style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.6))' }}>
                  <path d="M11 20A7 7 0 0 1 4 13C4 6 11 3 20 3c0 9-3 16-10 17Z" />
                  <path d="M4 21c4-4 8-7 13-11" stroke="#032F23" strokeWidth="1.5" />
                </svg>
              </div>
            </div>
            {/* Subtle curved underline flourish */}
            <svg width="150" height="12" viewBox="0 0 150 12" style={{ marginTop: '4px', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.6))' }}>
              <path d="M5,4 Q75,12 145,2" fill="none" stroke="#4ade80" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: result ? '1fr 1.6fr' : 'repeat(auto-fit, minmax(400px, 600px))', justifyContent: 'center', gap: '32px', alignItems: 'start' }}>
        {/* Upload Box */}
        <div style={{ backgroundColor: '#f4fbf6', padding: '32px', borderRadius: '16px', border: '1.5px solid #a7f3d0', boxShadow: '0 4px 14px rgba(6, 78, 59, 0.05)', margin: result ? '0' : '0 auto', width: '100%', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
            <div style={{ color: 'white', width: '42px', height: '42px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', backgroundColor: '#0f5132' }}>📤</div>
            <h3 style={{ margin: 0, color: '#1e293b', fontSize: '20px', fontWeight: '700' }}>{text.uploadLeaf}</h3>
          </div>
          <p style={{ color: '#64748b', fontSize: '14px', marginBottom: '24px', lineHeight: '1.5' }}>{text.uploadSub}</p>

          <form onSubmit={handleDetectionSubmit}>
            <div style={{ border: '2px dashed #10b981', borderRadius: '14px', padding: '40px 20px', textAlign: 'center', backgroundColor: '#e8f7ee', marginBottom: '24px', position: 'relative', cursor: 'pointer' }}>
              <div style={{ fontSize: '48px', color: '#0f5132', marginBottom: '12px' }}>☁️</div>
              <h4 style={{ margin: '0 0 10px 0', color: '#0f5132', fontSize: '18px', fontWeight: '600' }}>{text.dragDrop}</h4>
              <p style={{ margin: '0 0 14px 0', color: '#94a3b8', fontSize: '13px', fontWeight: '500' }}>{text.lblOr}</p>
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <button type="button" style={{ padding: '10px 24px', backgroundColor: '#0f5132', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                  🖼️ {text.btnChooseFile}
                </button>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  required
                  style={{ position: 'absolute', left: 0, top: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer' }}
                />
              </div>
              {selectedFile && (
                <div style={{ marginTop: '16px', color: '#0f5132', fontWeight: 'bold', fontSize: '13.5px', backgroundColor: '#d1e7dd', padding: '8px 14px', borderRadius: '8px', display: 'inline-block' }}>
                  ✅ {text.lblSelected}: {selectedFile.name}
                </div>
              )}
              <p style={{ marginTop: '16px', color: '#94a3b8', fontSize: '12px', margin: '16px 0 0' }}>{text.supportsText}</p>
            </div>

            <button
              type="submit"
              disabled={loading || !selectedFile}
              style={{
                width: '100%',
                padding: '14px',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                fontSize: '15px',
                fontWeight: '800',
                cursor: loading || !selectedFile ? 'not-allowed' : 'pointer',
                backgroundColor: loading || !selectedFile ? '#94a3b8' : '#059669',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '10px',
                boxShadow: loading || !selectedFile ? 'none' : '0 4px 12px rgba(5,150,105,0.3)',
                transition: 'all 0.2s ease'
              }}
            >
              🔍 {loading ? text.btnAnalyzing : text.btnAnalyze} ✨
            </button>
            <div style={{ textAlign: 'center', marginTop: '14px', color: '#64748b', fontSize: '12.5px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
              <span style={{ color: '#10b981' }}>✔️</span> {text.aiNote}
            </div>
          </form>
        </div>

        {/* Diagnostic Results Area */}
        {result && result.error && (
          <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1.5px solid #fca5a5', padding: '28px', boxShadow: '0 4px 15px rgba(239, 68, 68, 0.08)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '14px' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '10px', backgroundColor: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px' }}>⚠️</div>
              <div>
                <h3 style={{ margin: 0, color: '#991b1b', fontSize: '18px', fontWeight: 'bold' }}>{text.errDetectionTitle}</h3>
                <span style={{ fontSize: '13px', color: '#7f1d1d' }}>{result.status || 'Diagnostic Notification'}</span>
              </div>
            </div>
            <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '16px', marginBottom: '16px', color: '#991b1b', fontSize: '14.5px', lineHeight: '1.5' }}>
              {result.error}
            </div>
          </div>
        )}

        {result && !result.error && (() => {
          const status = result.healthStatus || result.status || 'disease_detected';
          const isHealthy = status === 'healthy';
          const isAmbiguous = status === 'ambiguous_disease';
          const isLowConf = status === 'low_confidence_disease';
          const isInconclusive = status === 'inconclusive_health';
          const isNonPlant = status === 'non_plant';
          const isUncertainCrop = status === 'uncertain_crop';

          let statusBg = '#fef2f2';
          let statusBorder = '#f87171';
          let statusColor = '#991b1b';
          let statusIcon = '🦠';
          let statusLabel = text.statusDiseaseDetected;

          if (isHealthy) {
            statusBg = '#ecfdf5';
            statusBorder = '#10b981';
            statusColor = '#065f46';
            statusIcon = '🌿';
            statusLabel = text.statusHealthy;
          } else if (isAmbiguous) {
            statusBg = '#fff7ed';
            statusBorder = '#fb923c';
            statusColor = '#9a3412';
            statusIcon = '⚠️';
            statusLabel = text.statusAmbiguous;
          } else if (isLowConf) {
            statusBg = '#fefce8';
            statusBorder = '#facc15';
            statusColor = '#854d0e';
            statusIcon = '🔍';
            statusLabel = text.statusLowConfidence;
          } else if (isInconclusive) {
            statusBg = '#f8fafc';
            statusBorder = '#94a3b8';
            statusColor = '#334155';
            statusIcon = '❓';
            statusLabel = text.statusInconclusive;
          } else if (isNonPlant) {
            statusBg = '#f1f5f9';
            statusBorder = '#64748b';
            statusColor = '#1e293b';
            statusIcon = '🚫';
            statusLabel = text.statusNonPlant;
          } else if (isUncertainCrop) {
            statusBg = '#fffbeb';
            statusBorder = '#f59e0b';
            statusColor = '#92400e';
            statusIcon = '🌱❓';
            statusLabel = text.statusUncertainCrop;
          }

          let resolvedCropName;
          let cropSubtitle;
          let isLowConfidenceCrop = false;

          if (isNonPlant) {
            resolvedCropName = lang === 'ta'
              ? (result.cropNameTa || 'தாவரமல்லாத பொருள் கண்டறியப்பட்டது')
              : (result.cropNameEn || 'Non-Plant Subject Detected');
            cropSubtitle = lang === 'ta' ? 'தாவரம் அல்லாத பொருள்' : 'Non-plant subject';
          } else if (isUncertainCrop) {
            // Low confidence or uncertain crop: display predicted crop name if available from prediction response
            const topCandidate = result.possibleMatches?.[0];
            let candidateCropName = topCandidate?.commonName ? topCandidate.commonName.split(',')[0].trim() : '';

            if (!candidateCropName && result.scientificName) {
              candidateCropName = result.scientificName.trim();
            }

            if (candidateCropName && candidateCropName.includes('/')) {
              candidateCropName = candidateCropName.includes('Brinjal') ? 'Brinjal' : candidateCropName.split('/')[0].trim();
            }

            if (candidateCropName && candidateCropName.toLowerCase() !== 'unknown' && candidateCropName.toLowerCase() !== 'unidentified') {
              resolvedCropName = candidateCropName.charAt(0).toUpperCase() + candidateCropName.slice(1);
              cropSubtitle = lang === 'ta'
                ? 'குறைந்த நம்பிக்கை அளவு – உறுதிப்படுத்தல் தேவை'
                : 'Low Confidence – Confirmation Required';
              isLowConfidenceCrop = true;
            } else {
              resolvedCropName = lang === 'ta'
                ? (result.cropNameTa || 'பயிர் அடையாளம் நிச்சயமற்றது')
                : (result.cropNameEn || 'Crop Identification Uncertain');
              cropSubtitle = lang === 'ta'
                ? 'பயிர் அடையாளம் நிச்சயமற்றது'
                : 'Crop identification uncertain';
            }
          } else {
            // Confirmed crop prediction
            let baseName = lang === 'ta'
              ? (result.cropNameTa || result.cropName || 'அடையாளம் காணப்படவில்லை')
              : (result.cropNameEn || result.cropName || 'Not Identified');

            if (lang !== 'ta' && baseName && baseName.includes('/')) {
              baseName = baseName.includes('Brinjal') ? 'Brinjal' : baseName.split('/')[0].trim();
            }

            resolvedCropName = baseName;
            cropSubtitle = lang === 'ta'
              ? 'பயிர் அடையாளம் காணப்பட்ட முடிவு'
              : 'Crop identification result';
          }

          const diseaseNameDisplay = lang === 'ta'
            ? (result.diseaseNameTa || result.diseaseName || 'தகவல் இல்லை')
            : (result.diseaseNameEn || result.diseaseName || 'Not Available');

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Status Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f0faf4', padding: '16px 20px', borderRadius: '16px', border: '1.5px solid #a7f3d0', boxShadow: '0 2px 10px rgba(6, 78, 59, 0.04)', flexWrap: 'wrap', gap: '12px' }}>
                <span style={{ backgroundColor: statusBg, border: `1.5px solid ${statusBorder}`, color: statusColor, padding: '6px 14px', borderRadius: '24px', fontSize: '13.5px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>{statusIcon}</span>
                  <span>{statusLabel}</span>
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ backgroundColor: '#e8f8ef', color: '#166534', border: '1px solid #a7f3d0', padding: '5px 12px', borderRadius: '20px', fontSize: '12.5px', fontWeight: 'bold' }}>
                    🌾 {text.lblCropConfidence}: {result.cropConfidence !== undefined && result.cropConfidence !== null ? `${result.cropConfidence}%` : (result.providerProbability ? `${Math.round(result.providerProbability * 100)}%` : 'N/A')}
                  </span>
                  {result.diseaseConfidence !== undefined && result.diseaseConfidence !== null && (
                    <span style={{ backgroundColor: isHealthy ? '#ecfdf5' : '#fef2f2', color: isHealthy ? '#065f46' : '#991b1b', border: `1px solid ${isHealthy ? '#a7f3d0' : '#fecaca'}`, padding: '5px 12px', borderRadius: '20px', fontSize: '12.5px', fontWeight: 'bold' }}>
                      {isHealthy ? '🌿' : '🦠'} {isHealthy ? text.lblHealthConfidence : text.lblDiseaseConfidence}: {result.diseaseConfidence}%
                    </span>
                  )}
                </div>
              </div>

              {/* Dual Summary Cards */}
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                {selectedFile && (
                  <div style={{ flex: '0 0 180px', minWidth: '160px', backgroundColor: '#e6f4f2', borderRadius: '16px', padding: '6px', border: '2px solid #99f6e4' }}>
                    <img src={URL.createObjectURL(selectedFile)} alt="Analyzed Leaf" style={{ width: '100%', height: '100%', minHeight: '160px', maxHeight: '200px', objectFit: 'cover', borderRadius: '12px' }} />
                  </div>
                )}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ backgroundColor: '#e8f8ef', borderRadius: '12px', border: '1.5px solid #6ee7b7', padding: '14px 18px', boxShadow: '0 2px 8px rgba(6, 78, 59, 0.04)' }}>
                    <div style={{ fontSize: '11px', color: '#047857', fontWeight: 'bold', textTransform: 'uppercase' }}>{text.lblCropName}</div>
                    <h2 style={{ margin: '4px 0 0', color: '#064e3b', fontSize: '19px', fontWeight: '800' }}>{resolvedCropName}</h2>
                    <div style={{ fontSize: '12px', color: isLowConfidenceCrop ? '#b45309' : '#047857', marginTop: '4px', fontWeight: isLowConfidenceCrop ? '600' : '500' }}>
                      {cropSubtitle}
                    </div>
                  </div>
                  <div style={{ backgroundColor: isHealthy ? '#ecfdf5' : '#fffdf5', borderRadius: '12px', border: `1.5px solid ${statusBorder}`, padding: '14px 18px', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                    <div style={{ fontSize: '11px', color: statusColor, fontWeight: 'bold', textTransform: 'uppercase' }}>{text.lblStatus}</div>
                    <h2 style={{ margin: '4px 0 0', color: statusColor, fontSize: '19px', fontWeight: '800' }}>{diseaseNameDisplay}</h2>
                  </div>
                </div>
              </div>

              {/* 5-Pillar Agronomic Advice */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                {(lang === 'ta' ? result.symptomsTa : result.symptomsEn)?.length > 0 && (
                  <div style={{ backgroundColor: '#fffdf0', padding: '16px', borderRadius: '12px', border: '1.5px solid #fde047' }}>
                    <h4 style={{ margin: '0 0 10px 0', color: '#b45309', fontSize: '14.5px', fontWeight: 'bold' }}>🍂 {text.lblSymptoms}</h4>
                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#78350f', lineHeight: '1.5' }}>
                      {(lang === 'ta' ? result.symptomsTa : result.symptomsEn)?.map((i, idx) => <li key={idx} style={{ marginBottom: '4px' }}>{i}</li>)}
                    </ul>
                  </div>
                )}

                {(lang === 'ta' ? result.causesTa : result.causesEn)?.length > 0 && (
                  <div style={{ backgroundColor: '#fff1f2', padding: '16px', borderRadius: '12px', border: '1.5px solid #fecdd3' }}>
                    <h4 style={{ margin: '0 0 10px 0', color: '#e11d48', fontSize: '14.5px', fontWeight: 'bold' }}>⚙️ {text.lblCauses}</h4>
                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#881337', lineHeight: '1.5' }}>
                      {(lang === 'ta' ? result.causesTa : result.causesEn)?.map((i, idx) => <li key={idx} style={{ marginBottom: '4px' }}>{i}</li>)}
                    </ul>
                  </div>
                )}

                {(lang === 'ta' ? result.treatmentsTa : result.treatmentsEn)?.length > 0 && (
                  <div style={{ backgroundColor: '#f0fdf4', padding: '16px', borderRadius: '12px', border: '1.5px solid #bbf7d0' }}>
                    <h4 style={{ margin: '0 0 10px 0', color: '#15803d', fontSize: '14.5px', fontWeight: 'bold' }}>🧪 {text.lblTreatments}</h4>
                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#14532d', lineHeight: '1.5' }}>
                      {(lang === 'ta' ? result.treatmentsTa : result.treatmentsEn)?.map((i, idx) => <li key={idx} style={{ marginBottom: '4px' }}>{i}</li>)}
                    </ul>
                  </div>
                )}

                {(lang === 'ta' ? result.preventionTa : result.preventionEn)?.length > 0 && (
                  <div style={{ backgroundColor: '#f0f9ff', padding: '16px', borderRadius: '12px', border: '1.5px solid #bae6fd' }}>
                    <h4 style={{ margin: '0 0 10px 0', color: '#0369a1', fontSize: '14.5px', fontWeight: 'bold' }}>🛡️ {text.lblPrevention}</h4>
                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#0c4a6e', lineHeight: '1.5' }}>
                      {(lang === 'ta' ? result.preventionTa : result.preventionEn)?.map((i, idx) => <li key={idx} style={{ marginBottom: '4px' }}>{i}</li>)}
                    </ul>
                  </div>
                )}
              </div>

              {/* Action Buttons: Products & Crop Calendar Follow-up */}
              {status === 'disease_detected' && onNavigateTab && (
                <div style={{ marginTop: '8px', textAlign: 'center', padding: '16px', backgroundColor: '#fff3cd', borderRadius: '12px', border: '1px solid #ffeeba' }}>
                  <p style={{ color: '#856404', margin: '0 0 10px 0', fontWeight: 'bold', fontSize: '14px' }}>{text.needTreatments}</p>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('products')}
                      style={{ padding: '10px 20px', backgroundColor: '#ffc107', color: '#212529', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold' }}
                    >
                      {text.btnViewRecommendedProducts} 🛒
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const cropName = (lang === 'ta' ? result.cropNameTa : result.cropNameEn) || result.cropNameEn || 'Crop';
                          const diseaseName = (lang === 'ta' ? result.diseaseNameTa : result.diseaseNameEn) || result.diseaseNameEn || 'Disease';
                          sessionStorage.setItem('calendarPrefillTask', JSON.stringify({
                            title: lang === 'ta'
                              ? `${cropName}: ${diseaseName} தொடர் சிகிச்சை & ஆய்வு`
                              : `${cropName}: Follow-up treatment for ${diseaseName}`,
                            category: 'Pest / Disease Control',
                            cropName,
                            notes: `From Disease Detector (${diseaseName})`,
                            source: 'Manual'
                          }));
                        } catch { /* sessionStorage unavailable */ }
                        onNavigateTab('calendar');
                      }}
                      style={{ padding: '10px 20px', backgroundColor: '#065f46', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold' }}
                    >
                      {lang === 'ta' ? '📅 நாள்காட்டியில் தொடர் ஆய்வு சேர்' : '📅 Schedule Follow-up in Calendar'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>

      <div style={{ marginTop: '28px', backgroundColor: '#e2f3e5', border: '1px solid #c3e6cb', padding: '14px 20px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '12px', color: '#0f5132' }}>
        <span style={{ fontSize: '20px' }}>💡</span>
        <span style={{ fontWeight: '700', fontSize: '13.5px' }}>{text.proTip}</span>
      </div>
    </div>
  );
};

export default CropDiseaseDetector;
