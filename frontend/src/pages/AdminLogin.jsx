import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { API_BASE_URL } from '../config/apiConfig';

const AdminLogin = () => {
  const navigate = useNavigate();

  // ----------------------------------------------------
  // Persistent Theme State
  // ----------------------------------------------------
  const [appearanceMode, setAppearanceMode] = useState(() => {
    return localStorage.getItem('admin_appearance_mode') || 'light';
  });

  const [bgStyle, setBgStyle] = useState(() => {
    return localStorage.getItem('admin_bg_style') || 'farm';
  });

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
    localStorage.setItem('admin_appearance_mode', mode);
    const resolved = mode === 'auto' ? (systemPrefersDark ? 'dark' : 'light') : mode;
    localStorage.setItem('theme', resolved);
  };

  const handleSelectBgStyle = (style) => {
    setBgStyle(style);
    localStorage.setItem('admin_bg_style', style);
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

  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "154348502505-7ql34rvvqm66dggn6dd3dvre54pfngg5.apps.googleusercontent.com";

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
      navSupport: "Support",
      bgBtn: "Background",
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
      heroTitle1: "Data-Driven",
      heroTitle2: "Agriculture.",
      heroTitle3: "Stronger India.",
      heroSub: "Smart Technology for a Greener, Healthier and More Productive Tomorrow.",
      header: "Admin Login",
      description: "Authorized access only. Manage users, crops, diseases, and system data.",
      emailLabel: "Admin Email",
      passwordLabel: "Password",
      rememberMe: "Remember me",
      forgotPassword: "Forgot Password?",
      loginBtn: "Secure Login",
      loggingIn: "Verifying...",
      or: "OR",
      adminOnly: "ADMIN ONLY",
      securityNotice: "Google sign-in is available only for authorized administrators.",
      strip1Title: "Secure Access",
      strip1Sub: "Trusted Access & Data Security",
      strip2Title: "Data Management",
      strip2Sub: "Accurate, Reliable & Real-Time",
      strip3Title: "AI-Powered Insights",
      strip3Sub: "For Better Decisions",
      strip4Title: "Empowering Farmers",
      strip4Sub: "Through Innovation & Technology",
      copyright: "© 2026 Web-Based Agricultural Intelligence System. All Rights Reserved.",
      privacyPolicy: "Privacy Policy",
      termsOfService: "Terms of Service",
      helpSupport: "Help & Support",
      privacyDesc: "Administrative telemetry, user credentials, and government agricultural records are encrypted and protected under national data standards.",
      termsDesc: "By accessing the administrative terminal, you agree to comply with authorized Krishi governance, verified crop advisories, and administrative security protocols.",
      supportDesc: "For 24/7 Krishi Technical & Administrative Support, contact toll-free at 1800-180-1551 or email admin-security@agri-intel.gov.in.",
      aboutTitle: "About Agricultural Intelligence System",
      aboutDesc: "The Web-Based Agricultural Intelligence System is a unified smart farming platform developed for Indian agriculture. It delivers AI crop disease diagnosis, soil-based crop recommendation, government schemes access, and live commodity market price insights.",
      featuresTitle: "Core Administrative Features",
      featuresDesc: "1. AI Plant Disease Detection model management.\n2. Soil-Specific Crop Matching and seasonal climate databases.\n3. Fertilizer & Nutrient advisory regulation.\n4. Central & State Krishi Scheme verification.\n5. Live Agmarknet Commodity Market Trends sync.",
      errInvalid: "Invalid admin email or password.",
      errNotAdmin: "Access denied: You do not have administrator privileges.",
      errServer: "Unable to reach server. Please check your connection.",
      googleFail: "Google sign-in was cancelled or failed.",
      forgotTitle: "Admin Password Recovery",
      forgotNotice: "For security, admin credentials must be reset directly by the Lead System Administrator at admin-security@agri-intel.gov.in or via the 24/7 Krishi Helpline.",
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
      navSupport: "ஆதரவு",
      bgBtn: "பின்னணி",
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
      heroTitle1: "தரவு சார்ந்த",
      heroTitle2: "வேளாண்மை.",
      heroTitle3: "வலிமையான இந்தியா.",
      heroSub: "பசுமையான, ஆரோக்கியமான மற்றும் அதிக விளைச்சலுக்கான ஸ்மார்ட் தொழில்நுட்பம்.",
      header: "நிர்வாகி உள்நுழைவு",
      description: "அங்கீகரிக்கப்பட்ட அணுகல் மட்டும். அமைப்பு தரவுகளை நிர்வகிக்கவும்.",
      emailLabel: "நிர்வாகி மின்னஞ்சல்",
      passwordLabel: "கடவுச்சொல்",
      rememberMe: "நினைவில் கொள்க",
      forgotPassword: "கடவுச்சொல் மறந்துவிட்டதா?",
      loginBtn: "பாதுகாப்பான உள்நுழைவு",
      loggingIn: "சரிபார்க்கிறது...",
      or: "அல்லது",
      adminOnly: "நிர்வாகி மட்டும்",
      securityNotice: "கூகுள் உள்நுழைவு அங்கீகரிக்கப்பட்ட நிர்வாகிகளுக்கு மட்டுமே.",
      strip1Title: "பாதுகாப்பான அமைப்பு",
      strip1Sub: "நம்பகமான அணுகல் மற்றும் தரவு பாதுகாப்பு",
      strip2Title: "தரவு மேலாண்மை",
      strip2Sub: "துல்லியமான மற்றும் நம்பகமான நிகழ்நேர தரவு",
      strip3Title: "AI நுண்ணறிவு",
      strip3Sub: "சிறந்த முடிவுகளுக்கான வழிகாட்டல்",
      strip4Title: "விவசாயிகளுக்கு அதிகாரம்",
      strip4Sub: "தொழில்நுட்ப கண்டுபிடிப்பு மூலம் முன்னேற்றம்",
      copyright: "© 2026 வேளாண் நுண்ணறிவு அமைப்பு. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.",
      privacyPolicy: "தனியுரிமைக் கொள்கை",
      termsOfService: "சேவை விதிமுறைகள்",
      helpSupport: "உதவி & ஆதரவு",
      privacyDesc: "நிர்வாகத் தரவுகள் மற்றும் அரசாங்க விவசாயப் பதிவுகள் தேசியத் தரநிலைகளின் கீழ் குறியாக்கம் செய்யப்பட்டு முழுமையாகப் பாதுகாக்கப்படுகின்றன.",
      termsDesc: "நிர்வாக முனையத்தை அணுகுவதன் மூலம், அங்கீகரிக்கப்பட்ட கிருஷி நிர்வாகம் மற்றும் பாதுகாப்பு விதிமுறைகளுக்கு இணங்க ஒப்புக்கொள்கிறீர்கள்.",
      supportDesc: "24/7 கிருஷி தொழில்நுட்ப மற்றும் நிர்வாக ஆதரவுக்கு, கட்டணமில்லா தொலைபேசி 1800-180-1551 அல்லது admin-security@agri-intel.gov.in ஐ தொடர்பு கொள்ளவும்.",
      aboutTitle: "வேளாண் நுண்ணறிவு அமைப்பு பற்றி",
      aboutDesc: "இணைய அடிப்படையிலான வேளாண் நுண்ணறிவு அமைப்பு என்பது இந்திய விவசாயிகளுக்கான அதிநவீன ஸ்மார்ட் விவசாய தளமாகும். இது AI பயிர் நோய் கண்டறிதல், மண் அடிப்படையிலான பயிர் பரிந்துரைகள், அரசு திட்டங்கள் மற்றும் நேரடி சந்தை விலை நுண்ணறிவை வழங்குகிறது.",
      featuresTitle: "முக்கிய நிர்வாக அம்சங்கள்",
      featuresDesc: "1. AI பயிர் நோய் கண்டறிதல் மாதிரி மேலாண்மை.\n2. மண் வகைக்கேற்ற பயிர் பரிந்துரை தரவுத்தளங்கள்.\n3. உர மற்றும் ஊட்டச்சத்து வழிகாட்டுதல் ஒழுங்குமுறை.\n4. மத்திய & மாநில அரசு விவசாய திட்டங்கள் சரிபார்ப்பு.\n5. நேரடி அக்மார்க்நெட் சந்தை விலை ஒருங்கிணைப்பு.",
      errInvalid: "தவறான மின்னஞ்சல் அல்லது கடவுச்சொல்.",
      errNotAdmin: "அனுமதி மறுக்கப்பட்டது: உங்களுக்கு நிர்வாகி உரிமைகள் இல்லை.",
      errServer: "சர்வரை இணைக்க முடியவில்லை.",
      googleFail: "கூகுள் உள்நுழைவு ரத்து செய்யப்பட்டது.",
      forgotTitle: "நிர்வாக கடவுச்சொல் மீட்பு",
      forgotNotice: "பாதுகாப்பு காரணங்களுக்காக, நிர்வாக கடவுச்சொல்லை மீட்டமைக்க admin-security@agri-intel.gov.in ஐ தொடர்பு கொள்ளவும்.",
      close: "மூடுக"
    }
  };

  const text = t[lang] || t.en;

  // ----------------------------------------------------
  // Authentication Submit Handlers
  // ----------------------------------------------------
  const handleStandardLogin = async (e) => {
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
        if (data.role !== 'Admin') {
          setError(text.errNotAdmin);
          setLoading(false);
          return;
        }
        localStorage.setItem('token', data.token);
        localStorage.setItem('role', data.role);
        if (data.name) localStorage.setItem('name', data.name);
        navigate('/admin');
      } else {
        setError(data.message || text.errInvalid);
      }
    } catch {
      setError(text.errServer);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/users/google-admin-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: credentialResponse.credential })
      });
      const data = await response.json();

      if (response.ok && data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('role', data.role);
        if (data.name) localStorage.setItem('name', data.name);
        navigate('/admin');
      } else {
        setError(data.message || text.errNotAdmin);
      }
    } catch {
      setError(text.errServer);
    } finally {
      setLoading(false);
    }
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
          : 'radial-gradient(circle at 50% 0%, rgba(241, 245, 249, 1) 0%, rgba(226, 232, 240, 0.6) 100%)'
      };
    }
    if (bgStyle === 'gradient') {
      return {
        backgroundColor: isDark ? '#064e3b' : '#38bdf8',
        backgroundImage: isDark
          ? 'linear-gradient(135deg, #022c22 0%, #064e3b 35%, #0f172a 70%, #020617 100%)'
          : 'linear-gradient(135deg, #a7f3d0 0%, #6ee7b7 25%, #38bdf8 65%, #60a5fa 100%)'
      };
    }

    let imgPath = '/admin_login_bg.jpg';
    if (bgStyle === 'mountains') imgPath = '/farmer_bg_mountains.jpg';
    else if (bgStyle === 'green') imgPath = '/farmer_bg_green.jpg';
    else if (bgStyle === 'sunset') imgPath = '/farmer_bg_sunset.jpg';
    else if (bgStyle === 'farm' && isDark) imgPath = '/farmer_bg_night.jpg';

    const overlay = isDark
      ? 'linear-gradient(180deg, rgba(6, 26, 18, 0.75) 0%, rgba(3, 20, 14, 0.85) 50%, rgba(2, 14, 10, 0.94) 100%)'
      : 'linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(240, 253, 244, 0.05) 40%, rgba(6, 78, 59, 0.25) 100%)';

    return {
      backgroundColor: isDark ? '#061a12' : '#0c2e1f',
      backgroundImage: `${overlay}, url("${imgPath}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed'
    };
  };

  const bgOptions = [
    { id: 'farm', name: text.bgFarm, thumb: '/admin_login_bg.jpg' },
    { id: 'mountains', name: text.bgMountains, thumb: '/farmer_bg_mountains.jpg' },
    { id: 'green', name: text.bgGreen, thumb: '/farmer_bg_green.jpg' },
    { id: 'sunset', name: text.bgSunset, thumb: '/farmer_bg_sunset.jpg' },
    { id: 'minimal', name: text.bgMinimal, isSwatch: true, bg: 'linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 50%, #cbd5e1 100%)' },
    { id: 'gradient', name: text.bgGradient, isSwatch: true, bg: 'linear-gradient(135deg, #60a5fa 0%, #818cf8 40%, #c084fc 100%)' },
    { id: 'white', name: text.bgWhite, isSwatch: true, bg: '#ffffff', border: '#cbd5e1' },
    { id: 'black', name: text.bgBlack, isSwatch: true, bg: '#090d16', border: '#334155' }
  ];

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <div
        className={`admin-login-page ${isDark ? 'admin-theme-dark' : 'admin-theme-light'}`}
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

          .admin-login-page {
            font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
            min-height: 100vh;
            width: 100%;
            overflow-y: auto;
            overflow-x: hidden;
          }

          .admin-card-glass {
            background: ${isDark ? 'rgba(6, 32, 23, 0.94)' : 'rgba(255, 255, 255, 0.96)'};
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: ${isDark ? '1.5px solid rgba(56, 189, 248, 0.28)' : '1px solid rgba(226, 232, 240, 0.9)'};
            box-shadow: ${isDark
              ? '0 25px 60px -12px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(2, 132, 199, 0.2)'
              : '0 20px 60px -10px rgba(6, 78, 59, 0.18), 0 0 0 1px rgba(2, 132, 199, 0.12)'};
          }

          .admin-input-field {
            background: ${isDark ? 'rgba(15, 23, 42, 0.7)' : '#ffffff'};
            color: ${isDark ? '#f8fafc' : '#0f172a'};
            border: 1.5px solid ${isDark ? 'rgba(51, 65, 85, 0.8)' : '#e2e8f0'};
            transition: all 0.2s ease;
          }
          .admin-input-field:focus {
            border-color: #0284c7;
            box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.2);
            outline: none;
          }

          .admin-secure-btn {
            background: linear-gradient(135deg, #0284c7 0%, #2563eb 100%);
            color: #ffffff;
            transition: all 0.2s ease;
          }
          .admin-secure-btn:hover {
            background: linear-gradient(135deg, #0369a1 0%, #1d4ed8 100%);
            transform: translateY(-1px);
            box-shadow: 0 6px 20px rgba(2, 132, 199, 0.4);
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
            border-color: #0284c7 !important;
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
          .admin-brand-link {
            text-decoration: none;
            display: flex;
            align-items: center;
            gap: 14px;
            min-width: 0;
            transition: opacity 0.2s ease;
          }
          .admin-brand-link:hover {
            opacity: 0.92;
          }
          .admin-brand-title {
            font-size: 15.5px;
            font-weight: 800;
            letter-spacing: 0.35px;
            text-transform: uppercase;
            line-height: 1.2;
            white-space: nowrap;
          }
          .admin-brand-subtitle {
            font-size: 12px;
            font-weight: 600;
            margin-top: 3px;
            line-height: 1.25;
            letter-spacing: 0.1px;
          }

          @media (max-width: 1200px) {
            .admin-brand-title {
              font-size: 14.5px;
            }
          }

          @media (max-width: 1080px) {
            .admin-brand-title {
              font-size: 14px;
              white-space: nowrap;
            }
            .admin-main-grid {
              display: flex !important;
              flex-direction: column !important;
              align-items: center !important;
              gap: 28px !important;
            }
            .admin-hero-spacer {
              display: none !important;
            }
            .admin-hero-left {
              text-align: center !important;
              max-width: 520px !important;
              justify-self: center !important;
            }
            .admin-card-glass {
              margin: 0 auto !important;
            }
            .nav-links-center {
              display: none !important;
            }
            .admin-benefit-strip {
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
            .admin-header-wrap {
              padding: 12px 16px !important;
              flex-direction: column !important;
              align-items: flex-start !important;
              gap: 12px !important;
            }
            .admin-brand-link {
              width: 100% !important;
              max-width: 100% !important;
              gap: 12px !important;
              min-width: 0 !important;
            }
            .admin-brand-title {
              font-size: 13.5px !important;
              white-space: normal !important;
              line-height: 1.25 !important;
              letter-spacing: 0.15px !important;
              overflow-wrap: break-word !important;
            }
            .admin-brand-subtitle {
              font-size: 11.5px !important;
              margin-top: 3px !important;
              line-height: 1.2 !important;
            }
            .admin-brand-logo-circle {
              width: 46px !important;
              height: 46px !important;
              flex-shrink: 0 !important;
            }
            .admin-brand-logo-circle svg {
              width: 30px !important;
              height: 30px !important;
            }
            .admin-card-glass {
              padding: 24px 20px !important;
            }
            .benefit-section-wrap {
              padding: 0 16px !important;
              margin: 16px auto 0 !important;
            }
            .admin-benefit-strip {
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
            .admin-footer-bar {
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

        {/* Page Inner Container */}
        <div style={styles.pageInner}>

          {/* ==================================================== */}
          {/* 1. TOP HEADER & CONTROLS                             */}
          {/* ==================================================== */}
          <header style={styles.topHeaderWrap} className="admin-header-wrap">
            {/* Brand Left */}
            <Link to="/login" className="admin-brand-link" style={styles.brandLink}>
              <div style={styles.brandLogoCircle} className="admin-brand-logo-circle">
                <svg width="34" height="34" viewBox="0 0 100 100" fill="none" style={styles.brandLogoSvg}>
                  <circle cx="50" cy="50" r="48" fill="#047857" />
                  <path d="M50 74C50 50 58 32 76 26C72 50 62 68 50 74Z" fill="#ffffff" />
                  <path d="M50 74C48 54 38 40 22 36C22 56 34 70 50 74Z" fill="#bbf7d0" />
                  <path d="M50 74C50 44 50 22 52 16C46 26 44 48 50 74Z" fill="#ffffff" />
                  <path d="M50 76V50" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </div>
              <div className="admin-brand-text-block" style={styles.brandTextBlock}>
                <div
                  className="admin-brand-title"
                  style={{
                    ...styles.brandTitleText,
                    color: isDarkBg ? '#f8fafc' : '#042f24',
                    textShadow: isDarkBg ? '0 2px 6px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.9)'
                  }}
                >
                  {text.brandFullTitle || text.brandTitle}
                </div>
                <div
                  className="admin-brand-subtitle"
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

            {/* Center Navigation Links (Matching Screenshot Pill Container) */}
            <nav className="nav-links-center" style={styles.navLinks}>
              <Link
                to="/"
                style={{
                  ...styles.navLinkItem,
                  background: '#047857',
                  color: '#ffffff',
                  fontWeight: '700'
                }}
              >
                <span>🏠</span>
                <span>{text.navHome}</span>
              </Link>
              <span
                role="button"
                tabIndex={0}
                onClick={() => setActiveModal('about')}
                style={{
                  ...styles.navLinkItem,
                  color: isDark ? '#cbd5e1' : '#1e293b'
                }}
                className="footer-link-item"
              >
                <span>🌿</span>
                <span>{text.navAbout}</span>
              </span>
              <span
                role="button"
                tabIndex={0}
                onClick={() => setActiveModal('features')}
                style={{
                  ...styles.navLinkItem,
                  color: isDark ? '#cbd5e1' : '#1e293b'
                }}
                className="footer-link-item"
              >
                <span>📊</span>
                <span>{text.navFeatures}</span>
              </span>
              <span
                role="button"
                tabIndex={0}
                onClick={() => setActiveModal('support')}
                style={{
                  ...styles.navLinkItem,
                  color: isDark ? '#cbd5e1' : '#1e293b'
                }}
                className="footer-link-item"
              >
                <span>🎧</span>
                <span>{text.navSupport}</span>
              </span>
            </nav>

            {/* Right Toolbar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {/* Language Dropdown */}
              <div ref={langDropdownRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  id="admin-lang-btn"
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
                        color: lang === 'en' ? '#0284c7' : (isDark ? '#f8fafc' : '#1e293b')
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
                        color: lang === 'ta' ? '#0284c7' : (isDark ? '#f8fafc' : '#1e293b')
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
                  id="admin-theme-light-btn"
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
                  id="admin-theme-dark-btn"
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

              {/* Background Theme Selector Popover Button */}
              <div ref={bgDropdownRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  id="admin-bg-btn"
                  aria-expanded={isBgDropdownOpen}
                  aria-controls="admin-bg-theme-panel"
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

                {/* Floating Popover Matching Reference Exactly */}
                {isBgDropdownOpen && (
                  <div
                    id="admin-bg-theme-panel"
                    style={{
                      ...styles.bgPopoverPanel,
                      background: isDark ? '#0b241b' : '#ffffff',
                      border: isDark ? '1px solid rgba(52, 211, 153, 0.35)' : '1px solid #e2e8f0',
                      boxShadow: '0 20px 45px -5px rgba(0, 0, 0, 0.28), 0 0 0 1px rgba(0, 0, 0, 0.06)'
                    }}
                  >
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

                    {/* 1. Appearance Mode */}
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
                                <div style={styles.checkMarkBadge}>✓</div>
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

                    {/* 2. Background Styles */}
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
                              id={`bg-style-opt-${opt.id}`}
                              onClick={() => handleSelectBgStyle(opt.id)}
                              style={{
                                cursor: 'pointer',
                                textAlign: 'center',
                                borderRadius: '10px',
                                padding: '4px',
                                position: 'relative',
                                border: isSelected ? '2px solid #10b981' : '1px solid transparent',
                                background: isSelected ? (isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5') : 'transparent',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <div
                                style={{
                                  height: '42px',
                                  borderRadius: '6px',
                                  overflow: 'hidden',
                                  backgroundImage: opt.thumb ? `url("${opt.thumb}")` : opt.bg,
                                  background: opt.bg,
                                  backgroundSize: 'cover',
                                  backgroundPosition: 'center',
                                  marginBottom: '4px',
                                  border: opt.border ? `1px solid ${opt.border}` : '1px solid rgba(0,0,0,0.08)',
                                  position: 'relative'
                                }}
                              >
                                {isSelected && (
                                  <div style={styles.checkMarkBadge}>✓</div>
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
          {/* 2. MAIN CONTENT (HERO LEFT + ADMIN LOGIN CARD)       */}
          {/* ==================================================== */}
          <main style={styles.mainContainer}>
            <div className="admin-main-grid" style={styles.mainGrid}>
              
              {/* Left Hero Message Matching Reference */}
              <div className="admin-hero-left" style={styles.heroLeft}>
                <h1 style={styles.heroTitleWrap}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
                    <div>
                      <span
                        style={{
                          ...styles.heroTitleLine1,
                          color: isDarkBg ? '#ffffff' : '#042f24',
                          textShadow: isDarkBg ? '0 3px 10px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.9)'
                        }}
                      >
                        {text.heroTitle1}
                      </span>
                      <span
                        style={{
                          ...styles.heroTitleLine1,
                          color: isDarkBg ? '#ffffff' : '#042f24',
                          textShadow: isDarkBg ? '0 3px 10px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.9)'
                        }}
                      >
                        {text.heroTitle2}
                      </span>
                    </div>

                    {/* Smart Agriculture Surveillance Drone SVG */}
                    <div style={{ display: 'inline-flex', alignItems: 'center', marginTop: '-8px' }}>
                      <svg width="105" height="48" viewBox="0 0 120 54" fill="none">
                        <ellipse cx="22" cy="14" rx="18" ry="3" fill="#64748b" fillOpacity="0.65" />
                        <ellipse cx="98" cy="14" rx="18" ry="3" fill="#64748b" fillOpacity="0.65" />
                        <ellipse cx="32" cy="36" rx="14" ry="2.5" fill="#64748b" fillOpacity="0.55" />
                        <ellipse cx="88" cy="36" rx="14" ry="2.5" fill="#64748b" fillOpacity="0.55" />
                        <circle cx="22" cy="14" r="3.5" fill="#1e293b" />
                        <circle cx="98" cy="14" r="3.5" fill="#1e293b" />
                        <circle cx="32" cy="36" r="3" fill="#1e293b" />
                        <circle cx="88" cy="36" r="3" fill="#1e293b" />
                        <line x1="22" y1="14" x2="48" y2="24" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
                        <line x1="98" y1="14" x2="72" y2="24" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
                        <line x1="32" y1="36" x2="50" y2="30" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
                        <line x1="88" y1="36" x2="70" y2="30" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
                        <rect x="44" y="20" width="32" height="15" rx="7.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
                        <rect x="48" y="23" width="24" height="9" rx="4.5" fill="#0284c7" />
                        <circle cx="60" cy="27.5" r="2.5" fill="#38bdf8" />
                        <line x1="42" y1="38" x2="78" y2="38" stroke="#047857" strokeWidth="2.2" strokeLinecap="round" />
                        <line x1="48" y1="33" x2="44" y2="38" stroke="#334155" strokeWidth="1.8" />
                        <line x1="72" y1="33" x2="76" y2="38" stroke="#334155" strokeWidth="1.8" />
                      </svg>
                    </div>
                  </div>

                  <span style={styles.heroTitleLine2}>
                    <span
                      style={{
                        color: isDarkBg ? '#ffffff' : '#042f24',
                        textShadow: isDarkBg ? '0 3px 10px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.9)'
                      }}
                    >
                      {text.heroTitle3}
                    </span>
                    <span style={{ fontSize: '38px', marginLeft: '6px' }}>🍃</span>
                  </span>
                </h1>

                {/* Supporting Text */}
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

              {/* Central Glass Admin Login Card */}
              <div className="admin-card-glass" style={styles.cardContainer}>
                {/* Botanical Decorative Leaf Watermarks in Corners */}
                <div style={{ position: 'absolute', top: '6px', left: '6px', pointerEvents: 'none', opacity: 0.65 }}>
                  <svg width="54" height="54" viewBox="0 0 70 70" fill="none">
                    <path d="M8 8C26 12 40 28 35 52C16 48 6 32 8 8Z" fill="#86efac" fillOpacity="0.45" />
                    <path d="M8 8C20 22 26 36 35 52" stroke="#16a34a" strokeWidth="1.3" strokeLinecap="round" />
                    <path d="M18 20C27 22 30 28 32 35" stroke="#16a34a" strokeWidth="1.1" strokeLinecap="round" />
                    <path d="M12 28C20 32 24 40 26 44" stroke="#16a34a" strokeWidth="1" strokeLinecap="round" />
                    <path d="M22 10C35 15 48 10 54 22C44 26 32 22 22 10Z" fill="#a7f3d0" fillOpacity="0.4" />
                  </svg>
                </div>
                <div style={{ position: 'absolute', top: '6px', right: '6px', pointerEvents: 'none', opacity: 0.65, transform: 'scaleX(-1)' }}>
                  <svg width="54" height="54" viewBox="0 0 70 70" fill="none">
                    <path d="M8 8C26 12 40 28 35 52C16 48 6 32 8 8Z" fill="#86efac" fillOpacity="0.45" />
                    <path d="M8 8C20 22 26 36 35 52" stroke="#16a34a" strokeWidth="1.3" strokeLinecap="round" />
                    <path d="M18 20C27 22 30 28 32 35" stroke="#16a34a" strokeWidth="1.1" strokeLinecap="round" />
                    <path d="M12 28C20 32 24 40 26 44" stroke="#16a34a" strokeWidth="1" strokeLinecap="round" />
                    <path d="M22 10C35 15 48 10 54 22C44 26 32 22 22 10Z" fill="#a7f3d0" fillOpacity="0.4" />
                  </svg>
                </div>
                <div style={{ position: 'absolute', bottom: '6px', left: '6px', pointerEvents: 'none', opacity: 0.5, transform: 'scaleY(-1)' }}>
                  <svg width="44" height="44" viewBox="0 0 70 70" fill="none">
                    <path d="M8 8C26 12 40 28 35 52C16 48 6 32 8 8Z" fill="#86efac" fillOpacity="0.4" />
                    <path d="M8 8C20 22 26 36 35 52" stroke="#16a34a" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </div>
                <div style={{ position: 'absolute', bottom: '6px', right: '6px', pointerEvents: 'none', opacity: 0.5, transform: 'rotate(180deg)' }}>
                  <svg width="44" height="44" viewBox="0 0 70 70" fill="none">
                    <path d="M8 8C26 12 40 28 35 52C16 48 6 32 8 8Z" fill="#86efac" fillOpacity="0.4" />
                    <path d="M8 8C20 22 26 36 35 52" stroke="#16a34a" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </div>
                
                {/* Blue Security Shield Avatar Badge */}
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '14px' }}>
                  <div style={styles.avatarCircle}>
                    <svg width="58" height="58" viewBox="0 0 100 100" fill="none">
                      <circle cx="50" cy="50" r="48" fill="#e0f2fe" />
                      <path
                        d="M50 18L74 28V50C74 66 63 79 50 84C37 79 26 66 26 50V28L50 18Z"
                        fill="#0284c7"
                      />
                      <circle cx="50" cy="46" r="6.5" fill="#ffffff" />
                      <path d="M47 48L45 61H55L53 48Z" fill="#ffffff" />
                    </svg>
                  </div>
                </div>

                {/* Title & Subtitle Matching Reference */}
                <h2 style={{ ...styles.cardTitle, letterSpacing: '-0.3px' }}>
                  {lang === 'en' ? (
                    <>
                      <span style={{ color: isDark ? '#f8fafc' : '#1e293b' }}>Admin </span>
                      <span style={{ color: isDark ? '#34d399' : '#047857' }}>Login</span>
                    </>
                  ) : (
                    <span style={{ color: isDark ? '#34d399' : '#047857' }}>{text.header}</span>
                  )}
                </h2>
                <p style={{ ...styles.cardSubtitle, color: isDark ? '#94a3b8' : '#64748b' }}>
                  {text.description}
                </p>

                {/* Error Box */}
                {error && (
                  <div style={styles.errorBox}>
                    <span>⚠️</span>
                    <span>{error}</span>
                  </div>
                )}

                {/* Standard Email/Password Form */}
                <form onSubmit={handleStandardLogin} style={{ width: '100%' }}>
                  {/* Admin Email */}
                  <div style={{ marginBottom: '14px' }}>
                    <div style={styles.inputWrap}>
                      <span style={styles.inputIcon}>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="2" y="4" width="20" height="16" rx="2" />
                          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                        </svg>
                      </span>
                      <input
                        type="email"
                        id="admin-email-input"
                        required
                        placeholder={text.emailLabel}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="admin-input-field"
                        style={styles.inputBox}
                      />
                    </div>
                  </div>

                  {/* Password with Lock and Eye Toggle */}
                  <div style={{ marginBottom: '14px' }}>
                    <div style={styles.inputWrap}>
                      <span style={styles.inputIcon}>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                      </span>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        id="admin-password-input"
                        required
                        placeholder={text.passwordLabel}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="admin-input-field"
                        style={{ ...styles.inputBox, paddingRight: '42px' }}
                      />
                      <button
                        type="button"
                        id="admin-toggle-pwd"
                        onClick={() => setShowPassword(!showPassword)}
                        style={styles.eyeBtn}
                        title={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                          </svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me & Forgot Password */}
                  <div style={styles.rememberRow}>
                    <label style={styles.rememberLabel}>
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        style={{ accentColor: '#0284c7', cursor: 'pointer', width: '16px', height: '16px' }}
                      />
                      <span style={{ color: isDark ? '#cbd5e1' : '#475569', fontSize: '13px', fontWeight: '500' }}>
                        {text.rememberMe}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(true)}
                      style={styles.forgotBtn}
                    >
                      {text.forgotPassword}
                    </button>
                  </div>

                  {/* Blue Secure Login Button */}
                  <button
                    type="submit"
                    id="admin-submit-btn"
                    disabled={loading}
                    className="admin-secure-btn"
                    style={styles.submitBtn}
                  >
                    <span>→</span>
                    <span>{loading ? text.loggingIn : text.loginBtn}</span>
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

                {/* Google Sign-in with ADMIN ONLY badge matching Reference */}
                <div style={{ width: '100%', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                      <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={() => setError(text.googleFail)}
                        useOneTap={false}
                        theme={isDark ? 'filled_black' : 'outline'}
                        size="large"
                        width="100%"
                        text="signin_with"
                        shape="rectangular"
                      />
                    </div>
                    <div style={styles.adminOnlyTag}>
                      {text.adminOnly}
                    </div>
                  </div>
                </div>

                {/* Security Notice Box */}
                <div
                  style={{
                    ...styles.securityNoteBox,
                    background: isDark ? 'rgba(2, 132, 199, 0.12)' : '#f0f9ff',
                    borderColor: isDark ? 'rgba(56, 189, 248, 0.25)' : '#bae6fd'
                  }}
                >
                  <span style={{ fontSize: '14px', flexShrink: 0 }}>🔒</span>
                  <span style={{ color: isDark ? '#93c5fd' : '#0369a1', fontSize: '11.5px', fontWeight: '600' }}>
                    {text.securityNotice}
                  </span>
                </div>

                {/* In-Card Language Switcher Matching Reference */}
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
              <div className="admin-hero-spacer" style={styles.heroSpacer} aria-hidden="true" />
            </div>
          </main>

          {/* ==================================================== */}
          {/* 3. FOUR BENEFIT PILLARS STRIP                        */}
          {/* ==================================================== */}
          <section style={styles.benefitSection} className="benefit-section-wrap">
            <div
              className="admin-benefit-strip"
              style={{
                ...styles.benefitStrip,
                background: isDarkBg ? 'rgba(6, 40, 30, 0.88)' : 'rgba(255, 255, 255, 0.92)',
                borderColor: isDarkBg ? 'rgba(52, 211, 153, 0.25)' : 'rgba(255, 255, 255, 0.85)'
              }}
            >
              {[
                {
                  icon: (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                  ),
                  title: text.strip1Title,
                  sub: text.strip1Sub
                },
                {
                  icon: (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <ellipse cx="12" cy="5" rx="9" ry="3" />
                      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
                      <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3" />
                    </svg>
                  ),
                  title: text.strip2Title,
                  sub: text.strip2Sub
                },
                {
                  icon: (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="20" x2="18" y2="10" />
                      <line x1="12" y1="20" x2="12" y2="4" />
                      <line x1="6" y1="20" x2="6" y2="14" />
                    </svg>
                  ),
                  title: text.strip3Title,
                  sub: text.strip3Sub
                },
                {
                  icon: (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  ),
                  title: text.strip4Title,
                  sub: text.strip4Sub
                }
              ].map((col, idx) => (
                <div
                  key={idx}
                  id={`admin-feature-pillar-${idx + 1}`}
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
              className="admin-footer-bar"
              style={{
                ...styles.footerBar,
                backgroundColor: isDark ? '#021810' : '#044e3a'
              }}
            >
              {/* Left corner leaf */}
              <div style={{ opacity: 0.7 }}>
                <span style={{ fontSize: '22px', userSelect: 'none' }} title="Nature Leaf">🍃</span>
              </div>

              {/* Copyright */}
              <div id="footer-copyright-text" style={styles.copyrightText}>
                {text.copyright}
              </div>

              {/* Links */}
              <div className="footer-links-wrap" style={styles.footerLinksWrap}>
                <span
                  id="admin-footer-privacy-link"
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
                  id="admin-footer-terms-link"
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
                  id="admin-footer-support-link"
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
        {/* 5. MODALS (FORGOT PASSWORD & POLICIES)               */}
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
              <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '10px' }}>
                🔒 {text.forgotTitle}
              </h3>
              <p style={{ fontSize: '13.5px', lineHeight: '1.6', color: isDark ? '#cbd5e1' : '#475569', marginBottom: '20px' }}>
                {text.forgotNotice}
              </p>
              <div style={{ textAlign: 'right' }}>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  style={styles.confirmBtn}
                >
                  {text.close}
                </button>
              </div>
            </div>
          </div>
        )}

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
    </GoogleOAuthProvider>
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
    padding: '16px 48px',
    position: 'relative',
    zIndex: 30,
    flexWrap: 'wrap',
    gap: '16px'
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
    backgroundColor: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 14px rgba(6, 78, 59, 0.22)',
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
    gap: '6px',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    backdropFilter: 'blur(12px)',
    border: '1.5px solid rgba(226, 232, 240, 0.85)',
    borderRadius: '9999px',
    padding: '4px 8px',
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
  },
  navLinkItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 16px',
    borderRadius: '9999px',
    fontSize: '13px',
    fontWeight: '600',
    textDecoration: 'none',
    transition: 'all 0.18s ease',
    cursor: 'pointer'
  },
  toolbarPillBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 16px',
    borderRadius: '9999px',
    border: '1px solid',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600',
    backdropFilter: 'blur(10px)',
    transition: 'all 0.2s ease'
  },
  dropdownMenu: {
    position: 'absolute',
    top: 'calc(100% + 8px)',
    right: 0,
    borderRadius: '12px',
    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
    padding: '6px',
    zIndex: 100,
    minWidth: '120px',
    border: '1px solid rgba(52, 211, 153, 0.3)'
  },
  dropdownOptionBtn: {
    width: '100%',
    padding: '8px 14px',
    borderRadius: '8px',
    border: 'none',
    textAlign: 'left',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  themeTogglePill: {
    display: 'flex',
    alignItems: 'center',
    borderRadius: '9999px',
    padding: '2px',
    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.06)'
  },
  themeToggleBtn: {
    padding: '5px 9px',
    borderRadius: '9999px',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.18s ease'
  },
  bgPopoverPanel: {
    position: 'absolute',
    top: 'calc(100% + 10px)',
    right: 0,
    width: '340px',
    borderRadius: '16px',
    padding: '16px',
    zIndex: 100
  },
  popoverCloseBtn: {
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    border: 'none',
    background: 'rgba(100, 116, 139, 0.15)',
    color: '#64748b',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  popoverSubhead: {
    fontSize: '11px',
    fontWeight: '800',
    letterSpacing: '0.4px',
    textTransform: 'uppercase',
    marginBottom: '8px'
  },
  modeChoiceCard: {
    borderRadius: '10px',
    padding: '10px 6px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '3px',
    cursor: 'pointer'
  },
  checkMarkBadge: {
    position: 'absolute',
    top: '3px',
    right: '3px',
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
    alignItems: 'center',
    marginTop: '4px'
  },
  heroSubtitle: {
    fontSize: '16px',
    lineHeight: '1.5',
    fontWeight: '600',
    maxWidth: '380px',
    marginTop: '12px'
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
    backgroundColor: '#e0f2fe',
    border: '2.5px solid #38bdf8',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 16px rgba(2, 132, 199, 0.25)'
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
    left: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#94a3b8'
  },
  inputBox: {
    width: '100%',
    padding: '11px 12px 11px 38px',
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
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0
  },
  rememberRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '16px'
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
    color: '#0284c7',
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
    boxShadow: '0 4px 14px rgba(2, 132, 199, 0.35)'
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
  adminOnlyTag: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '3px 10px',
    borderRadius: '6px',
    background: '#0284c7',
    color: '#ffffff',
    fontSize: '10.5px',
    fontWeight: '800',
    letterSpacing: '0.4px',
    pointerEvents: 'none',
    whiteSpace: 'nowrap',
    flexShrink: 0
  },
  securityNoteBox: {
    border: '1px solid',
    borderRadius: '10px',
    padding: '9px 12px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '14px'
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
    width: '42px',
    height: '42px',
    borderRadius: '50%',
    background: '#044e3a',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    boxShadow: '0 2px 8px rgba(4, 78, 58, 0.3)'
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
  confirmBtn: {
    padding: '8px 18px',
    borderRadius: '8px',
    border: 'none',
    background: '#0284c7',
    color: '#ffffff',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '700'
  }
};

export default AdminLogin;