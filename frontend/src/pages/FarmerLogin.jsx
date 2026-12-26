import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { API_BASE_URL } from '../config/apiConfig';

const FarmerLogin = () => {
  const navigate = useNavigate();

  // ----------------------------------------------------
  // Persistent Theme & Background State
  // ----------------------------------------------------
  const [appearanceMode, setAppearanceMode] = useState(() => {
    return localStorage.getItem('farmer_appearance_mode') || 'light';
  });

  const [bgStyle, setBgStyle] = useState(() => {
    return localStorage.getItem('farmer_bg_style') || 'farm';
  });

  // Track system OS color scheme preference
  const [systemPrefersDark, setSystemPrefersDark] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => setSystemPrefersDark(e.matches);
    try {
      mediaQuery.addEventListener('change', handleChange);
    } catch {
      mediaQuery.addListener(handleChange);
    }
    return () => {
      try {
        mediaQuery.removeEventListener('change', handleChange);
      } catch {
        mediaQuery.removeListener(handleChange);
      }
    };
  }, []);

  const effectiveTheme = appearanceMode === 'auto'
    ? (systemPrefersDark ? 'dark' : 'light')
    : appearanceMode;

  const isDark = effectiveTheme === 'dark';

  const handleSelectAppearance = (mode) => {
    setAppearanceMode(mode);
    localStorage.setItem('farmer_appearance_mode', mode);
    const resolvedTheme = mode === 'auto' ? (systemPrefersDark ? 'dark' : 'light') : mode;
    localStorage.setItem('theme', resolvedTheme);
  };

  const handleSelectBgStyle = (style) => {
    setBgStyle(style);
    localStorage.setItem('farmer_bg_style', style);
  };

  // Helper flags for adaptive text contrast across custom backgrounds
  const isDarkBg = bgStyle === 'black' || (isDark && bgStyle !== 'white');

  // ----------------------------------------------------
  // Popover & Dropdown Controls
  // ----------------------------------------------------
  const [isBgDropdownOpen, setIsBgDropdownOpen] = useState(false);
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const bgDropdownRef = useRef(null);
  const langDropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (bgDropdownRef.current && !bgDropdownRef.current.contains(e.target)) {
        setIsBgDropdownOpen(false);
      }
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target)) {
        setIsLangDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [activeModal, setActiveModal] = useState(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsBgDropdownOpen(false);
        setIsLangDropdownOpen(false);
        setShowForgotModal(false);
        setActiveModal(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // ----------------------------------------------------
  // Persistent Language State
  // ----------------------------------------------------
  const [lang, setLang] = useState(() => {
    return localStorage.getItem('language') || 'en';
  });

  const handleSelectLanguage = (newLang) => {
    setLang(newLang);
    localStorage.setItem('language', newLang);
    setIsLangDropdownOpen(false);
  };

  // ----------------------------------------------------
  // Authentication & Form State
  // ----------------------------------------------------
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // ----------------------------------------------------
  // Localization Dictionary (English & Tamil)
  // ----------------------------------------------------
  const t = {
    en: {
      brandTitle: "WEB-BASED AGRICULTURAL INTELLIGENCE SYSTEM",
      brandSubtitle: "",
      brandFullTitle: "WEB-BASED AGRICULTURAL INTELLIGENCE SYSTEM",
      tagline: "Smart Farming | Better Tomorrow",
      navHome: "Home",
      navAbout: "About",
      navFeatures: "Features",
      navSchemes: "Schemes",
      navSupport: "Support",
      bgThemeTitle: "Background Theme",
      appearanceMode: "Appearance Mode",
      modeLight: "Light (Default)",
      modeLightTitle: "Light",
      modeLightSub: "(Default)",
      modeDark: "Dark",
      modeDarkTitle: "Dark",
      modeDarkSub: "",
      modeAuto: "Auto (System)",
      modeAutoTitle: "Auto",
      modeAutoSub: "(System)",
      bgStyles: "Background Styles",
      bgFarm: "Farm Field",
      bgMountains: "Mountains",
      bgGreen: "Green Landscape",
      bgSunset: "Sunset",
      bgMinimal: "Minimal",
      bgGradient: "Gradient",
      bgWhite: "White",
      bgBlack: "Black",
      heroTitle1: "Grow Smarter.",
      heroTitle2: "Live Better.",
      heroSub: "AI-powered agriculture for a more sustainable and productive tomorrow.",
      farmerLogin: "Farmer Login",
      loginSub: "Access your profile, get personalized recommendations and manage your farm.",
      emailLabel: "Email Address",
      passwordLabel: "Password",
      rememberMe: "Remember me",
      forgotPassword: "Forgot Password?",
      loginBtn: "Login",
      loggingIn: "Logging in...",
      or: "OR",
      newPlatform: "New to our platform?",
      createAccount: "Create New Account",
      strip1Title: "Smart Farming",
      strip1Sub: "Technology for Better Yields",
      strip2Title: "Sustainable Agriculture",
      strip2Sub: "For a Greener Tomorrow",
      strip3Title: "Empowered Farmers",
      strip3Sub: "Through Innovation",
      strip4Title: "Strong Rural Economy",
      strip4Sub: "A Prosperous India",
      copyright: "© 2026 Web-Based Agricultural Intelligence System. All Rights Reserved.",
      privacyPolicy: "Privacy Policy",
      termsOfService: "Terms of Service",
      helpSupport: "Help & Support",
      errInvalid: "Invalid email or password. Please try again.",
      errServer: "Unable to reach server. Please check your connection.",
      forgotTitle: "Reset Password",
      forgotDesc: "Enter your registered farmer email and we'll send you recovery instructions.",
      sendReset: "Send Recovery Link",
      forgotSuccess: "Instructions sent! Please check your inbox.",
      bgBtn: "Background",
      privacyDesc: "Your agricultural telemetry and farm records are encrypted and protected under national data standards.",
      termsDesc: "By utilizing this system, you agree to follow authorized farming advisory guidelines and verified crop practices.",
      supportDesc: "For 24/7 Krishi Support, call toll-free at 1800-180-1551 or email support@agri-intel.gov.in.",
      aboutTitle: "About Agricultural Intelligence System",
      aboutDesc: "The Web-Based Agricultural Intelligence System is a unified smart farming platform developed for Indian agriculture. It delivers AI crop disease diagnosis, soil-based crop recommendation, government schemes access, and live commodity market price insights.",
      featuresTitle: "Core Platform Features",
      featuresDesc: "1. AI Plant Disease Detection with instant diagnosis & cure advisories.\n2. Soil-Specific Crop Matching and seasonal climate insights.\n3. Personalized Fertilizer & Nutrient Planning.\n4. Verified Central & State Krishi Schemes.\n5. Live Agmarknet Commodity Market Trends.",
      close: "Close"
    },
    ta: {
      brandTitle: "இணைய அடிப்படையிலான வேளாண் நுண்ணறிவு அமைப்பு",
      brandSubtitle: "",
      brandFullTitle: "இணைய அடிப்படையிலான வேளாண் நுண்ணறிவு அமைப்பு",
      tagline: "ஸ்மார்ட் விவசாயம் | சிறந்த நாளை",
      navHome: "முகப்பு",
      navAbout: "பற்றி",
      navFeatures: "அம்சங்கள்",
      navSchemes: "திட்டங்கள்",
      navSupport: "ஆதரவு",
      bgThemeTitle: "பின்னணி தீம்",
      appearanceMode: "தோற்ற முறை",
      modeLight: "வெளிச்சம் (இயல்பு)",
      modeLightTitle: "வெளிச்சம்",
      modeLightSub: "(இயல்பு)",
      modeDark: "இருள்",
      modeDarkTitle: "இருள்",
      modeDarkSub: "",
      modeAuto: "தானியங்கி (கணினி)",
      modeAutoTitle: "தானியங்கி",
      modeAutoSub: "(கணினி)",
      bgStyles: "பின்னணி பாணிகள்",
      bgFarm: "பண்ணை நிலம்",
      bgMountains: "மலைகள்",
      bgGreen: "பசுமை நிலப்பரப்பு",
      bgSunset: "சூரிய அஸ்தமனம்",
      bgMinimal: "குறைந்தபட்சம்",
      bgGradient: "வண்ண சாய்வு",
      bgWhite: "வெள்ளை",
      bgBlack: "கருப்பு",
      heroTitle1: "அறிவோடு பயிரிடுங்கள்.",
      heroTitle2: "வளமோடு வாழுங்கள்.",
      heroSub: "நிலையான மற்றும் அதிக மகசூலுக்கான ஏஐ தொழில்நுட்ப வேளாண்மை.",
      farmerLogin: "விவசாயி உள்நுழைவு",
      loginSub: "உங்கள் சுயவிவரத்தை அணுகவும், தனிப்பயனாக்கப்பட்ட பரிந்துரைகளைப் பெற்று நிர்வகிக்கவும்.",
      emailLabel: "மின்னஞ்சல் முகவரி",
      passwordLabel: "கடவுச்சொல்",
      rememberMe: "நினைவில் கொள்க",
      forgotPassword: "கடவுச்சொல் மறந்துவிட்டதா?",
      loginBtn: "உள்நுழைக",
      loggingIn: "உள்நுழைகிறது...",
      or: "அல்லது",
      newPlatform: "புதிய பயனரா?",
      createAccount: "புதிய கணக்கை உருவாக்கவும்",
      strip1Title: "ஸ்மார்ட் விவசாயம்",
      strip1Sub: "சிறந்த மகசூலுக்கான தொழில்நுட்பம்",
      strip2Title: "நிலையான வேளாண்மை",
      strip2Sub: "பசுமையான நாளைக்காக",
      strip3Title: "அதிகாரமளிக்கப்பட்ட விவசாயிகள்",
      strip3Sub: "புதுமை மூலம் முன்னேற்றம்",
      strip4Title: "வலுவான கிராமப்புற பொருளாதாரம்",
      strip4Sub: "ஒரு வளமான இந்தியா",
      copyright: "© 2026 வேளாண் நுண்ணறிவு அமைப்பு. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.",
      privacyPolicy: "தனியுரிமைக் கொள்கை",
      termsOfService: "சேவை விதிமுறைகள்",
      helpSupport: "உதவி & ஆதரவு",
      errInvalid: "தவறான மின்னஞ்சல் அல்லது கடவுச்சொல்.",
      errServer: "சர்வரை இணைக்க முடியவில்லை.",
      forgotTitle: "கடவுச்சொல்லை மீட்டமைக்கவும்",
      forgotDesc: "உங்கள் பதிவு செய்த மின்னஞ்சலை உள்ளிடவும்.",
      sendReset: "மீட்டமைப்பு இணைப்பை அனுப்புக",
      forgotSuccess: "மீட்டமைப்பு விவரங்கள் மின்னஞ்சலுக்கு அனுப்பப்பட்டன.",
      bgBtn: "பின்னணி",
      privacyDesc: "உங்கள் விவசாயத் தரவுகள் மற்றும் பண்ணைப் பதிவுகள் தேசியத் தரநிலைகளின் கீழ் குறியாக்கம் செய்யப்பட்டு முழுமையாகப் பாதுகாக்கப்படுகின்றன.",
      termsDesc: "இந்த அமைப்பைப் பயன்படுத்துவதன் மூலம், அங்கீகரிக்கப்பட்ட விவசாய வழிகாட்டுதல்கள் மற்றும் சரிபார்க்கப்பட்ட பயிர் நடைமுறைகளைப் பின்பற்ற ஒப்புக்கொள்கிறீர்கள்.",
      supportDesc: "24/7 கிருஷி ஆதரவுக்கு, கட்டணமில்லா தொலைபேசி எண் 1800-180-1551 ஐ அழைக்கவும் அல்லது support@agri-intel.gov.in க்கு மின்னஞ்சல் அனுப்பவும்.",
      aboutTitle: "வேளாண் நுண்ணறிவு அமைப்பு பற்றி",
      aboutDesc: "இணைய அடிப்படையிலான வேளாண் நுண்ணறிவு அமைப்பு என்பது இந்திய விவசாயிகளுக்கான அதிநவீன ஸ்மார்ட் விவசாய தளமாகும். இது AI பயிர் நோய் கண்டறிதல், மண் அடிப்படையிலான பயிர் பரிந்துரைகள், அரசு திட்டங்கள் மற்றும் நேரடி சந்தை விலை நுண்ணறிவை வழங்குகிறது.",
      featuresTitle: "தளத்தின் முக்கிய அம்சங்கள்",
      featuresDesc: "1. AI பயிர் நோய் கண்டறிதல் மற்றும் தீர்வுகள்.\n2. மண் வகைக்கேற்ற பயிர் பரிந்துரை.\n3. தனிப்பயனாக்கப்பட்ட உர மேலாண்மை திட்டம்.\n4. மத்திய & மாநில அரசு விவசாய திட்டங்கள்.\n5. நேரடி அக்மார்க்நெட் சந்தை விலை நிலவரம்.",
      close: "மூடுக"
    }
  };

  const text = t[lang] || t.en;

  // ----------------------------------------------------
  // Authentication Submit Logic
  // ----------------------------------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password })
      });

      const data = await response.json();

      if (response.ok && data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('role', data.role || 'Farmer');
        if (data.name) localStorage.setItem('name', data.name);
        navigate('/');
      } else {
        setError(data.message || text.errInvalid);
      }
    } catch {
      setError(text.errServer);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    if (!forgotEmail) return;
    setForgotSent(true);
    setTimeout(() => {
      setShowForgotModal(false);
      setForgotSent(false);
      setForgotEmail('');
    }, 2500);
  };

  // ----------------------------------------------------
  // Dynamic Background Styles
  // ----------------------------------------------------
  const getPageBackgroundStyle = () => {
    if (bgStyle === 'white') {
      return { backgroundColor: '#ffffff', backgroundImage: 'none' };
    }
    if (bgStyle === 'black') {
      return { backgroundColor: '#090d16', backgroundImage: 'none' };
    }
    if (bgStyle === 'minimal') {
      return {
        backgroundColor: isDark ? '#0b1120' : '#f8fafc',
        backgroundImage: isDark
          ? 'radial-gradient(circle at 50% 0%, rgba(30, 41, 59, 0.7) 0%, rgba(11, 17, 32, 1) 100%)'
          : 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 60%, #cbd5e1 100%)'
      };
    }
    if (bgStyle === 'gradient') {
      return {
        backgroundColor: isDark ? '#064e3b' : '#38bdf8',
        backgroundImage: isDark
          ? 'linear-gradient(135deg, #022c22 0%, #064e3b 35%, #0f172a 70%, #020617 100%)'
          : 'linear-gradient(135deg, #60a5fa 0%, #818cf8 35%, #c084fc 70%, #f472b6 100%)'
      };
    }

    let imgPath = '/farmer_bg_farm.jpg';
    if (bgStyle === 'mountains') imgPath = '/farmer_bg_mountains.jpg';
    else if (bgStyle === 'green') imgPath = '/farmer_bg_green.jpg';
    else if (bgStyle === 'sunset') imgPath = '/farmer_bg_sunset.jpg';
    else if (bgStyle === 'farm' && isDark) imgPath = '/farmer_bg_night.jpg';

    const overlay = isDark
      ? 'linear-gradient(180deg, rgba(6, 26, 18, 0.72) 0%, rgba(3, 20, 14, 0.82) 50%, rgba(2, 14, 10, 0.92) 100%)'
      : 'linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(240, 253, 244, 0.05) 40%, rgba(6, 78, 59, 0.28) 100%)';

    return {
      backgroundColor: isDark ? '#061a12' : '#0c2e1f',
      backgroundImage: `${overlay}, url("${imgPath}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed'
    };
  };

  const bgOptions = [
    { id: 'farm', name: text.bgFarm, thumb: '/farmer_bg_farm.jpg' },
    { id: 'mountains', name: text.bgMountains, thumb: '/farmer_bg_mountains.jpg' },
    { id: 'green', name: text.bgGreen, thumb: '/farmer_bg_green.jpg' },
    { id: 'sunset', name: text.bgSunset, thumb: '/farmer_bg_sunset.jpg' },
    { id: 'minimal', name: text.bgMinimal, isSwatch: true, bg: 'linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 50%, #cbd5e1 100%)' },
    { id: 'gradient', name: text.bgGradient, isSwatch: true, bg: 'linear-gradient(135deg, #60a5fa 0%, #818cf8 40%, #c084fc 100%)' },
    { id: 'white', name: text.bgWhite, isSwatch: true, bg: '#ffffff', border: '#cbd5e1' },
    { id: 'black', name: text.bgBlack, isSwatch: true, bg: '#090d16', border: '#334155' }
  ];

  return (
    <div
      className={`farmer-login-page ${isDark ? 'farmer-theme-dark' : 'farmer-theme-light'}`}
      style={{
        ...styles.pageContainer,
        ...getPageBackgroundStyle()
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');

        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        .farmer-login-page {
          font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
          min-height: 100vh;
          width: 100%;
          overflow-y: auto;
          overflow-x: hidden;
        }

        .farmer-card-glass {
          background: ${isDark ? 'rgba(6, 32, 23, 0.94)' : 'rgba(255, 255, 255, 0.96)'};
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: ${isDark ? '1.5px solid rgba(52, 211, 153, 0.28)' : '1px solid rgba(226, 232, 240, 0.9)'};
          box-shadow: ${isDark
            ? '0 25px 60px -12px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(16, 185, 129, 0.2)'
            : '0 20px 60px -10px rgba(6, 78, 59, 0.18), 0 0 0 1px rgba(16, 185, 129, 0.12)'};
        }

        .farmer-input-field {
          background: ${isDark ? 'rgba(15, 23, 42, 0.7)' : '#ffffff'};
          color: ${isDark ? '#f8fafc' : '#0f172a'};
          border: 1.5px solid ${isDark ? 'rgba(51, 65, 85, 0.8)' : '#e2e8f0'};
          transition: all 0.2s ease;
        }
        .farmer-input-field:focus {
          border-color: #10b981;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
          outline: none;
        }

        .farmer-login-btn {
          background: linear-gradient(135deg, #10b981 0%, #047857 100%);
          color: #ffffff;
          transition: all 0.2s ease;
        }
        .farmer-login-btn:hover {
          background: linear-gradient(135deg, #059669 0%, #065f46 100%);
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(16, 185, 129, 0.4);
        }

        .create-acc-btn {
          border: 1.5px solid #10b981;
          background: transparent;
          color: ${isDark ? '#34d399' : '#047857'};
          transition: all 0.2s ease;
        }
        .create-acc-btn:hover {
          background: ${isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5'};
          border-color: #059669;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.2);
        }
        .create-acc-btn:active {
          transform: translateY(0);
        }

        .card-lang-pill-btn {
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .card-lang-pill-btn:hover:not(.active-lang) {
          background: ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)'} !important;
          color: ${isDark ? '#f8fafc' : '#0f172a'} !important;
        }

        .strip-card-hover {
          transition: all 0.24s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .strip-card-hover:hover {
          transform: translateY(-3px);
          background: ${isDark ? 'rgba(6, 78, 59, 0.85)' : 'rgba(255, 255, 255, 0.98)'} !important;
          border-color: #10b981 !important;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
        }

        .footer-link-item {
          cursor: pointer;
          transition: color 0.18s ease;
        }
        .footer-link-item:hover {
          color: #86efac !important;
          text-decoration: underline;
        }

        /* Scoped Branding Typography & Responsive Alignment */
        .farmer-brand-link {
          text-decoration: none;
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
          transition: opacity 0.2s ease;
        }
        .farmer-brand-link:hover {
          opacity: 0.92;
        }
        .farmer-brand-title {
          font-size: 15.5px;
          font-weight: 800;
          letter-spacing: 0.35px;
          text-transform: uppercase;
          line-height: 1.2;
          white-space: nowrap;
        }
        .farmer-brand-subtitle {
          font-size: 12px;
          font-weight: 600;
          margin-top: 3px;
          line-height: 1.25;
          letter-spacing: 0.1px;
        }

        @media (max-width: 1200px) {
          .farmer-brand-title {
            font-size: 14.5px;
          }
        }

        @media (max-width: 1080px) {
          .farmer-brand-title {
            font-size: 14px;
            white-space: nowrap;
          }
          .farmer-main-grid {
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            gap: 28px !important;
          }
          .farmer-hero-spacer {
            display: none !important;
          }
          .farmer-hero-left {
            text-align: center !important;
            max-width: 520px !important;
            justify-self: center !important;
          }
          .farmer-card-glass {
            margin: 0 auto !important;
          }
          .nav-links-center {
            display: none !important;
          }
          .farmer-benefit-strip {
            grid-template-columns: repeat(2, 1fr) !important;
            padding: 16px 14px !important;
          }
          .strip-card-item {
            border-right: none !important;
            border-bottom: 1px solid rgba(226, 232, 240, 0.6) !important;
            padding: 12px 14px !important;
          }
          .strip-card-item:nth-child(odd) {
            border-right: 1px solid rgba(226, 232, 240, 0.6) !important;
          }
          .strip-card-item:nth-child(3),
          .strip-card-item:nth-child(4) {
            border-bottom: none !important;
          }
        }

        @media (max-width: 640px) {
          .farmer-header-wrap {
            padding: 12px 16px !important;
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 12px !important;
          }
          .farmer-brand-link {
            width: 100% !important;
            max-width: 100% !important;
            gap: 12px !important;
            min-width: 0 !important;
          }
          .farmer-brand-title {
            font-size: 13.5px !important;
            white-space: normal !important;
            line-height: 1.25 !important;
            letter-spacing: 0.15px !important;
            overflow-wrap: break-word !important;
          }
          .farmer-brand-subtitle {
            font-size: 11.5px !important;
            margin-top: 3px !important;
            line-height: 1.2 !important;
          }
          .farmer-brand-logo-circle {
            width: 46px !important;
            height: 46px !important;
            flex-shrink: 0 !important;
          }
          .farmer-brand-logo-circle svg {
            width: 30px !important;
            height: 30px !important;
          }
          .farmer-card-glass {
            padding: 24px 20px !important;
          }
          .benefit-section-wrap {
            padding: 0 16px !important;
            margin: 16px auto 0 !important;
          }
          .farmer-benefit-strip {
            grid-template-columns: 1fr !important;
            border-radius: 20px 20px 0 0 !important;
            padding: 10px 10px !important;
          }
          .strip-card-item {
            border-right: none !important;
            border-bottom: 1px solid rgba(226, 232, 240, 0.5) !important;
            padding: 12px 14px !important;
          }
          .strip-card-item:last-child {
            border-bottom: none !important;
          }
          .farmer-footer-bar {
            padding: 16px 20px 24px !important;
            flex-direction: column !important;
            gap: 12px !important;
            text-align: center !important;
          }
          .footer-links-wrap {
            flex-wrap: wrap !important;
            justify-content: center !important;
            gap: 10px !important;
          }
        }
      `}</style>

      {/* Outer Inner Container in Natural Document Flow */}
      <div style={styles.pageInner}>

        {/* ==================================================== */}
        {/* 1. TOP HEADER & NAVIGATION                           */}
        {/* ==================================================== */}
        <header style={styles.topHeaderWrap} className="farmer-header-wrap">
          {/* Brand Left */}
          <Link to="/login" className="farmer-brand-link" style={styles.brandLink}>
            <div style={styles.brandLogoCircle} className="farmer-brand-logo-circle">
              <svg width="34" height="34" viewBox="0 0 100 100" fill="none" style={styles.brandLogoSvg}>
                <circle cx="50" cy="50" r="48" fill="#047857" />
                <path d="M50 74C50 50 58 32 76 26C72 50 62 68 50 74Z" fill="#ffffff" />
                <path d="M50 74C48 54 38 40 22 36C22 56 34 70 50 74Z" fill="#bbf7d0" />
                <path d="M50 74C50 44 50 22 52 16C46 26 44 48 50 74Z" fill="#ffffff" />
                <path d="M50 76V50" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </div>
            <div className="farmer-brand-text-block" style={styles.brandTextBlock}>
              <div
                className="farmer-brand-title"
                style={{
                  ...styles.brandTitleText,
                  color: isDarkBg ? '#f8fafc' : '#042f24',
                  textShadow: isDarkBg ? '0 2px 6px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.9)'
                }}
              >
                {text.brandFullTitle || text.brandTitle}
              </div>
              <div
                className="farmer-brand-subtitle"
                style={{
                  ...styles.brandSubtitleText,
                  color: isDarkBg ? '#34d399' : '#15803d',
                  textShadow: isDarkBg ? '0 1px 3px rgba(0,0,0,0.85)' : '0 1px 2px rgba(255,255,255,0.9)'
                }}
              >
                {text.tagline}
              </div>
            </div>
          </Link>

          {/* Center Navigation Links */}
          <nav
            className="nav-links-center"
            style={{
              ...styles.navLinks,
              background: isDark ? 'rgba(6, 40, 30, 0.85)' : 'rgba(255, 255, 255, 0.88)',
              borderColor: isDark ? 'rgba(52, 211, 153, 0.35)' : 'rgba(255, 255, 255, 0.6)'
            }}
          >
            {[
              {
                id: 'home',
                label: text.navHome,
                icon: (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                ),
                path: '/login'
              },
              {
                id: 'about',
                label: text.navAbout,
                icon: (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 20A7 7 0 0 1 4 13a8 8 0 0 1 8-8 7 7 0 0 1 7 7 8 8 0 0 1-8 8z" />
                    <path d="M12 5v15" />
                  </svg>
                ),
                action: () => setActiveModal('about')
              },
              {
                id: 'features',
                label: text.navFeatures,
                icon: (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="20" x2="18" y2="10" />
                    <line x1="12" y1="20" x2="12" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="14" />
                  </svg>
                ),
                action: () => {
                  const el = document.querySelector('.farmer-benefit-strip');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                  else setActiveModal('features');
                }
              },
              {
                id: 'schemes',
                label: text.navSchemes,
                icon: (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  </svg>
                ),
                path: '/schemes'
              },
              {
                id: 'support',
                label: text.navSupport,
                icon: (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                    <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                  </svg>
                ),
                action: () => setActiveModal('support')
              }
            ].map((item) => (
              item.path ? (
                <Link
                  key={item.id}
                  to={item.path}
                  id={`nav-link-${item.id}`}
                  style={{
                    ...styles.navLinkItem,
                    ...(item.id === 'home'
                      ? {
                          backgroundColor: '#047857',
                          color: '#ffffff',
                          padding: '6px 16px',
                          borderRadius: '9999px',
                          boxShadow: '0 2px 6px rgba(4, 120, 87, 0.35)'
                        }
                      : {
                          color: isDark ? '#cbd5e1' : '#1e293b',
                          padding: '6px 12px'
                        })
                  }}
                  onMouseEnter={(e) => {
                    if (item.id !== 'home') e.currentTarget.style.color = '#10b981';
                  }}
                  onMouseLeave={(e) => {
                    if (item.id !== 'home') e.currentTarget.style.color = isDark ? '#cbd5e1' : '#1e293b';
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center' }}>{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ) : (
                <button
                  key={item.id}
                  type="button"
                  id={`nav-btn-${item.id}`}
                  onClick={item.action}
                  style={{
                    ...styles.navLinkItem,
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: isDark ? '#cbd5e1' : '#1e293b',
                    padding: '6px 12px'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = '#10b981'}
                  onMouseLeave={(e) => e.currentTarget.style.color = isDark ? '#cbd5e1' : '#1e293b'}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center' }}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              )
            ))}
          </nav>

          {/* Right Toolbar: Language + Theme Sun/Moon + Background Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Language Dropdown */}
            <div ref={langDropdownRef} style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
                style={{
                  ...styles.toolbarPillBtn,
                  background: isDark ? 'rgba(6, 40, 30, 0.85)' : 'rgba(255, 255, 255, 0.92)',
                  borderColor: isDark ? 'rgba(52, 211, 153, 0.35)' : 'rgba(203, 213, 225, 0.9)',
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

            {/* Sun / Moon Appearance Toggle Pill */}
            <div
              style={{
                ...styles.themeTogglePill,
                backgroundColor: isDark ? 'rgba(6, 40, 30, 0.88)' : '#ffffff',
                border: isDark ? '1.5px solid rgba(16, 185, 129, 0.4)' : '1.5px solid rgba(226, 232, 240, 0.9)'
              }}
            >
              <button
                type="button"
                id="farmer-theme-light-btn"
                aria-label="Switch to Light Mode"
                title="Switch to Light Mode"
                onClick={() => handleSelectAppearance('light')}
                style={{
                  ...styles.themeToggleBtn,
                  backgroundColor: !isDark ? '#10b981' : 'transparent',
                  color: !isDark ? '#ffffff' : (isDark ? '#94a3b8' : '#64748b'),
                  boxShadow: !isDark ? '0 2px 6px rgba(16, 185, 129, 0.45)' : 'none'
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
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
                id="farmer-theme-dark-btn"
                aria-label="Switch to Dark Mode"
                title="Switch to Dark Mode"
                onClick={() => handleSelectAppearance('dark')}
                style={{
                  ...styles.themeToggleBtn,
                  backgroundColor: isDark ? '#059669' : 'transparent',
                  color: isDark ? '#ffffff' : '#64748b',
                  boxShadow: isDark ? '0 2px 6px rgba(5, 150, 105, 0.45)' : 'none'
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              </button>
            </div>

            {/* Background Selector Popover Button */}
            <div ref={bgDropdownRef} style={{ position: 'relative' }}>
              <button
                type="button"
                id="farmer-bg-btn"
                aria-expanded={isBgDropdownOpen}
                aria-controls="farmer-bg-theme-panel"
                onClick={() => setIsBgDropdownOpen(!isBgDropdownOpen)}
                style={{
                  ...styles.toolbarPillBtn,
                  background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                  borderColor: 'rgba(255, 255, 255, 0.3)',
                  color: '#ffffff',
                  boxShadow: '0 2px 8px rgba(37, 99, 235, 0.35)',
                  gap: '6px'
                }}
                title="Change Background Theme"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
                <span>{text.bgBtn || "Background"}</span>
                <span style={{ fontSize: '10px' }}>{isBgDropdownOpen ? '⌃' : '▾'}</span>
              </button>

              {/* Floating Background Theme Panel */}
              {isBgDropdownOpen && (
                <div
                  id="farmer-bg-theme-panel"
                  style={{
                    ...styles.bgPopoverPanel,
                    background: isDark ? '#0b241b' : '#ffffff',
                    border: isDark ? '1px solid rgba(52, 211, 153, 0.35)' : '1px solid #e2e8f0',
                    boxShadow: '0 20px 45px -5px rgba(0, 0, 0, 0.28), 0 0 0 1px rgba(0, 0, 0, 0.06)'
                  }}
                >
                  {/* Panel Header */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <h3 style={{ fontSize: '14.5px', fontWeight: '800', color: isDark ? '#f8fafc' : '#0f172a', margin: 0 }}>
                      {text.bgThemeTitle}
                    </h3>
                    <button
                      type="button"
                      id="close-bg-theme-panel"
                      aria-label="Close Background Theme Panel"
                      onClick={() => setIsBgDropdownOpen(false)}
                      style={styles.popoverCloseBtn}
                    >
                      ✕
                    </button>
                  </div>

                  {/* 1. Appearance Mode Section */}
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ ...styles.popoverSubhead, color: isDark ? '#34d399' : '#1e293b' }}>
                      {text.appearanceMode}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                      {[
                        {
                          id: 'light',
                          title: text.modeLightTitle || 'Light',
                          sub: text.modeLightSub || '(Default)',
                          icon: (
                            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round">
                              <circle cx="12" cy="12" r="5" />
                              <line x1="12" y1="1" x2="12" y2="3" />
                              <line x1="12" y1="21" x2="12" y2="23" />
                              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                              <line x1="1" y1="12" x2="3" y2="12" />
                              <line x1="21" y1="12" x2="23" y2="12" />
                            </svg>
                          )
                        },
                        {
                          id: 'dark',
                          title: text.modeDarkTitle || 'Dark',
                          sub: null,
                          icon: (
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round">
                              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                            </svg>
                          )
                        },
                        {
                          id: 'auto',
                          title: text.modeAutoTitle || 'Auto',
                          sub: text.modeAutoSub || '(System)',
                          icon: (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                              <line x1="8" y1="21" x2="16" y2="21" />
                              <line x1="12" y1="17" x2="12" y2="21" />
                            </svg>
                          )
                        }
                      ].map((m) => {
                        const isSelected = appearanceMode === m.id;
                        let cardBg = isDark ? '#0b291d' : '#f8fafc';
                        let cardBorder = isDark ? '1px solid #1e3a2f' : '1px solid #e2e8f0';
                        let cardColor = isDark ? '#cbd5e1' : '#334155';

                        if (m.id === 'dark') {
                          cardBg = '#1e293b';
                          cardColor = '#f8fafc';
                          cardBorder = isSelected ? '1.5px solid #10b981' : '1px solid #334155';
                        } else if (isSelected) {
                          cardBg = isDark ? 'rgba(16, 185, 129, 0.2)' : '#ecfdf5';
                          cardBorder = '1.5px solid #10b981';
                          cardColor = '#065f46';
                        }

                        return (
                          <div
                            key={m.id}
                            id={`theme-mode-${m.id}`}
                            onClick={() => handleSelectAppearance(m.id)}
                            style={{
                              ...styles.modeChoiceCard,
                              position: 'relative',
                              backgroundColor: cardBg,
                              border: cardBorder,
                              color: cardColor,
                              transition: 'all 0.18s ease'
                            }}
                          >
                            {isSelected && (
                              <div
                                style={{
                                  position: 'absolute',
                                  top: '3px',
                                  right: '3px',
                                  width: '15px',
                                  height: '15px',
                                  borderRadius: '50%',
                                  backgroundColor: '#10b981',
                                  color: '#ffffff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '9px',
                                  fontWeight: '900',
                                  boxShadow: '0 1px 4px rgba(16, 185, 129, 0.45)',
                                  zIndex: 3
                                }}
                              >
                                ✓
                              </div>
                            )}
                            <span style={{ display: 'inline-flex', alignItems: 'center' }}>{m.icon}</span>
                            <span style={{ fontSize: '11px', fontWeight: '700', marginTop: '2px', lineHeight: '1.2' }}>
                              {m.title}
                            </span>
                            {m.sub && (
                              <span style={{ fontSize: '9px', opacity: 0.85, fontWeight: '600', lineHeight: '1.1' }}>
                                {m.sub}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Background Styles Section */}
                  <div>
                    <div style={{ ...styles.popoverSubhead, color: isDark ? '#34d399' : '#1e293b' }}>
                      {text.bgStyles}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                      {bgOptions.map((opt) => {
                        const isSelected = bgStyle === opt.id;
                        return (
                          <div
                            key={opt.id}
                            id={`bg-option-${opt.id}`}
                            onClick={() => handleSelectBgStyle(opt.id)}
                            style={{
                              cursor: 'pointer',
                              textAlign: 'center',
                              borderRadius: '8px',
                              padding: '3px',
                              position: 'relative',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div
                              style={{
                                position: 'relative',
                                height: '40px',
                                borderRadius: '7px',
                                overflow: 'hidden',
                                border: isSelected
                                  ? '2px solid #10b981'
                                  : (opt.border ? `1px solid ${opt.border}` : (isDark ? '1px solid #334155' : '1px solid #e2e8f0')),
                                boxShadow: isSelected ? '0 0 0 2px rgba(16, 185, 129, 0.25)' : 'none',
                                backgroundImage: opt.thumb ? `url("${opt.thumb}")` : opt.bg,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                marginBottom: '4px'
                              }}
                            >
                              {isSelected && (
                                <div
                                  style={{
                                    position: 'absolute',
                                    top: '2px',
                                    right: '2px',
                                    width: '14px',
                                    height: '14px',
                                    borderRadius: '50%',
                                    backgroundColor: '#10b981',
                                    color: '#ffffff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '9px',
                                    fontWeight: '900',
                                    boxShadow: '0 1px 4px rgba(16, 185, 129, 0.5)',
                                    zIndex: 3
                                  }}
                                >
                                  ✓
                                </div>
                              )}
                            </div>
                            <span
                              style={{
                                fontSize: '10px',
                                fontWeight: isSelected ? '700' : '600',
                                color: isSelected ? '#059669' : (isDark ? '#cbd5e1' : '#475569'),
                                display: 'block',
                                lineHeight: '1.25'
                              }}
                            >
                              {opt.name}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ==================================================== */}
        {/* 2. MAIN CONTENT (HERO LEFT + FARMER LOGIN CARD)     */}
        {/* ==================================================== */}
        <main style={styles.mainContainer}>
          <div className="farmer-main-grid" style={styles.mainGrid}>
            
            {/* Left Hero Message */}
            <div className="farmer-hero-left" style={styles.heroLeft}>
              <h1 style={styles.heroTitleWrap}>
                <span
                  style={{
                    ...styles.heroTitleLine1,
                    color: isDarkBg ? '#ffffff' : '#0f172a',
                    textShadow: isDarkBg ? '0 3px 10px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.9)'
                  }}
                >
                  {text.heroTitle1}
                </span>
                <span style={styles.heroTitleLine2}>
                  <span style={{ color: isDarkBg ? '#34d399' : '#047857' }}>{text.heroTitle2}</span>
                  <span style={{ fontSize: '38px', marginLeft: '8px' }}>🍃</span>
                </span>
              </h1>

              {/* Green Curved Accent Swoosh Line */}
              <div style={{ marginTop: '8px', marginBottom: '16px' }}>
                <svg width="150" height="10" viewBox="0 0 150 10" fill="none">
                  <path d="M4 6C45 2 105 2 146 6" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </div>

              <p
                style={{
                  ...styles.heroSubtitle,
                  color: isDarkBg ? '#e2e8f0' : '#1e293b',
                  textShadow: isDarkBg ? '0 2px 6px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.9)'
                }}
              >
                {text.heroSub}
              </p>
            </div>

            {/* Central Glass Farmer Login Card */}
            <div className="farmer-card-glass" style={styles.cardContainer}>
              {/* Botanical Decorative Leaf Watermarks in Corners */}
              <div style={{ position: 'absolute', top: '6px', left: '6px', pointerEvents: 'none', opacity: 0.65 }}>
                <svg width="54" height="54" viewBox="0 0 70 70" fill="none">
                  <path d="M8 8C26 12 40 28 35 52C16 48 6 32 8 8Z" fill="#86efac" fillOpacity="0.45" />
                  <path d="M8 8C20 22 26 36 35 52" stroke="#16a34a" strokeWidth="1.3" strokeLinecap="round" />
                  <path d="M18 20C27 22 30 28 32 35" stroke="#16a34a" strokeWidth="1.1" strokeLinecap="round" />
                  <path d="M12 28C20 32 24 40 26 44" stroke="#16a34a" strokeWidth="1" strokeLinecap="round" />
                  <path d="M22 10C35 15 48 10 54 22C44 26 32 22 22 10Z" fill="#a7f3d0" fillOpacity="0.4" />
                  <path d="M22 10C32 16 42 16 54 22" stroke="#15803d" strokeWidth="1" strokeLinecap="round" />
                </svg>
              </div>
              <div style={{ position: 'absolute', top: '6px', right: '6px', pointerEvents: 'none', opacity: 0.65, transform: 'scaleX(-1)' }}>
                <svg width="54" height="54" viewBox="0 0 70 70" fill="none">
                  <path d="M8 8C26 12 40 28 35 52C16 48 6 32 8 8Z" fill="#86efac" fillOpacity="0.45" />
                  <path d="M8 8C20 22 26 36 35 52" stroke="#16a34a" strokeWidth="1.3" strokeLinecap="round" />
                  <path d="M18 20C27 22 30 28 32 35" stroke="#16a34a" strokeWidth="1.1" strokeLinecap="round" />
                  <path d="M12 28C20 32 24 40 26 44" stroke="#16a34a" strokeWidth="1" strokeLinecap="round" />
                  <path d="M22 10C35 15 48 10 54 22C44 26 32 22 22 10Z" fill="#a7f3d0" fillOpacity="0.4" />
                  <path d="M22 10C32 16 42 16 54 22" stroke="#15803d" strokeWidth="1" strokeLinecap="round" />
                </svg>
              </div>
              <div style={{ position: 'absolute', bottom: '6px', left: '6px', pointerEvents: 'none', opacity: 0.5, transform: 'scaleY(-1)' }}>
                <svg width="44" height="44" viewBox="0 0 70 70" fill="none">
                  <path d="M8 8C26 12 40 28 35 52C16 48 6 32 8 8Z" fill="#86efac" fillOpacity="0.4" />
                  <path d="M8 8C20 22 26 36 35 52" stroke="#16a34a" strokeWidth="1.2" strokeLinecap="round" />
                  <path d="M18 20C27 22 30 28 32 35" stroke="#16a34a" strokeWidth="1" strokeLinecap="round" />
                </svg>
              </div>
              <div style={{ position: 'absolute', bottom: '6px', right: '6px', pointerEvents: 'none', opacity: 0.5, transform: 'rotate(180deg)' }}>
                <svg width="44" height="44" viewBox="0 0 70 70" fill="none">
                  <path d="M8 8C26 12 40 28 35 52C16 48 6 32 8 8Z" fill="#86efac" fillOpacity="0.4" />
                  <path d="M8 8C20 22 26 36 35 52" stroke="#16a34a" strokeWidth="1.2" strokeLinecap="round" />
                  <path d="M18 20C27 22 30 28 32 35" stroke="#16a34a" strokeWidth="1" strokeLinecap="round" />
                </svg>
              </div>
              
              {/* Farmer Avatar Emblem */}
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '14px' }}>
                <div style={styles.avatarCircle}>
                  <svg width="58" height="58" viewBox="0 0 100 100" fill="none">
                    <circle cx="50" cy="50" r="48" fill="#dcfce7" />
                    {/* Hat Crown */}
                    <path d="M35 40C35 28 42 24 50 24C58 24 65 28 65 40H35Z" fill="#15803d" />
                    {/* Hat Band */}
                    <rect x="35" y="38" width="30" height="4" fill="#22c55e" rx="1.5" />
                    {/* Hat Wide Brim */}
                    <ellipse cx="50" cy="42" rx="27" ry="6.5" fill="#166534" />
                    {/* Head */}
                    <circle cx="50" cy="51" r="9.5" fill="#14532d" />
                    {/* Eyes & Smile */}
                    <circle cx="46.5" cy="49" r="1.3" fill="#ffffff" />
                    <circle cx="53.5" cy="49" r="1.3" fill="#ffffff" />
                    <path d="M47 54C48 56 52 56 53 54" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
                    {/* Torso */}
                    <path d="M28 76C28 64 38 62 50 62C62 62 72 64 72 76H28Z" fill="#15803d" />
                    {/* Sprout in hand */}
                    <path d="M68 59C68 53 74 50 80 48C80 55 75 58 69 61Z" fill="#22c55e" />
                    <path d="M70 60C74 65 78 67 83 67C82 62 78 59 72 58Z" fill="#16a34a" />
                  </svg>
                </div>
              </div>

              {/* Title & Subtitle */}
              <h2
                style={{
                  ...styles.cardTitle,
                  letterSpacing: '-0.3px'
                }}
              >
                {lang === 'en' ? (
                  <>
                    <span style={{ color: isDark ? '#f8fafc' : '#1e293b' }}>Farmer </span>
                    <span style={{ color: isDark ? '#34d399' : '#047857' }}>Login</span>
                  </>
                ) : (
                  <span style={{ color: isDark ? '#34d399' : '#047857' }}>{text.farmerLogin}</span>
                )}
              </h2>
              <p
                style={{
                  ...styles.cardSubtitle,
                  color: isDark ? '#94a3b8' : '#64748b'
                }}
              >
                {text.loginSub}
              </p>

              {/* Error Message */}
              {error && (
                <div style={styles.errorBox}>
                  <span>⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} style={{ width: '100%' }}>
                {/* Email Address */}
                <div style={{ marginBottom: '14px' }}>
                  <div style={styles.inputWrap}>
                    <span style={styles.inputIcon}>
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                    </span>
                    <input
                      type="email"
                      id="farmer-email-input"
                      required
                      placeholder={text.emailLabel}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="farmer-input-field"
                      style={styles.inputBox}
                    />
                  </div>
                </div>

                {/* Password with Visibility Toggle */}
                <div style={{ marginBottom: '14px' }}>
                  <div style={styles.inputWrap}>
                    <span style={styles.inputIcon}>
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="farmer-password-input"
                      required
                      placeholder={text.passwordLabel}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="farmer-input-field"
                      style={{ ...styles.inputBox, paddingRight: '42px' }}
                    />
                    <button
                      type="button"
                      id="toggle-password-visibility"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword(!showPassword)}
                      style={styles.eyeBtn}
                    >
                      {showPassword ? (
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Remember Me & Forgot Password Row */}
                <div style={styles.rememberRow}>
                  <label style={styles.rememberLabel}>
                    <input
                      type="checkbox"
                      id="farmer-remember-me"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      style={{ accentColor: '#10b981', cursor: 'pointer', width: '15px', height: '15px' }}
                    />
                    <span style={{ color: isDark ? '#cbd5e1' : '#475569', fontSize: '13px', fontWeight: '500' }}>
                      {text.rememberMe}
                    </span>
                  </label>
                  <button
                    type="button"
                    id="farmer-forgot-password-link"
                    onClick={() => setShowForgotModal(true)}
                    style={styles.forgotBtn}
                  >
                    {text.forgotPassword}
                  </button>
                </div>

                {/* Green Login Button with Leaf Icon */}
                <button
                  type="submit"
                  id="farmer-submit-btn"
                  disabled={loading}
                  className="farmer-login-btn"
                  style={{
                    ...styles.submitBtn,
                    opacity: loading ? 0.75 : 1
                  }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                  <span>{loading ? text.loggingIn : text.loginBtn}</span>
                  <span style={{ fontSize: '16px', display: 'inline-flex', alignItems: 'center' }}>🍃</span>
                </button>
              </form>

              {/* OR Divider */}
              <div style={styles.orDivider}>
                <div style={{ ...styles.dividerLine, background: isDark ? 'rgba(51, 65, 85, 0.6)' : '#e2e8f0' }} />
                <span style={{ color: isDark ? '#94a3b8' : '#94a3b8', fontSize: '12px', fontWeight: '700' }}>
                  {text.or}
                </span>
                <div style={{ ...styles.dividerLine, background: isDark ? 'rgba(51, 65, 85, 0.6)' : '#e2e8f0' }} />
              </div>

              {/* New to our platform? Create New Account */}
              <div style={{ textAlign: 'center', width: '100%', marginBottom: '14px' }}>
                <div style={{ fontSize: '12.5px', color: isDark ? '#94a3b8' : '#64748b', marginBottom: '8px' }}>
                  {text.newPlatform}
                </div>
                <button
                  type="button"
                  id="farmer-create-account-btn"
                  onClick={() => navigate('/register')}
                  className="create-acc-btn"
                  style={styles.createAccBtn}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="8.5" cy="7" r="4" />
                    <line x1="20" y1="8" x2="20" y2="14" />
                    <line x1="23" y1="11" x2="17" y2="11" />
                  </svg>
                  <span>{text.createAccount}</span>
                </button>
              </div>

              {/* Language Switcher Buttons Inside Card */}
              <div style={styles.cardLangRow}>
                <div style={styles.cardLangContainer}>
                  <span style={styles.cardLangGlobe} title="Language / மொழி">
                    🌐
                  </span>
                  <div
                    className="card-lang-pill-wrapper"
                    style={{
                      ...styles.cardLangPillWrapper,
                      background: isDark ? 'rgba(15, 23, 42, 0.65)' : '#f1f5f9',
                      border: isDark ? '1px solid rgba(51, 65, 85, 0.7)' : '1px solid #e2e8f0'
                    }}
                  >
                    <button
                      type="button"
                      id="card-lang-en"
                      aria-label="Switch to English"
                      onClick={() => handleSelectLanguage('en')}
                      className={`card-lang-pill-btn ${lang === 'en' ? 'active-lang' : ''}`}
                      style={{
                        ...styles.cardLangBtn,
                        background: lang === 'en' ? '#047857' : 'transparent',
                        color: lang === 'en' ? '#ffffff' : (isDark ? '#cbd5e1' : '#475569'),
                        fontWeight: lang === 'en' ? '700' : '500',
                        boxShadow: lang === 'en' ? '0 2px 6px rgba(4, 120, 87, 0.35)' : 'none'
                      }}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      id="card-lang-ta"
                      aria-label="Switch to Tamil (தமிழ்)"
                      onClick={() => handleSelectLanguage('ta')}
                      className={`card-lang-pill-btn ${lang === 'ta' ? 'active-lang' : ''}`}
                      style={{
                        ...styles.cardLangBtn,
                        background: lang === 'ta' ? '#047857' : 'transparent',
                        color: lang === 'ta' ? '#ffffff' : (isDark ? '#cbd5e1' : '#475569'),
                        fontWeight: lang === 'ta' ? '700' : '500',
                        boxShadow: lang === 'ta' ? '0 2px 6px rgba(4, 120, 87, 0.35)' : 'none'
                      }}
                    >
                      தமிழ்
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Right Balancing Spacer to keep Central Card horizontally centered in viewport */}
            <div className="farmer-hero-spacer" style={styles.heroSpacer} aria-hidden="true" />
          </div>
        </main>

        {/* ==================================================== */}
        {/* 3. FOUR BENEFIT PILLARS STRIP                        */}
        {/* ==================================================== */}
        <section style={styles.benefitSection} className="benefit-section-wrap">
          <div
            className="farmer-benefit-strip"
            style={{
              ...styles.benefitStrip,
              background: isDarkBg ? 'rgba(6, 40, 30, 0.88)' : 'rgba(255, 255, 255, 0.92)',
              borderColor: isDarkBg ? 'rgba(52, 211, 153, 0.25)' : 'rgba(255, 255, 255, 0.85)'
            }}
          >
            {[
              {
                icon: (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 20A7 7 0 0 1 4 13a8 8 0 0 1 8-8 7 7 0 0 1 7 7 8 8 0 0 1-8 8z" />
                    <path d="M12 5v15" />
                  </svg>
                ),
                title: text.strip1Title,
                sub: text.strip1Sub
              },
              {
                icon: (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7 20h10" />
                    <path d="M10 20c0-4 1-6 2-8" />
                    <path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-1.5-.4-3-1.1-3.8-2.3a3 3 0 0 1 1.5-1.4z" />
                    <path d="M14.1 6a3 3 0 0 1 1.4 1.6c-.8 1.1-2.2 1.8-3.7 2.2.4-1.5 1.1-2.9 2.3-3.8z" />
                  </svg>
                ),
                title: text.strip2Title,
                sub: text.strip2Sub
              },
              {
                icon: (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                ),
                title: text.strip3Title,
                sub: text.strip3Sub
              },
              {
                icon: (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="20" x2="18" y2="10" />
                    <line x1="12" y1="20" x2="12" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="14" />
                  </svg>
                ),
                title: text.strip4Title,
                sub: text.strip4Sub
              }
            ].map((col, idx) => (
              <div
                key={idx}
                id={`feature-pillar-${idx + 1}`}
                className="strip-card-item strip-card-hover"
                style={{
                  ...styles.stripItem,
                  borderRight: idx < 3 ? (isDarkBg ? '1px solid rgba(52, 211, 153, 0.2)' : '1px solid rgba(226, 232, 240, 0.8)') : 'none'
                }}
              >
                <div style={styles.stripIconCircle}>
                  {col.icon}
                </div>
                <div>
                  <h4 style={{ fontSize: '14.5px', fontWeight: '800', color: isDarkBg ? '#ffffff' : '#042f24', margin: 0, lineHeight: '1.25' }}>
                    {col.title}
                  </h4>
                  <p style={{ fontSize: '11.5px', color: isDarkBg ? '#a7f3d0' : '#475569', fontWeight: '500', margin: '2px 0 0 0' }}>
                    {col.sub}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ==================================================== */}
        {/* 4. CURVED GREEN FOOTER                               */}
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

          <div
            className="farmer-footer-bar"
            style={{
              ...styles.footerBar,
              backgroundColor: isDark ? '#021810' : '#044e3a'
            }}
          >
            {/* Left corner leaf */}
            <div style={{ opacity: 0.7 }}>
              <span style={{ fontSize: '22px', userSelect: 'none' }} title="Smart Farming Leaf">🍃</span>
            </div>

            {/* Copyright */}
            <div id="footer-copyright-text" style={styles.copyrightText}>
              {text.copyright}
            </div>

            {/* Links */}
            <div className="footer-links-wrap" style={styles.footerLinksWrap}>
              <span
                id="footer-privacy-link"
                role="button"
                tabIndex={0}
                className="footer-link-item"
                onClick={() => setActiveModal('privacy')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveModal('privacy');
                  }
                }}
              >
                {text.privacyPolicy}
              </span>
              <span style={{ opacity: 0.6 }}>|</span>
              <span
                id="footer-terms-link"
                role="button"
                tabIndex={0}
                className="footer-link-item"
                onClick={() => setActiveModal('terms')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveModal('terms');
                  }
                }}
              >
                {text.termsOfService}
              </span>
              <span style={{ opacity: 0.6 }}>|</span>
              <span
                id="footer-support-link"
                role="button"
                tabIndex={0}
                className="footer-link-item"
                onClick={() => setActiveModal('support')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveModal('support');
                  }
                }}
              >
                {text.helpSupport}
              </span>
              <span style={{ opacity: 0.7, marginLeft: '6px', fontSize: '20px', userSelect: 'none' }}>🍃</span>
            </div>
          </div>
        </footer>

      </div>

      {/* ==================================================== */}
      {/* 5. FORGOT PASSWORD MODAL                             */}
      {/* ==================================================== */}
      {showForgotModal && (
        <div style={styles.modalOverlay} onClick={() => setShowForgotModal(false)}>
          <div
            style={{
              ...styles.modalContent,
              background: isDark ? '#0f291e' : '#ffffff',
              color: isDark ? '#f8fafc' : '#0f172a'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '8px' }}>
              {text.forgotTitle}
            </h3>
            <p style={{ fontSize: '13px', color: isDark ? '#cbd5e1' : '#64748b', marginBottom: '16px' }}>
              {text.forgotDesc}
            </p>

            {forgotSent ? (
              <div style={styles.successAlert}>
                ✓ {text.forgotSuccess}
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit}>
                <div style={{ marginBottom: '14px' }}>
                  <input
                    type="email"
                    required
                    placeholder={text.emailLabel}
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="farmer-input-field"
                    style={{ ...styles.inputBox, paddingLeft: '14px' }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    style={styles.cancelBtn}
                  >
                    {text.close}
                  </button>
                  <button
                    type="submit"
                    style={styles.confirmBtn}
                  >
                    {text.sendReset}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Informational Modals */}
      {activeModal && (
        <div style={styles.modalOverlay} onClick={() => setActiveModal(null)}>
          <div
            style={{
              ...styles.modalContent,
              background: isDark ? '#0f291e' : '#ffffff',
              color: isDark ? '#f8fafc' : '#0f172a'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '10px' }}>
              {activeModal === 'privacy' && '🛡️ ' + text.privacyPolicy}
              {activeModal === 'terms' && '📜 ' + text.termsOfService}
              {activeModal === 'support' && '🎧 ' + text.helpSupport}
              {activeModal === 'about' && '🌿 ' + text.aboutTitle}
              {activeModal === 'features' && '📊 ' + text.featuresTitle}
            </h3>
            <p style={{ fontSize: '13.5px', lineHeight: '1.6', color: isDark ? '#cbd5e1' : '#475569', marginBottom: '18px', whiteSpace: 'pre-line' }}>
              {activeModal === 'privacy' && text.privacyDesc}
              {activeModal === 'terms' && text.termsDesc}
              {activeModal === 'support' && text.supportDesc}
              {activeModal === 'about' && text.aboutDesc}
              {activeModal === 'features' && text.featuresDesc}
            </p>
            <div style={{ textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                style={styles.confirmBtn}
              >
                {text.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ----------------------------------------------------
// Component Styles
// ----------------------------------------------------
const styles = {
  pageContainer: {
    minHeight: '100vh',
    width: '100%',
    position: 'relative',
    overflowY: 'auto',
    overflowX: 'hidden',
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
    padding: '16px 40px',
    position: 'relative',
    zIndex: 50
  },
  brandLink: {
    textDecoration: 'none',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    minWidth: 0,
    flexShrink: 0
  },
  brandLogoCircle: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    backgroundColor: '#047857',
    border: '2.5px solid rgba(255, 255, 255, 0.95)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 14px rgba(4, 120, 87, 0.35)',
    flexShrink: 0
  },
  brandLogoSvg: {
    width: '32px',
    height: '32px',
    display: 'block',
    flexShrink: 0,
    objectFit: 'contain'
  },
  brandTextBlock: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    minWidth: 0
  },
  brandTitleText: {
    fontSize: '15.5px',
    fontWeight: '800',
    letterSpacing: '0.4px',
    textTransform: 'uppercase',
    lineHeight: '1.2',
    whiteSpace: 'nowrap'
  },
  brandSubtitleText: {
    fontSize: '12px',
    fontWeight: '600',
    marginTop: '3px',
    lineHeight: '1.25',
    letterSpacing: '0.1px'
  },
  navLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    background: 'rgba(255, 255, 255, 0.88)',
    backdropFilter: 'blur(12px)',
    padding: '4px 6px',
    borderRadius: '9999px',
    border: '1px solid rgba(255, 255, 255, 0.6)',
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.06)'
  },
  navLinkItem: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    textDecoration: 'none',
    fontSize: '13.5px',
    fontWeight: '700',
    transition: 'color 0.2s ease'
  },
  toolbarPillBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '7px 16px',
    borderRadius: '9999px',
    border: '1.5px solid',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)'
  },
  themeTogglePill: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '3px 5px',
    borderRadius: '9999px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)'
  },
  themeToggleBtn: {
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s ease'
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
  bgPopoverPanel: {
    position: 'absolute',
    top: 'calc(100% + 8px)',
    right: 0,
    width: '325px',
    borderRadius: '16px',
    boxShadow: '0 20px 45px -5px rgba(0, 0, 0, 0.28), 0 0 0 1px rgba(0, 0, 0, 0.06)',
    padding: '16px',
    zIndex: 200
  },
  popoverCloseBtn: {
    background: 'transparent',
    border: 'none',
    fontSize: '15px',
    cursor: 'pointer',
    color: '#94a3b8',
    width: '24px',
    height: '24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '6px'
  },
  popoverSubhead: {
    fontSize: '11.5px',
    fontWeight: '800',
    letterSpacing: '0.2px',
    marginBottom: '8px'
  },
  modeChoiceCard: {
    cursor: 'pointer',
    textAlign: 'center',
    padding: '8px 4px',
    borderRadius: '8px',
    border: '1.5px solid',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '3px'
  },
  mainContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '10px 24px',
    position: 'relative',
    zIndex: 20
  },
  mainGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr auto 1fr',
    alignItems: 'center',
    justifyItems: 'center',
    gap: '32px',
    maxWidth: '1440px',
    width: '100%',
    margin: '0 auto'
  },
  heroLeft: {
    maxWidth: '440px',
    width: '100%',
    justifySelf: 'end'
  },
  heroSpacer: {
    maxWidth: '440px',
    width: '100%',
    justifySelf: 'start',
    visibility: 'hidden',
    pointerEvents: 'none'
  },
  heroTitleWrap: {
    margin: 0,
    lineHeight: '1.15'
  },
  heroTitleLine1: {
    fontSize: '44px',
    fontWeight: '900',
    letterSpacing: '-0.8px',
    display: 'block'
  },
  heroTitleLine2: {
    fontSize: '44px',
    fontWeight: '900',
    letterSpacing: '-0.8px',
    display: 'flex',
    alignItems: 'center'
  },
  heroSubtitle: {
    fontSize: '16px',
    lineHeight: '1.5',
    fontWeight: '600',
    maxWidth: '380px'
  },
  cardContainer: {
    width: '100%',
    maxWidth: '430px',
    borderRadius: '24px',
    padding: '26px 28px',
    boxSizing: 'border-box',
    position: 'relative',
    overflow: 'hidden'
  },
  avatarCircle: {
    width: '76px',
    height: '76px',
    borderRadius: '50%',
    backgroundColor: '#dcfce7',
    border: '2.5px solid #10b981',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 16px rgba(16, 185, 129, 0.25)'
  },
  cardTitle: {
    fontSize: '24px',
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: '6px'
  },
  cardSubtitle: {
    fontSize: '12.5px',
    textAlign: 'center',
    lineHeight: '1.45',
    marginBottom: '18px'
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '12.5px',
    fontWeight: '600',
    marginBottom: '12px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  inputWrap: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center'
  },
  inputIcon: {
    position: 'absolute',
    left: '13px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
    zIndex: 2
  },
  inputBox: {
    width: '100%',
    padding: '11px 14px 11px 40px',
    borderRadius: '10px',
    fontSize: '13.5px',
    fontWeight: '500'
  },
  eyeBtn: {
    position: 'absolute',
    right: '12px',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4px',
    zIndex: 2
  },
  rememberRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '18px'
  },
  rememberLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer'
  },
  forgotBtn: {
    background: 'transparent',
    border: 'none',
    color: '#047857',
    fontSize: '12.5px',
    fontWeight: '700',
    cursor: 'pointer'
  },
  submitBtn: {
    width: '100%',
    padding: '12px',
    borderRadius: '9999px',
    border: 'none',
    fontSize: '15px',
    fontWeight: '700',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    marginBottom: '14px',
    boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)'
  },
  orDivider: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    marginBottom: '12px'
  },
  dividerLine: {
    flex: 1,
    height: '1px',
    background: '#e2e8f0'
  },
  createAccBtn: {
    width: '100%',
    padding: '10px',
    borderRadius: '9999px',
    fontSize: '13.5px',
    fontWeight: '700',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '7px'
  },
  cardLangRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderTop: '1px solid rgba(226, 232, 240, 0.6)',
    paddingTop: '14px',
    marginTop: '6px'
  },
  cardLangContainer: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px'
  },
  cardLangGlobe: {
    fontSize: '15px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 1
  },
  cardLangPillWrapper: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '3px',
    borderRadius: '9999px',
    gap: '2px'
  },
  cardLangBtn: {
    padding: '5px 14px',
    borderRadius: '9999px',
    border: 'none',
    fontSize: '12px',
    cursor: 'pointer',
    transition: 'all 0.18s ease'
  },
  benefitSection: {
    padding: '0 40px',
    margin: '18px auto 0',
    width: '100%',
    position: 'relative',
    zIndex: 20
  },
  benefitStrip: {
    maxWidth: '1240px',
    margin: '0 auto',
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    background: 'rgba(255, 255, 255, 0.92)',
    backdropFilter: 'blur(16px)',
    borderRadius: '24px 24px 0 0',
    border: '1.5px solid rgba(255, 255, 255, 0.85)',
    borderBottom: 'none',
    boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.05)',
    padding: '12px 16px'
  },
  stripItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '6px 16px'
  },
  stripIconCircle: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'rgba(16, 185, 129, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  footerContainer: {
    position: 'relative',
    zIndex: 20,
    marginTop: 'auto'
  },
  footerBar: {
    padding: '12px 48px 18px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '14px'
  },
  copyrightText: {
    fontSize: '13px',
    color: '#a7f3d0',
    fontWeight: '500'
  },
  footerLinksWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    fontSize: '13px',
    color: '#d1fae5'
  },
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0, 0, 0, 0.65)',
    backdropFilter: 'blur(6px)',
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px'
  },
  modalContent: {
    borderRadius: '20px',
    padding: '24px',
    maxWidth: '440px',
    width: '100%',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)'
  },
  successAlert: {
    padding: '12px',
    background: '#ecfdf5',
    color: '#065f46',
    border: '1px solid #a7f3d0',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600',
    textAlign: 'center'
  },
  cancelBtn: {
    padding: '8px 16px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    background: 'transparent',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600',
    color: '#64748b'
  },
  confirmBtn: {
    padding: '8px 18px',
    borderRadius: '8px',
    border: 'none',
    background: '#10b981',
    color: '#ffffff',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '700'
  }
};

export default FarmerLogin;