import { useState, useEffect } from 'react';
import { API_BASE_URL } from './config/apiConfig';

const Schemes = ({ 
  lang = 'en', 
  autoLinkedCategory = '', 
  onCategoryChange
}) => {
  // Bilingual translation dictionary
  const text = {
    en: {
      title: "Verified Government Schemes",
      subtitle: "Discover and access genuine government schemes for farmers",
      mottoHeader1: "Support for",
      mottoHeader2: "Farmers",
      mottoHeader3: "Stronger India",
      autoLinkedTitle: "Auto-Linked Scheme Category:",
      autoLinkedSub: "Schemes are automatically fetched from official government sources",
      verifiedInfo: "Verified Information",
      fromOfficial: "From Official Sources",
      filterLabel: "Filter by Category:",
      allCategories: "All Categories",
      searchPlaceholder: "Search schemes...",
      eligibility: "Eligibility",
      benefits: "Benefits",
      documents: "Required Documents",
      govtLevel: "Government Level:",
      verifiedSource: "Verified Source",
      verifiedSourceSub: "Data from Official Government Portal",
      btnOfficialSite: "Visit Official Website",
      moreSchemesHeading: "More Schemes in",
      showingVerified: "Showing verified schemes only",
      btnViewDetails: "View Details",
      bottomBannerTitle: "Together for a Prosperous Farming Community",
      bottomBannerSub: "Access official government schemes and build a better tomorrow",
      bottomMotto1: "Empowering Farmers",
      bottomMotto2: "Empowering Bharat",
      loading: "Loading verified schemes from official sources...",
      noSchemes: "No government schemes found matching your search or category filter.",
      error: "Unable to load schemes. Please verify your connection to the server.",
      catFarmerWelfare: "Farmer Welfare",
      catCropInsurance: "Crop Insurance",
      catEquipment: "Equipment",
      catCropSupport: "Crop Support",
      catSubsidy: "Subsidy",
      catOther: "Other",
      featSubsidiesTitle: "Subsidies",
      featSubsidiesSub: "& Financial Support",
      featEquipmentTitle: "Equipment",
      featEquipmentSub: "& Infrastructure",
      featTrainingTitle: "Training",
      featTrainingSub: "& Capacity Building",
      featWelfareTitle: "Welfare",
      featWelfareSub: "& Insurance Schemes",
      badge1Title: "100%",
      badge1Sub: "Government Sources",
      badge2Title: "Authentic",
      badge2Sub: "Scheme Information",
      badge3Title: "For Farmers",
      badge3Sub: "Across India",
      badge4Title: "Sustainable",
      badge4Sub: "Agricultural Growth"
    },
    ta: {
      title: "சரிபார்க்கப்பட்ட அரசு திட்டங்கள்",
      subtitle: "விவசாயிகளுக்கான உண்மையான அரசு திட்டங்களைக் கண்டறிந்து பயன்பெறுங்கள்",
      mottoHeader1: "விவசாயிகளுக்கு",
      mottoHeader2: "ஆதரவு",
      mottoHeader3: "வலிமையான பாரதம்",
      autoLinkedTitle: "தானாக இணைக்கப்பட்ட திட்டப் பிரிவு:",
      autoLinkedSub: "திட்டங்கள் அதிகாரப்பூர்வ அரசு ஆதாரங்களில் இருந்து பெறப்படுகின்றன",
      verifiedInfo: "சரிபார்க்கப்பட்ட தகவல்",
      fromOfficial: "அதிகாரப்பூர்வ ஆதாரங்களில் இருந்து",
      filterLabel: "பிரிவு வாரியாக வடிகட்டுக:",
      allCategories: "அனைத்து பிரிவுகள்",
      searchPlaceholder: "திட்டங்களைத் தேடுக...",
      eligibility: "தகுதி",
      benefits: "பயன்கள்",
      documents: "தேவையான ஆவணங்கள்",
      govtLevel: "அரசு நிலை:",
      verifiedSource: "சரிபார்க்கப்பட்ட ஆதாரம்",
      verifiedSourceSub: "அதிகாரப்பூர்வ அரசு போர்ட்டல் தரவு",
      btnOfficialSite: "அதிகாரப்பூர்வ இணையதளம்",
      moreSchemesHeading: "கூடுதல் திட்டங்கள்:",
      showingVerified: "சரிபார்க்கப்பட்ட திட்டங்கள் மட்டும்",
      btnViewDetails: "விவரங்களைக் காண்க",
      bottomBannerTitle: "வளமான விவசாய சமூகத்திற்காக ஒன்றிணைவோம்",
      bottomBannerSub: "அதிகாரப்பூர்வ அரசு திட்டங்களைப் பெற்று சிறந்த எதிர்காலத்தை உருவாக்குங்கள்",
      bottomMotto1: "விவசாயிகளுக்கு அதிகாரம்",
      bottomMotto2: "பாரதத்திற்கு வலிமை",
      loading: "அதிகாரப்பூர்வ அரசு திட்டங்கள் பெறப்படுகின்றன...",
      noSchemes: "உங்கள் தேடலுக்குரிய அரசு திட்டங்கள் எதுவும் கிடைக்கவில்லை.",
      error: "திட்டங்களை ஏற்றுவதில் பிழை. இணைப்பைச் சரிபார்க்கவும்.",
      catFarmerWelfare: "விவசாயிகள் நலன்",
      catCropInsurance: "பயிர் காப்பீடு",
      catEquipment: "வேளாண் கருவிகள்",
      catCropSupport: "பயிர் ஆதரவு",
      catSubsidy: "மானியம்",
      catOther: "மற்றவை",
      featSubsidiesTitle: "மானியங்கள்",
      featSubsidiesSub: "& நிதி உதவி",
      featEquipmentTitle: "கருவிகள்",
      featEquipmentSub: "& உள்கட்டமைப்பு",
      featTrainingTitle: "பயிற்சி",
      featTrainingSub: "& திறன் மேம்பாடு",
      featWelfareTitle: "நலத்திட்டம்",
      featWelfareSub: "& காப்பீட்டு திட்டங்கள்",
      badge1Title: "100%",
      badge1Sub: "அரசு ஆதாரங்கள்",
      badge2Title: "உண்மையான",
      badge2Sub: "திட்டத் தகவல்",
      badge3Title: "விவசாயிகளுக்கு",
      badge3Sub: "இந்தியா முழுவதும்",
      badge4Title: "நிலையான",
      badge4Sub: "வேளாண் வளர்ச்சி"
    }
  };

  const t = text[lang] || text['en'];

  const categoryTranslations = {
    "Farmer Welfare": t.catFarmerWelfare,
    "Crop Insurance": t.catCropInsurance,
    "Equipment": t.catEquipment,
    "Crop Support": t.catCropSupport,
    "Subsidy": t.catSubsidy,
    "Other": t.catOther
  };

  const govtTranslations = {
    "Tamil Nadu": lang === 'ta' ? "தமிழ்நாடு அரசு" : "Tamil Nadu",
    "Central Government": lang === 'ta' ? "மத்திய அரசு" : "Central Government"
  };

  // State
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(autoLinkedCategory || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHeroScheme, setSelectedHeroScheme] = useState(null);

  const [prevAutoCategory, setPrevAutoCategory] = useState(autoLinkedCategory);
  if (autoLinkedCategory && autoLinkedCategory !== prevAutoCategory) {
    setPrevAutoCategory(autoLinkedCategory);
    setSelectedCategory(autoLinkedCategory);
  }

  // Fetch schemes from real API
  useEffect(() => {
    const fetchSchemes = async () => {
      setLoading(true);
      setError(null);
      try {
        let url = `${API_BASE_URL}/api/schemes`;
        if (selectedCategory) {
          url += `?category=${encodeURIComponent(selectedCategory)}`;
        }
        const response = await fetch(url);
        const data = await response.json();
        if (data.success && Array.isArray(data.data)) {
          setSchemes(data.data);
          // Set the first scheme as hero if hero is not set or not in current list
          if (data.data.length > 0) {
            setSelectedHeroScheme(data.data[0]);
          } else {
            setSelectedHeroScheme(null);
          }
        } else {
          setError(data.message || 'Error fetching schemes');
        }
      } catch (err) {
        console.error('Schemes fetch error:', err);
        setError('Failed to connect to backend server');
      } finally {
        setLoading(false);
      }
    };

    fetchSchemes();
  }, [selectedCategory]);

  // Handle category change from UI dropdown
  const handleCategorySelect = (cat) => {
    setSelectedCategory(cat);
    if (onCategoryChange) {
      onCategoryChange(cat);
    }
  };

  // Filter schemes by search query
  const filteredSchemes = schemes.filter((s) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const nameEn = (s.schemeNameEn || '').toLowerCase();
    const nameTa = (s.schemeNameTa || '').toLowerCase();
    const descEn = (s.descriptionEn || '').toLowerCase();
    const descTa = (s.descriptionTa || '').toLowerCase();
    const cat = (s.category || '').toLowerCase();
    return nameEn.includes(q) || nameTa.includes(q) || descEn.includes(q) || descTa.includes(q) || cat.includes(q);
  });

  // Current Hero Scheme (ensure it stays in sync with filtered list)
  const currentHero = selectedHeroScheme && filteredSchemes.some(s => s._id === selectedHeroScheme._id)
    ? selectedHeroScheme
    : (filteredSchemes[0] || null);

  // More Schemes List (all filtered schemes except the current hero)
  const moreSchemes = filteredSchemes.filter(s => currentHero && s._id !== currentHero._id);

  // Helper to get category badge color
  const getCategoryTheme = (category) => {
    switch (category) {
      case 'Farmer Welfare':
        return { bg: '#16a34a', lightBg: '#f0fdf4', border: '#bbf7d0', text: '#ffffff', icon: '🌱' };
      case 'Crop Insurance':
        return { bg: '#2563eb', lightBg: '#eff6ff', border: '#bfdbfe', text: '#ffffff', icon: '🛡️' };
      case 'Equipment':
        return { bg: '#7e22ce', lightBg: '#faf5ff', border: '#e9d5ff', text: '#ffffff', icon: '⚙️' };
      case 'Crop Support':
        return { bg: '#0284c7', lightBg: '#f0f9ff', border: '#bae6fd', text: '#ffffff', icon: '💧' };
      case 'Subsidy':
        return { bg: '#d97706', lightBg: '#fffbeb', border: '#fde68a', text: '#ffffff', icon: '💰' };
      default:
        return { bg: '#10b981', lightBg: '#ecfdf5', border: '#a7f3d0', text: '#ffffff', icon: '🍃' };
    }
  };

  // Format list items safely
  const formatListItems = (data) => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    return data.split(/(?:•|\.(?=\s|$))/).map(s => s.trim()).filter(Boolean);
  };

  return (
    <div className="schemes-page-container" style={{ maxWidth: '1440px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* 1. Header Area with Premium Agricultural Landscape Hero Banner */}
      <style>{`
        .schemes-hero-wrapper {
          position: relative;
          border-radius: 20px;
          padding: 24px 32px;
          border: 1.5px solid #86efac;
          box-shadow: 0 8px 30px rgba(16, 185, 129, 0.12);
          overflow: hidden;
          min-height: 170px;
          display: flex;
          justifyContent: space-between;
          align-items: center;
          gap: 24px;
          background: #f0fdf4 url(/government_schemes_hero_bg.jpg) center right / cover no-repeat;
        }
        .schemes-hero-left {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          gap: 20px;
          max-width: 820px;
        }
        .schemes-hero-badges-col {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          gap: 7px;
          align-items: flex-start;
          flex-shrink: 0;
        }
        .schemes-hero-pill-badge {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 5px 14px 5px 6px;
          border-radius: 30px;
          background-color: rgba(255, 255, 255, 0.94);
          border: 1px solid rgba(22, 163, 74, 0.22);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
        }
        .schemes-feature-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        @media (max-width: 1024px) {
          .schemes-hero-wrapper {
            padding: 20px 24px;
            flex-direction: column;
            align-items: stretch;
            gap: 18px;
          }
          .schemes-hero-badges-col {
            flex-direction: row;
            flex-wrap: wrap;
            gap: 8px;
          }
        }
        @media (max-width: 640px) {
          .schemes-hero-left {
            flex-direction: column;
            align-items: flex-start;
            gap: 14px;
          }
          .schemes-hero-wrapper {
            padding: 16px 18px;
          }
        }
      `}</style>
      
      <div className="schemes-hero-wrapper">
        {/* Soft Left High-Readability Gradient Overlay */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(90deg, rgba(255, 255, 255, 0.97) 0%, rgba(255, 255, 255, 0.93) 44%, rgba(255, 255, 255, 0.72) 65%, rgba(255, 255, 255, 0.15) 86%, rgba(255, 255, 255, 0) 100%)',
          pointerEvents: 'none',
          zIndex: 1
        }} />

        {/* Top-Left Decorative Branch / Leaves SVG */}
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

        {/* Left Side: Government Emblem + Title + Feature Indicators */}
        <div className="schemes-hero-left">
          {/* Government Emblem Card */}
          <div style={{
            width: '80px',
            height: '80px',
            minWidth: '80px',
            borderRadius: '18px',
            backgroundColor: '#ffffff',
            border: '1.5px solid #86efac',
            boxShadow: '0 6px 18px rgba(16, 185, 129, 0.16)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '6px',
            flexShrink: 0,
            position: 'relative'
          }}>
            {/* Neoclassical Government Building SVG */}
            <svg width="40" height="34" viewBox="0 0 44 38" fill="none">
              <path d="M22 3L4 12H40L22 3Z" fill="#047857" />
              <rect x="5" y="12" width="34" height="2.5" rx="1" fill="#065f46" />
              <rect x="7" y="16.5" width="4.5" height="12" rx="1" fill="#047857" />
              <rect x="15.5" y="16.5" width="4.5" height="12" rx="1" fill="#047857" />
              <rect x="24" y="16.5" width="4.5" height="12" rx="1" fill="#047857" />
              <rect x="32.5" y="16.5" width="4.5" height="12" rx="1" fill="#047857" />
              <rect x="5" y="30" width="34" height="2.5" rx="1" fill="#065f46" />
              <rect x="3" y="33.5" width="38" height="2.5" rx="1" fill="#047857" />
            </svg>

            {/* Indian Tricolor Ribbon Sash */}
            <div style={{
              display: 'flex',
              width: '46px',
              height: '6px',
              borderRadius: '3px',
              overflow: 'hidden',
              marginTop: '4px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.12)'
            }}>
              <div style={{ flex: 1, backgroundColor: '#FF9933' }} />
              <div style={{ flex: 1, backgroundColor: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: '4px', height: '4px', borderRadius: '50%', border: '0.8px solid #000080' }} />
              </div>
              <div style={{ flex: 1, backgroundColor: '#138808' }} />
            </div>
          </div>

          {/* Heading, Subtitle & 4 Feature Indicators */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <h1 style={{
              margin: 0,
              color: '#0F4C3A',
              fontSize: '28px',
              fontWeight: '800',
              letterSpacing: '-0.3px',
              lineHeight: '1.2'
            }}>
              {t.title}
            </h1>
            <p style={{
              margin: '4px 0 6px 0',
              color: '#166534',
              fontSize: '14.5px',
              fontWeight: '600',
              letterSpacing: '-0.1px'
            }}>
              {t.subtitle}
            </p>

            {/* Subtle orange accent line */}
            <div style={{
              width: '44px',
              height: '3px',
              borderRadius: '2px',
              background: 'linear-gradient(90deg, #f97316, #fb923c)',
              marginBottom: '10px'
            }} />

            {/* Four Feature Indicators */}
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '18px'
            }}>
              {/* 1. Subsidies */}
              <div className="schemes-feature-indicator">
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: '#10b981',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 6px rgba(16, 185, 129, 0.3)',
                  flexShrink: 0
                }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2a10 10 0 0 1 10 10c0 5.523-4.477 10-10 10S2 17.523 2 12A10 10 0 0 1 12 2z" opacity="0.2" fill="currentColor"/>
                    <path d="M7 20h10" />
                    <path d="M10 20c0-4 1-7 2-10" />
                    <path d="M9.5 9.5c-2 0-3.5 1.5-3.5 3.5s2 3 4 3" />
                    <path d="M14.5 9.5c2 0 3.5 1.5 3.5 3.5s-2 3-4 3" />
                  </svg>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: '700', color: '#0f172a', lineHeight: '1.2' }}>
                    {t.featSubsidiesTitle || "Subsidies"}
                  </span>
                  <span style={{ fontSize: '10.5px', color: '#475569', fontWeight: '500' }}>
                    {t.featSubsidiesSub || "& Financial Support"}
                  </span>
                </div>
              </div>

              {/* 2. Equipment */}
              <div className="schemes-feature-indicator">
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 6px rgba(2, 132, 199, 0.3)',
                  flexShrink: 0
                }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 17h18" />
                    <path d="M5 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
                    <path d="M17 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
                    <path d="M7 14h5l3-5h4" />
                  </svg>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: '700', color: '#0f172a', lineHeight: '1.2' }}>
                    {t.featEquipmentTitle || "Equipment"}
                  </span>
                  <span style={{ fontSize: '10.5px', color: '#475569', fontWeight: '500' }}>
                    {t.featEquipmentSub || "& Infrastructure"}
                  </span>
                </div>
              </div>

              {/* 3. Training */}
              <div className="schemes-feature-indicator">
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: '#f59e0b',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 6px rgba(245, 158, 11, 0.3)',
                  flexShrink: 0
                }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c3 3 9 3 12 0v-5" />
                  </svg>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: '700', color: '#0f172a', lineHeight: '1.2' }}>
                    {t.featTrainingTitle || "Training"}
                  </span>
                  <span style={{ fontSize: '10.5px', color: '#475569', fontWeight: '500' }}>
                    {t.featTrainingSub || "& Capacity Building"}
                  </span>
                </div>
              </div>

              {/* 4. Welfare */}
              <div className="schemes-feature-indicator">
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: '#8b5cf6',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 6px rgba(139, 92, 246, 0.3)',
                  flexShrink: 0
                }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: '700', color: '#0f172a', lineHeight: '1.2' }}>
                    {t.featWelfareTitle || "Welfare"}
                  </span>
                  <span style={{ fontSize: '10.5px', color: '#475569', fontWeight: '500' }}>
                    {t.featWelfareSub || "& Insurance Schemes"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Four Information Badges */}
        <div className="schemes-hero-badges-col">
          {/* Badge 1: 100% Government Sources */}
          <div className="schemes-hero-pill-badge">
            <div style={{
              width: '26px',
              height: '26px',
              borderRadius: '50%',
              backgroundColor: '#16a34a',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 4px rgba(22, 163, 74, 0.25)',
              flexShrink: 0
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', whiteSpace: 'nowrap' }}>
              <span style={{ fontSize: '12px', fontWeight: '800', color: '#15803d' }}>
                {t.badge1Title || "100%"}
              </span>
              <span style={{ fontSize: '11px', color: '#334155', fontWeight: '600' }}>
                {t.badge1Sub || "Government Sources"}
              </span>
            </div>
          </div>

          {/* Badge 2: Authentic Scheme Information */}
          <div className="schemes-hero-pill-badge">
            <div style={{
              width: '26px',
              height: '26px',
              borderRadius: '50%',
              backgroundColor: '#0284c7',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 4px rgba(2, 132, 199, 0.25)',
              flexShrink: 0
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', whiteSpace: 'nowrap' }}>
              <span style={{ fontSize: '12px', fontWeight: '800', color: '#0369a1' }}>
                {t.badge2Title || "Authentic"}
              </span>
              <span style={{ fontSize: '11px', color: '#334155', fontWeight: '600' }}>
                {t.badge2Sub || "Scheme Information"}
              </span>
            </div>
          </div>

          {/* Badge 3: For Farmers Across India */}
          <div className="schemes-hero-pill-badge">
            <div style={{
              width: '26px',
              height: '26px',
              borderRadius: '50%',
              backgroundColor: '#d97706',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 4px rgba(217, 119, 6, 0.25)',
              flexShrink: 0
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', whiteSpace: 'nowrap' }}>
              <span style={{ fontSize: '12px', fontWeight: '800', color: '#b45309' }}>
                {t.badge3Title || "For Farmers"}
              </span>
              <span style={{ fontSize: '11px', color: '#334155', fontWeight: '600' }}>
                {t.badge3Sub || "Across India"}
              </span>
            </div>
          </div>

          {/* Badge 4: Sustainable Agricultural Growth */}
          <div className="schemes-hero-pill-badge">
            <div style={{
              width: '26px',
              height: '26px',
              borderRadius: '50%',
              backgroundColor: '#7c3aed',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 4px rgba(124, 58, 237, 0.25)',
              flexShrink: 0
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', whiteSpace: 'nowrap' }}>
              <span style={{ fontSize: '12px', fontWeight: '800', color: '#6d28d9' }}>
                {t.badge4Title || "Sustainable"}
              </span>
              <span style={{ fontSize: '11px', color: '#334155', fontWeight: '600' }}>
                {t.badge4Sub || "Agricultural Growth"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Auto-Linked Category Banner & Verified Information Badge */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
        
        {/* Left Green Auto-Linked Banner */}
        <div style={{ 
          backgroundColor: '#ecfdf5', 
          border: '1.5px solid #a7f3d0', 
          borderRadius: '16px', 
          padding: '16px 22px', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '14px',
          boxShadow: '0 2px 10px rgba(16, 185, 129, 0.05)'
        }}>
          <div style={{ 
            width: '38px', 
            height: '38px', 
            borderRadius: '10px', 
            backgroundColor: '#10b981', 
            color: '#ffffff', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            fontSize: '20px',
            flexShrink: 0
          }}>
            🛡️
          </div>
          <div>
            <div style={{ color: '#065f46', fontSize: '15px', fontWeight: '800' }}>
              {t.autoLinkedTitle} <span style={{ color: '#047857' }}>{selectedCategory ? (categoryTranslations[selectedCategory] || selectedCategory) : t.allCategories}</span>
            </div>
            <div style={{ color: '#059669', fontSize: '12.5px', fontWeight: '500', marginTop: '2px' }}>
              {t.autoLinkedSub}
            </div>
          </div>
        </div>

        {/* Right Verified Information Badge */}
        <div style={{ 
          backgroundColor: '#f0fdf4', 
          border: '1.5px solid #bbf7d0', 
          borderRadius: '16px', 
          padding: '14px 22px', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '12px',
          boxShadow: '0 2px 10px rgba(16, 185, 129, 0.05)'
        }}>
          <div style={{ 
            width: '32px', 
            height: '32px', 
            borderRadius: '50%', 
            backgroundColor: '#16a34a', 
            color: '#ffffff', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            fontSize: '16px',
            flexShrink: 0
          }}>
            ✓
          </div>
          <div>
            <div style={{ color: '#166534', fontSize: '14px', fontWeight: '800' }}>{t.verifiedInfo}</div>
            <div style={{ color: '#15803d', fontSize: '12px', fontWeight: '500' }}>{t.fromOfficial}</div>
          </div>
        </div>

      </div>

      {/* 3. Category Filter & Search Bar Row (Lavender Pastel Theme) */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        flexWrap: 'wrap', 
        gap: '16px',
        backgroundColor: '#f3efff',
        padding: '14px 20px',
        borderRadius: '16px',
        border: '1.5px solid #ddd6fe',
        boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
      }}>
        {/* Filter Section */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ 
            width: '36px', 
            height: '36px', 
            borderRadius: '10px', 
            backgroundColor: '#0d9488', 
            color: '#ffffff', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            fontSize: '18px' 
          }}>
            🌪️
          </div>
          <label style={{ color: '#0f172a', fontSize: '15px', fontWeight: '800' }}>
            {t.filterLabel}
          </label>
          <select 
            value={selectedCategory} 
            onChange={(e) => handleCategorySelect(e.target.value)}
            style={{ 
              padding: '9px 18px', 
              borderRadius: '10px', 
              border: '1.5px solid #cbd5e1', 
              backgroundColor: '#ffffff',
              color: '#0f172a', 
              fontWeight: '700',
              fontSize: '14.5px',
              cursor: 'pointer',
              outline: 'none',
              transition: 'border 0.2s ease'
            }}
          >
            <option value="">{t.allCategories}</option>
            <option value="Farmer Welfare">{categoryTranslations["Farmer Welfare"]}</option>
            <option value="Crop Insurance">{categoryTranslations["Crop Insurance"]}</option>
            <option value="Equipment">{categoryTranslations["Equipment"]}</option>
            <option value="Crop Support">{categoryTranslations["Crop Support"]}</option>
            <option value="Subsidy">{categoryTranslations["Subsidy"]}</option>
            <option value="Other">{categoryTranslations["Other"]}</option>
          </select>
        </div>

        {/* Search Field */}
        <div style={{ position: 'relative', minWidth: '280px', flex: '1', maxWidth: '400px' }}>
          <span style={{ position: 'absolute', left: '14px', top: '10px', color: '#0284c7', fontSize: '16px' }}>🔍</span>
          <input 
            type="text" 
            placeholder={t.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ 
              width: '100%', 
              padding: '9px 16px 9px 40px', 
              borderRadius: '10px', 
              border: '1.5px solid #cbd5e1', 
              backgroundColor: '#f8fafc', 
              color: '#0f172a', 
              fontSize: '14px', 
              fontWeight: '500', 
              outline: 'none',
              transition: 'all 0.2s ease'
            }} 
          />
          {searchQuery && (
            <button 
              type="button" 
              onClick={() => setSearchQuery('')}
              style={{ position: 'absolute', right: '10px', top: '8px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '14px' }}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Loading & Error Indicators */}
      {loading && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: '20px', padding: '40px', textAlign: 'center', border: '1.5px solid #bbf7d0', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: '32px', marginBottom: '12px', animation: 'spin 1.5s linear infinite' }}>⏳</div>
          <h4 style={{ margin: 0, color: '#166534', fontSize: '16px', fontWeight: '700' }}>{t.loading}</h4>
        </div>
      )}

      {error && !loading && (
        <div style={{ backgroundColor: '#fef2f2', border: '1.5px solid #fecaca', borderRadius: '18px', padding: '24px 30px', color: '#991b1b', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <span style={{ fontSize: '26px' }}>⚠️</span>
          <div>
            <strong style={{ display: 'block', fontSize: '16px', marginBottom: '2px' }}>Scheme Retrieval Notice</strong>
            <span style={{ fontSize: '14px', color: '#b91c1c' }}>{error}</span>
          </div>
        </div>
      )}

      {!loading && !error && filteredSchemes.length === 0 && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: '20px', padding: '48px 24px', textAlign: 'center', border: '1.5px dashed #cbd5e1' }}>
          <span style={{ fontSize: '36px', display: 'block', marginBottom: '10px' }}>🔍</span>
          <p style={{ color: '#64748b', fontSize: '16px', fontWeight: '600' }}>{t.noSchemes}</p>
        </div>
      )}

      {/* 4. Main Featured Scheme Details Card (Hero Card - Lavender & Mint Theme) */}
      {!loading && !error && currentHero && (
        <div style={{ 
          backgroundColor: '#faf8ff', 
          borderRadius: '24px', 
          padding: '34px 38px', 
          border: '1.5px solid #c4b5fd', 
          boxShadow: '0 6px 24px rgba(124, 58, 237, 0.06)',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px'
        }}>
          
          {/* Card Top: Icon, Scheme Title, Ministry & Category Badge */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              <div style={{ 
                width: '58px', 
                height: '58px', 
                borderRadius: '16px', 
                backgroundColor: '#dcfce7', 
                color: '#16a34a', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                fontSize: '30px',
                border: '1.5px solid #86efac',
                flexShrink: 0
              }}>
                {getCategoryTheme(currentHero.category).icon}
              </div>
              <div>
                <h2 style={{ margin: '0 0 4px 0', color: '#1d4ed8', fontSize: '23px', fontWeight: '800', letterSpacing: '-0.3px', lineHeight: '1.3' }}>
                  {lang === 'ta' && currentHero.schemeNameTa ? currentHero.schemeNameTa : currentHero.schemeNameEn}
                </h2>
                <div style={{ color: '#15803d', fontSize: '14.5px', fontWeight: '700' }}>
                  {lang === 'ta' ? (govtTranslations[currentHero.governmentLevel] || currentHero.governmentLevel) : (currentHero.governmentLevel === 'Central Government' ? 'Ministry of Agriculture and Farmers Welfare' : 'Department of Agriculture & Farmers Welfare, Tamil Nadu')}
                </div>
              </div>
            </div>

            {/* Category Pill Badge */}
            <span style={{ 
              backgroundColor: getCategoryTheme(currentHero.category).bg, 
              color: '#ffffff', 
              padding: '6px 16px', 
              borderRadius: '20px', 
              fontSize: '13px', 
              fontWeight: '800',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
            }}>
              <span>🍃</span>
              <span>{lang === 'ta' ? (categoryTranslations[currentHero.category] || currentHero.category) : currentHero.category}</span>
            </span>
          </div>

          {/* Scheme Description */}
          <p style={{ margin: 0, color: '#334155', fontSize: '15px', lineHeight: '1.65', fontWeight: '500' }}>
            {lang === 'ta' && currentHero.descriptionTa ? currentHero.descriptionTa : currentHero.descriptionEn}
          </p>

          {/* 3-Column Info Grid: Eligibility, Benefits, Required Documents */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '18px' }}>
            
            {/* 1. Eligibility Card */}
            <div style={{ 
              backgroundColor: '#f0fdf4', 
              borderRadius: '16px', 
              padding: '20px 22px', 
              border: '1.5px solid #bbf7d0',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#166534', fontWeight: '800', fontSize: '16px' }}>
                <span style={{ fontSize: '20px' }}>👥</span>
                <span>{t.eligibility}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {formatListItems(lang === 'ta' ? currentHero.eligibilityTa : currentHero.eligibilityEn).map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <span style={{ color: '#16a34a', fontWeight: 'bold', fontSize: '15px', flexShrink: 0, marginTop: '1px' }}>✓</span>
                    <span style={{ color: '#1e293b', fontSize: '13.5px', lineHeight: '1.5', fontWeight: '500' }}>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Benefits Card */}
            <div style={{ 
              backgroundColor: '#fffbeb', 
              borderRadius: '16px', 
              padding: '20px 22px', 
              border: '1.5px solid #fde68a',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#b45309', fontWeight: '800', fontSize: '16px' }}>
                <span style={{ fontSize: '20px' }}>🪙</span>
                <span>{t.benefits}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {formatListItems(lang === 'ta' ? currentHero.benefitsTa : currentHero.benefitsEn).map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <span style={{ color: '#d97706', fontWeight: 'bold', fontSize: '15px', flexShrink: 0, marginTop: '1px' }}>✓</span>
                    <span style={{ color: '#1e293b', fontSize: '13.5px', lineHeight: '1.5', fontWeight: '500' }}>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Required Documents Card */}
            <div style={{ 
              backgroundColor: '#eff6ff', 
              borderRadius: '16px', 
              padding: '20px 22px', 
              border: '1.5px solid #bfdbfe',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1d4ed8', fontWeight: '800', fontSize: '16px' }}>
                <span style={{ fontSize: '20px' }}>📄</span>
                <span>{t.documents}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {formatListItems(lang === 'ta' ? currentHero.documentsTa : currentHero.documentsEn).map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <span style={{ color: '#2563eb', fontWeight: 'bold', fontSize: '15px', flexShrink: 0, marginTop: '1px' }}>✓</span>
                    <span style={{ color: '#1e293b', fontSize: '13.5px', lineHeight: '1.5', fontWeight: '500' }}>{item}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Bottom Footer Row: Government Level, Verified Source, Official Website Button */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            flexWrap: 'wrap', 
            gap: '16px', 
            paddingTop: '18px', 
            borderTop: '1px solid #f1f5f9' 
          }}>
            {/* Government Level */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e293b', fontSize: '14px', fontWeight: '700' }}>
              <span style={{ fontSize: '18px' }}>🏛️</span>
              <span>{t.govtLevel} <strong>{lang === 'ta' ? (govtTranslations[currentHero.governmentLevel] || currentHero.governmentLevel) : currentHero.governmentLevel}</strong></span>
            </div>

            {/* Verified Source */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#15803d', fontSize: '14px', fontWeight: '700' }}>
              <span style={{ fontSize: '18px', color: '#16a34a' }}>✓</span>
              <div>
                <span>{t.verifiedSource}</span>
                <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: '500' }}>{t.verifiedSourceSub}</div>
              </div>
            </div>

            {/* Visit Official Website Button */}
            {currentHero.officialUrl && (
              <a 
                href={currentHero.officialUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ 
                  backgroundColor: '#2563eb', 
                  color: '#ffffff', 
                  padding: '12px 24px', 
                  borderRadius: '12px', 
                  textDecoration: 'none', 
                  fontSize: '14.5px', 
                  fontWeight: '800', 
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(37, 99, 235, 0.3)',
                  transition: 'all 0.2s ease'
                }}
                onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#1d4ed8'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#2563eb'; e.currentTarget.style.transform = 'translateY(0)'; }}
              >
                <span>🌐</span>
                <span>{t.btnOfficialSite} →</span>
              </a>
            )}
          </div>

        </div>
      )}

      {/* 5. "More Schemes in [Category]" Section */}
      {!loading && !error && moreSchemes.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', marginTop: '10px' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '22px' }}>🟦</span>
              <h3 style={{ margin: 0, color: '#0f172a', fontSize: '19px', fontWeight: '800' }}>
                {t.moreSchemesHeading} {selectedCategory ? (categoryTranslations[selectedCategory] || selectedCategory) : t.allCategories}
              </h3>
            </div>
            <span style={{ 
              backgroundColor: '#ecfdf5', 
              color: '#15803d', 
              padding: '4px 14px', 
              borderRadius: '20px', 
              fontSize: '12px', 
              fontWeight: '700',
              border: '1px solid #bbf7d0',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <span>✓</span>
              <span>{t.showingVerified}</span>
            </span>
          </div>

          {/* 3-Column Summary Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
            {moreSchemes.map((scheme, sIdx) => {
              const theme = getCategoryTheme(scheme.category);
              const cardBg = sIdx % 3 === 0 ? '#f6f2fd' : sIdx % 3 === 1 ? '#edf8f2' : '#f0f7fe';
              const cardBorder = sIdx % 3 === 0 ? '#ddd6fe' : sIdx % 3 === 1 ? '#a7f3d0' : '#bae6fd';
              return (
                <div 
                  key={scheme._id}
                  style={{ 
                    backgroundColor: cardBg, 
                    borderRadius: '18px', 
                    padding: '24px', 
                    border: `1.5px solid ${cardBorder}`, 
                    boxShadow: '0 4px 14px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '16px',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.borderColor = '#93c5fd'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(37, 99, 235, 0.08)'; }}
                  onMouseOut={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.03)'; }}
                >
                  <div>
                    {/* Top Row: Icon & Title */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
                      <div style={{ 
                        width: '42px', 
                        height: '42px', 
                        borderRadius: '12px', 
                        backgroundColor: theme.lightBg, 
                        color: theme.bg, 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        fontSize: '22px',
                        border: `1.5px solid ${theme.border}`,
                        flexShrink: 0
                      }}>
                        {theme.icon}
                      </div>
                      <div>
                        <h4 style={{ margin: 0, color: '#1e40af', fontSize: '16px', fontWeight: '800', lineHeight: '1.3' }}>
                          {lang === 'ta' && scheme.schemeNameTa ? scheme.schemeNameTa : scheme.schemeNameEn}
                        </h4>
                        <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>
                          {lang === 'ta' ? (govtTranslations[scheme.governmentLevel] || scheme.governmentLevel) : scheme.governmentLevel}
                        </span>
                      </div>
                    </div>

                    {/* Description preview */}
                    <p style={{ margin: '8px 0 0 0', color: '#475569', fontSize: '13.5px', lineHeight: '1.55', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {lang === 'ta' && scheme.descriptionTa ? scheme.descriptionTa : scheme.descriptionEn}
                    </p>
                  </div>

                  {/* Card Bottom: Category Pill & View Details Button */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '14px', borderTop: '1px solid #f1f5f9', gap: '10px' }}>
                    <span style={{ 
                      backgroundColor: theme.lightBg, 
                      color: theme.bg, 
                      padding: '4px 12px', 
                      borderRadius: '14px', 
                      fontSize: '11.5px', 
                      fontWeight: '800',
                      border: `1px solid ${theme.border}`
                    }}>
                      {lang === 'ta' ? (categoryTranslations[scheme.category] || scheme.category) : scheme.category}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedHeroScheme(scheme);
                        window.scrollTo({ top: 120, behavior: 'smooth' });
                      }}
                      style={{
                        padding: '7px 16px',
                        borderRadius: '10px',
                        border: '1.5px solid #2563eb',
                        backgroundColor: '#ffffff',
                        color: '#2563eb',
                        fontWeight: '800',
                        fontSize: '13px',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#eff6ff'; }}
                      onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
                    >
                      {t.btnViewDetails} →
                    </button>
                  </div>

                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* 6. Bottom Farmer Support Banner (Matching Reference Image) */}
      <div style={{ 
        backgroundColor: '#f0fdf4', 
        borderRadius: '20px', 
        padding: '24px 34px', 
        border: '1.5px solid #86efac', 
        boxShadow: '0 4px 18px rgba(16, 185, 129, 0.08)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '18px',
        marginTop: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ 
            width: '52px', 
            height: '52px', 
            borderRadius: '50%', 
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', 
            color: '#ffffff', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            fontSize: '26px',
            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
            border: '2px solid #ffffff',
            flexShrink: 0
          }}>
            🍃
          </div>
          <div>
            <h3 style={{ margin: 0, color: '#14532d', fontSize: '17px', fontWeight: '800' }}>
              {t.bottomBannerTitle}
            </h3>
            <p style={{ margin: '3px 0 0 0', color: '#166534', fontSize: '13px', fontWeight: '500' }}>
              {t.bottomBannerSub}
            </p>
          </div>
        </div>

        {/* Right Cursive Brand Slogan */}
        <div style={{ 
          fontFamily: "'Segoe Script', 'Brush Script MT', cursive", 
          transform: 'rotate(-2deg)', 
          fontSize: '17px', 
          fontWeight: 'bold', 
          color: '#15803d', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '8px'
        }}>
          <div>{t.bottomMotto1}<br/>{t.bottomMotto2}</div>
          <span style={{ color: '#22c55e', fontSize: '24px' }}>🍃</span>
        </div>
      </div>

    </div>
  );
};

export default Schemes;
