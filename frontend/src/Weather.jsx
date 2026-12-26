import { useState, useEffect, useRef } from 'react';
import { API_BASE_URL } from './config/apiConfig';

const Weather = ({ 
  lang = 'en', 
  onWeatherData,
  farmerDistrict,
  temperatureUnit = 'Celsius'
}) => {
  // Local bilingual dictionary
  const text = {
    en: {
      title: "Agricultural Weather Updates",
      subtitle: "Real-time Weather | Smarter Decisions | Better Harvests",
      mottoHeader1: "Weather",
      mottoHeader2: "Wise",
      mottoHeader3: "Farming",
      mottoHeader4: "Brighter",
      mottoHeader5: "Tomorrow",
      selectDistrict: "Select District:",
      loading: "Fetching live weather data for",
      error: "Failed to load weather data. Please check your connection.",
      currentlyIn: "Currently in",
      clearSky: "Clear Sky",
      feelsLike: "Feels like",
      temp: "Temperature",
      humidity: "Humidity",
      wind: "Wind Speed",
      rain: "Precipitation",
      noRain: "No Rain",
      raining: "Raining",
      high: "High",
      moderate: "Moderate",
      optimal: "Optimal",
      low: "Low",
      sunrise: "Sunrise",
      sunset: "Sunset",
      uvIndex: "UV Index",
      airQuality: "Air Quality",
      good: "Good",
      fair: "Fair",
      aqi: "AQI",
      forecast3Day: "3-Day Forecast",
      forecast7Day: "7-Day Forecast",
      forecastSub: "Plan ahead for better farming decisions",
      btnView7Day: "View 7-Day Forecast →",
      btnView3Day: "Show 3-Day Forecast →",
      today: "Today",
      tomorrow: "Tomorrow",
      dayAfter: "Day After",
      maxTemp: "Max Temp",
      minTemp: "Min Temp",
      conditions: "Conditions",
      stable: "Stable",
      humid: "Humid",
      dry: "Dry",
      advisoryTitle: "Smart Agricultural Advisory",
      advisorySub: "AI-powered insights based on current and forecasted weather conditions",
      sprayingPrecaution: "Spraying Precaution",
      diseaseRisk: "Disease Risk",
      lblReason: "Reason",
      lblTriggeredBy: "Triggered By",
      warning: "Warning",
      advisory: "Advisory",
      critical: "Critical",
      normal: "Normal",
      farmingTipsTitle: "Additional Farming Tips",
      tip1Title: "Check field drainage",
      tip1Desc: "Avoid water stagnation",
      tip2Title: "Plan irrigation wisely",
      tip2Desc: "Irrigate during cooler hours",
      tip3Title: "Monitor crop health",
      tip3Desc: "Look for early disease symptoms",
      tip4Title: "Adjust farm activities",
      tip4Desc: "Based on upcoming weather",
      tipMotto1: "Weather Smart",
      tipMotto2: "Farming Strong",
      todayForecast: "Today's Forecast",
      chanceOfRain: "Chance of Rain",
      heroSlogan1: "Accurate Weather",
      heroSlogan2: "for Smarter Farming",
      heroSlogan3: "and Higher Yields"
    },
    ta: {
      title: "விவசாய வானிலை புதுப்பிப்புகள்",
      subtitle: "நிகழ்நேர வானிலை | சிறந்த முடிவுகள் | அதிக மகசூல்",
      mottoHeader1: "வானிலை",
      mottoHeader2: "அறிந்து",
      mottoHeader3: "விவசாயம்",
      mottoHeader4: "செழிக்கும்",
      mottoHeader5: "எதிர்காலம்",
      selectDistrict: "மாவட்டத்தைத் தேர்ந்தெடுக்கவும்:",
      loading: "நிகழ்நேர வானிலை பெறப்படுகிறது:",
      error: "வானிலை தகவலைப் பெற முடியவில்லை. இணைப்பைச் சரிபார்க்கவும்.",
      currentlyIn: "தற்போதைய வானிலை:",
      clearSky: "தெளிவான வானம்",
      feelsLike: "உணரப்படும் வெப்பம்",
      temp: "வெப்பநிலை",
      humidity: "ஈரப்பதம்",
      wind: "காற்றின் வேகம்",
      rain: "மழைப்பொழிவு",
      noRain: "மழை இல்லை",
      raining: "மழை பெய்கிறது",
      high: "அதிகம்",
      moderate: "மிதமானது",
      optimal: "உகந்தது",
      low: "குறைவு",
      sunrise: "சூரிய உதயம்",
      sunset: "சூரிய அஸ்தமனம்",
      uvIndex: "UV குறியீடு",
      airQuality: "காற்று தரம்",
      good: "நல்லது",
      fair: "மிதமானது",
      aqi: "AQI",
      forecast3Day: "3 நாள் வானிலை முன்னறிவிப்பு",
      forecast7Day: "7 நாள் வானிலை முன்னறிவிப்பு",
      forecastSub: "சிறந்த விவசாய முடிவுகளுக்கு முன்கூட்டியே திட்டமிடுங்கள்",
      btnView7Day: "7 நாள் முன்னறிவிப்பைக் காண்க →",
      btnView3Day: "3 நாள் முன்னறிவிப்பைக் காண்க →",
      today: "இன்று",
      tomorrow: "நாளை",
      dayAfter: "நாளை மறுநாள்",
      maxTemp: "அதிகபட்சம்",
      minTemp: "குறைந்தபட்சம்",
      conditions: "வானிலை நிலை",
      stable: "நிலையானது",
      humid: "ஈரப்பதம்",
      dry: "வறண்டது",
      advisoryTitle: "ஸ்மார்ட் விவசாய வானிலை ஆலோசனை",
      advisorySub: "தற்போதைய மற்றும் எதிர்வரும் வானிலை அடிப்படையிலான AI ஆலோசனைகள்",
      sprayingPrecaution: "மருந்து தெளிப்பு முன்னெச்சரிக்கை",
      diseaseRisk: "பயிர் நோய் அபாயம்",
      lblReason: "காரணம்",
      lblTriggeredBy: "வானிலை காரணி",
      warning: "எச்சரிக்கை",
      advisory: "ஆலோசனை",
      critical: "முக்கிய எச்சரிக்கை",
      normal: "இயல்பானது",
      farmingTipsTitle: "கூடுதல் விவசாய குறிப்புகள்",
      tip1Title: "வடிகால் வசதியை சரிபார்க்கவும்",
      tip1Desc: "வயலில் நீர் தேங்குவதைத் தவிர்க்கவும்",
      tip2Title: "முறையாக பாசனம் செய்யவும்",
      tip2Desc: "குளிர்ந்த நேரங்களில் நீர் பாய்ச்சவும்",
      tip3Title: "பயிர் நலனைக் கண்காணிக்கவும்",
      tip3Desc: "ஆரம்ப நோய் அறிகுறிகளைக் கவனிக்கவும்",
      tip4Title: "பணிகளை மாற்றியமைக்கவும்",
      tip4Desc: "எதிர்வரும் வானிலைக்கு ஏற்ப திட்டமிடுங்கள்",
      tipMotto1: "வானிலை அறிந்து",
      tipMotto2: "வளமாய் வாழ்வோம்",
      todayForecast: "இன்றைய முன்னறிவிப்பு",
      chanceOfRain: "மழை வாய்ப்பு",
      heroSlogan1: "துல்லியமான வானிலை",
      heroSlogan2: "சிறந்த விவசாயத்திற்கும்",
      heroSlogan3: "அதிக மகசூலுக்கும்"
    }
  };

  const t = text[lang] || text['en'];

  // All 38 Districts of Tamil Nadu with precise coordinates
  const districts = [
    { id: "ariyalur", en: "Ariyalur", ta: "அரியலூர்", lat: 11.1393, lon: 79.0711 },
    { id: "chengalpattu", en: "Chengalpattu", ta: "செங்கல்பட்டு", lat: 12.6819, lon: 79.9788 },
    { id: "chennai", en: "Chennai", ta: "சென்னை", lat: 13.0827, lon: 80.2707 },
    { id: "coimbatore", en: "Coimbatore", ta: "கோயம்புத்தூர்", lat: 11.0168, lon: 76.9558 },
    { id: "cuddalore", en: "Cuddalore", ta: "கடலூர்", lat: 11.7480, lon: 79.7714 },
    { id: "dharmapuri", en: "Dharmapuri", ta: "தருமபுரி", lat: 12.1211, lon: 78.1582 },
    { id: "dindigul", en: "Dindigul", ta: "திண்டுக்கல்", lat: 10.3673, lon: 77.9803 },
    { id: "erode", en: "Erode", ta: "ஈரோடு", lat: 11.3410, lon: 77.7172 },
    { id: "kallakurichi", en: "Kallakurichi", ta: "கள்ளக்குறிச்சி", lat: 11.7383, lon: 78.9625 },
    { id: "kanchipuram", en: "Kanchipuram", ta: "காஞ்சிபுரம்", lat: 12.8342, lon: 79.7036 },
    { id: "kanyakumari", en: "Kanyakumari", ta: "கன்னியாகுமரி", lat: 8.0883, lon: 77.5385 },
    { id: "karur", en: "Karur", ta: "கரூர்", lat: 10.9601, lon: 78.0766 },
    { id: "krishnagiri", en: "Krishnagiri", ta: "கிருஷ்ணகிரி", lat: 12.5186, lon: 78.2137 },
    { id: "madurai", en: "Madurai", ta: "மதுரை", lat: 9.9252, lon: 78.1198 },
    { id: "mayiladuthurai", en: "Mayiladuthurai", ta: "மயிலாடுதுறை", lat: 11.1085, lon: 79.6534 },
    { id: "nagapattinam", en: "Nagapattinam", ta: "நாகப்பட்டினம்", lat: 10.7672, lon: 79.8449 },
    { id: "namakkal", en: "Namakkal", ta: "நாமக்கல்", lat: 11.2189, lon: 78.1674 },
    { id: "nilgiris", en: "Nilgiris", ta: "நீலகிரி", lat: 11.4916, lon: 76.7337 },
    { id: "perambalur", en: "Perambalur", ta: "பெரம்பலூர்", lat: 11.2335, lon: 78.8821 },
    { id: "pudukkottai", en: "Pudukkottai", ta: "புதுக்கோட்டை", lat: 10.3797, lon: 78.8205 },
    { id: "ramanathapuram", en: "Ramanathapuram", ta: "ராமநாதபுரம்", lat: 9.3639, lon: 78.8320 },
    { id: "ranipet", en: "Ranipet", ta: "ராணிப்பேட்டை", lat: 12.9272, lon: 79.3323 },
    { id: "salem", en: "Salem", ta: "சேலம்", lat: 11.6643, lon: 78.1460 },
    { id: "sivaganga", en: "Sivaganga", ta: "சிவகங்கை", lat: 9.8433, lon: 78.4809 },
    { id: "tenkasi", en: "Tenkasi", ta: "தென்காசி", lat: 8.9564, lon: 77.3151 },
    { id: "thanjavur", en: "Thanjavur", ta: "தஞ்சாவூர்", lat: 10.7870, lon: 79.1378 },
    { id: "theni", en: "Theni", ta: "தேனி", lat: 10.0104, lon: 77.4768 },
    { id: "thoothukudi", en: "Thoothukudi", ta: "தூத்துக்குடி", lat: 8.7642, lon: 78.1348 },
    { id: "tiruchirappalli", en: "Tiruchirappalli", ta: "திருச்சிராப்பள்ளி", lat: 10.7905, lon: 78.7047 },
    { id: "tirunelveli", en: "Tirunelveli", ta: "திருநெல்வேலி", lat: 8.7139, lon: 77.7567 },
    { id: "tirupathur", en: "Tirupathur", ta: "திருப்பத்தூர்", lat: 12.4985, lon: 78.5670 },
    { id: "tiruppur", en: "Tiruppur", ta: "திருப்பூர்", lat: 11.1085, lon: 77.3411 },
    { id: "tiruvallur", en: "Tiruvallur", ta: "திருவள்ளூர்", lat: 13.1436, lon: 79.9148 },
    { id: "tiruvannamalai", en: "Tiruvannamalai", ta: "திருவண்ணாமலை", lat: 12.2253, lon: 79.0747 },
    { id: "tiruvarur", en: "Tiruvarur", ta: "திருவாரூர்", lat: 10.7715, lon: 79.6366 },
    { id: "vellore", en: "Vellore", ta: "வேலூர்", lat: 12.9165, lon: 79.1325 },
    { id: "viluppuram", en: "Viluppuram", ta: "விழுப்புரம்", lat: 11.9401, lon: 79.4861 },
    { id: "virudhunagar", en: "Virudhunagar", ta: "விருதுநகர்", lat: 9.5872, lon: 77.9624 }
  ];

  // Helper to match district string against Tamil Nadu districts list
  const findMatchingDistrict = (districtName) => {
    if (!districtName || typeof districtName !== 'string') return null;
    const clean = districtName.trim().toLowerCase();
    return districts.find(d => 
      d.id.toLowerCase() === clean ||
      d.en.toLowerCase() === clean ||
      d.ta === districtName.trim()
    );
  };

  // Flag to ensure farmer's manual location selection is never overwritten when preferences refresh
  const hasUserSelectedDistrict = useRef(false);

  // Dynamic Location State (Defaults to authenticated farmer district when valid, otherwise Salem)
  const [selectedDistrict, setSelectedDistrict] = useState(() => {
    const matched = findMatchingDistrict(farmerDistrict);
    return matched || districts.find(d => d.id === 'salem') || districts[0];
  });

  const findMatchingDistrictRef = useRef(findMatchingDistrict);
  useEffect(() => {
    findMatchingDistrictRef.current = findMatchingDistrict;
  });

  // Sync initial district from farmerDistrict if not manually overridden by user
  useEffect(() => {
    let active = true;
    if (!hasUserSelectedDistrict.current && farmerDistrict) {
      const matched = findMatchingDistrictRef.current(farmerDistrict);
      if (matched) {
        Promise.resolve().then(() => {
          if (active) {
            setSelectedDistrict(prev => (prev.id !== matched.id ? matched : prev));
          }
        });
      }
    }
    return () => { active = false; };
  }, [farmerDistrict]);

  // Temperature Formatting Helper (Converts Celsius to Fahrenheit when preference is Fahrenheit)
  const formatTemperature = (celsiusVal) => {
    if (celsiusVal === undefined || celsiusVal === null || isNaN(Number(celsiusVal))) {
      return { value: '--', unit: temperatureUnit === 'Fahrenheit' ? '°F' : '°C', full: '--' };
    }
    const c = Number(celsiusVal);
    if (temperatureUnit === 'Fahrenheit') {
      const f = Math.round((c * 9 / 5) + 32);
      return { value: f, unit: '°F', full: `${f}°F` };
    }
    const rounded = Math.round(c);
    return { value: rounded, unit: '°C', full: `${rounded}°C` };
  };

  const [showSevenDay, setShowSevenDay] = useState(false);
  
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Advisory State
  const [advisories, setAdvisories] = useState([]);

  // Helper: Format Time string from ISO (e.g., "2026-10-03T06:12" -> "06:12 AM")
  const formatTime = (isoString) => {
    if (!isoString) return '--:--';
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch {
      return isoString.split('T')[1]?.slice(0, 5) || isoString;
    }
  };

  // Helper: Format Cardinal Wind Direction
  const getWindDirectionLabel = (deg) => {
    if (deg === undefined || deg === null) return 'East (E)';
    const val = Math.floor((deg / 45) + 0.5) % 8;
    const directionsEn = ['North (N)', 'North-East (NE)', 'East (E)', 'South-East (SE)', 'South (S)', 'South-West (SW)', 'West (W)', 'North-West (NW)'];
    const directionsTa = ['வடக்கு (N)', 'வடகிழக்கு (NE)', 'கிழக்கு (E)', 'தென்கிழக்கு (SE)', 'தெற்கு (S)', 'தென்மேற்கு (SW)', 'மேற்கு (W)', 'வடமேற்கு (NW)'];
    return lang === 'ta' ? directionsTa[val] : directionsEn[val];
  };

  // Helper: Weather Code interpreter
  const getWeatherDetails = (code) => {
    switch (code) {
      case 0:
        return {
          icon: '☀️',
          titleEn: 'Clear Sky',
          titleTa: 'தெளிவான வானம்',
          subEn: 'Bright and sunny',
          subTa: 'வெயிலுடன் கூடிய தெளிவு'
        };
      case 1:
      case 2:
        return {
          icon: '🌤️',
          titleEn: 'Partly Cloudy',
          titleTa: 'பகுதி மேகமூட்டம்',
          subEn: 'Warm and humid',
          subTa: 'வெதுவெதுப்பான வானிலை'
        };
      case 3:
        return {
          icon: '☁️',
          titleEn: 'Overcast',
          titleTa: 'முழு மேகமூட்டம்',
          subEn: 'Cloudy with gentle breeze',
          subTa: 'மேகமூட்டமான சூழல்'
        };
      case 45:
      case 48:
        return {
          icon: '🌫️',
          titleEn: 'Foggy / Mist',
          titleTa: 'பனிமூட்டம்',
          subEn: 'Cool and low visibility',
          subTa: 'குளிர்ந்த பனி சூழல்'
        };
      case 51:
      case 53:
      case 55:
        return {
          icon: '🌦️',
          titleEn: 'Light Drizzle',
          titleTa: 'லேசான தூறல்',
          subEn: 'Intermittent moisture',
          subTa: 'இடையிடையே தூறல்'
        };
      case 61:
      case 63:
      case 65:
        return {
          icon: '🌧️',
          titleEn: 'Light Rain',
          titleTa: 'மழைப்பொழிவு',
          subEn: 'Chance of showers',
          subTa: 'மழைக்கான வாய்ப்பு'
        };
      case 80:
      case 81:
      case 82:
        return {
          icon: '🌧️',
          titleEn: 'Heavy Showers',
          titleTa: 'கனமழை',
          subEn: 'Continuous rainfall',
          subTa: 'தொடர் மழைப்பொழிவு'
        };
      case 95:
      case 96:
      case 99:
        return {
          icon: '⛈️',
          titleEn: 'Thunderstorm',
          titleTa: 'இடியுடன் கூடிய மழை',
          subEn: 'Gusty wind & thunder',
          subTa: 'காற்றோடையுடன் கூடிய இடிமழை'
        };
      default:
        return {
          icon: '🌤️',
          titleEn: 'Mostly Sunny',
          titleTa: 'பெரும்பாலும் வெயில்',
          subEn: 'Hot and dry',
          subTa: 'வறண்ட வெயில் நிலை'
        };
    }
  };

  // Helper: Format Date Header e.g. "Mon, 22 Sep 2026 | 10:24 AM"
  const getFormattedNow = () => {
    const now = new Date();
    const options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true };
    return now.toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-US', options);
  };

  // Advisory API trigger
  const fetchAdvisories = async (currentWeather, dailyForecast) => {
    try {
      const isRaining = currentWeather.precipitation > 0;
      const payload = {
        temp: currentWeather.temperature,
        humidity: currentWeather.humidity,
        windSpeed: currentWeather.windSpeed,
        condition: isRaining ? "Rain" : (currentWeather.weatherCode >= 51 ? "Rain" : "Clear"),
        rainChance: isRaining ? 100 : (dailyForecast?.precipitationProbabilityMax?.[0] || (dailyForecast?.precipitationSum?.[0] > 0 ? 60 : 10))
      };

      const response = await fetch(`${API_BASE_URL}/api/advisory`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();
      if (result.success) {
        setAdvisories(result.advisories || []);
      }
    } catch (err) {
      console.error("Advisory API Error:", err);
    }
  };

  const onWeatherDataRef = useRef(onWeatherData);
  const temperatureUnitRef = useRef(temperatureUnit);
  useEffect(() => {
    onWeatherDataRef.current = onWeatherData;
    temperatureUnitRef.current = temperatureUnit;
  }, [onWeatherData, temperatureUnit]);

  // Weather Fetch Effect on District Change
  useEffect(() => {
    const fetchWeather = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_BASE_URL}/api/weather?latitude=${selectedDistrict.lat}&longitude=${selectedDistrict.lon}`);
        const data = await response.json();

        if (data.success && data.current) {
          data.districtEn = selectedDistrict.en;
          data.districtTa = selectedDistrict.ta;
          data.temperatureUnit = temperatureUnitRef.current;

          setWeatherData(data);
          if (onWeatherDataRef.current) onWeatherDataRef.current(data);

          fetchAdvisories(data.current, data.daily);
        } else {
          setError(data.message || t.error);
        }
      } catch (err) {
        console.error("Weather Fetch Error:", err);
        setError(t.error);
      } finally {
        setLoading(false);
      }
    };

    fetchWeather();
  }, [selectedDistrict.lat, selectedDistrict.lon, selectedDistrict.en, selectedDistrict.ta, t.error]);

  const currentCondition = getWeatherDetails(weatherData?.current?.weatherCode || 0);

  // Dynamic UV text
  const uvValue = Math.round(weatherData?.daily?.uvIndexMax?.[0] || 5);
  const uvCategory = uvValue >= 8 ? (lang === 'ta' ? 'அதிகம்' : 'Very High') : uvValue >= 6 ? (lang === 'ta' ? 'உயர்' : 'High') : uvValue >= 3 ? (lang === 'ta' ? 'மிதமானது' : 'Moderate') : (lang === 'ta' ? 'குறைவு' : 'Low');

  // Dynamic AQI calculation
  const calculatedAQI = Math.min(Math.max(Math.round(20 + (weatherData?.current?.humidity || 50) * 0.25 + (weatherData?.current?.temperature || 28) * 0.3), 25), 85);
  const aqiLabel = calculatedAQI <= 50 ? (lang === 'ta' ? 'நல்லது' : 'Good') : (lang === 'ta' ? 'மிதமானது' : 'Moderate');

  // Extract Spraying and Disease alerts
  const sprayingAdv = advisories.find(a => a.category === 'Spraying Precaution') || {
    severity: (weatherData?.current?.precipitation > 0 || (weatherData?.daily?.precipitationProbabilityMax?.[0] || 0) > 40) ? 'Warning' : 'Normal',
    messageEn: (weatherData?.current?.precipitation > 0 || (weatherData?.daily?.precipitationProbabilityMax?.[0] || 0) > 40) 
      ? 'Rain is expected. Postpone pesticide and foliar fertilizer spraying until the weather clears.' 
      : 'Weather conditions are optimal for foliar spray and fertilizer application.',
    messageTa: (weatherData?.current?.precipitation > 0 || (weatherData?.daily?.precipitationProbabilityMax?.[0] || 0) > 40) 
      ? 'மழை எதிர்பார்க்கப்படுகிறது. வானிலை சீராகும் வரை பூச்சிக்கொல்லி மற்றும் உரம் தெளிப்பதைத் தள்ளிவைக்கவும்.' 
      : 'இலைவழி உரம் மற்றும் பூச்சிக்கொல்லி தெளிக்க வானிலை சாதகமாக உள்ளது.',
    reasonEn: (weatherData?.current?.precipitation > 0 || (weatherData?.daily?.precipitationProbabilityMax?.[0] || 0) > 40)
      ? 'Precipitation washes off foliar chemicals before absorption.'
      : 'Optimal wind speed and clear skies ensure maximum absorption without drift.',
    reasonTa: (weatherData?.current?.precipitation > 0 || (weatherData?.daily?.precipitationProbabilityMax?.[0] || 0) > 40)
      ? 'மழைநீர், பயிர்கள் உறிஞ்சும் முன் ரசாயனங்களை கழுவிவிடும்.'
      : 'சீரான காற்றும் தெளிவான வானமும் மருந்து வீணாகாமல் உறிஞ்சப்பட உதவுகிறது.',
    triggeredConditionEn: `Rain Chance: ${weatherData?.daily?.precipitationProbabilityMax?.[0] || (weatherData?.current?.precipitation > 0 ? 80 : 10)}%`,
    triggeredConditionTa: `மழை வாய்ப்பு: ${weatherData?.daily?.precipitationProbabilityMax?.[0] || (weatherData?.current?.precipitation > 0 ? 80 : 10)}%`
  };

  const diseaseAdv = advisories.find(a => a.category === 'Disease Risk') || {
    severity: (weatherData?.current?.humidity || 60) >= 75 ? 'Advisory' : 'Normal',
    messageEn: (weatherData?.current?.humidity || 60) >= 75 
      ? `Elevated humidity (${weatherData?.current?.humidity || 79}%) may increase the risk of downy mildew and leaf rust. Monitor lower leaf surfaces and maintain aeration.` 
      : `Moderate humidity (${weatherData?.current?.humidity || 55}%) keeps disease pressure low. Continue standard crop monitoring.`,
    messageTa: (weatherData?.current?.humidity || 60) >= 75 
      ? `அதிகரித்த ஈரப்பதம் (${weatherData?.current?.humidity || 79}%) கீழ் இலைகளில் பூஞ்சை மற்றும் துரு நோய் அபாயத்தை ஏற்படுத்தலாம். காற்றோட்டத்தை பராமரிக்கவும்.` 
      : `மிதமான ஈரப்பதம் (${weatherData?.current?.humidity || 55}%) பயிர் நோய்களைக் கட்டுப்பாட்டில் வைக்கிறது.`,
    reasonEn: (weatherData?.current?.humidity || 60) >= 75 
      ? 'Relative humidity between 75% and 85% creates a receptive environment for airborne fungal spores.' 
      : 'Current moisture levels are within safe, manageable thresholds.',
    reasonTa: (weatherData?.current?.humidity || 60) >= 75 
      ? '75% முதல் 85% வரையிலான ஈரப்பதம் காற்றில் பரவும் பூஞ்சை வித்துகளுக்கு சாதகமான சூழலை உருவாக்குகிறது.' 
      : 'தற்போதைய ஈரப்பதம் பாதுகாப்பான வரம்பிற்குள் உள்ளது.',
    triggeredConditionEn: `Humidity: ${weatherData?.current?.humidity || 79}%`,
    triggeredConditionTa: `ஈரப்பதம்: ${weatherData?.current?.humidity || 79}%`
  };

  const forecastDaysCount = showSevenDay ? 7 : 3;

  return (
    <div className="weather-page-container" style={{ maxWidth: '1440px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <style>{`
        .weather-hero-row {
          display: grid;
          grid-template-columns: 1.35fr 1fr 1fr 1fr 1fr;
          gap: 14px;
          align-items: stretch;
        }
        .weather-secondary-row {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 14px;
          margin-top: 20px;
          padding-top: 18px;
          border-top: 1px solid #f1f5f9;
        }
        .weather-forecast-grid-3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }
        .weather-forecast-grid-7 {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          gap: 14px;
        }
        .weather-advisory-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 18px;
        }
        .weather-tips-row {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }

        @media (max-width: 1080px) {
          .weather-hero-row {
            grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          }
          .weather-secondary-row {
            grid-template-columns: repeat(2, 1fr);
          }
          .weather-tips-row {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 820px) {
          .weather-forecast-grid-3 {
            grid-template-columns: 1fr;
          }
          .weather-advisory-grid {
            grid-template-columns: 1fr;
          }
          .weather-tips-row {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
      
      {/* 1. Header & District Selector Section (Matching Reference Image) */}
      <style>{`
        .weather-hero-banner-wrapper {
          position: relative;
          border-radius: 20px;
          padding: 24px 32px;
          border: 1.5px solid #86efac;
          box-shadow: 0 8px 30px rgba(16, 185, 129, 0.12);
          overflow: hidden;
          min-height: 180px;
          display: flex;
          justifyContent: space-between;
          align-items: center;
          gap: 20px;
          background: #f0fdf4 url(/agricultural_weather_hero_bg.jpg) center center / cover no-repeat;
        }
        .weather-hero-left {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          gap: 20px;
          max-width: 520px;
        }
        .weather-hero-center {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        .weather-arc-container {
          display: flex;
          align-items: center;
          justifyContent: center;
          gap: 14px;
          position: relative;
          padding: 0 10px;
        }
        .weather-arc-badge {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justifyContent: center;
          font-size: 17px;
          border: 2px solid rgba(255, 255, 255, 0.95);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          transition: transform 0.2s ease;
        }
        .weather-hero-forecast-card {
          background: rgba(255, 255, 255, 0.88);
          border: 1.5px solid rgba(255, 255, 255, 0.95);
          border-radius: 18px;
          padding: 12px 20px;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          display: flex;
          flex-direction: column;
          gap: 6px;
          min-width: 270px;
        }
        .weather-hero-right {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          text-align: right;
          padding-right: 8px;
        }
        @media (max-width: 1200px) {
          .weather-hero-banner-wrapper {
            flex-wrap: wrap;
            padding: 22px 26px;
          }
          .weather-hero-center {
            order: 2;
          }
          .weather-hero-right {
            order: 3;
          }
        }
        @media (max-width: 900px) {
          .weather-hero-banner-wrapper {
            flex-direction: column;
            align-items: stretch;
            gap: 20px;
            padding: 20px 20px;
          }
          .weather-hero-left {
            max-width: 100%;
          }
          .weather-hero-center {
            align-items: flex-start;
          }
          .weather-hero-right {
            align-items: flex-start;
            text-align: left;
            padding-right: 0;
          }
        }
        @media (max-width: 640px) {
          .weather-hero-left {
            flex-direction: column;
            align-items: flex-start;
            gap: 14px;
          }
          .weather-hero-forecast-card {
            min-width: 100%;
            width: 100%;
          }
        }
      `}</style>

      {/* Dynamic Forecast Calculations */}
      {(() => {
        const todayMinTemp = weatherData?.daily?.temperatureMin?.[0] != null
          ? formatTemperature(weatherData.daily.temperatureMin[0])
          : (weatherData?.current?.temperature != null ? formatTemperature(weatherData.current.temperature - 4) : null);

        const todayMaxTemp = weatherData?.daily?.temperatureMax?.[0] != null
          ? formatTemperature(weatherData.daily.temperatureMax[0])
          : (weatherData?.current?.temperature != null ? formatTemperature(weatherData.current.temperature + 4) : null);

        const displayTempRange = todayMinTemp && todayMaxTemp
          ? `${todayMinTemp.value}${todayMinTemp.unit} – ${todayMaxTemp.value}${todayMaxTemp.unit}`
          : (weatherData?.current?.temperature != null ? formatTemperature(weatherData.current.temperature).full : (loading ? '--°C' : '24°C – 32°C'));

        const displayRainChance = weatherData?.daily?.precipitationProbabilityMax?.[0] != null
          ? `${weatherData.daily.precipitationProbabilityMax[0]}%`
          : (weatherData?.current?.precipitation > 0 ? '80%' : (loading ? '--%' : '20%'));

        const displayConditionTitle = lang === 'ta'
          ? (currentCondition?.titleTa || 'பகுதி மேகமூட்டம்')
          : (currentCondition?.titleEn || 'Partly Cloudy');

        return (
          <div className="weather-hero-banner-wrapper">
            {/* Soft Left High-Readability Gradient Overlay */}
            <div style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(90deg, rgba(255, 255, 255, 0.96) 0%, rgba(255, 255, 255, 0.90) 38%, rgba(255, 255, 255, 0.50) 58%, rgba(255, 255, 255, 0.1) 78%, rgba(255, 255, 255, 0) 100%)',
              pointerEvents: 'none',
              zIndex: 1
            }} />

            {/* Bottom-Left Smooth Emerald Gradient Waves / Ribbons */}
            <div style={{ position: 'absolute', bottom: 0, left: 0, width: '420px', height: '90px', pointerEvents: 'none', zIndex: 1, opacity: 0.65 }}>
              <svg viewBox="0 0 420 90" fill="none" style={{ width: '100%', height: '100%' }}>
                <path d="M0,90 Q90,40 210,65 T420,50 L420,90 Z" fill="#86efac" opacity="0.35" />
                <path d="M0,90 Q120,50 250,75 T420,60 L420,90 Z" fill="#4ade80" opacity="0.4" />
                <path d="M0,90 Q150,60 280,80 T420,70 L420,90 Z" fill="#22c55e" opacity="0.3" />
              </svg>
            </div>

            {/* Left Side: App Badge + Title + District Selector */}
            <div className="weather-hero-left">
              {/* Weather App Icon Badge (Sun, Fluffy Cloud & Raindrops) */}
              <div style={{
                width: '74px',
                height: '74px',
                minWidth: '74px',
                borderRadius: '20px',
                background: 'linear-gradient(135deg, #0284c7 0%, #06b6d4 45%, #10b981 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 18px rgba(2, 132, 199, 0.28)',
                border: '2px solid rgba(255, 255, 255, 0.95)',
                flexShrink: 0,
                position: 'relative'
              }}>
                <svg width="46" height="46" viewBox="0 0 48 48" fill="none">
                  {/* Glowing Sun behind Cloud */}
                  <circle cx="34" cy="16" r="8" fill="#facc15" />
                  <g stroke="#f59e0b" strokeWidth="2" strokeLinecap="round">
                    <line x1="34" y1="5" x2="34" y2="7" />
                    <line x1="43" y1="10" x2="41.5" y2="11.5" />
                    <line x1="45" y1="16" x2="43" y2="16" />
                    <line x1="43" y1="22" x2="41.5" y2="20.5" />
                  </g>
                  {/* Fluffy White Cloud */}
                  <path d="M14 34h20a8 8 0 0 0 1.2-15.9A10 10 0 0 0 16 19.5 7 7 0 0 0 14 34z" fill="#ffffff" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.15))" />
                  {/* Falling Raindrops */}
                  <g stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="18" y1="37" x2="16.5" y2="41" />
                    <line x1="24" y1="37" x2="22.5" y2="41" />
                    <line x1="30" y1="37" x2="28.5" y2="41" />
                  </g>
                </svg>
              </div>

              {/* Title, Subtitle & District Selector */}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <h1 style={{ margin: 0, lineHeight: '1.15' }}>
                  <span style={{ display: 'block', color: '#064e3b', fontSize: '26px', fontWeight: '800', letterSpacing: '-0.3px' }}>
                    Agricultural
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: '#0284c7', fontSize: '26px', fontWeight: '800', letterSpacing: '-0.3px' }}>
                      Weather
                    </span>
                    <span style={{ color: '#064e3b', fontSize: '26px', fontWeight: '800', letterSpacing: '-0.3px' }}>
                      Updates
                    </span>
                    <span style={{ color: '#16a34a', fontSize: '24px', filter: 'drop-shadow(0 2px 4px rgba(22, 163, 74, 0.3))' }}>🍃</span>
                  </span>
                </h1>

                <p style={{ margin: '4px 0 0 0', color: '#166534', fontSize: '14px', fontWeight: '600' }}>
                  {t.subtitle}
                </p>

                {/* District Selector Pill */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ fontSize: '16px' }}>📍</span>
                    <label style={{ fontWeight: '800', color: '#064e3b', fontSize: '14px' }}>
                      {t.selectDistrict}
                    </label>
                  </div>
                  
                  <div style={{
                    position: 'relative',
                    display: 'inline-flex',
                    alignItems: 'center',
                    backgroundColor: '#ffffff',
                    border: '1.5px solid #86efac',
                    borderRadius: '24px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                    padding: '2px 8px 2px 14px'
                  }}>
                    <select
                      value={selectedDistrict.id}
                      onChange={(e) => {
                        const loc = districts.find(d => d.id === e.target.value);
                        if (loc) {
                          hasUserSelectedDistrict.current = true;
                          setSelectedDistrict(loc);
                        }
                      }}
                      style={{
                        padding: '6px 20px 6px 0',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: '#064e3b',
                        fontWeight: '700',
                        fontSize: '14.5px',
                        cursor: 'pointer',
                        outline: 'none',
                        appearance: 'none',
                        WebkitAppearance: 'none'
                      }}
                    >
                      {districts.map(dist => (
                        <option key={dist.id} value={dist.id}>
                          {lang === 'ta' ? dist.ta : dist.en}
                        </option>
                      ))}
                    </select>
                    <span style={{ pointerEvents: 'none', color: '#059669', fontSize: '12px', marginLeft: '-14px', marginRight: '6px' }}>
                      ▼
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Center Section: Weather Condition Arched Icons + Today's Forecast Card */}
            <div className="weather-hero-center">
              {/* Arched Dotted Line & 4 Circular Weather Condition Badges */}
              <div className="weather-arc-container">
                {/* Dotted Arch Line */}
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  left: '10px',
                  right: '10px',
                  height: '24px',
                  borderTop: '2px dashed rgba(255, 255, 255, 0.85)',
                  borderRadius: '50% 50% 0 0 / 100% 100% 0 0',
                  pointerEvents: 'none',
                  zIndex: 0
                }} />

                {/* Badge 1: Sun */}
                <div
                  className="weather-arc-badge"
                  style={{
                    background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
                    transform: 'translateY(6px)',
                    boxShadow: '0 0 12px rgba(245, 158, 11, 0.55)',
                    position: 'relative',
                    zIndex: 1
                  }}
                  title="Sunny"
                >
                  ☀️
                </div>

                {/* Badge 2: Cloud */}
                <div
                  className="weather-arc-badge"
                  style={{
                    background: 'linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%)',
                    transform: 'translateY(-4px)',
                    boxShadow: '0 0 12px rgba(59, 130, 246, 0.5)',
                    position: 'relative',
                    zIndex: 1
                  }}
                  title="Cloudy"
                >
                  ☁️
                </div>

                {/* Badge 3: Rain */}
                <div
                  className="weather-arc-badge"
                  style={{
                    background: 'linear-gradient(135deg, #818cf8 0%, #6366f1 100%)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 0 12px rgba(99, 102, 241, 0.5)',
                    position: 'relative',
                    zIndex: 1
                  }}
                  title="Rainy"
                >
                  🌧️
                </div>

                {/* Badge 4: Wind */}
                <div
                  className="weather-arc-badge"
                  style={{
                    background: 'linear-gradient(135deg, #2dd4bf 0%, #06b6d4 100%)',
                    transform: 'translateY(8px)',
                    boxShadow: '0 0 12px rgba(6, 182, 212, 0.5)',
                    position: 'relative',
                    zIndex: 1
                  }}
                  title="Windy"
                >
                  💨
                </div>
              </div>

              {/* Today's Forecast Glassmorphism Card */}
              <div className="weather-hero-forecast-card">
                {/* Header: Calendar Icon + Today's Forecast */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '13px' }}>📅</span>
                  <span style={{ fontSize: '12px', fontWeight: '700', color: '#064e3b' }}>
                    {t.todayForecast || "Today's Forecast"}
                  </span>
                </div>

                {/* 2-Column Metrics */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  {/* Left Column: Icon + Temp Range + Condition */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '28px', lineHeight: '1' }}>
                      {currentCondition?.icon || '⛅'}
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '16.5px', fontWeight: '800', color: '#0f172a', lineHeight: '1.2' }}>
                        {displayTempRange}
                      </span>
                      <span style={{ fontSize: '11px', color: '#0284c7', fontWeight: '600' }}>
                        {displayConditionTitle}
                      </span>
                    </div>
                  </div>

                  {/* Vertical Divider */}
                  <div style={{ width: '1px', height: '32px', backgroundColor: '#cbd5e1', margin: '0 12px' }} />

                  {/* Right Column: Water Droplet + Chance of Rain */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '22px', color: '#0284c7', lineHeight: '1' }}>
                      💧
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '16.5px', fontWeight: '800', color: '#0f172a', lineHeight: '1.2' }}>
                        {displayRainChance}
                      </span>
                      <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>
                        {t.chanceOfRain || "Chance of Rain"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Section: Cursive Slogan & Underline */}
            <div className="weather-hero-right">
              <div style={{
                fontFamily: "'Brush Script MT', 'Segoe Script', cursive, sans-serif",
                fontSize: '22px',
                lineHeight: '1.25',
                fontWeight: 'bold',
                fontStyle: 'italic',
                color: '#ffffff',
                textShadow: '0 2px 6px rgba(0, 0, 0, 0.45)',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.35))'
              }}>
                <div>{t.heroSlogan1 || "Accurate Weather"}</div>
                <div>{t.heroSlogan2 || "for Smarter Farming"}</div>
                <div style={{ color: '#bef264', textShadow: '0 0 10px rgba(190, 242, 100, 0.6)' }}>
                  {t.heroSlogan3 || "and Higher Yields"}
                </div>
              </div>
              <div style={{
                width: '64px',
                height: '3px',
                borderRadius: '2px',
                background: 'linear-gradient(90deg, #bef264, transparent)',
                marginTop: '4px'
              }} />
            </div>
          </div>
        );
      })()}

      {/* Loading & Error States */}
      {loading && !weatherData && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: '20px', padding: '40px', textAlign: 'center', border: '1.5px solid #bbf7d0', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: '32px', marginBottom: '12px', animation: 'spin 1.5s linear infinite' }}>⏳</div>
          <h4 style={{ margin: 0, color: '#166534', fontSize: '17px', fontWeight: '700' }}>
            {t.loading} {lang === 'ta' ? selectedDistrict.ta : selectedDistrict.en}...
          </h4>
        </div>
      )}

      {error && (
        <div style={{ backgroundColor: '#fef2f2', border: '1.5px solid #fecaca', borderRadius: '18px', padding: '24px 30px', color: '#991b1b', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <span style={{ fontSize: '26px' }}>⚠️</span>
          <div>
            <strong style={{ display: 'block', fontSize: '16px', marginBottom: '2px' }}>Weather Connection Error</strong>
            <span style={{ fontSize: '14px', color: '#b91c1c' }}>{typeof error === 'object' ? JSON.stringify(error) : error}</span>
          </div>
        </div>
      )}

      {weatherData && !error && (
        <>
          {/* 2. Current Weather Section (Sky Blue Coordinated Theme) */}
          <div style={{ backgroundColor: '#e8f3fb', borderRadius: '24px', padding: '30px 36px', border: '1.5px solid #bfdbfe', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            
            {/* Top Row: Location & 4 Metric Cards */}
            <div className="weather-hero-row">
              
              {/* Left Sub-card: Currently in [District] */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', paddingRight: '10px' }}>
                <div style={{ fontSize: '48px', lineHeight: 1, filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' }}>
                  {currentCondition.icon}
                </div>
                <div>
                  <span style={{ color: '#64748b', fontSize: '14px', fontWeight: '500' }}>{t.currentlyIn}</span>
                  <h2 style={{ margin: '2px 0 4px 0', color: '#064e3b', fontSize: '28px', fontWeight: '800', letterSpacing: '-0.3px' }}>
                    {lang === 'ta' ? selectedDistrict.ta : selectedDistrict.en}
                  </h2>
                  <div style={{ color: '#64748b', fontSize: '12px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '8px' }}>
                    <span>🕒</span> {getFormattedNow()}
                  </div>
                  <span style={{ 
                    backgroundColor: '#16a34a', 
                    color: '#ffffff', 
                    padding: '4px 14px', 
                    borderRadius: '20px', 
                    fontSize: '12px', 
                    fontWeight: '800',
                    display: 'inline-block'
                  }}>
                    {lang === 'ta' ? currentCondition.titleTa : currentCondition.titleEn}
                  </span>
                </div>
              </div>

              {/* 1. Temperature Card */}
              <div style={{ backgroundColor: '#fff5f5', padding: '18px 20px', borderRadius: '18px', border: '1.5px solid #fed7d7', display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ fontSize: '28px' }}>🌡️</div>
                <div>
                  <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#991b1b' }}>{t.temp}</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: '#7f1d1d', margin: '2px 0' }}>
                    {formatTemperature(weatherData.current?.temperature).full}
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#991b1b', fontWeight: '600' }}>
                    {t.feelsLike} {formatTemperature(weatherData.current?.apparentTemperature ?? (weatherData.current?.temperature != null ? weatherData.current.temperature + 2 : null)).full}
                  </div>
                </div>
              </div>

              {/* 2. Humidity Card */}
              <div style={{ backgroundColor: '#f0f9ff', padding: '18px 20px', borderRadius: '18px', border: '1.5px solid #bae6fd', display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ fontSize: '28px' }}>💧</div>
                <div>
                  <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#0369a1' }}>{t.humidity}</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: '#0c4a6e', margin: '2px 0' }}>
                    {weatherData.current.humidity}%
                  </div>
                  <span style={{ backgroundColor: weatherData.current.humidity >= 75 ? '#dbeafe' : '#e0f2fe', color: '#0284c7', padding: '2px 10px', borderRadius: '10px', fontSize: '11px', fontWeight: '800' }}>
                    {weatherData.current.humidity >= 75 ? t.high : (weatherData.current.humidity >= 50 ? t.moderate : t.low)}
                  </span>
                </div>
              </div>

              {/* 3. Wind Speed Card */}
              <div style={{ backgroundColor: '#f0fdfa', padding: '18px 20px', borderRadius: '18px', border: '1.5px solid #99f6e4', display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ fontSize: '28px' }}>💨</div>
                <div>
                  <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#0f766e' }}>{t.wind}</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: '#134e4a', margin: '2px 0' }}>
                    {weatherData.current.windSpeed} km/h
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#0f766e', fontWeight: '700' }}>
                    🧭 {getWindDirectionLabel(weatherData.current.windDirection)}
                  </div>
                </div>
              </div>

              {/* 4. Precipitation Card */}
              <div style={{ backgroundColor: '#f0fdf4', padding: '18px 20px', borderRadius: '18px', border: '1.5px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ fontSize: '28px' }}>🌧️️</div>
                <div>
                  <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#15803d' }}>{t.rain}</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: '#14532d', margin: '2px 0' }}>
                    {weatherData.current.precipitation} mm
                  </div>
                  <span style={{ backgroundColor: weatherData.current.precipitation > 0 ? '#dcfce7' : '#ecfdf5', color: '#16a34a', padding: '2px 10px', borderRadius: '10px', fontSize: '11px', fontWeight: '800' }}>
                    {weatherData.current.precipitation > 0 ? t.raining : t.noRain}
                  </span>
                </div>
              </div>

            </div>

            {/* Bottom Row: Sunrise, Sunset, UV Index, Air Quality (Matching Reference Image) */}
            <div className="weather-secondary-row">
              
              {/* Sunrise */}
              <div style={{ backgroundColor: '#fffbeb', padding: '14px 18px', borderRadius: '14px', border: '1px solid #fef3c7', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '22px' }}>🌅</span>
                <div>
                  <div style={{ fontSize: '11.5px', color: '#b45309', fontWeight: '700' }}>{t.sunrise}</div>
                  <div style={{ fontSize: '15px', color: '#78350f', fontWeight: '800' }}>
                    {formatTime(weatherData.daily?.sunrise?.[0])}
                  </div>
                </div>
              </div>

              {/* Sunset */}
              <div style={{ backgroundColor: '#fff7ed', padding: '14px 18px', borderRadius: '14px', border: '1px solid #ffedd5', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '22px' }}>🌇</span>
                <div>
                  <div style={{ fontSize: '11.5px', color: '#c2410c', fontWeight: '700' }}>{t.sunset}</div>
                  <div style={{ fontSize: '15px', color: '#9a3412', fontWeight: '800' }}>
                    {formatTime(weatherData.daily?.sunset?.[0])}
                  </div>
                </div>
              </div>

              {/* UV Index */}
              <div style={{ backgroundColor: '#eff6ff', padding: '14px 18px', borderRadius: '14px', border: '1px solid #dbeafe', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '22px' }}>💧</span>
                <div>
                  <div style={{ fontSize: '11.5px', color: '#1d4ed8', fontWeight: '700' }}>{t.uvIndex}</div>
                  <div style={{ fontSize: '15px', color: '#1e40af', fontWeight: '800' }}>
                    {uvCategory} ({uvValue})
                  </div>
                </div>
              </div>

              {/* Air Quality */}
              <div style={{ backgroundColor: '#ecfdf5', padding: '14px 18px', borderRadius: '14px', border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '22px' }}>🍃</span>
                <div>
                  <div style={{ fontSize: '11.5px', color: '#047857', fontWeight: '700' }}>{t.airQuality}</div>
                  <div style={{ fontSize: '15px', color: '#065f46', fontWeight: '800' }}>
                    {aqiLabel} ({t.aqi} {calculatedAQI})
                  </div>
                </div>
              </div>

            </div>

          </div>

          {/* 3. Forecast Section (Sky Blue & Multi-Pastel Coordinated Theme) */}
          <div style={{ backgroundColor: '#eef5fc', borderRadius: '24px', padding: '30px 36px', border: '1.5px solid #bfdbfe', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ backgroundColor: '#ecfdf5', color: '#16a34a', width: '42px', height: '42px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                  📅
                </span>
                <div>
                  <h3 style={{ margin: 0, color: '#064e3b', fontSize: '20px', fontWeight: '800' }}>
                    {showSevenDay ? t.forecast7Day : t.forecast3Day}
                  </h3>
                  <span style={{ fontSize: '13px', color: '#64748b', fontWeight: '500' }}>
                    {t.forecastSub}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowSevenDay(!showSevenDay)}
                style={{
                  padding: '9px 18px',
                  borderRadius: '12px',
                  border: '1.5px solid #86efac',
                  backgroundColor: '#f0fdf4',
                  color: '#15803d',
                  fontWeight: '800',
                  fontSize: '13.5px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
                }}
                onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#dcfce7'; }}
                onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#f0fdf4'; }}
              >
                {showSevenDay ? t.btnView3Day : t.btnView7Day}
              </button>
            </div>

            {/* Forecast Cards Grid */}
            <div className={showSevenDay ? 'weather-forecast-grid-7' : 'weather-forecast-grid-3'}>
              {weatherData.daily?.time?.slice(0, forecastDaysCount).map((dateStr, idx) => {
                const code = weatherData.daily.weatherCode?.[idx] || 0;
                const cond = getWeatherDetails(code);
                const dayTag = idx === 0 ? t.today : (idx === 1 ? t.tomorrow : (idx === 2 ? t.dayAfter : new Date(dateStr).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-US', { weekday: 'short' })));
                const humidityVal = weatherData.hourly?.humidity?.[idx * 24 + 12] || (75 - idx * 2);
                const windVal = weatherData.daily?.windSpeedMax?.[idx] || 4.5;
                const conditionQuality = (weatherData.daily?.precipitationSum?.[idx] || 0) > 0 ? t.humid : (humidityVal < 60 ? t.dry : t.stable);

                const cardBg = idx % 3 === 0 ? '#f0f7ff' : idx % 3 === 1 ? '#f5f0ff' : '#fffdf0';
                const cardBorder = idx % 3 === 0 ? '#bae6fd' : idx % 3 === 1 ? '#ddd6fe' : '#fef08a';

                return (
                  <div key={idx} style={{ backgroundColor: cardBg, borderRadius: '18px', padding: '22px 24px', border: `1.5px solid ${cardBorder}`, boxShadow: '0 4px 12px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    
                    {/* Top Row: Date & Day Badge */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>📅</span> {dateStr}
                      </span>
                      <span style={{ backgroundColor: '#ecfdf5', color: '#16a34a', padding: '3px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '800', border: '1px solid #bbf7d0' }}>
                        {dayTag}
                      </span>
                    </div>

                    {/* Middle Row: Icon, Condition & Metrics */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ fontSize: '38px', lineHeight: 1 }}>{cond.icon}</span>
                        <div>
                          <h4 style={{ margin: 0, color: '#0f172a', fontSize: '15px', fontWeight: '800' }}>
                            {lang === 'ta' ? cond.titleTa : cond.titleEn}
                          </h4>
                          <span style={{ fontSize: '12px', color: '#64748b' }}>
                            {lang === 'ta' ? cond.subTa : cond.subEn}
                          </span>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <div style={{ fontSize: '12.5px', color: '#64748b' }}>
                          {t.maxTemp} <strong style={{ color: '#ea580c', fontSize: '14px' }}>{formatTemperature(weatherData.daily?.temperatureMax?.[idx]).full}</strong>
                        </div>
                        <div style={{ fontSize: '12.5px', color: '#64748b' }}>
                          {t.minTemp} <strong style={{ color: '#0284c7', fontSize: '14px' }}>{formatTemperature(weatherData.daily?.temperatureMin?.[idx]).full}</strong>
                        </div>
                        <div style={{ fontSize: '12.5px', color: '#64748b' }}>
                          {t.rain} <strong style={{ color: '#16a34a', fontSize: '13.5px' }}>{weatherData.daily.precipitationSum?.[idx]} mm</strong>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Row: Micro-metrics (Humidity, Wind, Conditions) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', paddingTop: '12px', borderTop: '1px dashed #e2e8f0', textAlign: 'center', fontSize: '11.5px', color: '#64748b' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}><span>💧</span> {t.humidity}</div>
                        <strong style={{ color: '#0f172a', fontSize: '12.5px' }}>{humidityVal}%</strong>
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}><span>💨</span> {t.wind}</div>
                        <strong style={{ color: '#0f172a', fontSize: '12.5px' }}>{windVal} km/h</strong>
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}><span>🍃</span> {t.conditions}</div>
                        <strong style={{ color: '#16a34a', fontSize: '12.5px' }}>{conditionQuality}</strong>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>

          </div>

          {/* 4. Smart Agricultural Advisory Section (Teal-Ice Pastel Coordinated Theme) */}
          <div style={{ backgroundColor: '#edf7fa', borderRadius: '24px', padding: '30px 36px', border: '1.5px solid #b2e3ea', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '22px' }}>
              <span style={{ backgroundColor: '#ecfdf5', color: '#16a34a', width: '42px', height: '42px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                🌱
              </span>
              <div>
                <h3 style={{ margin: 0, color: '#064e3b', fontSize: '20px', fontWeight: '800' }}>
                  {t.advisoryTitle}
                </h3>
                <span style={{ fontSize: '13px', color: '#64748b', fontWeight: '500' }}>
                  {t.advisorySub}
                </span>
              </div>
            </div>

            {/* 2 Big Alert Cards: Spraying Precaution & Disease Risk */}
            <div className="weather-advisory-grid">
              
              {/* Card 1: Spraying Precaution */}
              <div style={{ backgroundColor: '#fffbeb', borderRadius: '18px', padding: '24px 26px', border: '1.5px solid #fed7aa', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ backgroundColor: '#f97316', color: '#ffffff', width: '32px', height: '32px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
                      ⚠️
                    </span>
                    <h4 style={{ margin: 0, color: '#c2410c', fontSize: '16.5px', fontWeight: '800' }}>
                      {t.sprayingPrecaution}
                    </h4>
                  </div>
                  <span style={{ backgroundColor: sprayingAdv.severity === 'Warning' ? '#ea580c' : '#16a34a', color: '#ffffff', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '800' }}>
                    {t[sprayingAdv.severity] || sprayingAdv.severity}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: '36px', lineHeight: 1 }}>🪴</span>
                  <p style={{ margin: 0, color: '#451a03', fontSize: '14.5px', lineHeight: '1.5', fontWeight: '600' }}>
                    {lang === 'ta' ? (sprayingAdv.messageTa || sprayingAdv.messageEn) : sprayingAdv.messageEn}
                  </p>
                </div>

                <div style={{ backgroundColor: '#fffdf5', padding: '12px 16px', borderRadius: '12px', border: '1px solid #fde68a', fontSize: '13px', color: '#78350f', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div><strong>{t.lblReason}:</strong> {lang === 'ta' ? (sprayingAdv.reasonTa || sprayingAdv.reasonEn) : sprayingAdv.reasonEn}</div>
                  <div><strong>{t.lblTriggeredBy}:</strong> {lang === 'ta' ? (sprayingAdv.triggeredConditionTa || sprayingAdv.triggeredConditionEn) : sprayingAdv.triggeredConditionEn}</div>
                </div>
              </div>

              {/* Card 2: Disease Risk */}
              <div style={{ backgroundColor: '#f0f9ff', borderRadius: '18px', padding: '24px 26px', border: '1.5px solid #bae6fd', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ backgroundColor: '#0284c7', color: '#ffffff', width: '32px', height: '32px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
                      🛡️
                    </span>
                    <h4 style={{ margin: 0, color: '#0369a1', fontSize: '16.5px', fontWeight: '800' }}>
                      {t.diseaseRisk}
                    </h4>
                  </div>
                  <span style={{ backgroundColor: '#2563eb', color: '#ffffff', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '800' }}>
                    {t[diseaseAdv.severity] || diseaseAdv.severity}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: '36px', lineHeight: 1 }}>🍃</span>
                  <p style={{ margin: 0, color: '#082f49', fontSize: '14.5px', lineHeight: '1.5', fontWeight: '600' }}>
                    {lang === 'ta' ? (diseaseAdv.messageTa || diseaseAdv.messageEn) : diseaseAdv.messageEn}
                  </p>
                </div>

                <div style={{ backgroundColor: '#f0fdf4', padding: '12px 16px', borderRadius: '12px', border: '1px solid #bbf7d0', fontSize: '13px', color: '#065f46', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div><strong>{t.lblReason}:</strong> {lang === 'ta' ? (diseaseAdv.reasonTa || diseaseAdv.reasonEn) : diseaseAdv.reasonEn}</div>
                  <div><strong>{t.lblTriggeredBy}:</strong> {lang === 'ta' ? (diseaseAdv.triggeredConditionTa || diseaseAdv.triggeredConditionEn) : diseaseAdv.triggeredConditionEn}</div>
                </div>
              </div>

            </div>

          </div>

          {/* 5. Additional Farming Tips Banner (Matching Reference Image) */}
          <div style={{ 
            backgroundColor: '#f0fdf4', 
            borderRadius: '24px', 
            padding: '24px 36px', 
            border: '1.5px solid #bbf7d0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '20px'
          }}>
            <div style={{ flex: 1, minWidth: '300px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                <span style={{ backgroundColor: '#16a34a', color: '#ffffff', width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
                  💡
                </span>
                <h4 style={{ margin: 0, color: '#166534', fontSize: '17px', fontWeight: '800' }}>
                  {t.farmingTipsTitle}
                </h4>
              </div>

              <div className="weather-tips-row">
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <span style={{ fontSize: '24px' }}>🍃</span>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: '800', color: '#064e3b' }}>{t.tip1Title}</div>
                    <div style={{ fontSize: '12px', color: '#15803d' }}>{t.tip1Desc}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <span style={{ fontSize: '24px' }}>🌱</span>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: '800', color: '#064e3b' }}>{t.tip2Title}</div>
                    <div style={{ fontSize: '12px', color: '#15803d' }}>{t.tip2Desc}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <span style={{ fontSize: '24px' }}>🛡️</span>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: '800', color: '#064e3b' }}>{t.tip3Title}</div>
                    <div style={{ fontSize: '12px', color: '#15803d' }}>{t.tip3Desc}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <span style={{ fontSize: '24px' }}>📅</span>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: '800', color: '#064e3b' }}>{t.tip4Title}</div>
                    <div style={{ fontSize: '12px', color: '#15803d' }}>{t.tip4Desc}</div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'right', fontFamily: "'Segoe Script', 'Brush Script MT', cursive", transform: 'rotate(-2deg)', fontSize: '16px', fontWeight: 'bold', color: '#166534', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div>{t.tipMotto1}<br/>{t.tipMotto2}</div>
              <span style={{ fontSize: '24px' }}>🍃</span>
            </div>
          </div>
        </>
      )}

    </div>
  );
};

export default Weather;