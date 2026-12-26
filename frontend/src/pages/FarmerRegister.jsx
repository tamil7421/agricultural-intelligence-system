import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { API_BASE_URL } from '../config/apiConfig';

const FarmerRegister = () => {
  const navigate = useNavigate();

  // ----------------------------------------------------
  // Persistent Language State
  // ----------------------------------------------------
  const [lang, setLang] = useState(() => {
    return localStorage.getItem('language') || 'en';
  });
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const langDropdownRef = useRef(null);

  const handleSelectLanguage = (newLang) => {
    setLang(newLang);
    localStorage.setItem('language', newLang);
    setIsLangDropdownOpen(false);
  };

  // ----------------------------------------------------
  // Persistent Theme State
  // ----------------------------------------------------
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('farmer_appearance_mode') || localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  const toggleTheme = (mode) => {
    const newDark = mode === 'dark';
    setIsDark(newDark);
    localStorage.setItem('theme', mode);
    localStorage.setItem('farmer_appearance_mode', mode);
  };

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target)) {
        setIsLangDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // ----------------------------------------------------
  // Clean, Unpopulated Registration Form State
  // Every farmer starts with a clean, empty form.
  // Never hardcode or prefill any user details or credentials.
  // ----------------------------------------------------
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // ----------------------------------------------------
  // Localization Texts
  // ----------------------------------------------------
  const t = {
    en: {
      brandTitleTop: "WEB-BASED",
      brandTitleBottom: "AGRICULTURAL INTELLIGENCE SYSTEM",
      tagline: "Smart Farming | Better Tomorrow",
      header: "Farmer Registration",
      description: "Create your free account to access AI crop recommendations and smart farming tools.",
      nameLabel: "Full Name",
      namePlaceholder: "Enter your full name",
      emailLabel: "Email Address",
      emailPlaceholder: "Enter your email address",
      passwordLabel: "Password",
      passwordPlaceholder: "Create your password",
      confirmLabel: "Confirm Password",
      confirmPlaceholder: "Confirm your password",
      registerBtn: "Create Account",
      registering: "Creating Account...",
      alreadyHave: "Already have an account?",
      loginLink: "Login Here",
      card1Title: "AI Crop Recommendations",
      card1Sub: "Get personalized crop suggestions.",
      card2Title: "Smart Farming Tools",
      card2Sub: "Access modern tools and insights.",
      card3Title: "Secure Farmer Account",
      card3Sub: "Your data is safe, secure and protected.",
      card4Title: "Sustainable Agriculture",
      card4Sub: "Promote eco-friendly and productive farming.",
      errMissing: "Please fill in all required fields.",
      errEmail: "Please enter a valid email address.",
      errMismatch: "Passwords do not match.",
      errLength: "Password must be at least 6 characters.",
      errServer: "Unable to reach server. Please try again.",
      successMsg: "Account created successfully! Redirecting to login..."
    },
    ta: {
      brandTitleTop: "இணைய அடிப்படையிலான",
      brandTitleBottom: "வேளாண் நுண்ணறிவு அமைப்பு",
      tagline: "ஸ்மார்ட் விவசாயம் | சிறந்த நாளை",
      header: "விவசாயி பதிவு",
      description: "ஏஐ பயிர் பரிந்துரைகள் மற்றும் நவீன கருவிகளை அணுக உங்கள் இலவச கணக்கை உருவாக்கவும்.",
      nameLabel: "முழு பெயர்",
      namePlaceholder: "உங்கள் முழு பெயரை உள்ளிடவும்",
      emailLabel: "மின்னஞ்சல் முகவரி",
      emailPlaceholder: "உங்கள் மின்னஞ்சலை உள்ளிடவும்",
      passwordLabel: "கடவுச்சொல்",
      passwordPlaceholder: "கடவுச்சொல்லை உருவாக்கவும்",
      confirmLabel: "கடவுச்சொல்லை உறுதிப்படுத்தவும்",
      confirmPlaceholder: "கடவுச்சொல்லை மீண்டும் உள்ளிடவும்",
      registerBtn: "கணக்கை உருவாக்கு",
      registering: "உருவாக்கப்படுகிறது...",
      alreadyHave: "ஏற்கனவே கணக்கு உள்ளதா?",
      loginLink: "இங்கே உள்நுழைக",
      card1Title: "ஏஐ பயிர் பரிந்துரைகள்",
      card1Sub: "தனிப்பயனாக்கப்பட்ட பயிர் பரிந்துரைகளைப் பெறுங்கள்.",
      card2Title: "ஸ்மார்ட் விவசாய கருவிகள்",
      card2Sub: "நவீன கருவிகள் மற்றும் நுண்ணறிவுகளை அணுகுங்கள்.",
      card3Title: "பாதுகாப்பான கணக்கு",
      card3Sub: "உங்கள் தரவு பாதுகாப்பானது மற்றும் உறுதிப்படுத்தப்பட்டது.",
      card4Title: "நிலையான வேளாண்மை",
      card4Sub: "சுற்றுச்சூழல் நட்பு மற்றும் உற்பத்தி விவசாயத்தை ஊக்குவிக்கவும்.",
      errMissing: "அனைத்து புலங்களையும் நிரப்பவும்.",
      errEmail: "சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.",
      errMismatch: "கடவுச்சொற்கள் பொருந்தவில்லை.",
      errLength: "கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.",
      errServer: "சர்வரை இணைக்க முடியவில்லை.",
      successMsg: "கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டது! உள்நுழைவு பக்கத்திற்கு செல்கிறது..."
    }
  };

  const text = t[lang] || t.en;

  // ----------------------------------------------------
  // Form Submission & Validation
  // ----------------------------------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      return setError(text.errMissing);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return setError(text.errEmail);
    }

    if (password !== confirmPassword) {
      return setError(text.errMismatch);
    }

    if (password.length < 6) {
      return setError(text.errLength);
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/users/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(text.successMsg);
        // Clear all form inputs after successful registration
        setName('');
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setTimeout(() => {
          navigate('/farmer-login');
        }, 1500);
      } else {
        setError(data.message || "Registration failed. Please try again.");
      }
    } catch (err) {
      console.error("Registration Error:", err);
      setError(text.errServer);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`farmer-register-page ${isDark ? 'farmer-theme-dark' : 'farmer-theme-light'}`}
      style={{
        ...styles.pageContainer,
        backgroundColor: isDark ? '#061a12' : '#0a2e1d',
        backgroundImage: isDark
          ? `linear-gradient(180deg, rgba(6, 26, 18, 0.65) 0%, rgba(3, 20, 14, 0.78) 50%, rgba(2, 14, 10, 0.88) 100%), url("/farmer_register_tea_bg.jpg")`
          : `linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, rgba(6, 78, 59, 0.12) 40%, rgba(4, 47, 36, 0.25) 100%), url("/farmer_register_tea_bg.jpg")`
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');

        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        .farmer-register-page {
          font-family: 'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          min-height: 100vh;
          width: 100%;
          position: relative;
          overflow-y: auto;
          overflow-x: hidden;
        }

        /* Glassmorphic Side Benefit Cards */
        .side-feature-card {
          background: ${isDark ? 'rgba(6, 32, 23, 0.82)' : 'rgba(6, 44, 27, 0.68)'};
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1.5px solid rgba(74, 222, 128, 0.65);
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28), 0 0 18px rgba(34, 197, 94, 0.28);
          border-radius: 20px;
          padding: 16px 20px;
          display: flex;
          align-items: center;
          gap: 15px;
          width: 275px;
          position: relative;
          transition: all 0.25s ease;
        }
        .side-feature-card:hover {
          transform: translateY(-2px);
          border-color: #22c55e;
          box-shadow: 0 14px 34px rgba(0, 0, 0, 0.35), 0 0 24px rgba(34, 197, 94, 0.45);
        }

        /* Connecting Network Lines between Side Cards and Center Card */
        .network-connector-left {
          position: absolute;
          right: -24px;
          top: 50%;
          width: 24px;
          height: 1.5px;
          background: linear-gradient(90deg, rgba(74, 222, 128, 0.8), rgba(74, 222, 128, 0.2));
          pointer-events: none;
        }
        .network-connector-right {
          position: absolute;
          left: -24px;
          top: 50%;
          width: 24px;
          height: 1.5px;
          background: linear-gradient(90deg, rgba(74, 222, 128, 0.2), rgba(74, 222, 128, 0.8));
          pointer-events: none;
        }

        /* Central Glass Registration Card */
        .center-register-card {
          background: ${isDark ? 'rgba(6, 32, 23, 0.95)' : 'rgba(255, 255, 255, 0.96)'};
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border: ${isDark ? '2px solid rgba(52, 211, 153, 0.45)' : '2px solid rgba(74, 222, 128, 0.65)'};
          box-shadow: ${isDark
            ? '0 24px 60px rgba(0, 0, 0, 0.65), 0 0 30px rgba(16, 185, 129, 0.35)'
            : '0 24px 60px rgba(0, 0, 0, 0.25), 0 0 28px rgba(34, 197, 94, 0.35)'};
          border-radius: 28px;
          width: 100%;
          max-width: 440px;
          position: relative;
          overflow: hidden;
          padding: 24px 28px 20px;
          box-sizing: border-box;
          transition: all 0.3s ease;
        }

        /* Input styling */
        .register-input-wrap {
          background: ${isDark ? 'rgba(15, 23, 42, 0.65)' : '#f1f5f9'};
          border: 1.5px solid ${isDark ? 'rgba(51, 65, 85, 0.85)' : '#e2e8f0'};
          border-radius: 12px;
          display: flex;
          align-items: center;
          padding: 0 12px;
          transition: all 0.2s ease;
        }
        .register-input-wrap:focus-within {
          background: ${isDark ? 'rgba(15, 23, 42, 0.85)' : '#ffffff'};
          border-color: #10b981;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.22);
        }

        .register-input-box {
          width: 100%;
          background: transparent;
          border: none;
          outline: none;
          padding: 10px 8px;
          font-size: 13.5px;
          font-weight: 500;
          color: ${isDark ? '#f8fafc' : '#0f172a'};
          font-family: inherit;
        }
        .register-input-box::placeholder {
          color: ${isDark ? '#64748b' : '#94a3b8'};
        }

        /* Submit Button */
        .register-submit-btn {
          width: 100%;
          padding: 12px 20px;
          border-radius: 9999px;
          border: none;
          cursor: pointer;
          font-size: 15px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          color: #ffffff;
          background: linear-gradient(135deg, #10b981 0%, #059669 50%, #047857 100%);
          box-shadow: 0 8px 24px rgba(16, 185, 129, 0.4), 0 0 12px rgba(34, 197, 94, 0.25);
          transition: all 0.22s ease;
        }
        .register-submit-btn:hover:not(:disabled) {
          background: linear-gradient(135deg, #059669 0%, #047857 50%, #064e3b 100%);
          transform: translateY(-1px);
          box-shadow: 0 10px 28px rgba(16, 185, 129, 0.5), 0 0 16px rgba(34, 197, 94, 0.35);
        }
        .register-submit-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        /* Language Pill inside Card */
        .card-lang-container {
          display: inline-flex;
          align-items: center;
          background: ${isDark ? 'rgba(15, 23, 42, 0.7)' : '#f1f5f9'};
          border: 1px solid ${isDark ? 'rgba(51, 65, 85, 0.6)' : '#e2e8f0'};
          border-radius: 9999px;
          padding: 3px;
          gap: 4px;
        }
        .card-lang-pill {
          border: none;
          background: transparent;
          cursor: pointer;
          padding: 5px 14px;
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 5px;
          transition: all 0.18s ease;
        }
        .card-lang-pill.active {
          background: #064e3b;
          color: #ffffff;
          box-shadow: 0 2px 6px rgba(6, 78, 59, 0.35);
        }
        .card-lang-pill.inactive {
          color: ${isDark ? '#94a3b8' : '#475569'};
        }
        .card-lang-pill.inactive:hover {
          color: #10b981;
        }

        /* Responsive Layout */
        @media (max-width: 1100px) {
          .register-stage-row {
            gap: 20px !important;
          }
          .side-feature-card {
            width: 240px !important;
            padding: 14px 16px !important;
          }
          .network-connector-left,
          .network-connector-right {
            display: none !important;
          }
        }

        @media (max-width: 960px) {
          .register-stage-row {
            flex-direction: column !important;
            align-items: center !important;
            gap: 22px !important;
          }
          .center-register-card {
            order: 1 !important;
          }
          .side-cards-column-left {
            order: 2 !important;
            flex-direction: row !important;
            flex-wrap: wrap !important;
            justify-content: center !important;
            gap: 14px !important;
            width: 100% !important;
            max-width: 520px !important;
          }
          .side-cards-column-right {
            order: 3 !important;
            flex-direction: row !important;
            flex-wrap: wrap !important;
            justify-content: center !important;
            gap: 14px !important;
            width: 100% !important;
            max-width: 520px !important;
          }
          .side-feature-card {
            width: 245px !important;
          }
        }

        @media (max-width: 540px) {
          .register-top-header {
            padding: 12px 16px !important;
            flex-direction: column !important;
            gap: 12px !important;
          }
          .header-left-spacer {
            display: none !important;
          }
          .center-register-card {
            padding: 20px 18px 18px !important;
            border-radius: 22px !important;
          }
          .side-feature-card {
            width: 100% !important;
          }
        }
      `}</style>

      {/* Main Inner Wrapper */}
      <div style={styles.pageInner}>

        {/* 1. Header with Center Branding & Right Actions */}
        <header style={styles.topHeader} className="register-top-header">
          {/* Spacer on left for balanced center alignment on wide screens */}
          <div style={{ width: '140px' }} className="header-left-spacer" />

          {/* Centered Brand Title & Logo */}
          <Link
            to="/login"
            style={{
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              textAlign: 'left'
            }}
          >
            {/* Circular Green Leaf Logo */}
            <div style={styles.brandLogoCircle}>
              <svg width="36" height="36" viewBox="0 0 100 100" fill="none">
                <circle cx="50" cy="50" r="46" fill="#ffffff" stroke="#10b981" strokeWidth="4.5" />
                <path d="M28 75C36 72 64 72 72 75C68 81 32 81 28 75Z" fill="#047857" />
                <path d="M50 72C50 48 58 30 74 24C70 48 60 66 50 72Z" fill="#10b981" />
                <path d="M50 72C48 52 38 38 22 34C22 54 34 68 50 72Z" fill="#059669" />
                <path d="M50 72C50 42 50 20 52 14C46 24 44 46 50 72Z" fill="#34d399" />
                <path d="M50 74V50" stroke="#047857" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>

            <div>
              <div
                style={{
                  fontSize: '15px',
                  fontWeight: '900',
                  color: isDark ? '#ffffff' : '#042f24',
                  letterSpacing: '0.4px',
                  lineHeight: '1.18',
                  textShadow: isDark ? '0 2px 6px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.9)'
                }}
              >
                {text.brandTitleTop}
              </div>
              <div
                style={{
                  fontSize: '15px',
                  fontWeight: '900',
                  color: isDark ? '#34d399' : '#065f46',
                  lineHeight: '1.18',
                  textShadow: isDark ? '0 2px 6px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.9)'
                }}
              >
                {text.brandTitleBottom}
              </div>
              <div
                style={{
                  fontSize: '11.5px',
                  color: isDark ? '#a7f3d0' : '#15803d',
                  fontWeight: '600',
                  marginTop: '1px',
                  textShadow: isDark ? '0 1px 3px rgba(0,0,0,0.85)' : '0 1px 2px rgba(255,255,255,0.9)'
                }}
              >
                {text.tagline}
              </div>
            </div>
          </Link>

          {/* Right Toolbar: Language & Theme Mode */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Language Selector Dropdown */}
            <div ref={langDropdownRef} style={{ position: 'relative' }}>
              <button
                type="button"
                id="register-lang-dropdown-btn"
                onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
                style={{
                  ...styles.toolbarPillBtn,
                  background: isDark ? 'rgba(6, 40, 30, 0.85)' : 'rgba(255, 255, 255, 0.92)',
                  borderColor: isDark ? 'rgba(52, 211, 153, 0.4)' : 'rgba(203, 213, 225, 0.9)',
                  color: isDark ? '#ffffff' : '#0f172a'
                }}
              >
                <span style={{ fontSize: '14px' }}>🌐</span>
                <span>{lang === 'en' ? 'English' : 'தமிழ்'}</span>
                <span style={{ fontSize: '10px', opacity: 0.7 }}>▾</span>
              </button>

              {isLangDropdownOpen && (
                <div
                  style={{
                    ...styles.dropdownMenu,
                    background: isDark ? '#064e3b' : '#ffffff'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage('en')}
                    style={{
                      ...styles.dropdownOptionBtn,
                      background: lang === 'en' ? (isDark ? '#065f46' : '#ecfdf5') : 'transparent',
                      color: lang === 'en' ? '#10b981' : (isDark ? '#f8fafc' : '#1e293b')
                    }}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage('ta')}
                    style={{
                      ...styles.dropdownOptionBtn,
                      background: lang === 'ta' ? (isDark ? '#065f46' : '#ecfdf5') : 'transparent',
                      color: lang === 'ta' ? '#10b981' : (isDark ? '#f8fafc' : '#1e293b')
                    }}
                  >
                    தமிழ்
                  </button>
                </div>
              )}
            </div>

            {/* Light / Dark Mode Toggle Pill */}
            <div
              style={{
                ...styles.themeTogglePill,
                backgroundColor: isDark ? 'rgba(6, 40, 30, 0.88)' : '#ffffff',
                border: isDark ? '1.5px solid rgba(16, 185, 129, 0.4)' : '1.5px solid rgba(226, 232, 240, 0.9)'
              }}
            >
              <button
                type="button"
                id="register-theme-light-btn"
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
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                </svg>
              </button>
              <button
                type="button"
                id="register-theme-dark-btn"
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
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              </button>
            </div>
          </div>
        </header>

        {/* 2. Main Center Stage: Left Panels | Central Glass Registration Card | Right Panels */}
        <main style={styles.mainStageWrap}>
          <div style={styles.stageRow} className="register-stage-row">

            {/* LEFT COLUMN: 2 Translucent Dark Green Cards */}
            <div style={styles.sideCardsCol} className="side-cards-column-left">
              {/* Card 1: AI Crop Recommendations */}
              <div className="side-feature-card">
                <div style={styles.featureIconCircle}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2L12 8" />
                    <path d="M4.93 4.93l4.24 4.24" />
                    <path d="M2 12h6" />
                    <path d="M4.93 19.07l4.24-4.24" />
                    <path d="M12 22v-6" />
                    <path d="M19.07 19.07l-4.24-4.24" />
                    <path d="M22 12h-6" />
                    <path d="M19.07 4.93l-4.24 4.24" />
                    <circle cx="12" cy="12" r="3" fill="#22c55e" />
                  </svg>
                </div>
                <div>
                  <h3 style={styles.featureTitle}>{text.card1Title}</h3>
                  <p style={styles.featureSubtitle}>{text.card1Sub}</p>
                </div>
                <div className="network-connector-left" />
              </div>

              {/* Card 2: Smart Farming Tools */}
              <div className="side-feature-card">
                <div style={styles.featureIconCircle}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="20" x2="18" y2="10" />
                    <line x1="12" y1="20" x2="12" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="14" />
                  </svg>
                </div>
                <div>
                  <h3 style={styles.featureTitle}>{text.card2Title}</h3>
                  <p style={styles.featureSubtitle}>{text.card2Sub}</p>
                </div>
              </div>
            </div>

            {/* CENTER COLUMN: Central Registration Glass Card */}
            <div className="center-register-card">

              {/* Decorative Top Green Wave SVG */}
              <div style={styles.cardTopWaveWrap}>
                <svg
                  viewBox="0 0 500 130"
                  preserveAspectRatio="none"
                  style={{ width: '100%', height: '95px', display: 'block' }}
                >
                  <defs>
                    <linearGradient id="waveGradientLight" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#86efac" stopOpacity="0.75" />
                      <stop offset="45%" stopColor="#4ade80" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#22c55e" stopOpacity="0.95" />
                    </linearGradient>
                    <linearGradient id="waveGradientSubtle" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#dcfce7" stopOpacity="0.9" />
                      <stop offset="100%" stopColor="#bbf7d0" stopOpacity="0.5" />
                    </linearGradient>
                  </defs>
                  {/* Subtle lower wave */}
                  <path
                    d="M0,0 L500,0 L500,55 C420,95 330,35 250,65 C170,95 80,45 0,70 Z"
                    fill="url(#waveGradientSubtle)"
                  />
                  {/* Main top wave */}
                  <path
                    d="M0,0 L500,0 L500,42 C390,82 300,20 250,52 C190,80 100,28 0,48 Z"
                    fill="url(#waveGradientLight)"
                  />
                </svg>
              </div>

              {/* Top Circular Sprout Emblem */}
              <div style={styles.sproutBadgeRow}>
                <div style={styles.sproutBadgeCircle}>
                  <svg width="42" height="42" viewBox="0 0 100 100" fill="none">
                    <circle cx="50" cy="50" r="44" fill="#dcfce7" />
                    {/* Soil Mound */}
                    <ellipse cx="50" cy="74" rx="24" ry="9" fill="#92400e" />
                    <ellipse cx="50" cy="73" rx="20" ry="7" fill="#78350f" />
                    {/* Stem */}
                    <path d="M50 72V42" stroke="#15803d" strokeWidth="4" strokeLinecap="round" />
                    {/* Left Leaf */}
                    <path d="M50 54C42 54 34 46 36 34C46 34 50 44 50 54Z" fill="#16a34a" />
                    {/* Right Leaf */}
                    <path d="M50 48C58 48 66 40 64 28C54 28 50 38 50 48Z" fill="#22c55e" />
                  </svg>
                </div>
              </div>

              {/* Header Title with Leaf Accents */}
              <h2
                style={{
                  ...styles.formHeading,
                  color: isDark ? '#34d399' : '#064e3b'
                }}
              >
                🌱 {text.header} 🍃
              </h2>

              {/* Subtitle */}
              <p
                style={{
                  ...styles.formSubheading,
                  color: isDark ? '#cbd5e1' : '#475569'
                }}
              >
                {text.description}
              </p>

              {/* Status Alerts */}
              {error && (
                <div style={styles.alertError}>
                  <span>⚠️</span>
                  <span>{error}</span>
                </div>
              )}
              {success && (
                <div style={styles.alertSuccess}>
                  <span>✓</span>
                  <span>{success}</span>
                </div>
              )}

              {/* Registration Form with autocomplete guards */}
              <form onSubmit={handleSubmit} style={{ width: '100%' }} autoComplete="off">
                
                {/* 1. Full Name */}
                <div style={{ marginBottom: '10px' }}>
                  <label style={styles.inputLabel} htmlFor="farmer-reg-name">
                    <span style={{ color: isDark ? '#e2e8f0' : '#1e293b' }}>{text.nameLabel}</span>
                  </label>
                  <div className="register-input-wrap">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <input
                      type="text"
                      id="farmer-reg-name"
                      name="farmer_name"
                      required
                      autoComplete="name"
                      placeholder={text.namePlaceholder}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="register-input-box"
                    />
                  </div>
                </div>

                {/* 2. Email Address — Always starts empty, no prefilled data */}
                <div style={{ marginBottom: '10px' }}>
                  <label style={styles.inputLabel} htmlFor="farmer-reg-email">
                    <span style={{ color: isDark ? '#e2e8f0' : '#1e293b' }}>{text.emailLabel}</span>
                  </label>
                  <div className="register-input-wrap">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                    <input
                      type="email"
                      id="farmer-reg-email"
                      name="farmer_email"
                      required
                      autoComplete="email"
                      placeholder={text.emailPlaceholder}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="register-input-box"
                    />
                  </div>
                </div>

                {/* 3. Password — Starts empty with descriptive placeholder */}
                <div style={{ marginBottom: '10px' }}>
                  <label style={styles.inputLabel} htmlFor="farmer-reg-password">
                    <span style={{ color: isDark ? '#e2e8f0' : '#1e293b' }}>{text.passwordLabel}</span>
                  </label>
                  <div className="register-input-wrap">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="farmer-reg-password"
                      name="farmer_password"
                      required
                      autoComplete="new-password"
                      placeholder={text.passwordPlaceholder}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="register-input-box"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={styles.eyeToggleBtn}
                      title={showPassword ? "Hide password" : "Show password"}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        {showPassword ? (
                          <>
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                          </>
                        ) : (
                          <>
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </>
                        )}
                      </svg>
                    </button>
                  </div>
                </div>

                {/* 4. Confirm Password — Starts empty with descriptive placeholder */}
                <div style={{ marginBottom: '15px' }}>
                  <label style={styles.inputLabel} htmlFor="farmer-reg-confirm-password">
                    <span style={{ color: isDark ? '#e2e8f0' : '#1e293b' }}>{text.confirmLabel}</span>
                  </label>
                  <div className="register-input-wrap">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id="farmer-reg-confirm-password"
                      name="farmer_confirm_password"
                      required
                      autoComplete="new-password"
                      placeholder={text.confirmPlaceholder}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="register-input-box"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      style={styles.eyeToggleBtn}
                      title={showConfirmPassword ? "Hide password" : "Show password"}
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        {showConfirmPassword ? (
                          <>
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                          </>
                        ) : (
                          <>
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </>
                        )}
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  id="farmer-reg-submit"
                  disabled={loading}
                  className="register-submit-btn"
                >
                  <span style={{ fontSize: '15px' }}>👤+</span>
                  <span>{loading ? text.registering : text.registerBtn}</span>
                  <span style={{ fontSize: '15px' }}>→</span>
                </button>
              </form>

              {/* Already have an account? Login Here */}
              <div style={styles.loginRedirectWrap}>
                <span style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '12.5px' }}>
                  {text.alreadyHave}
                </span>
                <Link
                  to="/farmer-login"
                  id="farmer-reg-login-link"
                  style={styles.loginHighlightLink}
                >
                  {text.loginLink}
                </Link>
              </div>

              {/* Card Bottom Language Pill Switcher */}
              <div style={styles.bottomLangRow}>
                <div className="card-lang-container">
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage('en')}
                    className={`card-lang-pill ${lang === 'en' ? 'active' : 'inactive'}`}
                  >
                    <span>🌐</span>
                    <span>English</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage('ta')}
                    className={`card-lang-pill ${lang === 'ta' ? 'active' : 'inactive'}`}
                  >
                    <span>🌐</span>
                    <span>தமிழ்</span>
                  </button>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: 2 Translucent Dark Green Cards */}
            <div style={styles.sideCardsCol} className="side-cards-column-right">
              {/* Card 3: Secure Farmer Account */}
              <div className="side-feature-card">
                <div className="network-connector-right" />
                <div style={styles.featureIconCircle}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <polyline points="9 12 11 14 15 10" />
                  </svg>
                </div>
                <div>
                  <h3 style={styles.featureTitle}>{text.card3Title}</h3>
                  <p style={styles.featureSubtitle}>{text.card3Sub}</p>
                </div>
              </div>

              {/* Card 4: Sustainable Agriculture */}
              <div className="side-feature-card">
                <div style={styles.featureIconCircle}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2v8" />
                    <path d="M8 6c0 4 4 4 4 8" />
                    <path d="M16 6c0 4-4 4-4 8" />
                    <path d="M2 18h20" />
                    <path d="M6 18c0 2 2 3 6 3s6-1 6-3" />
                  </svg>
                </div>
                <div>
                  <h3 style={styles.featureTitle}>{text.card4Title}</h3>
                  <p style={styles.featureSubtitle}>{text.card4Sub}</p>
                </div>
              </div>
            </div>

          </div>
        </main>

        {/* 3. Subtle Footer */}
        <footer style={styles.footerWrap}>
          <div style={{ fontSize: '12px', color: '#a7f3d0', textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
            © 2026 Web-Based Agricultural Intelligence System. All Rights Reserved.
          </div>
        </footer>

      </div>
    </div>
  );
};

// ----------------------------------------------------
// Inline Styles
// ----------------------------------------------------
const styles = {
  pageContainer: {
    minHeight: '100vh',
    width: '100%',
    position: 'relative',
    overflowY: 'auto',
    overflowX: 'hidden',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundAttachment: 'fixed',
    transition: 'background-color 0.3s ease'
  },
  pageInner: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    width: '100%',
    position: 'relative',
    zIndex: 10
  },
  topHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 40px',
    position: 'relative',
    zIndex: 50
  },
  brandLogoCircle: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    backgroundColor: '#ffffff',
    border: '2.5px solid #10b981',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.15)',
    flexShrink: 0
  },
  toolbarPillBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 14px',
    borderRadius: '9999px',
    border: '1.5px solid',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
  },
  dropdownMenu: {
    position: 'absolute',
    top: 'calc(100% + 6px)',
    right: 0,
    width: '120px',
    borderRadius: '10px',
    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.25)',
    padding: '4px',
    zIndex: 100
  },
  dropdownOptionBtn: {
    width: '100%',
    padding: '7px 12px',
    textAlign: 'left',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600'
  },
  themeTogglePill: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '3px 4px',
    borderRadius: '9999px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
  },
  themeToggleBtn: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s ease'
  },
  mainStageWrap: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '6px 24px 20px',
    position: 'relative',
    zIndex: 20
  },
  stageRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '36px',
    width: '100%',
    maxWidth: '1180px'
  },
  sideCardsCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  featureIconCircle: {
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    border: '1.5px solid #22c55e',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    boxShadow: '0 0 12px rgba(34, 197, 94, 0.35)'
  },
  featureTitle: {
    fontSize: '14px',
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: '2px',
    lineHeight: '1.25'
  },
  featureSubtitle: {
    fontSize: '11.5px',
    color: 'rgba(220, 252, 231, 0.88)',
    lineHeight: '1.35',
    margin: 0
  },
  cardTopWaveWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '80px',
    pointerEvents: 'none',
    zIndex: 1
  },
  sproutBadgeRow: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: '8px',
    position: 'relative',
    zIndex: 10
  },
  sproutBadgeCircle: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    backgroundColor: '#ffffff',
    border: '2.5px solid #10b981',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 18px rgba(16, 185, 129, 0.3)'
  },
  formHeading: {
    fontSize: '22px',
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: '4px',
    position: 'relative',
    zIndex: 10,
    letterSpacing: '-0.3px',
    whiteSpace: 'nowrap'
  },
  formSubheading: {
    fontSize: '12px',
    textAlign: 'center',
    lineHeight: '1.4',
    marginBottom: '15px',
    maxWidth: '360px',
    margin: '0 auto 15px auto',
    position: 'relative',
    zIndex: 10
  },
  alertError: {
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    padding: '7px 12px',
    fontSize: '12px',
    fontWeight: '600',
    marginBottom: '10px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    position: 'relative',
    zIndex: 10
  },
  alertSuccess: {
    backgroundColor: '#f0fdf4',
    color: '#15803d',
    border: '1px solid #bbf7d0',
    borderRadius: '8px',
    padding: '7px 12px',
    fontSize: '12px',
    fontWeight: '600',
    marginBottom: '10px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    position: 'relative',
    zIndex: 10
  },
  inputLabel: {
    display: 'block',
    fontSize: '12px',
    fontWeight: '700',
    marginBottom: '3px'
  },
  eyeToggleBtn: {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  loginRedirectWrap: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    marginTop: '10px',
    marginBottom: '10px'
  },
  loginHighlightLink: {
    color: '#047857',
    fontWeight: '800',
    fontSize: '12.5px',
    textDecoration: 'none'
  },
  bottomLangRow: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: '10px',
    borderTop: '1px solid rgba(226, 232, 240, 0.7)'
  },
  footerWrap: {
    textAlign: 'center',
    padding: '10px',
    marginTop: 'auto',
    position: 'relative',
    zIndex: 20
  }
};

export default FarmerRegister;
