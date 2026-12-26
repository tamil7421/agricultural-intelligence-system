import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import AdminRoute from './components/AdminRoute';
import NotFound from './pages/NotFound';
import ModuleAccessGuard from './components/ModuleAccessGuard';
import PageLoader from './components/PageLoader';
import FarmerBanner from './components/FarmerBanner';
import CropNutrientBanner from './components/CropNutrientBanner';
import CropDiseaseBanner from './components/CropDiseaseBanner';
import ProductsBanner from './components/ProductsBanner';
import { apiFetch } from './utils/apiFetch';
import { API_BASE_URL } from './config/apiConfig';

const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const CropDiseaseDetector = lazy(() => import('./components/CropDiseaseDetector'));
const CropNutrientManagement = lazy(() => import('./components/CropNutrientManagement'));
const FarmerDashboard = lazy(() => import('./components/FarmerDashboard'));
const CropCalendarPlanner = lazy(() => import('./components/CropCalendarPlanner'));
const HarvestPostHarvest = lazy(() => import('./components/HarvestPostHarvest'));
const AgriculturalWasteManagement = lazy(() => import('./components/AgriculturalWasteManagement'));

const Chatbot = lazy(() => import('./Chatbot')); 
const Weather = lazy(() => import('./Weather')); 
const Schemes = lazy(() => import('./Schemes'));
const Report = lazy(() => import('./Report'));
const Products = lazy(() => import('./Products'));
const Market = lazy(() => import('./Market'));
const FarmerSettings = lazy(() => import('./components/FarmerSettings'));
import FarmerLogin from './pages/FarmerLogin';
import AdminLogin from './pages/AdminLogin';
import FarmerRegister from './pages/FarmerRegister';
import LoginSelection from './pages/LoginSelection';

const ProtectedFarmerDashboard = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const SessionUpgradeListener = () => {
  const navigate = useNavigate();
  useEffect(() => {
    const handleUpgrade = (e) => {
      if (e.detail && typeof e.detail.markHandled === 'function') {
        e.detail.markHandled();
      }
      const currentPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');
      if (currentPath !== '/login') {
        navigate('/login');
      }
    };
    window.addEventListener('session-upgrade-required', handleUpgrade);
    return () => window.removeEventListener('session-upgrade-required', handleUpgrade);
  }, [navigate]);
  return null;
};

function App() {
  const getInitialTab = () => {
    const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    if (path === '/disease' || path === '/detection') return 'detection';
    if (path === '/crop-recommendation' || path === '/recommendation' || path === '/crop-nutrient-management') return 'recommendation';
    if (path === '/fertilizer-recommendation' || path === '/fertilizer') return 'fertilizer';
    if (path === '/crop-calendar' || path === '/calendar') return 'calendar';
    if (path === '/harvest') return 'harvest';
    if (path === '/agricultural-waste' || path === '/waste') return 'waste';
    if (path === '/weather') return 'weather';
    if (path === '/schemes') return 'schemes';
    if (path === '/ai-assistant' || path === '/chatbot') return 'chatbot';
    if (path === '/products') return 'products';
    if (path === '/market') return 'market';
    if (path === '/report' || path === '/reports') return 'report';
    if (path === '/settings') return 'settings';
    return 'dashboard';
  };

  const [activeTab, setActiveTab] = useState(getInitialTab);

  const handleFarmerTabChange = (tabId) => {
    const normalizedTab = tabId === 'crop-nutrient' ? 'recommendation' : tabId;
    setActiveTab(normalizedTab);
    if (normalizedTab === 'report') setShowReport(false);
    setIsMobileMenuOpen(false);
    const pathMap = {
      dashboard: '/',
      detection: '/disease',
      recommendation: '/crop-recommendation',
      fertilizer: '/fertilizer-recommendation',
      calendar: '/crop-calendar',
      harvest: '/harvest',
      waste: '/agricultural-waste',
      weather: '/weather',
      schemes: '/schemes',
      chatbot: '/ai-assistant',
      products: '/products',
      market: '/market',
      report: '/report',
      settings: '/settings'
    };
    if (pathMap[normalizedTab] && window.location.pathname !== pathMap[normalizedTab]) {
      window.history.pushState({}, '', pathMap[normalizedTab]);
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      setActiveTab(getInitialTab());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []); 
  const [lang, setLang] = useState('en'); 
  const userTouchedLang = useRef(false);
  const [aiQuestion, setAiQuestion] = useState('');

  const handleToggleLanguage = () => {
    userTouchedLang.current = true;
    setLang(prev => prev === 'en' ? 'ta' : 'en');
  };

  const formatFarmerName = (name) => {
    if (!name) return '';
    const trimmed = String(name).trim();
    if (trimmed.length > 2 && trimmed === trimmed.toUpperCase()) {
      return trimmed.split(' ').map(w => w.length > 1 ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w).join(' ');
    }
    return trimmed;
  };

  const [farmerDisplayName, setFarmerDisplayName] = useState(localStorage.getItem('name') || '');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef(null);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsProfileDropdownOpen(false);
  }, [activeTab]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target)) {
        setIsProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const [selectedFile, setSelectedFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Track fields the farmer has manually edited so saved farm details or weather updates never overwrite manual choices
  const userTouchedCropFields = useRef({
    soilType: false,
    season: false,
    temperature: false,
    rainfall: false
  });

  // Track fields the farmer has manually edited in the fertilizer form
  const userTouchedFertFields = useRef({
    cropName: false,
    soilType: false,
    nitrogen: false,
    phosphorus: false,
    potassium: false
  });

  // Helper to map saved farm soil type to crop form options ('clay', 'sandy', 'black', 'loamy')
  const mapSavedSoilType = (savedSoil) => {
    if (!savedSoil || typeof savedSoil !== 'string') return null;
    const s = savedSoil.toLowerCase();
    if (s.includes('clay')) return 'clay';
    if (s.includes('sandy') || s.includes('sand')) return 'sandy';
    if (s.includes('black')) return 'black';
    if (s.includes('loam')) return 'loamy';
    return null;
  };

  const [cropInputs, setCropInputs] = useState({
    soilType: 'clay', season: 'kharif', temperature: '', rainfall: ''
  });
  const [cropResult, setCropResult] = useState(null);
  const [cropLoading, setCropLoading] = useState(false);

  const [fertInputs, setFertInputs] = useState({
    cropName: '', soilType: 'clay', nitrogen: '', phosphorus: '', potassium: ''
  });
  const [fertResult, setFertResult] = useState(null);
  const [fertLoading, setFertLoading] = useState(false);
  const [transferredFertContext, setTransferredFertContext] = useState(null);
  const [expandedGroups, setExpandedGroups] = useState({
    cropManagement: true,
    farmOperations: true,
    farmSupport: true,
    managementReports: true
  });
  const toggleSidebarGroup = (groupKey) => {
    setExpandedGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  const [schemes, setSchemes] = useState([]);
  const [schemesLoading, setSchemesLoading] = useState(false);
  const [schemeCategory, setSchemeCategory] = useState('');

  const [reportWeather, setReportWeather] = useState(null);
  const [advisory, setAdvisory] = useState(null);

  const [showReport, setShowReport] = useState(false); 
  const [products, setProducts] = useState([]); 
  const [productsLoading, setProductsLoading] = useState(false); 
  const [productsError, setProductsError] = useState(false); 
  const [productCategory, setProductCategory] = useState('all');
  const [productSortBy, setProductSortBy] = useState('relevant');

  // Market & Price Insights Shared Live Data (Step 15 Integration)
  const [liveMarketData, setLiveMarketData] = useState(null); 

  // Authenticated Farmer Settings Integration (Step 10A)
  const [farmerProfile, setFarmerProfile] = useState(null);
  const [farmDetails, setFarmDetails] = useState(null);
  const [farmerPreferences, setFarmerPreferences] = useState(null);
  const [farmerMyData, setFarmerMyData] = useState(null);

  // Real-Time Farmer Dashboard Data State (Live Metrics, Real Sync & Timers)
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardLastUpdated, setDashboardLastUpdated] = useState(null);
  const [dashboardError, setDashboardError] = useState(null);
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [dashboardMarketItem, setDashboardMarketItem] = useState(null);
  const [dashboardProducts, setDashboardProducts] = useState([]);

  // Tamil Nadu 38 District Coordinate Map for Real-Time Open-Meteo Weather
  const TN_DISTRICT_COORDS = {
    ariyalur: { lat: 11.1393, lon: 79.0711, en: 'Ariyalur', ta: 'அரியலூர்' },
    chengalpattu: { lat: 12.6819, lon: 79.9788, en: 'Chengalpattu', ta: 'செங்கல்பட்டு' },
    chennai: { lat: 13.0827, lon: 80.2707, en: 'Chennai', ta: 'சென்னை' },
    coimbatore: { lat: 11.0168, lon: 76.9558, en: 'Coimbatore', ta: 'கோயம்புத்தூர்' },
    cuddalore: { lat: 11.7480, lon: 79.7714, en: 'Cuddalore', ta: 'கடலூர்' },
    dharmapuri: { lat: 12.1211, lon: 78.1582, en: 'Dharmapuri', ta: 'தருமபுரி' },
    dindigul: { lat: 10.3673, lon: 77.9803, en: 'Dindigul', ta: 'திண்டுக்கல்' },
    erode: { lat: 11.3410, lon: 77.7172, en: 'Erode', ta: 'ஈரோடு' },
    kallakurichi: { lat: 11.7383, lon: 78.9625, en: 'Kallakurichi', ta: 'கள்ளக்குறிச்சி' },
    kanchipuram: { lat: 12.8342, lon: 79.7036, en: 'Kanchipuram', ta: 'காஞ்சிபுரம்' },
    kanyakumari: { lat: 8.0883, lon: 77.5385, en: 'Kanyakumari', ta: 'கன்னியாகுமரி' },
    karur: { lat: 10.9601, lon: 78.0766, en: 'Karur', ta: 'கரூர்' },
    krishnagiri: { lat: 12.5186, lon: 78.2137, en: 'Krishnagiri', ta: 'கிருஷ்ணகிரி' },
    madurai: { lat: 9.9252, lon: 78.1198, en: 'Madurai', ta: 'மதுரை' },
    mayiladuthurai: { lat: 11.1085, lon: 79.6534, en: 'Mayiladuthurai', ta: 'மயிலாடுதுறை' },
    nagapattinam: { lat: 10.7672, lon: 79.8449, en: 'Nagapattinam', ta: 'நாகப்பட்டினம்' },
    namakkal: { lat: 11.2189, lon: 78.1674, en: 'Namakkal', ta: 'நாமக்கல்' },
    nilgiris: { lat: 11.4102, lon: 76.6950, en: 'Nilgiris', ta: 'நீலகிரி' },
    perambalur: { lat: 11.2342, lon: 78.8820, en: 'Perambalur', ta: 'பெரம்பலூர்' },
    pudukkottai: { lat: 10.3833, lon: 78.8001, en: 'Pudukkottai', ta: 'புதுக்கோட்டை' },
    ramanathapuram: { lat: 9.3639, lon: 78.8395, en: 'Ramanathapuram', ta: 'இராமநாதபுரம்' },
    ranipet: { lat: 12.9229, lon: 79.3329, en: 'Ranipet', ta: 'ராணிப்பேட்டை' },
    salem: { lat: 11.6643, lon: 78.1460, en: 'Salem', ta: 'சேலம்' },
    sivaganga: { lat: 9.8433, lon: 78.4809, en: 'Sivaganga', ta: 'சிவகங்கை' },
    tenkasi: { lat: 8.9594, lon: 77.3150, en: 'Tenkasi', ta: 'தென்காசி' },
    thanjavur: { lat: 10.7870, lon: 79.1378, en: 'Thanjavur', ta: 'தஞ்சாவூர்' },
    theni: { lat: 10.0104, lon: 77.4768, en: 'Theni', ta: 'தேனி' },
    thoothukudi: { lat: 8.7642, lon: 78.1348, en: 'Thoothukudi', ta: 'தூத்துக்குடி' },
    tiruchirappalli: { lat: 10.7905, lon: 78.7047, en: 'Tiruchirappalli', ta: 'திருச்சிராப்பள்ளி' },
    tirunelveli: { lat: 8.7139, lon: 77.7567, en: 'Tirunelveli', ta: 'திருநெல்வேலி' },
    tirupathur: { lat: 12.4925, lon: 78.5678, en: 'Tirupathur', ta: 'திருப்பத்தூர்' },
    tiruppur: { lat: 11.1085, lon: 77.3411, en: 'Tiruppur', ta: 'திருப்பூர்' },
    tiruvallur: { lat: 13.1432, lon: 79.9079, en: 'Tiruvallur', ta: 'திருவள்ளூர்' },
    tiruvannamalai: { lat: 12.2253, lon: 79.0747, en: 'Tiruvannamalai', ta: 'திருவண்ணாமலை' },
    tiruvarur: { lat: 10.7725, lon: 79.6365, en: 'Tiruvarur', ta: 'திருவாரூர்' },
    vellore: { lat: 12.9165, lon: 79.1325, en: 'Vellore', ta: 'வேலூர்' },
    viluppuram: { lat: 11.9401, lon: 79.4861, en: 'Viluppuram', ta: 'விழுப்புரம்' },
    virudhunagar: { lat: 9.5872, lon: 77.9514, en: 'Virudhunagar', ta: 'விருதுநகர்' }
  };

  const getDistrictCoordinates = (name) => {
    if (!name) return TN_DISTRICT_COORDS.salem;
    const key = String(name).trim().toLowerCase().replace(/[^a-z]/g, '');
    for (const [k, v] of Object.entries(TN_DISTRICT_COORDS)) {
      if (k === key || key.includes(k) || k.includes(key)) return v;
    }
    return TN_DISTRICT_COORDS.salem;
  };

  const getWmoWeatherInfo = (code, userLang = 'en') => {
    const map = {
      0: { en: 'Sunny / Clear Sky', ta: 'தெளிவான வானிலை', icon: '☀️' },
      1: { en: 'Mainly Clear', ta: 'பெரும்பாலும் தெளிவானது', icon: '🌤️' },
      2: { en: 'Partly Cloudy', ta: 'பகுதி மேகமூட்டம்', icon: '⛅' },
      3: { en: 'Overcast', ta: 'முழு மேகமூட்டம்', icon: '☁️' },
      45: { en: 'Foggy', ta: 'பனிமூட்டம்', icon: '🌫️' },
      48: { en: 'Rime Fog', ta: 'அடர்பனி மூட்டம்', icon: '🌫️' },
      51: { en: 'Light Drizzle', ta: 'லேசான தூறல்', icon: '🌦️' },
      53: { en: 'Moderate Drizzle', ta: 'மிதமான தூறல்', icon: '🌦️' },
      55: { en: 'Dense Drizzle', ta: 'கனமான தூறல்', icon: '🌧️' },
      61: { en: 'Slight Rain', ta: 'லேசான மழை', icon: '🌧️' },
      63: { en: 'Moderate Rain', ta: 'மிதமான மழை', icon: '🌧️' },
      65: { en: 'Heavy Rain', ta: 'கனமழை', icon: '🌧️' },
      71: { en: 'Light Snow', ta: 'பனிப்பொழிவு', icon: '🌨️' },
      80: { en: 'Rain Showers', ta: 'மழைத்தூறல்', icon: '🌦️' },
      81: { en: 'Moderate Showers', ta: 'மிதமான மழைத்தூறல்', icon: '🌧️' },
      82: { en: 'Violent Showers', ta: 'கனமழை பொழிவு', icon: '⛈️' },
      95: { en: 'Thunderstorm', ta: 'இடியுடன் கூடிய மழை', icon: '⛈️' },
      96: { en: 'Thunderstorm with Hail', ta: 'ஆலங்கட்டி இடிமழை', icon: '⛈️' }
    };
    const item = map[code] || { en: 'Clear Sky', ta: 'தெளிவான வானிலை', icon: '☀️' };
    return {
      condition: userLang === 'ta' ? item.ta : item.en,
      icon: item.icon
    };
  };

  // 1. Fetch live Open-Meteo weather for farmer's active district
  const fetchLiveWeather = async (customDistrict) => {
    try {
      const target = customDistrict || farmerProfile?.district || farmDetails?.district || 'Salem';
      const coords = getDistrictCoordinates(target);
      const res = await fetch(`${API_BASE_URL}/api/weather?latitude=${coords.lat}&longitude=${coords.lon}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.current) {
          const wmo = getWmoWeatherInfo(data.current.weatherCode, lang);
          data.districtEn = coords.en;
          data.districtTa = coords.ta;
          data.condition = wmo.condition;
          data.weatherIcon = wmo.icon;
          data.lastFetchedAt = new Date();
          setReportWeather(data);
        }
      }
    } catch (err) {
      console.warn('Live weather fetch warning:', err.message);
    }
  };

  // 2. Fetch authenticated farmer dashboard summary (Live KPIs, Farm Profile, Activities, Notifications)
  const fetchDashboardSummary = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      setDashboardLoading(true);
      const res = await apiFetch(`${API_BASE_URL}/api/users/dashboard-summary`, {
        headers: { 'Authorization': `Bearer ${token}`, 'x-auth-token': token }
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setDashboardData(json.data);
          setUnreadNotifications(json.data.unreadNotifications || 0);
          setDashboardLastUpdated(new Date());
          setDashboardError(null);
        }
      } else {
        setDashboardError('Failed to retrieve dashboard metrics.');
      }
    } catch (err) {
      console.warn('Dashboard summary error:', err.message);
      setDashboardError(err.message);
    } finally {
      setDashboardLoading(false);
    }
  };

  // 3. Fetch real market snapshot for farmer's crop & district
  const fetchMarketSnapshot = async () => {
    try {
      const target = farmerProfile?.district || farmDetails?.district || 'Salem';
      const res = await fetch(`${API_BASE_URL}/api/market/live?district=${encodeURIComponent(target)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.commodities) && data.commodities.length > 0) {
          const farmerCrop = (farmDetails?.mainCrops?.[0] || farmerProfile?.farmDetails?.mainCrops?.[0] || '').toLowerCase();
          const match = data.commodities.find(c => farmerCrop && c.commodity.toLowerCase().includes(farmerCrop.split(' ')[0])) || data.commodities[0];
          setDashboardMarketItem(match);
        }
      }
    } catch (err) {
      console.warn('Market snapshot error:', err.message);
    }
  };

  // 4. Fetch real products snapshot from database
  const fetchProductsSnapshot = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/products?limit=4`);
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.products || []);
        if (list.length > 0) {
          setDashboardProducts(list.slice(0, 4));
        }
      }
    } catch (err) {
      console.warn('Products snapshot error:', err.message);
    }
  };

  // 5. Unified Manual Refresh Handler
  const handleManualRefresh = async () => {
    setDashboardLoading(true);
    await Promise.allSettled([
      fetchLiveWeather(),
      fetchDashboardSummary(),
      fetchMarketSnapshot(),
      fetchProductsSnapshot()
    ]);
    setDashboardLoading(false);
    setDashboardLastUpdated(new Date());
  };

  // Fetch farmer profile settings on mount and trigger dashboard real-time data sync
  useEffect(() => {
    const fetchFarmerSettings = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
        const headers = { 'Authorization': `Bearer ${token}`, 'x-auth-token': token };
        const [resProf, resFarm, resPref, resMyData] = await Promise.allSettled([
          apiFetch(`${API_BASE_URL}/api/users/profile`, { headers }),
          apiFetch(`${API_BASE_URL}/api/users/farm-details`, { headers }),
          apiFetch(`${API_BASE_URL}/api/users/preferences`, { headers }),
          apiFetch(`${API_BASE_URL}/api/users/my-data`, { headers })
        ]);
        if (resProf.status === 'fulfilled' && resProf.value.ok) {
          const d = await resProf.value.json();
          if (d.success && d.profile) {
            setFarmerProfile(d.profile);
            if (d.profile.name) {
              setFarmerDisplayName(d.profile.name);
              localStorage.setItem('name', d.profile.name);
            }
            if (d.profile.district) {
              fetchLiveWeather(d.profile.district);
            }
          }
        }
        if (resFarm.status === 'fulfilled' && resFarm.value.ok) {
          const d = await resFarm.value.json();
          if (d.success && d.farmDetails) setFarmDetails(d.farmDetails);
        }
        if (resPref.status === 'fulfilled' && resPref.value.ok) {
          const d = await resPref.value.json();
          if (d.success && d.preferences) {
            setFarmerPreferences(d.preferences);
            if (!userTouchedLang.current && d.preferences.language) {
              setLang(d.preferences.language);
            }
          }
        }
        if (resMyData.status === 'fulfilled' && resMyData.value.ok) {
          const d = await resMyData.value.json();
          if (d.success && d.myData) setFarmerMyData(d.myData);
        }
      } catch (err) {
        console.warn('Farmer settings integration fetch warning:', err.message);
      }
    };
    fetchFarmerSettings();
    fetchDashboardSummary();
    fetchMarketSnapshot();
    fetchProductsSnapshot();
  }, []);

  // Set up periodic real-time polling intervals with cleanup on unmount
  useEffect(() => {
    // 1. Live second ticking clock (1s)
    const clockTimer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);

    // 2. Weather refresh every 10 minutes (600,000 ms)
    const weatherTimer = setInterval(() => {
      fetchLiveWeather();
    }, 600000);

    // 3. Dashboard metrics, activities & notifications every 45 seconds (45,000 ms)
    const dashboardTimer = setInterval(() => {
      fetchDashboardSummary();
    }, 45000);

    // 4. Market prices every 5 minutes (300,000 ms)
    const marketTimer = setInterval(() => {
      fetchMarketSnapshot();
    }, 300000);

    return () => {
      clearInterval(clockTimer);
      clearInterval(weatherTimer);
      clearInterval(dashboardTimer);
      clearInterval(marketTimer);
    };
  }, [farmerProfile?.district, farmDetails?.district, lang]);

  const fetchFarmerMyData = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await apiFetch(`${API_BASE_URL}/api/users/my-data`, {
        headers: { 'Authorization': `Bearer ${token}`, 'x-auth-token': token }
      });
      if (res.ok) {
        const d = await res.json();
        if (d.success && d.myData) setFarmerMyData(d.myData);
      }
    } catch (err) {
      console.warn('Farmer my-data refresh warning:', err.message);
    }
  };

  // Refresh dashboard metrics and module history immediately whenever a new module analysis result is produced
  useEffect(() => {
    if (result || cropResult || fertResult) {
      fetchDashboardSummary();
      fetchFarmerMyData();
    }
  }, [result, cropResult, fertResult]);

  const t = {
    en: {
      appTitle: "Agricultural Intelligence System", tabDashboard: "Dashboard", tabDetection: "Crop Disease Detector", tabRecommendation: "Crop Recommendation", tabFertilizer: "Fertilizer Recommendation", tabCropNutrient: "Crop & Nutrient Management", tabCalendar: "Crop Calendar & Activity Planner", tabHarvest: "Harvest & Post-Harvest Management", tabWaste: "Agricultural Waste Management", grpCropMgmt: "Crop Management", grpFarmOps: "Farm Operations", grpFarmSupport: "Farm Support", grpMgmtReports: "Management & Reports", tabChatbot: "AI Assistant", langBtn: "தமிழ்",
      tabSchemes: "Government Schemes", tabWeather: "Weather Updates", tabReport: "Smart Report", tabProducts: "Product Recommendation", tabMarket: "Market & Price Insights", tabSettings: "Settings",
      btnGenerateReport: "Generate Smart Farmer Report", reportHeading: "AI Smart Farmer Report", reportDesc: "Compile all your agricultural data, recommendations, and live weather into a single professional dashboard.", 
      farmerName: "Farmer", farmerLoc: "Salem, Tamil Nadu",
      heroSub: "Detect Diseases Early | Get Expert Recommendations | Increase Yield",
      featAI: "AI-Powered Detection", featInstant: "Instant Analysis", featExpert: "Expert Solutions", featYield: "Higher Yield Better Profit",
      heroMotto1: "Healthy Plants", heroMotto2: "Prosperous Farmers", heroMotto3: "Brighter Tomorrow",
      uploadLeaf: "Upload Leaf Image for Analysis", uploadSub: "Upload a clear image of the affected leaf (JPG, PNG). Our AI will analyze the disease and provide instant recommendations.", 
      dragDrop: "Drag & Drop an Image Here", lblOr: "or", btnChooseFile: "Choose File", lblSelected: "Selected", supportsText: "Supports: JPG, PNG | Max size: 5MB", aiNote: "Our AI will detect the disease and show detailed results",
      btnAnalyze: "Analyze Leaf", btnAnalyzing: "Analyzing Leaf...", detSuccess: "Analysis Result", pathogenNote: "AI identified primary pathogen/condition.",
      lblCropName: "Crop Affected", lblStatus: "Status / Disease", lblConfidence: "Confidence Score",
      lblSymptoms: "Symptoms", lblCauses: "Possible Causes", lblTreatments: "Treatment Recommendations", lblPrevention: "Prevention Methods", lblPrecautions: "Farmer Precautions",
      proTip: "Pro Tip: Early detection and proper management can increase your crop yield by up to 30%!",
      lblScientificName: "Botanical / Scientific Name",
      lblCropConfidence: "Crop Match",
      lblDiseaseConfidence: "Disease Confidence",
      lblHealthConfidence: "Health Score",
      lblProvisionalScore: "Provisional Confidence",
      statusHealthy: "Healthy Crop",
      statusDiseaseDetected: "Disease Detected",
      statusAmbiguous: "Ambiguous Pathogen Evidence",
      statusLowConfidence: "Low Confidence Diagnosis",
      statusInconclusive: "Inconclusive Health Indicators",
      statusNonPlant: "Non-Plant Subject Detected",
      statusUncertainCrop: "Uncertain Crop Identification",
      lblAlternativeCandidates: "Alternative Botanical Candidates",
      lblCompetingDiseases: "Competing Pathogen Candidates",
      lblAmbiguousNotice: "Multiple pathogens share similar visual symptoms on this foliage. Inspect physical leaf surfaces and consult local agricultural extension officers before chemical application.",
      lblLowConfNotice: "Visual diagnosis is below the provisional confidence threshold. Re-examine symptoms or capture a sharper macro-photograph before applying chemical treatments.",
      lblInconclusiveNotice: "The leaf exhibits signs of potential physiological stress or nutrient imbalance, but no specific pathogen could be confirmed. Assess soil and watering conditions.",
      lblUnmappedDiseaseNotice: "Crop-specific chemical recommendations are unavailable in the local database for this pathogen. Avoid unverified chemical treatments.",
      errDetectionTitle: "Diagnosis Service Notification",
      btnRetryDetection: "Upload New Photo",
      
      enterDetails: "Enter Agricultural Details", cropSub: "Provide your field information to get the best crop recommendation using AI.", needHelp: "Need Help?",
      lblSoil: "Soil Type", lblSeason: "Season", lblTemp: "Temperature (°C)", lblRain: "Rainfall (mm)", btnRecommend: "Get Recommendation", btnCalculating: "Calculating...",
      optClay: "Clay Soil", optSandy: "Sandy Soil", optBlack: "Cotton/Black Soil", optLoamy: "Loamy Soil", optKharif: "Kharif (Monsoon)", optRabi: "Rabi (Winter)", optZaid: "Zaid (Summer)",
      resRecommendedCrop: "Recommended Crop:", 
      cropResultDesc1: "Based on your soil type, climate, and seasonal conditions, ", 
      cropResultDesc2: " is the most suitable crop for your field.",
      lblConfidenceScore: "Confidence Score", lblBestMatch: "Best Match",
      resSuitableCond: "Suitable Conditions", resWhyCrop: "Why this Crop?", resBasicInfo: "Basic Growing Information",
      resExpectedYield: "Expected Yield & Profit", lblAvgYield: "Average Yield", lblMarketPrice: "Market Price", lblEstIncome: "Estimated Income", notAvailable: "N/A",

      lblSowingDepth: "Sowing Depth", lblSeedRate: "Seed Rate", lblIrrigation: "Irrigation", lblDuration: "Duration", lblHarvestTime: "Harvest Time",

      lblN: "Nitrogen (N):", lblP: "Phosphorus (P):", lblK: "Potassium (K):", btnFertRecommend: "Get Fertilizer Plan", btnFertCalculating: "Calculating Plan...",
      resRecommendedFert: "Recommended Fertilizer:", resFertType: "Fertilizer Type", resFertReason: "Reason for Recommendation", resFertApp: "Application Method",
      lblSchemesHeader: "Verified Government Schemes", lblFilterCategory: "Filter by Category:", lblFilterAll: "All Categories", lblGovtLevel: "Government Level:", lblEligibility: "Eligibility:", lblBenefits: "Benefits:", lblDocuments: "Required Documents:", lblApply: "How to Apply:", btnOfficialSite: "Visit Official Website", lblVerified: "Verified Source",
      headingProducts: "Recommended Products", lblPurpose: "Purpose:", lblDesc: "Description:", lblUsage: "Usage Information:", lblFertilizer: "Fertilizer", lblPesticide: "Pesticide",
      noProducts: "No Products Found.", errLoadProducts: "Unable to Load Products.", btnViewProduct: "View Product", btnBuyProduct: "Buy Product", btnViewRecommendedProducts: "View Recommended Products", lblAutoLinked: "Auto-Linked from Diagnosis:", needTreatments: "Need to purchase treatments for this exact disease?",
      btnGetFertilizer: "Plan Fertilizer for this Crop", fertSubNote: "Get a customized fertilizer recommendation based on soil nutrients and crop stage.", lblAutoLinkedCrop: "Auto-Linked from Recommendation:", needFertilizer: "Need a fertilizer plan for this crop?", lblAutoLinkedScheme: "Auto-Linked Scheme Category:", lblAdvisoryHeader: "Smart Agricultural Advisory", btnLogout: "Logout",
      
      footerCol1: "Healthy Crops", footerCol1Sub: "Prosperous Farmers",
      footerCol2: "10,000+", footerCol2Sub: "Farmers Supported",
      footerCol3: "Better Yield", footerCol3Sub: "Sustainable Future",
      footerMotto1: "Grow Smart", footerMotto2: "Farm Better"
    },
    ta: {
      appTitle: "வேளாண் நுண்ணறிவு அமைப்பு", tabDashboard: "முகப்பு", tabDetection: "பயிர் நோய் கண்டறிதல்", tabRecommendation: "பயிர் பரிந்துரை", tabFertilizer: "உரப் பரிந்துரை", tabCropNutrient: "பயிர் & ஊட்டச்சத்து மேலாண்மை", tabCalendar: "பயிர் நாள்காட்டி & செயல்பாடு", tabHarvest: "அறுவடை & பிந்தைய மேலாண்மை", tabWaste: "வேளாண் கழிவு மேலாண்மை", grpCropMgmt: "பயிர் மேலாண்மை", grpFarmOps: "பண்ணை செயல்பாடுகள்", grpFarmSupport: "பண்ணை ஆதரவு", grpMgmtReports: "மேலாண்மை & அறிக்கைகள்", tabChatbot: "AI உதவியாளர்", langBtn: "English",
      tabSchemes: "அரசு திட்டங்கள்", tabWeather: "வானிலை", tabReport: "ஸ்மார்ட் அறிக்கை", tabProducts: "பொருள் பரிந்துரை", tabMarket: "சந்தை நிலவரம்", tabSettings: "அமைப்புகள்",
      btnGenerateReport: "ஸ்மார்ட் விவசாயி அறிக்கையை உருவாக்கு", reportHeading: "செயற்கை நுண்ணறிவு ஸ்மார்ட் விவசாயி அறிக்கை", reportDesc: "உங்கள் அனைத்து விவசாய தரவுகள், பரிந்துரைகள் மற்றும் நேரடி வானிலை தகவல்களை ஒரே தொழில்முறை டாஷ்போர்டில் தொகுக்கவும்.", 
      farmerName: "விவசாயி", farmerLoc: "சேலம், தமிழ்நாடு",
      heroSub: "நோய்களை முன்கூட்டியே கண்டறியுங்கள் | நிபுணர்களின் பரிந்துரைகளைப் பெறுங்கள் | மகசூலை அதிகரியுங்கள்",
      featAI: "AI மூலம் நோய் கண்டறிதல்", featInstant: "உடனடி பகுப்பாய்வு", featExpert: "நிபுணர் தீர்வுகள்", featYield: "அதிக மகசூல், சிறந்த லாபம்",
      heroMotto1: "ஆரோக்கியமான பயிர்கள்", heroMotto2: "வளமான விவசாயிகள்", heroMotto3: "பிரகாசமான எதிர்காலம்",
      uploadLeaf: "பகுப்பாய்வுக்கு இலையைப் பதிவேற்றவும்", uploadSub: "பாதிக்கப்பட்ட இலையின் தெளிவான படத்தை பதிவேற்றவும். எங்களின் AI நோயை பகுப்பாய்வு செய்து உடனடி பரிந்துரைகளை வழங்கும்.",
      dragDrop: "படத்தை இங்கே இழுத்து விடவும்", lblOr: "அல்லது", btnChooseFile: "கோப்பைத் தேர்ந்தெடுக்கவும்", lblSelected: "தேர்ந்தெடுக்கப்பட்டது", supportsText: "ஆதரிக்கப்படும் வடிவங்கள்: JPG, PNG | அதிகபட்ச அளவு: 5MB", aiNote: "எங்கள் AI நோயைக் கண்டறிந்து விரிவான முடிவுகளைக் காண்பிக்கும்",
      btnAnalyze: "பகுப்பாய்வு செய்", btnAnalyzing: "பகுப்பாய்வு செய்யப்படுகிறது...", detSuccess: "பகுப்பாய்வு முடிவு", pathogenNote: "முதன்மையான நோய் அல்லது பாதிப்பை AI கண்டறிந்துள்ளது.",
      lblCropName: "பாதிக்கப்பட்ட பயிர்", lblStatus: "நோய்", lblConfidence: "நம்பிக்கை அளவு",
      lblSymptoms: "அறிகுறிகள்", lblCauses: "சாத்தியமான காரணங்கள்", lblTreatments: "சிகிச்சை பரிந்துரைகள்", lblPrevention: "தடுப்பு முறைகள்", lblPrecautions: "முன்னெச்சரிக்கைகள்",
      proTip: "சிறப்புக் குறிப்பு: முன்கூட்டியே கண்டறிதல் மற்றும் சரியான நிர்வாகம் மூலம் உங்கள் பயிர் மகசூலை 30% வரை அதிகரிக்கலாம்!",
      lblScientificName: "தாவரவியல் / அறிவியல் பெயர்",
      lblCropConfidence: "பயிர் பொருத்தம்",
      lblDiseaseConfidence: "நோய் உறுதித்தன்மை",
      lblHealthConfidence: "ஆரோக்கிய அளவு",
      lblProvisionalScore: "தற்காலிக நம்பிக்கை அளவு",
      statusHealthy: "ஆரோக்கியமான பயிர்",
      statusDiseaseDetected: "நோய் கண்டறியப்பட்டது",
      statusAmbiguous: "தெளிவற்ற நோய் அறிகுறிகள்",
      statusLowConfidence: "குறைந்த நம்பிக்கை அளவு",
      statusInconclusive: "முடிவு செய்ய முடியாத தாவர ஆரோக்கியம்",
      statusNonPlant: "தாவரம் அல்லாத பொருள்",
      statusUncertainCrop: "பயிர் அடையாளம் நிச்சயமற்றது",
      lblAlternativeCandidates: "பிற தாவரவியல் சாத்தியங்கள்",
      lblCompetingDiseases: "ஒப்பிடக்கூடிய பிற நோய்கள்",
      lblAmbiguousNotice: "ஒத்த காட்சி அறிகுறிகளைக் கொண்ட பல நோய்கள் கண்டறியப்பட்டுள்ளன. மருந்தடிப்பதற்கு முன் வயலை நேரடியாகப் பரிசோதிக்கவும்.",
      lblLowConfNotice: "காட்சி ஆதாரங்கள் நோயறிதல் அளவுக்குக் குறைவாக உள்ளன. நடவடிக்கை எடுப்பதற்கு முன் கூடுதல் இலைகளைப் பரிசோதிக்கவும்.",
      lblInconclusiveNotice: "இலையில் சத்து குறைபாடு அல்லது சுற்றுச்சூழல் பாதிப்பு இருக்கலாம், ஆனால் குறிப்பிட்ட நோய் எதுவும் உறுதிப்படுத்தப்படவில்லை.",
      lblUnmappedDiseaseNotice: "இந்த நோய்க்கான அங்கீகரிக்கப்பட்ட பயிர் பாதுகாப்பு வழிகாட்டுதல் உள்ளூர் தரவுத்தளத்தில் தற்போது இல்லை. அங்கீகரிக்கப்படாத மருந்துகளைப் பயன்படுத்த வேண்டாம்.",
      errDetectionTitle: "பகுப்பாய்வு அறிவிப்பு",
      btnRetryDetection: "புதிய படத்தை பதிவேற்றவும்",
      
      enterDetails: "விவசாய விவரங்களை உள்ளிடவும்", cropSub: "AI மூலம் சிறந்த பயிர் பரிந்துரையைப் பெற உங்கள் வயல் விவரங்களை வழங்கவும்.", needHelp: "உதவி தேவையா?",
      lblSoil: "மண் வகை", lblSeason: "பருவம்", lblTemp: "வெப்பநிலை (°C)", lblRain: "மழையளவு (mm)", btnRecommend: "பயிர் பரிந்துரையை பெறுக", btnCalculating: "கணக்கிடப்படுகிறது...",
      optClay: "களிமண்", optSandy: "மணல்", optBlack: "கரிசல் மண்", optLoamy: "வண்டல் மண்", optKharif: "காரிஃப் (மழைக்காலம்)", optRabi: "ரபி (குளிர்காலம்)", optZaid: "சையத் (கோடைகாலம்)",
      resRecommendedCrop: "பரிந்துரைக்கப்படும் பயிர்:", 
      cropResultDesc1: "உங்கள் மண் வகை, தட்பவெப்ப நிலை மற்றும் பருவ காலங்களின் அடிப்படையில், ",
      cropResultDesc2: " உங்கள் வயலுக்கு மிகவும் உகந்தது.",
      lblConfidenceScore: "நம்பிக்கை அளவு", lblBestMatch: "சிறந்த பொருத்தம்",
      resSuitableCond: "உகந்த நிலைகள்", resWhyCrop: "ஏன் இந்தப் பயிர்?", resBasicInfo: "வளர்ப்பு முறை தகவல்கள்",
      resExpectedYield: "எதிர்பார்க்கப்படும் மகசூல் & லாபம்", lblAvgYield: "சராசரி மகசூல்", lblMarketPrice: "சந்தை விலை", lblEstIncome: "மதிப்பிடப்பட்ட வருமானம்", notAvailable: "தரவு இல்லை",

      lblSowingDepth: "விதைக்கும் ஆழம்", lblSeedRate: "விதை அளவு", lblIrrigation: "நீர்ப்பாசனம்", lblDuration: "கால அளவு", lblHarvestTime: "அறுவடை நேரம்",

      lblN: "தழைச்சத்து (N):", lblP: "மணிச்சத்து (P):", lblK: "சாம்பல் சத்து (K):", btnFertRecommend: "உரப் பரிந்துரையை பெறுக", btnFertCalculating: "கணக்கிடப்படுகிறது...",
      resRecommendedFert: "பரிந்துரைக்கப்படும் உரம்:", resFertType: "உரத்தின் வகை", resFertReason: "பரிந்துரைக்கான காரணம்", resFertApp: "பயன்படுத்தும் முறை",
      lblSchemesHeader: "சரிபார்க்கப்பட்ட அரசு திட்டங்கள்", lblFilterCategory: "பிரிவு வாரியாக வடிகட்டுக:", lblFilterAll: "அனைத்து பிரிவுகள்", lblGovtLevel: "அரசு நிலை:", lblEligibility: "தகுதி:", lblBenefits: "பயன்கள்:", lblDocuments: "தேவையான ஆவணங்கள்:", lblApply: "விண்ணப்பிக்கும் முறை:", btnOfficialSite: "அதிகாரப்பூர்வ இணையதளம்", lblVerified: "சரிபார்க்கப்பட்ட ஆதாரம்",
      headingProducts: "பரிந்துரைக்கப்படும் பொருட்கள்", lblPurpose: "பயன்பாடு:", lblDesc: "விளக்கம்:", lblUsage: "பயன்பாட்டு வழிமுறைகள்:", lblFertilizer: "உரம்", lblPesticide: "பூச்சிக்கொல்லி",
      noProducts: "பொருட்கள் எதுவும் காணப்படவில்லை.", errLoadProducts: "பொருட்களை ஏற்ற முடியவில்லை.", btnViewProduct: "தயாரிப்பைப் பார்க்க", btnBuyProduct: "வாங்க", btnViewRecommendedProducts: "பரிந்துரைக்கப்பட்ட தயாரிப்புகளைக் காண்க", lblAutoLinked: "நோயறிதல் மூலம் இணைக்கப்பட்டது:", needTreatments: "இந்த நோய்க்கான சரியான மருந்துகளை வாங்க வேண்டுமா?",
      btnGetFertilizer: "இந்த பயிருக்கான உரப் பரிந்துரையைப் பெறுக", fertSubNote: "மண் சத்துக்கள் மற்றும் பயிர் நிலையின் அடிப்படையில் தனிப்பயனாக்கப்பட்ட உர பரிந்துரையைப் பெறுங்கள்.", lblAutoLinkedCrop: "பயிர் பரிந்துரையிலிருந்து இணைக்கப்பட்டது:", needFertilizer: "இந்தப் பயிருக்கான உரத் திட்டமிடல் தேவையா?", lblAutoLinkedScheme: "தானாக இணைக்கப்பட்ட திட்டப் பிரிவு:", lblAdvisoryHeader: "ஸ்மார்ட் வானிலை ஆலோசனை", btnLogout: "வெளியேறு",

      footerCol1: "ஆரோக்கியமான பயிர்கள்", footerCol1Sub: "வளமான விவசாயிகள்",
      footerCol2: "10,000+", footerCol2Sub: "ஆதரிக்கப்படும் விவசாயிகள்",
      footerCol3: "சிறந்த மகசூல்", footerCol3Sub: "நிலையான எதிர்காலம்",
      footerMotto1: "புத்திசாலித்தனமாக வளர்க்கவும்", footerMotto2: "சிறப்பாக விவசாயம் செய்யவும்"
    }
  };

  const text = t[lang];

  const categoryTranslations = { "Farmer Welfare": "விவசாயிகள் நலன்", "Crop Insurance": "பயிர் காப்பீடு", "Equipment": "வேளாண் கருவிகள்", "Crop Support": "பயிர் ஆதரவு", "Subsidy": "மானியம்", "Other": "மற்றவை" };
  const govtTranslations = { "Tamil Nadu": "தமிழ்நாடு அரசு", "Central Government": "மத்திய அரசு" };

  // Prefill soil type from authenticated farmer's saved farm details when untouched
  useEffect(() => {
    if (farmDetails?.soilType && !userTouchedCropFields.current.soilType) {
      const mappedSoil = mapSavedSoilType(farmDetails.soilType);
      if (mappedSoil) {
        setCropInputs(prev => {
          if (!userTouchedCropFields.current.soilType) {
            return { ...prev, soilType: mappedSoil };
          }
          return prev;
        });
      }
    }
  }, [farmDetails?.soilType]);

  // Live temperature prefill only if untouched by farmer
  useEffect(() => {
    if (reportWeather && !userTouchedCropFields.current.temperature) {
      const weatherTemp = reportWeather.temp ?? reportWeather.temperature;
      if (weatherTemp !== undefined && weatherTemp !== null && !isNaN(Number(weatherTemp))) {
        setCropInputs(prev => {
          if (!userTouchedCropFields.current.temperature) {
            return { ...prev, temperature: Math.round(Number(weatherTemp)) };
          }
          return prev;
        });
      }
    }
  }, [reportWeather]);

  // Prefill fertilizer soil type from authenticated farmer's saved farm details when untouched
  useEffect(() => {
    if (sessionStorage.getItem('selectedSoilForFertilizer')) return;
    if (farmDetails?.soilType && !userTouchedFertFields.current.soilType) {
      const mappedSoil = mapSavedSoilType(farmDetails.soilType);
      if (mappedSoil) {
        setFertInputs(prev => {
          if (!userTouchedFertFields.current.soilType) {
            return { ...prev, soilType: mappedSoil };
          }
          return prev;
        });
      }
    }
  }, [farmDetails?.soilType]);

  // Prefill fertilizer crop name from authenticated farmer's mainCrops[0] when untouched
  useEffect(() => {
    if (sessionStorage.getItem('selectedCropForFertilizer')) return;
    if (farmDetails?.mainCrops?.length > 0 && !userTouchedFertFields.current.cropName) {
      const firstCrop = farmDetails.mainCrops[0];
      if (firstCrop && typeof firstCrop === 'string' && firstCrop.trim()) {
        setFertInputs(prev => {
          if (!userTouchedFertFields.current.cropName && !prev.cropName) {
            return { ...prev, cropName: firstCrop.trim() };
          }
          return prev;
        });
      }
    }
  }, [farmDetails?.mainCrops]);

  // Sync recommended crop from cropResult if untouched by farmer and no sessionStorage handoff is active
  useEffect(() => {
    const topCropKey = cropResult?.rankedCrops?.[0]?.fertilizerCropKey || cropResult?.recommendedCropEn || cropResult?.recommendedCrop;
    if (cropResult && topCropKey) {
      const storedCrop = sessionStorage.getItem('selectedCropForFertilizer');
      const storedSoil = sessionStorage.getItem('selectedSoilForFertilizer');
      setFertInputs(prev => ({
        ...prev,
        cropName: (userTouchedFertFields.current.cropName || storedCrop) ? prev.cropName : topCropKey,
        soilType: (userTouchedFertFields.current.soilType || storedSoil) ? prev.soilType : cropInputs.soilType
      }));
    }
  }, [cropResult, cropInputs.soilType]);

  useEffect(() => {
    if (activeTab === 'schemes') {
      let currentCategory = schemeCategory;
      if (!currentCategory) {
        if (result && result.diseaseNameEn && result.diseaseNameEn.toLowerCase() !== 'healthy') { currentCategory = 'Crop Insurance'; setSchemeCategory('Crop Insurance'); } 
        else if (cropResult && cropResult.recommendedCrop) { currentCategory = 'Crop Support'; setSchemeCategory('Crop Support'); } 
        else if (fertResult && fertResult.recommendedFertilizerEn) { currentCategory = 'Subsidy'; setSchemeCategory('Subsidy'); }
      }
      const fetchSchemes = async () => {
        setSchemesLoading(true);
        try {
          let url = `${API_BASE_URL}/api/schemes`;
          if (currentCategory) url += `?category=${currentCategory}`;
          const response = await fetch(url);
          const data = await response.json();
          if (data.success) setSchemes(data.data);
        } catch (error) { console.error(error); } 
        finally { setSchemesLoading(false); }
      };
      fetchSchemes();
    }
  }, [activeTab, schemeCategory, result, cropResult, fertResult]);

  useEffect(() => {
    if (activeTab === 'weather' && reportWeather) {
      const fetchAdvisory = async () => {
        try {
          const res = await fetch(`${API_BASE_URL}/api/advisory`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ weather: reportWeather, crop: cropResult?.recommendedCrop || result?.cropNameEn || 'General', language: lang }) });
          const data = await res.json();
          if (data.success) setAdvisory(data.data);
        } catch (e) {
          const temp = reportWeather.temp || reportWeather.temperature || 25;
          const condition = (reportWeather.condition || '').toLowerCase();
          let advEn = `Current conditions are generally optimal for ${cropResult?.recommendedCrop || 'your crops'}. Maintain standard irrigation.`;
          let advTa = `${cropResult?.recommendedCropTa || 'உங்கள் பயிர்களுக்கு'} தற்போதைய நிலைமைகள் உகந்தவை. வழக்கமான நீர்ப்பாசனத்தை பராமரிக்கவும்.`;
          if (temp > 35) { advEn = "High temperature detected! Increase irrigation frequency to prevent heat stress."; advTa = "அதிக வெப்பநிலை! வெப்ப அழுத்தத்தைத் தடுக்க நீர்ப்பாசனத்தை அதிகரிக்கவும்."; } 
          else if (temp < 15) { advEn = "Low temperature detected. Ensure proper soil mulching to protect roots from cold stress."; advTa = "குறைந்த வெப்பநிலை. வேர்களை குளிரிலிருந்து பாதுகாக்க மண்ணில் மூடாக்கு அமைக்கவும்."; } 
          else if (condition.includes('rain') || condition.includes('storm')) { advEn = "Rain expected. Postpone fertilizer/pesticide applications."; advTa = "மழை எதிர்பார்க்கப்படுகிறது. உரம்/பூச்சிக்கொல்லி இடுவதை ஒத்திவைக்கவும்."; }
          setAdvisory({ advisoryEn: advEn, advisoryTa: advTa });
        }
      };
      fetchAdvisory();
    }
  }, [activeTab, reportWeather, cropResult, result, lang]);

  useEffect(() => {
    if (activeTab === 'products') {
      const fetchProducts = async () => {
        setProductsLoading(true); setProductsError(false);
        try {
          let queryParams = new URLSearchParams();
          if (result && result.cropNameEn) queryParams.append('crop', result.cropNameEn);
          if (result && result.diseaseNameEn && result.diseaseNameEn.toLowerCase() !== 'healthy') queryParams.append('disease', result.diseaseNameEn);
          if (fertResult && fertResult.recommendedFertilizerEn) queryParams.append('fertilizer', fertResult.recommendedFertilizerEn);
          const url = `${API_BASE_URL}/api/products?${queryParams.toString()}`;
          const response = await fetch(url);
          const data = await response.json();
          if (data.success) setProducts(data.products); else setProductsError(true);
        } catch (error) { setProductsError(true); } 
        finally { setProductsLoading(false); }
      };
      fetchProducts();
    }
  }, [activeTab, result, fertResult]);

  useEffect(() => {
    const fetchMarketOverview = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/market/live`);
        const json = await res.json();
        if (json.success) {
          setLiveMarketData(json);
        }
      } catch (err) {
        console.warn('Market overview fetch warning:', err.message);
      }
    };
    fetchMarketOverview();
  }, []);

  const handleFileChange = (e) => { setSelectedFile(e.target.files[0]); setResult(null); };

  const handleDetectionSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;
    const formData = new FormData();
    formData.append('image', selectedFile);
    setLoading(true); setResult(null);
    try {
      const token = localStorage.getItem('token');
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
        headers['x-auth-token'] = token;
      }
      const response = await apiFetch(`${API_BASE_URL}/api/detection/analyze`, { method: 'POST', headers, body: formData });
      const data = await response.json();
      if (data.success || response.ok) setResult(data);
      else setResult({ error: data.message || (lang === 'ta' ? 'இலை படத்தை பகுப்பாய்வு செய்வதில் பிழை ஏற்பட்டது.' : 'Error analyzing crop leaf image.') });
    } catch (err) { setResult({ error: lang === 'ta' ? 'சேவையகத்துடன் இணைக்க முடியவில்லை.' : 'Failed to connect to backend server.' }); } 
    finally { setLoading(false); }
  };

  const handleCropInputChange = (e) => { 
    const { name, value } = e.target;
    userTouchedCropFields.current[name] = true;
    setCropInputs(prev => ({ ...prev, [name]: value })); 
  };
  const handleCropSubmit = async (e) => {
    e.preventDefault(); setCropLoading(true); setCropResult(null);
    try {
      const response = await apiFetch(`${API_BASE_URL}/api/crop/recommend`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...cropInputs, language: lang }) });
      const data = await response.json();
      if (response.ok) setCropResult(data.data); else setCropResult({ error: data.message || 'Error' });
    } catch (err) { setCropResult({ error: 'Failed to connect.' }); } finally { setCropLoading(false); }
  };

  const handleFertInputChange = (e) => { 
    const { name, value } = e.target;
    userTouchedFertFields.current[name] = true;
    setFertInputs(prev => ({ ...prev, [name]: value })); 
  };
  const handleFertSubmit = async (e) => {
    e.preventDefault(); 
    if (!fertInputs.cropName?.trim() || !fertInputs.soilType) {
      setFertResult({ error: lang === 'ta' ? 'பயிர் பெயர் மற்றும் மண் வகை தேவை.' : 'Crop name and soil type are required.' });
      return;
    }
    if (fertInputs.nitrogen === '' || fertInputs.phosphorus === '' || fertInputs.potassium === '') {
      setFertResult({ error: lang === 'ta' ? 'அனைத்து N, P, K சத்து அளவுகளையும் உள்ளிடவும்.' : 'Please provide all N, P, and K nutrient values.' });
      return;
    }
    const n = Number(fertInputs.nitrogen);
    const p = Number(fertInputs.phosphorus);
    const k = Number(fertInputs.potassium);
    if (isNaN(n) || isNaN(p) || isNaN(k) || n < 0 || p < 0 || k < 0) {
      setFertResult({ error: lang === 'ta' ? 'N, P, K அளவுகள் நேர்மறை எண்களாக இருக்க வேண்டும்.' : 'N, P, and K values must be valid non-negative numbers.' });
      return;
    }
    setFertLoading(true); setFertResult(null);
    try {
      const response = await apiFetch(`${API_BASE_URL}/api/fertilizer/recommend`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...fertInputs, language: lang }) });
      const data = await response.json();
      if (response.ok) setFertResult(data.data); else setFertResult({ error: data.message || 'Error' });
    } catch (err) { setFertResult({ error: 'Failed to connect.' }); } finally { setFertLoading(false); }
  };

  const isLoggingOutRef = useRef(false);

  const handleLogout = async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;

    const token = localStorage.getItem('token');
    try {
      if (token) {
        await apiFetch(`${API_BASE_URL}/api/users/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            'x-auth-token': token
          }
        });
      }
    } catch {
      // Proceed with local session cleanup even if the server request fails
    } finally {
      ['token', 'role', 'name', 'userId', 'admin', 'farmerToken'].forEach((k) => {
        localStorage.removeItem(k);
      });
      window.location.href = '/login';
    }
  };

  const renderChecklist = (dataString) => {
    if (!dataString) return null;
    let items = [];
    if (Array.isArray(dataString)) {
      items = dataString;
    } else {
      items = dataString.split(/(?:•|\.(?=\s|$))/).map(s => s.trim()).filter(Boolean);
    }
    return items.map((point, idx) => (
      <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '10px' }}>
        <div style={{ backgroundColor: '#00897B', color: 'white', borderRadius: '50%', width: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', flexShrink: 0, marginTop: '2px' }}>✓</div>
        <span style={{ fontSize: '14px', color: '#355C7D', lineHeight: '1.5' }}>{point}</span>
      </div>
    ));
  };

  const sidebarGroups = [
    {
      key: 'cropManagement',
      icon: '🌱',
      label: text.grpCropMgmt,
      items: [
        { id: 'crop-nutrient', targetTab: 'recommendation', matchTabs: ['recommendation', 'fertilizer'], icon: '🌾', label: text.tabCropNutrient },
        { id: 'detection', icon: '🌿', label: text.tabDetection },
        { id: 'products', icon: '🛒', label: text.tabProducts }
      ]
    },
    {
      key: 'farmOperations',
      icon: '📅',
      label: text.grpFarmOps,
      items: [
        { id: 'calendar', icon: '📆', label: text.tabCalendar },
        { id: 'harvest', icon: '🧺', label: text.tabHarvest },
        { id: 'waste', icon: '♻️', label: text.tabWaste }
      ]
    },
    {
      key: 'farmSupport',
      icon: '☁️',
      label: text.grpFarmSupport,
      items: [
        { id: 'weather', icon: '⛅', label: text.tabWeather },
        { id: 'schemes', icon: '🏛️', label: text.tabSchemes },
        { id: 'market', icon: '📊', label: text.tabMarket },
        { id: 'chatbot', icon: '🤖', label: text.tabChatbot }
      ]
    },
    {
      key: 'managementReports',
      icon: '📑',
      label: text.grpMgmtReports,
      items: [
        { id: 'report', icon: '📄', label: text.tabReport },
        { id: 'settings', icon: '⚙️', label: text.tabSettings || 'Settings' }
      ]
    }
  ];

  // DISTINCT CUSTOM AGRICULTURAL BACKGROUNDS FOR EACH PHASE / TAB
  const tabBackgrounds = {
    // 1. Crop Disease Detection - Vibrant lush green foliage & leaf diagnosis
    detection: 'linear-gradient(180deg, rgba(6, 78, 59, 0.78) 0%, rgba(16, 185, 129, 0.55) 30%, rgba(240, 253, 244, 0.88) 100%), url("https://images.unsplash.com/photo-1530836369250-ef71a3f5e9ce?q=80&w=2000&auto=format&fit=crop")',

    // 2. Crop Recommendation - Deep Navy & Teal agricultural planting landscape
    recommendation: 'linear-gradient(180deg, rgba(18, 59, 109, 0.75) 0%, rgba(0, 137, 123, 0.55) 35%, rgba(234, 244, 255, 0.88) 100%), url("https://images.unsplash.com/photo-1500937386664-56d1dfef3854?q=80&w=2000&auto=format&fit=crop")',

    // 3. Fertilizer Recommendation - Earthy soil nutrients, golden compost & lush seedlings
    fertilizer: 'linear-gradient(180deg, rgba(30, 41, 59, 0.78) 0%, rgba(180, 83, 9, 0.5) 35%, rgba(254, 249, 195, 0.88) 100%), url("https://images.unsplash.com/photo-1592417817098-8f3d69109853?q=80&w=2000&auto=format&fit=crop")',

    // 4. Weather Updates - Bright panoramic sky, clouds, rolling green fields & mountains
    weather: 'linear-gradient(180deg, rgba(125, 211, 252, 0.85) 0%, rgba(186, 230, 253, 0.65) 20%, rgba(220, 252, 231, 0.75) 65%, rgba(240, 253, 244, 0.92) 100%), url("https://images.unsplash.com/photo-1534088568595-a066f410bcda?q=80&w=2000&auto=format&fit=crop")',

    // 5. Govt Schemes - Neoclassical agricultural welfare, panoramic valleys & community farmland
    schemes: 'linear-gradient(180deg, rgba(2, 132, 199, 0.75) 0%, rgba(16, 185, 129, 0.55) 35%, rgba(240, 253, 244, 0.88) 100%), url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=2000&auto=format&fit=crop")',

    // 6. Dashboard - Clean agricultural intelligence canvas matching approved layout
    dashboard: '#F5F8F2',

    // 7. AI Chatbot - Futuristic agricultural intelligence & smart farming
    chatbot: 'linear-gradient(180deg, rgba(15, 23, 42, 0.82) 0%, rgba(14, 165, 233, 0.55) 35%, rgba(240, 249, 255, 0.9) 100%), url("https://images.unsplash.com/photo-1586771107445-d3ca888129ff?q=80&w=2000&auto=format&fit=crop")',

    // 8. Market & Price Insights - Fresh green agricultural farm and market intelligence
    market: 'linear-gradient(180deg, rgba(240, 253, 244, 0.92) 0%, rgba(236, 253, 245, 0.88) 50%, rgba(240, 253, 244, 0.96) 100%), url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=2000&auto=format&fit=crop")',

    // 9. Product Recommendation - Agricultural supplies, organic fertilizers & farm products
    products: 'linear-gradient(180deg, rgba(13, 148, 136, 0.78) 0%, rgba(16, 185, 129, 0.5) 35%, rgba(240, 253, 250, 0.9) 100%), url("https://images.unsplash.com/photo-1589923188900-85dae523342b?q=80&w=2000&auto=format&fit=crop")',

    // 10. Smart Report - Professional executive analytics & summary dashboard
    report: 'linear-gradient(180deg, rgba(15, 23, 42, 0.85) 0%, rgba(16, 185, 129, 0.5) 35%, rgba(248, 250, 252, 0.92) 100%), url("https://images.unsplash.com/photo-1464226184884-fa280b87c399?q=80&w=2000&auto=format&fit=crop")',

    // 11. Farmer Settings - Clean lush agricultural atmosphere
    settings: 'linear-gradient(180deg, rgba(6, 78, 59, 0.78) 0%, rgba(16, 185, 129, 0.55) 30%, rgba(240, 253, 244, 0.88) 100%), url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=2000&auto=format&fit=crop")'
  };

  const globalStyles = `
    * { box-sizing: border-box; }
    #root { max-width: 100% !important; width: 100%; margin: 0 !important; padding: 0 !important; text-align: left !important; }
    body { margin: 0; font-family: 'Segoe UI', Inter, system-ui, -apple-system, sans-serif; overflow-x: hidden; background-color: #F5F8F2; }
    
    .app-container { min-height: 100vh; background-size: cover; background-position: center; background-attachment: fixed; display: flex; flex-direction: column; transition: background 0.4s ease-in-out; }
    .header-nav { height: 70px; display: flex; justify-content: space-between; align-items: center; padding: 0 24px; background-color: rgba(255, 255, 255, 0.98); border-bottom: 1px solid #DCE7DD; position: sticky; top: 0; width: 100%; z-index: 1000; box-shadow: 0 2px 8px rgba(6,78,59,0.04); }
    
    .top-nav-bar { display: none !important; }
    
    .sidebar-container {
      display: flex;
      width: 245px;
      background: linear-gradient(180deg, #064e3b 0%, #032e23 100%);
      color: white;
      flex-direction: column;
      position: fixed;
      top: 70px;
      left: 0;
      bottom: 0;
      height: calc(100vh - 70px);
      z-index: 900;
      overflow: hidden;
      box-shadow: 2px 0 12px rgba(0,0,0,0.08);
      border-right: 1px solid rgba(255,255,255,0.08);
      padding: 0;
    }
    .sidebar-nav-list {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overflow-x: hidden;
      -webkit-overflow-scrolling: touch;
      padding: 16px 8px 12px 10px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      scrollbar-width: thin;
      scrollbar-color: #10b981 rgba(6, 78, 59, 0.4);
    }
    .sidebar-nav-list::-webkit-scrollbar {
      width: 5px;
    }
    .sidebar-nav-list::-webkit-scrollbar-track {
      background: rgba(6, 78, 59, 0.25);
      border-radius: 4px;
    }
    .sidebar-nav-list::-webkit-scrollbar-thumb {
      background: #10b981;
      border-radius: 4px;
      transition: background 0.2s ease;
    }
    .sidebar-nav-list::-webkit-scrollbar-thumb:hover {
      background: #34d399;
    }
    .sidebar-footer-card {
      margin-top: auto;
      padding: 12px 10px 16px;
      flex-shrink: 0;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      background: #032e23;
    }
    .sidebar-btn {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      color: #e2e8f0;
      border: none;
      width: 100%;
      text-align: left;
      cursor: pointer;
      font-size: 13.5px;
      font-weight: 500;
      background: transparent;
      border-radius: 10px;
      transition: all 0.2s ease;
      white-space: nowrap;
      text-decoration: none;
      flex-shrink: 0;
      box-sizing: border-box;
    }
    .sidebar-btn:hover {
      background-color: rgba(16, 185, 129, 0.18);
      color: #ffffff;
      transform: translateX(2px);
    }
    .sidebar-btn.active {
      background-color: #c6f6d5;
      color: #065f46;
      font-weight: 800;
      border-radius: 20px;
      box-shadow: none;
    }
    
    .mobile-overlay { display: none; }
    .hamburger-btn { display: none; }
    
    .main-wrapper {
      flex: 1;
      display: flex;
      flex-direction: column;
      width: calc(100% - 245px);
      margin-left: 245px;
      min-height: calc(100vh - 70px);
      background-color: #F5F8F2;
    }
    
    .grid-detection { display: grid; grid-template-columns: 1fr 1.6fr; gap: 32px; align-items: start; }
    .crop-input-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; margin-bottom: 32px; }
    .crop-result-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; margin-bottom: 32px; }
    .disease-summary-row { display: flex; gap: 24px; }
    .grid-info-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; }
    .upload-zone { transition: all 0.3s ease; }
    .upload-zone:hover { background-color: #f0fdf4 !important; border-color: #059669 !important; }
    
    .btn-recommendation { background: linear-gradient(135deg, #1769AA 0%, #123B6D 100%); transition: all 0.3s ease; box-shadow: 0 4px 10px rgba(18,59,109,0.3); }
    .btn-recommendation:hover:not(:disabled) { transform: translateY(-2px); background: linear-gradient(135deg, #00897B 0%, #00695C 100%); box-shadow: 0 8px 15px rgba(0,137,123,0.35); }
    .btn-recommendation:disabled { background: #94a3b8; cursor: not-allowed; box-shadow: none; }
    
    .timeline-container { position: relative; display: flex; justify-content: space-between; align-items: flex-start; text-align: center; }
    .timeline-line { position: absolute; top: 16px; left: 10%; right: 10%; height: 2px; border-top: 2px dashed #BEE3F8; z-index: 0; }
    
    .fert-cta-container { display: flex; justify-content: space-between; align-items: center; padding: 28px 36px; background: linear-gradient(135deg, #FFF4D6 0%, #FEF9C3 50%, #E8F8F5 100%); border-radius: 20px; border: 1.5px solid #F4B942; box-shadow: 0 6px 20px rgba(244, 185, 66, 0.12); flex-wrap: wrap; gap: 20px; transition: all 0.3s ease; }
    .fert-cta-container:hover { border-color: #F4B942; box-shadow: 0 8px 24px rgba(244, 185, 66, 0.2); }
    
    .app-footer { background: linear-gradient(180deg, #064e3b 0%, #022c22 100%); color: #e2e8f0; padding: 44px 50px 24px; border-top-left-radius: 40px; border-top-right-radius: 40px; margin-top: auto; display: flex; flex-direction: column; gap: 28px; box-shadow: 0 -8px 24px rgba(0,0,0,0.12); border-top: 1px solid rgba(16, 185, 129, 0.2); }
    .footer-main-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 24px; }
    .footer-bottom-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 20px; font-size: 13px; color: #a7f3d0; }

    @media (max-width: 1024px) {
      .grid-detection { grid-template-columns: 1fr; }
      .disease-summary-row { flex-direction: column; }
      .crop-input-grid, .crop-result-grid-3 { grid-template-columns: 1fr 1fr; }
      .app-footer { padding: 36px 30px 20px; }
    }
    
    @media (max-width: 850px) {
      .header-nav { padding: 0 14px; height: 70px; }
      .hamburger-btn { display: block !important; background: none; border: none; font-size: 24px; color: #064e3b; cursor: pointer; padding: 0 8px 0 0; }
      .hide-mobile { display: none !important; }
      
      .top-nav-bar { display: none; }
      .sidebar-container { 
        display: flex; 
        width: 270px; 
        background: linear-gradient(180deg, #064e3b 0%, #032e23 100%); 
        color: white; 
        flex-direction: column; 
        position: fixed; 
        top: 70px; 
        left: 0; 
        height: calc(100vh - 70px); 
        z-index: 1200; 
        overflow: hidden; 
        transition: transform 0.3s ease; 
        transform: translateX(-100%); 
        padding: 0; 
      }
      .sidebar-container.open { transform: translateX(0); }
      .mobile-overlay.open { display: block; position: fixed; top: 70px; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 1100; }
      
      .main-wrapper { margin-left: 0; width: 100%; }
      .main-content-pad { padding: 12px !important; }
      .crop-input-grid, .crop-result-grid-3 { grid-template-columns: 1fr; }
      .timeline-container { flex-direction: column; gap: 24px; align-items: flex-start; text-align: left; }
      .timeline-container > div { display: flex; flex-direction: row !important; align-items: center !important; width: 100%; justify-content: flex-start !important; }
      .timeline-line { display: none; }
      .fert-cta-container { flex-direction: column; text-align: center; padding: 24px 20px; }
      .fert-cta-container button { width: 100%; justify-content: center; }
      .app-footer { padding: 30px 20px 20px; border-top-left-radius: 28px; border-top-right-radius: 28px; text-align: center; }
      .footer-main-row { flex-direction: column; text-align: center; }
      .footer-bottom-row { flex-direction: column; text-align: center; }
    }
  `;

  const farmerDashboardLayout = (
          <ProtectedFarmerDashboard>
            <div className="fd-shell" style={{ backgroundColor: '#E8F8EF', minHeight: '100vh' }}>
              <div className={`fs-mobile-overlay ${isMobileMenuOpen ? 'open' : ''}`} onClick={() => setIsMobileMenuOpen(false)}></div>

              {/* DARK FOREST-GREEN COLLAPSIBLE SIDEBAR */}
              <aside className={`fs-sidebar ${isMobileMenuOpen ? 'open' : ''}`} aria-label="Farmer Navigation">
                <div className="fs-brand">
                  <img
                    src="/sidebar_brand_banner.png"
                    alt="Web-Based Agricultural Intelligence System"
                    className="fs-brand-banner-img"
                  />
                </div>

                <nav className="fs-nav-scroll">
                  {/* A. Dashboard */}
                  <button
                    type="button"
                    className={`fs-standalone-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
                    onClick={() => handleFarmerTabChange('dashboard')}
                  >
                    <span>🏠 {text.tabDashboard}</span>
                    <span>›</span>
                  </button>

                  {/* B-E. Expandable & Collapsible Navigation Groups */}
                  {sidebarGroups.map((group) => {
                    const isOpen = Boolean(expandedGroups[group.key]);
                    return (
                      <div key={group.key} className="fs-group">
                        <button
                          type="button"
                          className="fs-group-header"
                          aria-expanded={isOpen}
                          onClick={() => toggleSidebarGroup(group.key)}
                        >
                          <span className="fs-group-header-left">
                            <span>{group.icon}</span>
                            <span>{group.label}</span>
                          </span>
                          <span className={`fs-group-chevron ${isOpen ? '' : 'collapsed'}`}>▼</span>
                        </button>
                        {isOpen && (
                          <div className="fs-group-items">
                            {group.items.map((item) => {
                              const isActive = item.matchTabs ? item.matchTabs.includes(activeTab) : activeTab === item.id;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  className={`fs-item-btn ${isActive ? 'active' : ''}`}
                                  onClick={() => handleFarmerTabChange(item.targetTab || item.id)}
                                >
                                  <span style={{ fontSize: '15px' }}>{item.icon}</span>
                                  <span>{item.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </nav>

                {/* Fixed Bottom Farmer Profile Card */}
                <div className="fs-profile-wrap" ref={profileDropdownRef}>
                  {isProfileDropdownOpen && (
                    <div className="fs-profile-popover">
                      <button
                        type="button"
                        className="fs-popover-btn"
                        onClick={() => {
                          setIsProfileDropdownOpen(false);
                          handleFarmerTabChange('settings');
                        }}
                      >
                        <span>⚙️</span>
                        <span>{text.tabSettings || 'Settings & Profile'}</span>
                      </button>
                      <button
                        type="button"
                        id="farmer-dropdown-logout"
                        className="fs-popover-btn danger"
                        onClick={() => {
                          setIsProfileDropdownOpen(false);
                          handleLogout();
                        }}
                      >
                        <span>🚪</span>
                        <span>{text.btnLogout || 'Logout'}</span>
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    className="fs-profile-card"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsProfileDropdownOpen((prev) => !prev);
                    }}
                    title="Farmer Profile & Settings"
                  >
                    <div className="fs-profile-avatar">
                      {(formatFarmerName(farmerDisplayName) || 'F').charAt(0).toUpperCase()}
                    </div>
                    <div className="fs-profile-meta">
                      <div className="fs-profile-name">
                        {formatFarmerName(farmerDisplayName) || text.farmerName || 'Farmer'}
                      </div>
                      <div className="fs-profile-id">
                        ID: {farmerProfile?.farmerId || (farmerProfile?._id ? String(farmerProfile._id).slice(-6).toUpperCase() : 'FARMER')}
                      </div>
                    </div>
                    <span style={{ fontSize: '14px', opacity: 0.9 }}>›</span>
                  </button>
                </div>
              </aside>

              {/* MAIN CONTENT AREA */}
              <div className="fd-main">
                {/* PANORAMIC AGRICULTURAL TOP BANNER (SHARED ACROSS ALL MODULES) */}
                {activeTab === 'detection' ? (
                  <CropDiseaseBanner
                    lang={lang}
                    onToggleLanguage={handleToggleLanguage}
                    unreadNotifications={unreadNotifications}
                    onNotificationsClick={() => handleFarmerTabChange('settings')}
                    onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  />
                ) : activeTab === 'products' ? (
                  <ProductsBanner
                    lang={lang}
                    onToggleLanguage={handleToggleLanguage}
                    unreadNotifications={unreadNotifications}
                    onNotificationsClick={() => handleFarmerTabChange('settings')}
                    onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    selectedCategory={productCategory}
                    onSelectCategory={setProductCategory}
                    onSelectSort={setProductSortBy}
                    onNavigateTab={handleFarmerTabChange}
                  />
                ) : (activeTab === 'recommendation' || activeTab === 'fertilizer') ? (
                  <CropNutrientBanner
                    lang={lang}
                    onToggleLanguage={handleToggleLanguage}
                    unreadNotifications={unreadNotifications}
                    onNotificationsClick={() => handleFarmerTabChange('settings')}
                    onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  />
                ) : ['calendar', 'harvest', 'waste', 'weather', 'schemes', 'market', 'chatbot', 'report', 'settings'].includes(activeTab) ? (
                  <div className="fb-compact-utility-bar">
                    <div className="fb-left-controls">
                      <button
                        type="button"
                        className="fb-hamburger"
                        aria-label="Toggle Navigation"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                      >
                        ☰
                      </button>
                    </div>
                    <div className="fb-right-controls">
                      <button
                        type="button"
                        className="fb-bell-btn"
                        onClick={() => handleFarmerTabChange('settings')}
                        title={`${unreadNotifications} unread notification${unreadNotifications === 1 ? '' : 's'}`}
                        aria-label="Notifications"
                      >
                        <span>🔔</span>
                        {unreadNotifications > 0 && (
                          <span className="fb-bell-badge">
                            {unreadNotifications > 99 ? '99+' : unreadNotifications}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        className="fb-lang-btn"
                        onClick={handleToggleLanguage}
                      >
                        <span>🌐</span>
                        <span>{lang === 'ta' ? 'English' : 'தமிழ்'}</span>
                        <span style={{ fontSize: '10px' }}>▼</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <FarmerBanner
                    lang={lang}
                    onToggleLanguage={handleToggleLanguage}
                    unreadNotifications={unreadNotifications}
                    onNotificationsClick={() => handleFarmerTabChange('settings')}
                    onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  />
                )}

                <main className="fd-content-pad">
                  <Suspense fallback={<PageLoader label={lang === 'ta' ? 'ஏற்றப்படுகிறது...' : 'Loading module...'} />}>
                  {activeTab === 'dashboard' && (
                    <FarmerDashboard
                      lang={lang}
                      farmerProfile={farmerProfile}
                      farmDetails={farmDetails}
                      dashboardData={dashboardData}
                      dashboardLoading={dashboardLoading}
                      farmerMyData={farmerMyData}
                      reportWeather={reportWeather}
                      onNavigateTab={handleFarmerTabChange}
                    />
                  )}

                  {activeTab === 'calendar' && (
                    <CropCalendarPlanner
                      lang={lang}
                      reportWeather={reportWeather}
                      farmDetails={farmDetails}
                      onNavigateTab={handleFarmerTabChange}
                    />
                  )}

                  {activeTab === 'harvest' && (
                    <HarvestPostHarvest
                      lang={lang}
                      onNavigateTab={handleFarmerTabChange}
                    />
                  )}

                  {activeTab === 'waste' && (
                    <AgriculturalWasteManagement
                      lang={lang}
                      setLang={setLang}
                      onNavigateTab={handleFarmerTabChange}
                    />
                  )}

                  {activeTab === 'detection' && (
                      <ModuleAccessGuard moduleKey="crop-disease-detector" userRole="Farmer" onReturn={() => setActiveTab('dashboard')}>
                        <CropDiseaseDetector 
                        lang={lang}
                        selectedFile={selectedFile}
                        setSelectedFile={setSelectedFile}
                        result={result}
                        setResult={setResult}
                        loading={loading}
                        setLoading={setLoading}
                        onNavigateTab={handleFarmerTabChange}
                        />
                      </ModuleAccessGuard>
                    )}

                    {/* CROP & NUTRIENT MANAGEMENT UNIFIED UI (SECTION A + SECTION B) */}
                    {(activeTab === 'recommendation' || activeTab === 'fertilizer') && (
                      <CropNutrientManagement
                        lang={lang}
                        activeSection={activeTab === 'fertilizer' ? 'fertilizer' : 'crop'}
                        onSelectSection={(sec) => handleFarmerTabChange(sec === 'fertilizer' ? 'fertilizer' : 'recommendation')}
                        cropInputs={cropInputs}
                        setCropInputs={setCropInputs}
                        cropResult={cropResult}
                        setCropResult={setCropResult}
                        cropLoading={cropLoading}
                        setCropLoading={setCropLoading}
                        fertInputs={fertInputs}
                        setFertInputs={setFertInputs}
                        fertResult={fertResult}
                        setFertResult={setFertResult}
                        fertLoading={fertLoading}
                        setFertLoading={setFertLoading}
                        onNavigateTab={handleFarmerTabChange}
                        onSelectCropForFertilizer={(cropName, soilType) => {
                          userTouchedFertFields.current.cropName = false;
                          userTouchedFertFields.current.soilType = false;
                          setTransferredFertContext({ cropName, soilType, timestamp: Date.now() });
                          setFertInputs(prev => ({ ...prev, cropName, soilType }));
                        }}
                        onUserManualFertEdit={() => {
                          userTouchedFertFields.current.cropName = true;
                          userTouchedFertFields.current.soilType = true;
                          setTransferredFertContext(null);
                        }}
                        transferredFertContext={transferredFertContext}
                        farmDetails={farmDetails}
                        farmerMyData={farmerMyData}
                        onRefreshMyData={fetchFarmerMyData}
                      />
                    )}

                                        {activeTab === 'schemes' && (
                      <ModuleAccessGuard moduleKey="govt-schemes" userRole="Farmer" onReturn={() => setActiveTab('dashboard')}>
                        <div className="schemes-tab-wrapper" style={{ maxWidth: '1240px', margin: '0 auto', width: '100%' }}>
                        <Schemes 
                          lang={lang} 
                          autoLinkedCategory={schemeCategory} 
                          onCategoryChange={setSchemeCategory}
                          cropResult={cropResult}
                          diseaseResult={result}
                          fertResult={fertResult}
                          />
                        </div>
                      </ModuleAccessGuard>
                    )}

                    {activeTab === 'chatbot' && (
                      <ModuleAccessGuard moduleKey="ai-assistant" userRole="Farmer" onReturn={() => setActiveTab('dashboard')}>
                        <div className="chatbot-tab-wrapper" style={{ maxWidth: '1440px', margin: '0 auto', width: '100%' }}>
                        <Chatbot 
                          lang={lang} 
                          setLang={setLang}
                          onLogout={handleLogout}
                          onTabChange={handleFarmerTabChange}
                          />
                        </div>
                      </ModuleAccessGuard>
                    )}

                    {activeTab === 'weather' && (
                      <ModuleAccessGuard moduleKey="weather-updates" userRole="Farmer" onReturn={() => setActiveTab('dashboard')}>
                        <div className="weather-container" style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                        <Weather 
                          lang={lang} 
                          onWeatherData={setReportWeather}
                          farmerDistrict={farmDetails?.district || farmerProfile?.district}
                          temperatureUnit={farmerPreferences?.temperatureUnit || 'Celsius'}
                          />
                        </div>
                      </ModuleAccessGuard>
                    )}

                    {activeTab === 'products' && (
                      <ModuleAccessGuard moduleKey="product-recommendation" userRole="Farmer" onReturn={() => setActiveTab('dashboard')}>
                        <div className="products-tab-wrapper" style={{ maxWidth: '1440px', margin: '0 auto', width: '100%', padding: '0 12px' }}>
                        <Products 
                          lang={lang}
                          products={products}
                          productsLoading={productsLoading}
                          productsError={productsError}
                          result={result}
                          cropResult={cropResult}
                          fertResult={fertResult}
                          selectedCategory={productCategory}
                          onSelectCategory={setProductCategory}
                          sortBy={productSortBy}
                          onSortChange={setProductSortBy}
                          />
                        </div>
                      </ModuleAccessGuard>
                    )}

                    {activeTab === 'market' && (
                      <ModuleAccessGuard moduleKey="market-insights" userRole="Farmer" onReturn={() => setActiveTab('dashboard')}>
                        <div className="market-tab-wrapper" style={{ maxWidth: '1440px', margin: '0 auto', width: '100%', padding: '0 12px' }}>
                        <Market 
                          lang={lang} 
                          setLang={setLang} 
                          farmerDistrict={farmDetails?.district || farmerProfile?.district}
                          farmerCrop={farmDetails?.mainCrops?.[0]}
                          />
                        </div>
                      </ModuleAccessGuard>
                    )}

                    {activeTab === 'report' && (
                      <ModuleAccessGuard moduleKey="smart-farmer-report" userRole="Farmer" onReturn={() => setActiveTab('dashboard')}>
                        <div className="report-tab-wrapper" style={{ maxWidth: '1440px', margin: '0 auto', width: '100%', padding: '0 12px' }}>
                        <Report 
                          lang={lang} 
                          setLang={setLang}
                          farmerProfile={farmerProfile}
                          farmDetails={farmDetails}
                          farmerPreferences={farmerPreferences}
                          farmerMyData={farmerMyData}
                          data={{ 
                            farmer: { 
                              name: farmerProfile?.name || localStorage.getItem('name') || text.farmerName, 
                              location: farmerProfile?.district ? `${farmerProfile.district}, ${farmerProfile.state || 'Tamil Nadu'}` : (farmDetails?.district ? `${farmDetails.district}, Tamil Nadu` : text.farmerLoc),
                              district: farmerProfile?.district || farmDetails?.district || 'Salem',
                              village: farmerProfile?.village || farmDetails?.village || '',
                              farmerId: farmerProfile?.farmerId || ''
                            }, 
                            disease: result || (farmerMyData?.disease?.records?.[0] || {}), 
                            cropRecommendation: cropResult || (farmerMyData?.crop?.records?.[0] || {}), 
                            fertilizer: fertResult || (farmerMyData?.fertilizer?.records?.[0] || {}), 
                            weather: reportWeather || {}, 
                            schemes: schemes || [], 
                            products: products || [], 
                            advisory: advisory || {}, 
                            market: liveMarketData || {},
                            farmDetails: farmDetails || {}
                            }} 
                          />
                        </div>
                      </ModuleAccessGuard>
                    )}

                    {activeTab === 'settings' && (
                      <div className="settings-tab-wrapper" style={{ maxWidth: '1440px', margin: '0 auto', width: '100%', padding: '0 12px' }}>
                        <FarmerSettings 
                          lang={lang} 
                          setLang={setLang} 
                          onProfileUpdate={(p) => {
                            setFarmerDisplayName(p.name);
                            setFarmerProfile(p);
                          }} 
                          onFarmDetailsUpdate={(f) => setFarmDetails(f)}
                          onPreferencesUpdate={(pref) => {
                            setFarmerPreferences(pref);
                            if (pref?.language) {
                              setLang(pref.language);
                            }
                          }}
                          onNavigateTab={handleFarmerTabChange}
                        />
                      </div>
                    )}

                  </Suspense>
                  </main>

                  {/* STICKY BOTTOM AI FARMER ASSISTANT BAR (ONLY ON NON-DASHBOARD TABS) */}
                  {activeTab !== 'dashboard' && (
                    <div style={{
                      position: 'sticky',
                      bottom: 0,
                      zIndex: 850,
                      backgroundColor: '#ffffff',
                      borderTop: '1px solid #e2e8f0',
                      boxShadow: '0 -4px 15px rgba(0,0,0,0.06)',
                      padding: '10px 24px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '16px',
                      flexWrap: 'wrap'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', border: '1px solid #bae6fd' }}>
                          🤖
                        </div>
                        <div>
                          <div style={{ fontSize: '13.5px', fontWeight: '800', color: '#0f172a' }}>
                            {lang === 'ta' ? 'AI விவசாய உதவியாளர்' : 'AI Farmer Assistant'}
                          </div>
                          <div className="hide-mobile" style={{ fontSize: '11px', color: '#64748b' }}>
                            {lang === 'ta' ? 'உங்கள் மொழியில் விவசாயம் பற்றி எதையும் கேளுங்கள்' : 'Ask anything about farming in your language'}
                          </div>
                        </div>
                      </div>

                      <form 
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (aiQuestion && aiQuestion.trim()) {
                            localStorage.setItem('pending_ai_query', aiQuestion.trim());
                            setActiveTab('chatbot');
                            setAiQuestion('');
                          } else {
                            setActiveTab('chatbot');
                          }
                        }}
                        style={{ flex: '1 1 360px', maxWidth: '560px', display: 'flex', alignItems: 'center', position: 'relative' }}
                      >
                        <input 
                          type="text" 
                          value={aiQuestion}
                          onChange={(e) => setAiQuestion(e.target.value)}
                          placeholder={lang === 'ta' ? 'உங்கள் விவசாயக் கேள்வியைக் கேளுங்கள் (English or தமிழ்)...' : 'Ask your farming question (English or Tamil)...'}
                          style={{
                            width: '100%',
                            padding: '9px 120px 9px 18px',
                            borderRadius: '24px',
                            border: '1.5px solid #cbd5e1',
                            backgroundColor: '#f8fafc',
                            fontSize: '13px',
                            color: '#1e293b',
                            outline: 'none',
                            transition: 'border-color 0.2s'
                          }}
                          onFocus={(e) => e.target.style.borderColor = '#10b981'}
                          onBlur={(e) => e.target.style.borderColor = '#cbd5e1'}
                        />
                        <div style={{ position: 'absolute', right: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            type="button"
                            title="Voice Input"
                            onClick={() => {
                              if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
                                const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
                                const recognition = new SpeechRecognition();
                                recognition.lang = lang === 'ta' ? 'ta-IN' : 'en-US';
                                recognition.onresult = (event) => {
                                  const transcript = event.results[0][0].transcript;
                                  setAiQuestion(transcript);
                                };
                                recognition.start();
                              } else {
                                alert(lang === 'ta' ? 'குரல் உள்ளீடு உங்கள் உலாவியில் ஆதரிக்கப்படவில்லை.' : 'Speech recognition is not supported in this browser.');
                              }
                            }}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '15px', color: '#64748b', padding: '4px' }}
                          >
                            🎤
                          </button>
                          <button
                            type="submit"
                            style={{
                              padding: '6px 16px',
                              backgroundColor: '#10b981',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '18px',
                              fontWeight: '700',
                              fontSize: '12.5px',
                              cursor: 'pointer',
                              boxShadow: '0 2px 6px rgba(16, 185, 129, 0.3)',
                              transition: 'background-color 0.2s'
                            }}
                          >
                            {lang === 'ta' ? 'அனுப்பு' : 'Send'}
                          </button>
                        </div>
                      </form>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <button
                          type="button"
                          onClick={() => setActiveTab('chatbot')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: 'none',
                            border: 'none',
                            color: '#047857',
                            fontSize: '12.5px',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                        >
                          <span>🎧</span>
                          <span>{lang === 'ta' ? 'குரல் ஆதரவு' : 'Voice Support'}</span>
                        </button>
                        <div style={{ width: '1px', height: '18px', backgroundColor: '#cbd5e1' }} />
                        <button
                          type="button"
                          onClick={handleToggleLanguage}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#475569',
                            fontSize: '12.5px',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                        >
                          <span style={{ color: lang === 'ta' ? '#047857' : '#64748b' }}>தமிழ்</span> | <span style={{ color: lang === 'en' ? '#047857' : '#64748b' }}>English</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {activeTab === 'dashboard' ? (
                    <footer style={{
                      backgroundColor: '#ffffff',
                      borderTop: '1px solid #e2e8f0',
                      padding: '14px 28px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '12.5px',
                      color: '#475569',
                      flexWrap: 'wrap',
                      gap: '12px',
                      marginTop: 'auto'
                    }}>
                      <div>
                        © 2026 Agricultural Intelligence System. All rights reserved.
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', color: '#64748b' }}>
                        <span style={{ cursor: 'pointer' }}>Privacy Policy</span>
                        <span>|</span>
                        <span style={{ cursor: 'pointer' }}>Terms of Service</span>
                        <span>|</span>
                        <span style={{ cursor: 'pointer' }}>Help & Support</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#059669', fontWeight: '700' }}>
                        <span>🌱</span>
                        <span>Grow Smart | Farm Better</span>
                      </div>
                    </footer>
                  ) : (
                    <footer className="app-footer">
                      <div className="footer-main-row">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)', border: '1.5px solid rgba(255,255,255,0.2)' }}>🌱</div>
                          <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                            <h3 style={{ margin: 0, fontSize: '18px', color: '#ffffff', fontWeight: '800', letterSpacing: '-0.2px' }}>{text.appTitle}</h3>
                            <p style={{ margin: '2px 0 0 0', fontSize: '12.5px', color: '#a7f3d0', fontWeight: '500' }}>Smart Farming | Better Tomorrow</p>
                          </div>
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap', justifyContent: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#6ee7b7', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', border: '1px solid rgba(110, 231, 183, 0.3)' }}>🌿</div>
                            <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                              <span style={{ fontWeight: '700', color: '#ffffff', fontSize: '13.5px' }}>{text.footerCol1}</span>
                              <span style={{ fontSize: '11.5px', color: '#a7f3d0' }}>{text.footerCol1Sub}</span>
                            </div>
                          </div>
                          
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#6ee7b7', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', border: '1px solid rgba(110, 231, 183, 0.3)' }}>👥</div>
                            <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                              <span style={{ fontWeight: '700', color: '#ffffff', fontSize: '13.5px' }}>{text.footerCol2}</span>
                              <span style={{ fontSize: '11.5px', color: '#a7f3d0' }}>{text.footerCol2Sub}</span>
                            </div>
                          </div>
                          
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#6ee7b7', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', border: '1px solid rgba(110, 231, 183, 0.3)' }}>📈</div>
                            <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                              <span style={{ fontWeight: '700', color: '#ffffff', fontSize: '13.5px' }}>{text.footerCol3}</span>
                              <span style={{ fontSize: '11.5px', color: '#a7f3d0' }}>{text.footerCol3Sub}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div style={{ textAlign: 'right', fontFamily: "'Segoe Script', 'Brush Script MT', cursive", transform: 'rotate(-2deg)', fontSize: '20px', fontWeight: 'bold', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div>{text.footerMotto1}<br/>{text.footerMotto2}</div> <span style={{ color: '#6ee7b7', fontSize: '24px' }}>🍃</span>
                        </div>
                      </div>

                      <div className="footer-bottom-row">
                        <div>
                          © 2026 Web-Based Agricultural Intelligence System. All rights reserved.
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <button
                            type="button"
                            onClick={handleToggleLanguage}
                            style={{ padding: '6px 14px', borderRadius: '20px', border: '1px solid rgba(167, 243, 208, 0.4)', backgroundColor: 'rgba(255, 255, 255, 0.1)', color: '#ecfdf5', fontSize: '12px', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', transition: 'all 0.2s ease' }}
                          >
                            <span>🌐</span>
                            <span>{text.langBtn}</span>
                          </button>
                        </div>
                      </div>
                    </footer>
                  )}

              </div>
            </div>
          </ProtectedFarmerDashboard>
  );

  return (
    <Router>
      <SessionUpgradeListener />
      <style>{globalStyles}</style>
      <Routes>
        <Route path="/farmer-login" element={<FarmerLogin />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/register" element={<FarmerRegister />} />
        <Route path="/farmer-register" element={<FarmerRegister />} />
        <Route path="/login" element={<LoginSelection />} />

        {['/', '/dashboard', '/disease', '/detection', '/crop-recommendation', '/fertilizer-recommendation', '/crop-nutrient-management', '/crop-calendar', '/harvest', '/agricultural-waste', '/weather', '/schemes', '/ai-assistant', '/chatbot', '/products', '/market', '/report', '/settings'].map(routePath => (
          <Route key={routePath} path={routePath} element={farmerDashboardLayout} />
        ))}

        <Route path="/admin" element={<AdminRoute><Suspense fallback={<PageLoader label="Loading Admin Dashboard..." />}><AdminDashboard /></Suspense></AdminRoute>} />
        <Route path="/admin/:tab" element={<AdminRoute><Suspense fallback={<PageLoader label="Loading Admin Dashboard..." />}><AdminDashboard /></Suspense></AdminRoute>} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}

export default App;
