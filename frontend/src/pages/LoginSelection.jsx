import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const LoginSelection = () => {
  const navigate = useNavigate();

  // ----------------------------------------------------
  // Persistent Language State (English & Tamil)
  // ----------------------------------------------------
  const [lang, setLang] = useState(() => {
    return localStorage.getItem('language') || 'en';
  });
  const [isTopLangOpen, setIsTopLangOpen] = useState(false);
  const [isFooterLangOpen, setIsFooterLangOpen] = useState(false);

  // ----------------------------------------------------
  // Persistent Appearance State (Light & Dark)
  // ----------------------------------------------------
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('farmer_appearance_mode') || localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  const toggleTheme = (targetMode) => {
    const newMode = targetMode || (isDark ? 'light' : 'dark');
    const newIsDark = newMode === 'dark';
    setIsDark(newIsDark);
    localStorage.setItem('theme', newMode);
    localStorage.setItem('farmer_appearance_mode', newMode);
    localStorage.setItem('admin_appearance_mode', newMode);
  };

  const handleSelectLanguage = (newLang) => {
    setLang(newLang);
    localStorage.setItem('language', newLang);
    setIsTopLangOpen(false);
    setIsFooterLangOpen(false);
  };

  // Informational modals: 'privacy' | 'terms' | 'support' | null
  const [activeModal, setActiveModal] = useState(null);

  // Security Upgrade Session Notice
  const [showSessionNotice, setShowSessionNotice] = useState(() => {
    try {
      const notice = sessionStorage.getItem('session_upgrade_notice');
      if (notice) {
        sessionStorage.removeItem('session_upgrade_notice');
        return true;
      }
    } catch (err) {
      console.warn('[LoginSelection] Session notice check skipped:', err?.message || err);
    }
    return false;
  });

  // Close dropdowns on window click
  useEffect(() => {
    const handleWindowClick = () => {
      setIsTopLangOpen(false);
      setIsFooterLangOpen(false);
    };
    window.addEventListener('click', handleWindowClick);
    return () => window.removeEventListener('click', handleWindowClick);
  }, []);

  // ----------------------------------------------------
  // Localization Dictionary (English & Tamil)
  // ----------------------------------------------------
  const t = {
    en: {
      brandTitleLine1: "WEB-BASED AGRICULTURAL INTELLIGENCE SYSTEM",
      brandTitleLine2: "",
      brandFullTitle: "WEB-BASED AGRICULTURAL INTELLIGENCE SYSTEM",
      brandSubtitle: "Smart Farming | Better Tomorrow",
      scriptRight1: "Sustainable Agriculture",
      scriptRight2: "for a Brighter Future",
      scriptLeft1: "Empowering",
      scriptLeft2: "Farmers with",
      scriptLeft3: "Technology",
      welcomeTo: "Welcome to",
      mainTitleLine1: "Web-Based Agricultural",
      mainTitleLine2: "Intelligence System",
      subTitle: "Your Smart Farming Platform",
      tagline: "Smart Farming | Better Tomorrow",
      farmerLogin: "Farmer Login",
      farmerDesc: "Access your profile, get personalized recommendations and manage your farm.",
      btnFarmer: "Login as Farmer",
      adminLogin: "Admin Login",
      adminDesc: "Authorized access only. Manage users, crops, diseases, market data, reports and system settings.",
      btnAdmin: "Login as Admin",
      feat1Title: "Crop Disease Detection",
      feat1Desc: "Identify and manage crop diseases using AI.",
      feat2Title: "Market Price Insights",
      feat2Desc: "Get real-time market prices and trends.",
      feat3Title: "Weather Updates",
      feat3Desc: "Receive accurate weather forecasts for better planning.",
      feat4Title: "Fertilizer Recommendations",
      feat4Desc: "Get personalized fertilizer suggestions for higher yield.",
      copyright: "© 2026 Web-Based Agricultural Intelligence System. All Rights Reserved.",
      privacyPolicy: "Privacy Policy",
      termsOfService: "Terms of Service",
      helpSupport: "Help & Support",
      privacyTitle: "Privacy Policy — Agricultural Intelligence System",
      privacyBody: "Your farm and personal information is strictly protected. Field telemetry, crop disease imagery, and account details are encrypted using industry-standard protocols and never sold to third parties.",
      termsTitle: "Terms of Service",
      termsBody: "This platform provides AI-assisted agricultural advisory services, weather updates, and market intelligence for Indian agriculture. Recommendations should be evaluated based on local field conditions.",
      supportTitle: "Help & Support Services",
      supportBody: "Need assistance with your farmer profile, crop detector, or market sync? Contact our 24/7 Krishi Support Desk at support@agri-intel.gov.in or call toll-free at 1800-180-1551.",
      sessionUpgradeNotice: "Security Upgrade: For enhanced security, session validation has been updated. Please sign in again to continue.",
      close: "Close"
    },
    ta: {
      brandTitleLine1: "இணைய அடிப்படையிலான வேளாண் நுண்ணறிவு அமைப்பு",
      brandTitleLine2: "",
      brandFullTitle: "இணைய அடிப்படையிலான வேளாண் நுண்ணறிவு அமைப்பு",
      brandSubtitle: "ஸ்மார்ட் விவசாயம் | சிறந்த நாளை",
      scriptRight1: "பிரகாசமான எதிர்காலத்திற்கான",
      scriptRight2: "நிலையான விவசாயம்",
      scriptLeft1: "தொழில்நுட்பத்தால்",
      scriptLeft2: "விவசாயிகளுக்கு",
      scriptLeft3: "அதிகாரம்",
      welcomeTo: "வரவேற்கிறோம்",
      mainTitleLine1: "இணைய அடிப்படையிலான வேளாண்",
      mainTitleLine2: "நுண்ணறிவு அமைப்பு",
      subTitle: "உங்கள் ஸ்மார்ட் விவசாய தளம்",
      tagline: "ஸ்மார்ட் விவசாயம் | சிறந்த நாளை",
      farmerLogin: "விவசாயி உள்நுழைவு",
      farmerDesc: "உங்கள் சுயவிவரத்தை அணுகவும், தனிப்பயனாக்கப்பட்ட பரிந்துரைகளைப் பெற்று நிர்வகிக்கவும்.",
      btnFarmer: "விவசாயியாக உள்நுழைக",
      adminLogin: "நிர்வாகி உள்நுழைவு",
      adminDesc: "அங்கீகரிக்கப்பட்ட அணுகல் மட்டும். பயனர்கள், பயிர்கள், நோய்கள், சந்தை தரவுகள் மற்றும் அமைப்புகளை நிர்வகிக்கவும்.",
      btnAdmin: "நிர்வாகியாக உள்நுழைக",
      feat1Title: "பயிர் நோய் கண்டறிதல்",
      feat1Desc: "AI மூலம் பயிர் நோய்களைக் கண்டறிந்து நிர்வகிக்கவும்.",
      feat2Title: "சந்தை விலை நுண்ணறிவு",
      feat2Desc: "நிகழ்நேர சந்தை விலைகள் மற்றும் போக்குகளைப் பெறுங்கள்.",
      feat3Title: "வானிலை அறிவிப்புகள்",
      feat3Desc: "சிறந்த திட்டமிடலுக்கு துல்லியமான வானிலை முன்னறிவிப்புகளைப் பெறுங்கள்.",
      feat4Title: "உர பரிந்துரைகள்",
      feat4Desc: "அதிக மகசூலுக்கு தனிப்பயனாக்கப்பட்ட உர ஆலோசனைகளைப் பெறுங்கள்.",
      copyright: "© 2026 வேளாண் நுண்ணறிவு அமைப்பு. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.",
      privacyPolicy: "தனியுரிமைக் கொள்கை",
      termsOfService: "சேவை விதிமுறைகள்",
      helpSupport: "உதவி & ஆதரவு",
      privacyTitle: "தனியுரிமைக் கொள்கை",
      privacyBody: "உங்கள் பண்ணை மற்றும் தனிப்பட்ட தகவல்கள் பாதுகாப்பாக குறியாக்கம் செய்யப்பட்டுள்ளன. அவை மூன்றாம் தரப்பினருக்கு விற்கப்படாது.",
      termsTitle: "சேவை விதிமுறைகள்",
      termsBody: "இந்த தளம் இந்திய விவசாயத்திற்கான செயற்கை நுண்ணறிவு பரிந்துரைகள், வானிலை மற்றும் சந்தை நுண்ணறிவை வழங்குகிறது.",
      supportTitle: "உதவி மற்றும் ஆதரவு மையங்கள்",
      supportBody: "பயன்பாட்டு உதவிக்கு எங்களின் ஆதரவு மையத்தை தொடர்பு கொள்ளவும்: support@agri-intel.gov.in அல்லது இலவச எண் 1800-180-1551.",
      sessionUpgradeNotice: "பாதுகாப்பு மேம்பாடு: மேம்பட்ட பாதுகாப்பிற்காக, உங்கள் உள்நுழைவு அமர்வு புதுப்பிக்கப்பட்டுள்ளது. தொடர மீண்டும் உள்நுழையவும்.",
      close: "மூடுக"
    }
  };

  const text = t[lang] || t.en;

  return (
    <div
      style={{
        ...styles.pageContainer,
        backgroundColor: isDark ? '#061a12' : '#0c2e1f',
        backgroundImage: isDark
          ? `
            linear-gradient(180deg, rgba(3, 20, 14, 0.65) 0%, rgba(6, 32, 23, 0.78) 45%, rgba(2, 18, 12, 0.90) 100%),
            url('/welcome_hero_bg.jpg')
          `
          : `
            linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(240, 253, 244, 0.05) 35%, rgba(6, 78, 59, 0.30) 100%),
            url('/welcome_hero_bg.jpg')
          `
      }}
      className={`welcome-page ${isDark ? 'theme-dark' : 'theme-light'}`}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&family=Caveat:wght@600;700&display=swap');

        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        html, body {
          overflow-x: hidden;
        }

        .welcome-page {
          font-family: 'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          min-height: 100vh;
          width: 100%;
          overflow-y: auto;
          overflow-x: hidden;
        }

        .script-font {
          font-family: 'Caveat', 'Segoe Script', cursive;
        }

        /* Hover animations */
        .card-choice-hover {
          transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .card-choice-hover:hover {
          transform: translateY(-4px);
          box-shadow: 0 18px 40px rgba(0, 0, 0, 0.14);
        }

        .btn-action-green {
          background: linear-gradient(135deg, #059669 0%, #047857 100%);
          transition: all 0.2s ease;
        }
        .btn-action-green:hover {
          background: linear-gradient(135deg, #047857 0%, #065f46 100%);
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(5, 150, 105, 0.45);
        }

        .btn-action-blue {
          background: linear-gradient(135deg, #0284c7 0%, #2563eb 100%);
          transition: all 0.2s ease;
        }
        .btn-action-blue:hover {
          background: linear-gradient(135deg, #0369a1 0%, #1d4ed8 100%);
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(2, 132, 199, 0.45);
        }

        .feature-card-hover {
          transition: all 0.24s cubic-bezier(0.16, 1, 0.3, 1);
          cursor: pointer;
        }
        .feature-card-hover:hover {
          transform: translateY(-3px);
          background: rgba(6, 95, 70, 0.94) !important;
          border-color: rgba(74, 222, 128, 0.6) !important;
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.3);
        }
        .feature-card-hover:hover .feature-arrow-btn {
          transform: translateX(3px);
          background: #10b981 !important;
          color: #ffffff !important;
        }

        .footer-link-hover {
          transition: color 0.18s ease;
          cursor: pointer;
        }
        .footer-link-hover:hover {
          color: #86efac !important;
          text-decoration: underline;
        }

        @keyframes subtleFloat {
          0%, 100% { transform: translateY(0px) rotate(var(--rot, 0deg)); }
          50% { transform: translateY(-5px) rotate(var(--rot, 0deg)); }
        }

        .floating-script-left {
          --rot: -2deg;
          animation: subtleFloat 6s ease-in-out infinite;
        }
        .floating-script-right {
          --rot: 2deg;
          animation: subtleFloat 6.5s ease-in-out infinite 0.5s;
        }

        .welcome-brand-title {
          font-size: 17px;
          font-weight: 800;
          letter-spacing: 0.35px;
          text-transform: uppercase;
          line-height: 1.2;
          white-space: nowrap;
        }
        .welcome-brand-subtitle {
          font-size: 12.5px;
          font-weight: 600;
          line-height: 1.25;
          margin-top: 3px;
        }

        /* Responsive Breakpoints */
        @media (max-width: 1024px) {
          .welcome-brand-title {
            font-size: 15px !important;
          }
          .welcome-main-grid {
            grid-template-columns: 1fr !important;
            gap: 18px !important;
          }
          .welcome-features-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
          .floating-script-left, .floating-script-right {
            display: none !important;
          }
        }

        @media (max-width: 640px) {
          .welcome-top-header {
            padding: 12px 16px !important;
            flex-wrap: wrap !important;
            gap: 12px !important;
          }
          .welcome-brand-title {
            font-size: 13px !important;
            white-space: normal !important;
            line-height: 1.22 !important;
            letter-spacing: 0.1px !important;
            overflow-wrap: break-word !important;
          }
          .welcome-brand-subtitle {
            font-size: 11px !important;
            margin-top: 2px !important;
          }
          .welcome-features-grid {
            grid-template-columns: 1fr !important;
          }
          .welcome-center-panel {
            padding: 24px 18px !important;
            border-radius: 20px !important;
          }
          .welcome-heading-l1, .welcome-heading-l2 {
            font-size: 26px !important;
          }
          .welcome-footer-bar {
            flex-direction: column !important;
            gap: 12px !important;
            text-align: center !important;
            padding: 14px 20px !important;
          }
        }
      `}</style>

      {/* Normal document-flow layout with minHeight: 100vh and natural scrolling */}
      <div style={styles.pageInner} className="welcome-page-inner">

        {/* ==================================================== */}
        {/* 1. TOP HEADER & BRANDING                             */}
        {/* ==================================================== */}
        <header style={styles.topHeaderWrap} className="welcome-top-header">
          {/* Left: Large Circular Green Agricultural Logo & Two-Line Title */}
          <div style={styles.brandContainer}>
            <div style={styles.brandLogoCircle}>
              <svg width="44" height="44" viewBox="0 0 100 100" fill="none">
                {/* Circular leaf emblem exactly matching reference */}
                <circle cx="50" cy="50" r="46" fill="#ffffff" stroke="#10b981" strokeWidth="4.5" />
                <path d="M28 75C36 72 64 72 72 75C68 81 32 81 28 75Z" fill="#047857" />
                <path d="M50 72C50 48 58 30 74 24C70 48 60 66 50 72Z" fill="#10b981" />
                <path d="M50 72C48 52 38 38 22 34C22 54 34 68 50 72Z" fill="#059669" />
                <path d="M50 72C50 42 50 20 52 14C46 24 44 46 50 72Z" fill="#34d399" />
                <path d="M50 74V50" stroke="#047857" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
            <div className="welcome-brand-text-block" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0 }}>
              <h1
                className="welcome-brand-title"
                style={{
                  ...styles.brandTitleText,
                  color: isDark ? '#f8fafc' : '#042f24',
                  margin: 0,
                  textShadow: isDark ? '0 2px 6px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.9), 0 0 8px rgba(255,255,255,0.8)'
                }}
              >
                {text.brandFullTitle || text.brandTitleLine1}
              </h1>
              <div
                className="welcome-brand-subtitle"
                style={{
                  ...styles.brandSubtitleText,
                  color: isDark ? '#34d399' : '#15803d',
                  textShadow: isDark ? '0 1px 4px rgba(0,0,0,0.85)' : '0 1px 2px rgba(255,255,255,0.9)'
                }}
              >
                {text.brandSubtitle}
              </div>
            </div>
          </div>

          {/* Right: Theme Toggle & Language Selector */}
          <div style={styles.controlsWrap}>
            {/* Light / Dark Mode Toggle Pill */}
            <div
              style={{
                ...styles.themeTogglePill,
                backgroundColor: isDark ? 'rgba(6, 40, 30, 0.88)' : '#ffffff',
                border: isDark ? '1.5px solid rgba(16, 185, 129, 0.4)' : '1.5px solid rgba(226, 232, 240, 0.9)'
              }}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              <button
                type="button"
                id="theme-light-btn"
                aria-label="Switch to Light Mode"
                title="Switch to Light Mode"
                onClick={() => toggleTheme('light')}
                style={{
                  ...styles.themeToggleBtn,
                  backgroundColor: !isDark ? '#10b981' : 'transparent',
                  color: !isDark ? '#ffffff' : (isDark ? '#94a3b8' : '#64748b'),
                  boxShadow: !isDark ? '0 2px 6px rgba(16, 185, 129, 0.45)' : 'none'
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              </button>
              <button
                type="button"
                id="theme-dark-btn"
                aria-label="Switch to Dark Mode"
                title="Switch to Dark Mode"
                onClick={() => toggleTheme('dark')}
                style={{
                  ...styles.themeToggleBtn,
                  backgroundColor: isDark ? '#059669' : 'transparent',
                  color: isDark ? '#ffffff' : '#64748b',
                  boxShadow: isDark ? '0 2px 6px rgba(5, 150, 105, 0.45)' : 'none'
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              </button>
            </div>

            {/* Top Language Selector Dropdown */}
            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setIsTopLangOpen(!isTopLangOpen)}
                style={{
                  ...styles.langPillBtn,
                  backgroundColor: isDark ? '#064e3b' : '#044e3a'
                }}
              >
                <span style={{ fontSize: '14px' }}>🌐</span>
                <span>{lang === 'en' ? 'English' : 'தமிழ்'}</span>
                <span style={{ fontSize: '10px', opacity: 0.85 }}>▾</span>
              </button>

              {isTopLangOpen && (
                <div
                  style={{
                    ...styles.dropdownMenu,
                    backgroundColor: isDark ? '#064e3b' : '#ffffff',
                    border: isDark ? '1px solid rgba(52, 211, 153, 0.35)' : '1px solid #e2e8f0'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage('en')}
                    style={{
                      ...styles.dropdownOptionBtn,
                      backgroundColor: lang === 'en' ? (isDark ? '#047857' : '#ecfdf5') : 'transparent',
                      color: lang === 'en' ? (isDark ? '#ffffff' : '#065f46') : (isDark ? '#dcfce7' : '#334155'),
                      fontWeight: lang === 'en' ? '700' : '500'
                    }}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage('ta')}
                    style={{
                      ...styles.dropdownOptionBtn,
                      backgroundColor: lang === 'ta' ? (isDark ? '#047857' : '#ecfdf5') : 'transparent',
                      color: lang === 'ta' ? (isDark ? '#ffffff' : '#065f46') : (isDark ? '#dcfce7' : '#334155'),
                      fontWeight: lang === 'ta' ? '700' : '500'
                    }}
                  >
                    தமிழ்
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {showSessionNotice && (
          <div style={{
            maxWidth: '900px',
            margin: '16px auto 0 auto',
            padding: '12px 20px',
            backgroundColor: isDark ? 'rgba(120, 53, 15, 0.55)' : '#FEF3C7',
            border: isDark ? '1px solid #B45309' : '1px solid #FCD34D',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            position: 'relative',
            zIndex: 100
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '20px' }}>🛡️</span>
              <span style={{ fontSize: '13.5px', fontWeight: '600', color: isDark ? '#FDE68A' : '#92400E' }}>
                {text.sessionUpgradeNotice}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowSessionNotice(false)}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                fontSize: '18px',
                color: isDark ? '#FDE68A' : '#92400E',
                fontWeight: 'bold',
                padding: '4px'
              }}
              title={text.close}
            >
              ✕
            </button>
          </div>
        )}

        {/* ==================================================== */}
        {/* 2. FLOATING SCRIPT CALLOUTS IN LANDSCAPE             */}
        {/* ==================================================== */}
        
        {/* Left Floating Script: Empowering Farmers with Technology */}
        <div className="floating-script-left" style={styles.scriptFloatingLeft}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div>
              <span
                className="script-font"
                style={{
                  fontSize: '32px',
                  color: isDark ? '#86efac' : '#14532d',
                  fontWeight: '700',
                  display: 'block',
                  lineHeight: '1.1',
                  textShadow: isDark ? '0 2px 8px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.7)'
                }}
              >
                {text.scriptLeft1}
              </span>
              <span
                className="script-font"
                style={{
                  fontSize: '34px',
                  color: isDark ? '#6ee7b7' : '#047857',
                  fontWeight: '700',
                  display: 'block',
                  lineHeight: '1.1',
                  textShadow: isDark ? '0 2px 8px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.7)'
                }}
              >
                {text.scriptLeft2}
              </span>
              <span
                className="script-font"
                style={{
                  fontSize: '36px',
                  color: isDark ? '#6ee7b7' : '#047857',
                  fontWeight: '700',
                  display: 'block',
                  lineHeight: '1.1',
                  textShadow: isDark ? '0 2px 8px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.7)'
                }}
              >
                {text.scriptLeft3}
              </span>
            </div>
            <span style={{ fontSize: '32px', transform: 'rotate(20deg)', alignSelf: 'flex-end', marginBottom: '4px' }}>🍃</span>
          </div>
        </div>

        {/* Top-Right Floating Script: Sustainable Agriculture for a Brighter Future */}
        <div className="floating-script-right" style={styles.scriptFloatingRight}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div>
                <span
                  className="script-font"
                  style={{
                    fontSize: '32px',
                    color: isDark ? '#86efac' : '#14532d',
                    fontWeight: '700',
                    display: 'block',
                    lineHeight: '1.1',
                    textShadow: isDark ? '0 2px 8px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.7)'
                  }}
                >
                  {text.scriptRight1}
                </span>
                <span
                  className="script-font"
                  style={{
                    fontSize: '34px',
                    color: isDark ? '#6ee7b7' : '#047857',
                    fontWeight: '700',
                    display: 'block',
                    lineHeight: '1.1',
                    textShadow: isDark ? '0 2px 8px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.7)'
                  }}
                >
                  {text.scriptRight2}
                </span>
              </div>
              <span style={{ fontSize: '32px', transform: 'rotate(15deg)', alignSelf: 'flex-end', marginBottom: '4px' }}>🍃</span>
            </div>
            {/* Subtle Green Curved Swoosh Underline */}
            <svg width="140" height="14" viewBox="0 0 140 14" fill="none" style={{ marginTop: '-4px', marginRight: '34px' }}>
              <path d="M5 9C40 3 105 3 135 9" stroke={isDark ? '#86efac' : '#15803d'} strokeWidth="2.8" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* ==================================================== */}
        {/* 3. CENTRAL WELCOME PANEL WITH 2 LOGIN CHOICES        */}
        {/* ==================================================== */}
        <main style={styles.centerSection}>
          <div
            className="welcome-center-panel"
            style={{
              ...styles.mainCardContainer,
              backgroundColor: isDark ? 'rgba(6, 32, 23, 0.94)' : 'rgba(255, 255, 255, 0.96)',
              border: isDark ? '1.5px solid rgba(52, 211, 153, 0.25)' : '1px solid rgba(226, 232, 240, 0.9)',
              boxShadow: isDark
                ? '0 25px 60px -12px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(16, 185, 129, 0.2)'
                : '0 20px 60px -10px rgba(6, 78, 59, 0.20), 0 0 0 1px rgba(16, 185, 129, 0.12)'
            }}
          >
            {/* Top Sprout Emblem with Horizontal Divider Lines */}
            <div style={styles.topDividerWrap}>
              <div style={{ ...styles.dividerLine, background: isDark ? 'linear-gradient(90deg, transparent, rgba(52, 211, 153, 0.45))' : 'linear-gradient(90deg, transparent, rgba(16, 185, 129, 0.4))' }} />
              <div style={styles.topSproutIcon}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <path d="M12 22V10" stroke="#10b981" strokeWidth="2.4" strokeLinecap="round" />
                  <path d="M12 14C12 10 16 7 20 7C20 11 16 14 12 14Z" fill="#10b981" />
                  <path d="M12 11C12 8 8 5 4 5C4 9 8 11 12 11Z" fill="#059669" />
                </svg>
              </div>
              <div style={{ ...styles.dividerLine, background: isDark ? 'linear-gradient(90deg, rgba(52, 211, 153, 0.45), transparent)' : 'linear-gradient(90deg, rgba(16, 185, 129, 0.4), transparent)' }} />
            </div>

            {/* Welcome Headings */}
            <div style={{ textAlign: 'center', marginBottom: '22px' }}>
              <h2
                style={{
                  ...styles.welcomeSubhead,
                  color: isDark ? '#94a3b8' : '#64748b'
                }}
              >
                {text.welcomeTo}
              </h2>
              
              {/* Exact Two-Line Heading Matching Reference: Navy Line 1, Green Line 2 */}
              <h1 style={{ margin: 0, lineHeight: '1.18' }}>
                <span
                  className="welcome-heading-l1"
                  style={{
                    ...styles.welcomeMainhead,
                    display: 'block',
                    color: isDark ? '#ffffff' : '#0f172a'
                  }}
                >
                  {text.mainTitleLine1}
                </span>
                <span
                  className="welcome-heading-l2"
                  style={{
                    ...styles.welcomeMainhead,
                    display: 'block',
                    color: '#059669'
                  }}
                >
                  {text.mainTitleLine2}
                </span>
              </h1>

              <p
                style={{
                  ...styles.subPlatformText,
                  color: isDark ? '#a7f3d0' : '#475569'
                }}
              >
                {text.subTitle}
              </p>

              {/* Smart Farming | Better Tomorrow Pill Badge */}
              <div style={{ display: 'inline-flex', justifyContent: 'center', marginTop: '12px' }}>
                <div
                  style={{
                    ...styles.taglinePill,
                    backgroundColor: isDark ? 'rgba(16, 185, 129, 0.18)' : '#ecfdf5',
                    borderColor: isDark ? 'rgba(52, 211, 153, 0.35)' : '#a7f3d0',
                    color: isDark ? '#6ee7b7' : '#065f46'
                  }}
                >
                  <span style={{ fontSize: '13px' }}>🍃</span>
                  <span>{text.tagline}</span>
                </div>
              </div>
            </div>

            {/* 2 Login Cards Side-by-Side: Farmer & Admin */}
            <div className="welcome-main-grid" style={styles.cardsGrid}>
              
              {/* CARD 1: FARMER LOGIN (GREEN THEME) */}
              <div
                className="card-choice-hover login-card-inner"
                onClick={() => navigate('/farmer-login')}
                style={{
                  ...styles.loginCard,
                  backgroundColor: isDark ? 'rgba(6, 78, 59, 0.35)' : '#f0fdf4',
                  borderColor: isDark ? 'rgba(52, 211, 153, 0.3)' : '#bbf7d0'
                }}
              >
                {/* Circular Farmer Avatar Emblem */}
                <div
                  className="card-avatar-wrap"
                  style={{
                    ...styles.avatarWrap,
                    backgroundColor: isDark ? 'rgba(16, 185, 129, 0.25)' : '#dcfce7',
                    borderColor: isDark ? '#34d399' : '#86efac'
                  }}
                >
                  <svg width="56" height="56" viewBox="0 0 100 100" fill="none">
                    {/* Straw / Conical Hat Crown */}
                    <path d="M35 38C35 28 42 24 50 24C58 24 65 28 65 38H35Z" fill="#15803d" />
                    {/* Hat Band */}
                    <rect x="35" y="36" width="30" height="4" fill="#22c55e" rx="1.5" />
                    {/* Hat Wide Brim */}
                    <ellipse cx="50" cy="40" rx="27" ry="6" fill="#166534" />
                    {/* Farmer Head */}
                    <circle cx="50" cy="49" r="9.5" fill="#14532d" />
                    {/* Eyes & Smile */}
                    <circle cx="46.5" cy="47" r="1.3" fill="#ffffff" />
                    <circle cx="53.5" cy="47" r="1.3" fill="#ffffff" />
                    <path d="M47 52C48 54 52 54 53 52" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
                    {/* Shoulders / Torso */}
                    <path d="M26 76C26 63 37 60 50 60C63 60 74 63 74 76H26Z" fill="#15803d" />
                    {/* Plant Sprout beside farmer */}
                    <path d="M70 58C70 51 76 48 82 46C82 53 77 57 71 60Z" fill="#22c55e" />
                    <path d="M72 59C76 64 80 66 85 66C84 61 80 58 74 57Z" fill="#16a34a" />
                    <path d="M68 65Q74 59 80 47" stroke="#14532d" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </div>

                <h3
                  style={{
                    ...styles.cardTitle,
                    color: isDark ? '#6ee7b7' : '#065f46'
                  }}
                >
                  {text.farmerLogin}
                </h3>
                <p
                  style={{
                    ...styles.cardDesc,
                    color: isDark ? '#cbd5e1' : '#475569'
                  }}
                >
                  {text.farmerDesc}
                </p>

                <button
                  type="button"
                  className="btn-action-green"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate('/farmer-login');
                  }}
                  style={styles.cardBtn}
                >
                  <span>→</span>
                  <span>{text.btnFarmer}</span>
                </button>
              </div>

              {/* CARD 2: ADMIN LOGIN (BLUE THEME) */}
              <div
                className="card-choice-hover login-card-inner"
                onClick={() => navigate('/admin-login')}
                style={{
                  ...styles.loginCard,
                  backgroundColor: isDark ? 'rgba(30, 58, 138, 0.35)' : '#eff6ff',
                  borderColor: isDark ? 'rgba(96, 165, 250, 0.3)' : '#bfdbfe'
                }}
              >
                {/* Circular Admin Shield Emblem */}
                <div
                  className="card-avatar-wrap"
                  style={{
                    ...styles.avatarWrap,
                    backgroundColor: isDark ? 'rgba(37, 99, 235, 0.25)' : '#dbeafe',
                    borderColor: isDark ? '#60a5fa' : '#93c5fd'
                  }}
                >
                  <svg width="48" height="48" viewBox="0 0 100 100" fill="none">
                    {/* Shield Body */}
                    <path
                      d="M50 14L78 26V52C78 69 66 82 50 88C34 82 22 69 22 52V26L50 14Z"
                      fill="url(#adminShieldGradReferenceExact)"
                    />
                    {/* Gloss Highlight */}
                    <path
                      d="M50 14L22 26V52C22 69 34 82 50 88V14Z"
                      fill="#ffffff"
                      fillOpacity="0.22"
                    />
                    {/* Center Gear / Security Emblem */}
                    <circle cx="50" cy="50" r="13" fill="#ffffff" fillOpacity="0.95" />
                    <circle cx="50" cy="50" r="6.5" fill="#0284c7" />
                    {/* Gear teeth */}
                    <rect x="47" y="33" width="6" height="5" rx="1.5" fill="#ffffff" />
                    <rect x="47" y="62" width="6" height="5" rx="1.5" fill="#ffffff" />
                    <rect x="33" y="47" width="5" height="6" rx="1.5" fill="#ffffff" />
                    <rect x="62" y="47" width="5" height="6" rx="1.5" fill="#ffffff" />
                    <defs>
                      <linearGradient id="adminShieldGradReferenceExact" x1="22" y1="14" x2="78" y2="88" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#38bdf8" />
                        <stop offset="0.5" stopColor="#0284c7" />
                        <stop offset="1" stopColor="#1d4ed8" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>

                <h3
                  style={{
                    ...styles.cardTitle,
                    color: isDark ? '#93c5fd' : '#1d4ed8'
                  }}
                >
                  {text.adminLogin}
                </h3>
                <p
                  style={{
                    ...styles.cardDesc,
                    color: isDark ? '#cbd5e1' : '#475569'
                  }}
                >
                  {text.adminDesc}
                </p>

                <button
                  type="button"
                  className="btn-action-blue"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate('/admin-login');
                  }}
                  style={styles.cardBtn}
                >
                  <span>→</span>
                  <span>{text.btnAdmin}</span>
                </button>
              </div>

            </div>
          </div>
        </main>

        {/* ==================================================== */}
        {/* 4. AGRICULTURAL FEATURE CARDS (4-CARD ROW)          */}
        {/* ==================================================== */}
        <section style={styles.featuresSection}>
          <div className="welcome-features-grid" style={styles.featuresGrid}>
            
            {/* Feature 1: Crop Disease Detection */}
            <div
              className="feature-card-hover"
              onClick={() => navigate('/disease')}
              style={styles.featureCard}
            >
              <div style={styles.featureIconCircle}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M21 3C13 3 7 9 7 16C14 16 21 10 21 3Z" fill="#10b981" />
                  <path d="M7 16L14 9" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M7 16C5 18 3 20 2 21" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h4 style={styles.featureTitle}>{text.feat1Title}</h4>
                <p style={styles.featureDesc}>{text.feat1Desc}</p>
              </div>
              <div className="feature-arrow-btn" style={styles.featureArrowBtn}>
                ➔
              </div>
            </div>

            {/* Feature 2: Market Price Insights */}
            <div
              className="feature-card-hover"
              onClick={() => navigate('/market')}
              style={styles.featureCard}
            >
              <div style={styles.featureIconCircle}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <rect x="4" y="11" width="4" height="10" rx="1.5" fill="#f59e0b" />
                  <rect x="10" y="6" width="4" height="15" rx="1.5" fill="#06b6d4" />
                  <rect x="16" y="2" width="4" height="19" rx="1.5" fill="#10b981" />
                </svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h4 style={styles.featureTitle}>{text.feat2Title}</h4>
                <p style={styles.featureDesc}>{text.feat2Desc}</p>
              </div>
              <div className="feature-arrow-btn" style={styles.featureArrowBtn}>
                ➔
              </div>
            </div>

            {/* Feature 3: Weather Updates */}
            <div
              className="feature-card-hover"
              onClick={() => navigate('/weather')}
              style={styles.featureCard}
            >
              <div style={styles.featureIconCircle}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                  <circle cx="9" cy="9" r="4.5" fill="#fbbf24" />
                  <path d="M7 18H18C19.6569 18 21 16.6569 21 15C21 13.3431 19.6569 12 18 12C17.9 12 17.8 12.01 17.7 12.03C17.3 9.7 15.3 8 13 8C11.1 8 9.5 9.2 8.8 10.9C8.3 10.5 7.6 10.3 7 10.3C5.3 10.3 4 11.6 4 13.3C4 13.5 4.02 13.7 4.07 13.9C2.86 14.5 2 15.8 2 17.2C2 18.5 3 18 5 18H7Z" fill="#ffffff" fillOpacity="0.95" />
                </svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h4 style={styles.featureTitle}>{text.feat3Title}</h4>
                <p style={styles.featureDesc}>{text.feat3Desc}</p>
              </div>
              <div className="feature-arrow-btn" style={styles.featureArrowBtn}>
                ➔
              </div>
            </div>

            {/* Feature 4: Fertilizer Recommendations */}
            <div
              className="feature-card-hover"
              onClick={() => navigate('/fertilizer-recommendation')}
              style={styles.featureCard}
            >
              <div style={styles.featureIconCircle}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M5 20C7 18.5 17 18.5 19 20" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
                  <path d="M12 19V9" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M12 13C8 13 5 10 5 6C9 6 12 9 12 13Z" fill="#10b981" />
                  <path d="M12 11C16 11 19 8 19 4C15 4 12 7 12 11Z" fill="#34d399" />
                </svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h4 style={styles.featureTitle}>{text.feat4Title}</h4>
                <p style={styles.featureDesc}>{text.feat4Desc}</p>
              </div>
              <div className="feature-arrow-btn" style={styles.featureArrowBtn}>
                ➔
              </div>
            </div>

          </div>
        </section>

        {/* ==================================================== */}
        {/* 5. CURVED GREEN FOOTER & LANGUAGE SELECTOR           */}
        {/* ==================================================== */}
        <footer style={styles.footerContainer}>
          {/* Organic Curved Wave SVG Transition */}
          <div style={{ width: '100%', overflow: 'hidden', lineHeight: 0 }}>
            <svg
              viewBox="0 0 1440 50"
              fill="none"
              preserveAspectRatio="none"
              style={{ width: '100%', height: '28px', display: 'block' }}
            >
              <path
                d="M0,25 C360,45 680,10 1080,35 C1260,45 1380,25 1440,25 L1440,50 L0,50 Z"
                fill={isDark ? '#021810' : '#044e3a'}
              />
            </svg>
          </div>

          {/* Footer Content Bar */}
          <div
            className="welcome-footer-bar"
            style={{
              ...styles.footerBar,
              backgroundColor: isDark ? '#021810' : '#044e3a'
            }}
          >
            {/* Subtle decorative leaves in bottom corners */}
            <div style={{ position: 'absolute', bottom: '8px', left: '20px', opacity: 0.35, pointerEvents: 'none' }}>
              <svg width="44" height="34" viewBox="0 0 40 30" fill="none">
                <path d="M5 25C5 12 18 5 28 5C28 18 18 25 5 25Z" fill="#34d399" />
                <path d="M12 25C12 16 22 10 32 10C32 20 22 25 12 25Z" fill="#10b981" />
              </svg>
            </div>

            <div style={{ position: 'absolute', bottom: '8px', right: '20px', opacity: 0.35, pointerEvents: 'none' }}>
              <svg width="44" height="34" viewBox="0 0 40 30" fill="none">
                <path d="M35 25C35 12 22 5 12 5C12 18 22 25 35 25Z" fill="#34d399" />
                <path d="M28 25C28 16 18 10 8 10C8 20 18 25 28 25Z" fill="#10b981" />
              </svg>
            </div>

            {/* Bottom Left Language Selector Dropdown */}
            <div style={{ position: 'relative', zIndex: 10 }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setIsFooterLangOpen(!isFooterLangOpen)}
                style={styles.footerLangBtn}
                title="Select Language"
              >
                <span style={{ fontSize: '14px' }}>🌐</span>
                <span>{lang === 'en' ? 'English' : 'தமிழ்'}</span>
                <span style={{ fontSize: '10px', opacity: 0.85 }}>▾</span>
              </button>

              {isFooterLangOpen && (
                <div
                  style={{
                    ...styles.footerDropdownMenu,
                    backgroundColor: isDark ? '#064e3b' : '#047857'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage('en')}
                    style={{
                      ...styles.dropdownOptionBtn,
                      backgroundColor: lang === 'en' ? '#065f46' : 'transparent',
                      color: '#ffffff',
                      fontWeight: lang === 'en' ? '700' : '500'
                    }}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage('ta')}
                    style={{
                      ...styles.dropdownOptionBtn,
                      backgroundColor: lang === 'ta' ? '#065f46' : 'transparent',
                      color: '#ffffff',
                      fontWeight: lang === 'ta' ? '700' : '500'
                    }}
                  >
                    தமிழ்
                  </button>
                </div>
              )}
            </div>

            {/* Center Copyright */}
            <div style={styles.copyrightText}>
              {text.copyright}
            </div>

            {/* Right Links (Real Informational Dialogs) */}
            <div style={styles.footerLinksWrap}>
              <span
                className="footer-link-hover"
                onClick={() => setActiveModal('privacy')}
                style={{ color: '#d1fae5', fontSize: '13px', fontWeight: '500' }}
              >
                {text.privacyPolicy}
              </span>
              <span style={{ color: '#047857' }}>|</span>
              <span
                className="footer-link-hover"
                onClick={() => setActiveModal('terms')}
                style={{ color: '#d1fae5', fontSize: '13px', fontWeight: '500' }}
              >
                {text.termsOfService}
              </span>
              <span style={{ color: '#047857' }}>|</span>
              <span
                className="footer-link-hover"
                onClick={() => setActiveModal('support')}
                style={{ color: '#d1fae5', fontSize: '13px', fontWeight: '500' }}
              >
                {text.helpSupport}
              </span>
            </div>
          </div>
        </footer>

      </div>

      {/* ==================================================== */}
      {/* 6. REAL INFORMATIONAL MODAL DIALOGS                  */}
      {/* ==================================================== */}
      {activeModal && (
        <div
          style={styles.modalOverlay}
          onClick={() => setActiveModal(null)}
        >
          <div
            style={{
              ...styles.modalContent,
              backgroundColor: isDark ? '#06281e' : '#ffffff',
              color: isDark ? '#f8fafc' : '#1e293b',
              border: isDark ? '1px solid rgba(52, 211, 153, 0.3)' : '1px solid #e2e8f0'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: isDark ? '#6ee7b7' : '#064e3b' }}>
                {activeModal === 'privacy' && `🛡️ ${text.privacyTitle}`}
                {activeModal === 'terms' && `📜 ${text.termsTitle}`}
                {activeModal === 'support' && `🎧 ${text.supportTitle}`}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: isDark ? '#94a3b8' : '#64748b' }}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: '13.5px', color: isDark ? '#cbd5e1' : '#334155', lineHeight: '1.6', marginBottom: '20px' }}>
              {activeModal === 'privacy' && text.privacyBody}
              {activeModal === 'terms' && text.termsBody}
              {activeModal === 'support' && text.supportBody}
            </p>
            <button
              type="button"
              className="btn-action-green"
              onClick={() => setActiveModal(null)}
              style={{ width: '100%', padding: '10px', borderRadius: '10px', border: 'none', color: '#ffffff', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}
            >
              {text.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ----------------------------------------------------
// Inline Styles Definition
// ----------------------------------------------------
const styles = {
  pageContainer: {
    minHeight: '100vh',
    width: '100%',
    position: 'relative',
    overflowY: 'auto',
    overflowX: 'hidden',
    backgroundSize: 'cover',
    backgroundPosition: 'center 12%',
    backgroundAttachment: 'fixed',
    transition: 'background-color 0.3s ease'
  },
  pageInner: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    width: '100%',
    position: 'relative'
  },
  topHeaderWrap: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '24px 64px 0px',
    position: 'relative',
    zIndex: 20
  },
  brandContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    minWidth: 0
  },
  brandLogoCircle: {
    width: '54px',
    height: '54px',
    borderRadius: '50%',
    backgroundColor: '#ffffff',
    border: '3px solid #10b981',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.12)',
    flexShrink: 0
  },
  brandTitleText: {
    fontSize: '17px',
    fontWeight: '800',
    letterSpacing: '0.35px',
    textTransform: 'uppercase',
    lineHeight: '1.2',
    whiteSpace: 'nowrap'
  },
  brandSubtitleText: {
    fontSize: '12.5px',
    fontWeight: '600',
    lineHeight: '1.25',
    marginTop: '3px'
  },
  controlsWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px'
  },
  themeTogglePill: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '4px 6px',
    borderRadius: '9999px',
    boxShadow: '0 3px 10px rgba(0, 0, 0, 0.08)',
    transition: 'all 0.25s ease'
  },
  themeToggleBtn: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s ease'
  },
  langPillBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    padding: '9px 20px',
    borderRadius: '9999px',
    border: '1.5px solid rgba(167, 243, 208, 0.5)',
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    transition: 'all 0.2s ease'
  },
  dropdownMenu: {
    position: 'absolute',
    top: 'calc(100% + 6px)',
    right: 0,
    width: '130px',
    borderRadius: '10px',
    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.25)',
    padding: '4px',
    zIndex: 100
  },
  dropdownOptionBtn: {
    width: '100%',
    padding: '8px 12px',
    textAlign: 'left',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    transition: 'all 0.15s ease'
  },
  scriptFloatingLeft: {
    position: 'absolute',
    top: '310px',
    left: '56px',
    zIndex: 15,
    pointerEvents: 'none'
  },
  scriptFloatingRight: {
    position: 'absolute',
    top: '110px',
    right: '64px',
    zIndex: 15,
    pointerEvents: 'none'
  },
  centerSection: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-start',
    padding: '0 24px',
    margin: '18px 0 0 0',
    position: 'relative',
    zIndex: 20
  },
  mainCardContainer: {
    width: '100%',
    maxWidth: '820px',
    borderRadius: '28px',
    padding: '28px 36px 30px',
    backdropFilter: 'blur(20px)',
    position: 'relative',
    transition: 'all 0.28s ease'
  },
  topDividerWrap: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    marginBottom: '8px'
  },
  dividerLine: {
    width: '75px',
    height: '1.5px',
    borderRadius: '2px'
  },
  topSproutIcon: {
    width: '28px',
    height: '28px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  welcomeSubhead: {
    fontSize: '15px',
    fontWeight: '600',
    letterSpacing: '0.2px',
    marginBottom: '4px'
  },
  welcomeMainhead: {
    fontSize: '34px',
    fontWeight: '900',
    letterSpacing: '-0.5px',
    lineHeight: '1.18'
  },
  subPlatformText: {
    fontSize: '16px',
    fontWeight: '600',
    lineHeight: '1.3',
    marginTop: '6px'
  },
  taglinePill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 18px',
    borderRadius: '9999px',
    border: '1px solid',
    fontSize: '13px',
    fontWeight: '700'
  },
  cardsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '24px'
  },
  loginCard: {
    borderRadius: '22px',
    padding: '26px 22px 24px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    cursor: 'pointer',
    borderWidth: '1.5px',
    borderStyle: 'solid',
    transition: 'all 0.25s ease'
  },
  avatarWrap: {
    width: '76px',
    height: '76px',
    borderRadius: '50%',
    borderWidth: '2.5px',
    borderStyle: 'solid',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '14px',
    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.08)'
  },
  cardTitle: {
    fontSize: '22px',
    fontWeight: '800',
    marginBottom: '8px',
    letterSpacing: '-0.2px'
  },
  cardDesc: {
    fontSize: '13px',
    lineHeight: '1.5',
    marginBottom: '20px',
    minHeight: '40px',
    fontWeight: '500'
  },
  cardBtn: {
    width: '100%',
    padding: '12px 20px',
    borderRadius: '12px',
    border: 'none',
    color: '#ffffff',
    fontSize: '14.5px',
    fontWeight: '700',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px'
  },
  featuresSection: {
    padding: '0 48px',
    margin: '24px auto 20px',
    width: '100%',
    position: 'relative',
    zIndex: 20
  },
  featuresGrid: {
    maxWidth: '1340px',
    margin: '0 auto',
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '16px'
  },
  featureCard: {
    background: 'rgba(4, 47, 36, 0.88)',
    backdropFilter: 'blur(16px)',
    border: '1.5px solid rgba(52, 211, 153, 0.35)',
    borderRadius: '18px',
    padding: '14px 18px',
    minHeight: '74px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    boxShadow: '0 6px 20px rgba(0, 0, 0, 0.22)'
  },
  featureIconCircle: {
    width: '46px',
    height: '46px',
    borderRadius: '50%',
    background: 'rgba(255, 255, 255, 0.14)',
    border: '1.5px solid rgba(255, 255, 255, 0.22)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  featureTitle: {
    fontSize: '14.5px',
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: '3px',
    lineHeight: '1.2'
  },
  featureDesc: {
    fontSize: '11.5px',
    color: '#a7f3d0',
    lineHeight: '1.35',
    fontWeight: '500'
  },
  featureArrowBtn: {
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    background: 'rgba(255, 255, 255, 0.16)',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '13px',
    fontWeight: '700',
    flexShrink: 0,
    transition: 'all 0.2s ease'
  },
  footerContainer: {
    position: 'relative',
    zIndex: 20,
    marginTop: 'auto'
  },
  footerBar: {
    padding: '14px 64px 20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '16px',
    position: 'relative',
    transition: 'background-color 0.3s ease'
  },
  footerLangBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    padding: '6px 16px',
    borderRadius: '9999px',
    border: '1px solid rgba(167, 243, 208, 0.4)',
    background: 'rgba(4, 120, 87, 0.65)',
    color: '#ffffff',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  footerDropdownMenu: {
    position: 'absolute',
    bottom: 'calc(100% + 6px)',
    left: 0,
    width: '120px',
    border: '1px solid rgba(167, 243, 208, 0.3)',
    borderRadius: '8px',
    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.35)',
    padding: '4px',
    zIndex: 100
  },
  copyrightText: {
    fontSize: '13px',
    color: '#a7f3d0',
    fontWeight: '500'
  },
  footerLinksWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px'
  },
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0, 0, 0, 0.68)',
    backdropFilter: 'blur(8px)',
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px'
  },
  modalContent: {
    borderRadius: '20px',
    padding: '24px',
    maxWidth: '460px',
    width: '100%',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)'
  }
};

export default LoginSelection;