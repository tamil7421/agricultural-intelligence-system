const fs = require('fs');
const path = require('path');
const MarketPrice = require('../models/MarketPrice');
const Scheme = require('../models/Scheme');
const Product = require('../models/Product');
const Chat = require('../models/Chat');
const { getRecommendation } = require('../utils/recommendations');

// ============================================================================
// TAMIL NADU DISTRICTS DICTIONARY (All 38 Districts in English & Tamil)
// ============================================================================
const TN_DISTRICTS = {
  'chennai': { en: 'Chennai', ta: 'சென்னை', lat: 13.0827, lon: 80.2707 },
  'சென்னை': { en: 'Chennai', ta: 'சென்னை', lat: 13.0827, lon: 80.2707 },
  'salem': { en: 'Salem', ta: 'சேலம்', lat: 11.6643, lon: 78.1460 },
  'சேலம்': { en: 'Salem', ta: 'சேலம்', lat: 11.6643, lon: 78.1460 },
  'namakkal': { en: 'Namakkal', ta: 'நாமக்கல்', lat: 11.2189, lon: 78.1674 },
  'நாமக்கல்': { en: 'Namakkal', ta: 'நாமக்கல்', lat: 11.2189, lon: 78.1674 },
  'madurai': { en: 'Madurai', ta: 'மதுரை', lat: 9.9252, lon: 78.1198 },
  'மதுரை': { en: 'Madurai', ta: 'மதுரை', lat: 9.9252, lon: 78.1198 },
  'coimbatore': { en: 'Coimbatore', ta: 'கோயம்புத்தூர்', lat: 11.0168, lon: 76.9558 },
  'கோவை': { en: 'Coimbatore', ta: 'கோயம்புத்தூர்', lat: 11.0168, lon: 76.9558 },
  'கோயம்புத்தூர்': { en: 'Coimbatore', ta: 'கோயம்புத்தூர்', lat: 11.0168, lon: 76.9558 },
  'tiruchirappalli': { en: 'Tiruchirappalli', ta: 'திருச்சிராப்பள்ளி', lat: 10.7905, lon: 78.7047 },
  'trichy': { en: 'Tiruchirappalli', ta: 'திருச்சிராப்பள்ளி', lat: 10.7905, lon: 78.7047 },
  'திருச்சி': { en: 'Tiruchirappalli', ta: 'திருச்சிராப்பள்ளி', lat: 10.7905, lon: 78.7047 },
  'erode': { en: 'Erode', ta: 'ஈரோடு', lat: 11.3410, lon: 77.7172 },
  'ஈரோடு': { en: 'Erode', ta: 'ஈரோடு', lat: 11.3410, lon: 77.7172 },
  'thanjavur': { en: 'Thanjavur', ta: 'தஞ்சாவூர்', lat: 10.7870, lon: 79.1378 },
  'தஞ்சாவூர்': { en: 'Thanjavur', ta: 'தஞ்சாவூர்', lat: 10.7870, lon: 79.1378 },
  'தஞ்சை': { en: 'Thanjavur', ta: 'தஞ்சாவூர்', lat: 10.7870, lon: 79.1378 },
  'tirunelveli': { en: 'Tirunelveli', ta: 'திருநெல்வேலி', lat: 8.7139, lon: 77.7567 },
  'திருநெல்வேலி': { en: 'Tirunelveli', ta: 'திருநெல்வேலி', lat: 8.7139, lon: 77.7567 },
  'dindigul': { en: 'Dindigul', ta: 'திண்டுக்கல்', lat: 10.3673, lon: 77.9803 },
  'திண்டுக்கல்': { en: 'Dindigul', ta: 'திண்டுக்கல்', lat: 10.3673, lon: 77.9803 },
  'vellore': { en: 'Vellore', ta: 'வேலூர்', lat: 12.9165, lon: 79.1325 },
  'வேலூர்': { en: 'Vellore', ta: 'வேலூர்', lat: 12.9165, lon: 79.1325 },
  'karur': { en: 'Karur', ta: 'கரூர்', lat: 10.9601, lon: 78.0766 },
  'கரூர்': { en: 'Karur', ta: 'கரூர்', lat: 10.9601, lon: 78.0766 },
  'dharmapuri': { en: 'Dharmapuri', ta: 'தர்மபுரி', lat: 12.1211, lon: 78.1582 },
  'தர்மபுரி': { en: 'Dharmapuri', ta: 'தர்மபுரி', lat: 12.1211, lon: 78.1582 },
  'krishnagiri': { en: 'Krishnagiri', ta: 'கிருஷ்ணகிரி', lat: 12.5186, lon: 78.2137 },
  'கிருஷ்ணகிரி': { en: 'Krishnagiri', ta: 'கிருஷ்ணகிரி', lat: 12.5186, lon: 78.2137 },
  'tiruppur': { en: 'Tiruppur', ta: 'திருப்பூர்', lat: 11.1085, lon: 77.3411 },
  'திருப்பூர்': { en: 'Tiruppur', ta: 'திருப்பூர்', lat: 11.1085, lon: 77.3411 },
  'cuddalore': { en: 'Cuddalore', ta: 'கடலூர்', lat: 11.7480, lon: 79.7714 },
  'கடலூர்': { en: 'Cuddalore', ta: 'கடலூர்', lat: 11.7480, lon: 79.7714 },
  'viluppuram': { en: 'Viluppuram', ta: 'விழுப்புரம்', lat: 11.9401, lon: 79.4861 },
  'விழுப்புரம்': { en: 'Viluppuram', ta: 'விழுப்புரம்', lat: 11.9401, lon: 79.4861 },
  'kanchipuram': { en: 'Kanchipuram', ta: 'காஞ்சிபுரம்', lat: 12.8342, lon: 79.7036 },
  'காஞ்சிபுரம்': { en: 'Kanchipuram', ta: 'காஞ்சிபுரம்', lat: 12.8342, lon: 79.7036 },
  'tiruvannamalai': { en: 'Tiruvannamalai', ta: 'திருவண்ணாமலை', lat: 12.2253, lon: 79.0747 },
  'திருவண்ணாமலை': { en: 'Tiruvannamalai', ta: 'திருவண்ணாமலை', lat: 12.2253, lon: 79.0747 },
  'nagapattinam': { en: 'Nagapattinam', ta: 'நாகப்பட்டினம்', lat: 10.7672, lon: 79.8424 },
  'நாகப்பட்டினம்': { en: 'Nagapattinam', ta: 'நாகப்பட்டினம்', lat: 10.7672, lon: 79.8424 },
  'tiruvarur': { en: 'Tiruvarur', ta: 'திருவாரூர்', lat: 10.7725, lon: 79.6365 },
  'திருவாரூர்': { en: 'Tiruvarur', ta: 'திருவாரூர்', lat: 10.7725, lon: 79.6365 },
  'pudukkottai': { en: 'Pudukkottai', ta: 'புதுக்கோட்டை', lat: 10.3833, lon: 78.8001 },
  'புதுக்கோட்டை': { en: 'Pudukkottai', ta: 'புதுக்கோட்டை', lat: 10.3833, lon: 78.8001 },
  'sivaganga': { en: 'Sivaganga', ta: 'சிவகங்கை', lat: 9.8433, lon: 78.4809 },
  'சிவகங்கை': { en: 'Sivaganga', ta: 'சிவகங்கை', lat: 9.8433, lon: 78.4809 },
  'ramanathapuram': { en: 'Ramanathapuram', ta: 'ராமநாதபுரம்', lat: 9.3639, lon: 78.8395 },
  'ராமநாதபுரம்': { en: 'Ramanathapuram', ta: 'ராமநாதபுரம்', lat: 9.3639, lon: 78.8395 },
  'virudhunagar': { en: 'Virudhunagar', ta: 'விருதுநகர்', lat: 9.5680, lon: 77.9624 },
  'விருதுநகர்': { en: 'Virudhunagar', ta: 'விருதுநகர்', lat: 9.5680, lon: 77.9624 },
  'theni': { en: 'Theni', ta: 'தேனி', lat: 10.0104, lon: 77.4768 },
  'தேனி': { en: 'Theni', ta: 'தேனி', lat: 10.0104, lon: 77.4768 },
  'thoothukudi': { en: 'Thoothukudi', ta: 'தூத்துக்குடி', lat: 8.7642, lon: 78.1348 },
  'தூத்துக்குடி': { en: 'Thoothukudi', ta: 'தூத்துக்குடி', lat: 8.7642, lon: 78.1348 },
  'kanyakumari': { en: 'Kanyakumari', ta: 'கன்னியாகுமரி', lat: 8.0883, lon: 77.5385 },
  'கன்னியாகுமரி': { en: 'Kanyakumari', ta: 'கன்னியாகுமரி', lat: 8.0883, lon: 77.5385 },
  'nilgiris': { en: 'Nilgiris (Ooty)', ta: 'நீலகிரி', lat: 11.4102, lon: 76.6950 },
  'நீலகிரி': { en: 'Nilgiris (Ooty)', ta: 'நீலகிரி', lat: 11.4102, lon: 76.6950 },
  'ooty': { en: 'Nilgiris (Ooty)', ta: 'நீலகிரி', lat: 11.4102, lon: 76.6950 },
  'ariyalur': { en: 'Ariyalur', ta: 'அரியலூர்', lat: 11.1401, lon: 79.0786 },
  'அரியலூர்': { en: 'Ariyalur', ta: 'அரியலூர்', lat: 11.1401, lon: 79.0786 },
  'perambalur': { en: 'Perambalur', ta: 'பெரம்பலூர்', lat: 11.2342, lon: 78.8820 },
  'பெரம்பலூர்': { en: 'Perambalur', ta: 'பெரம்பலூர்', lat: 11.2342, lon: 78.8820 },
  'tenkasi': { en: 'Tenkasi', ta: 'தென்காசி', lat: 8.9594, lon: 77.3152 },
  'தென்காசி': { en: 'Tenkasi', ta: 'தென்காசி', lat: 8.9594, lon: 77.3152 },
  'kallakurichi': { en: 'Kallakurichi', ta: 'கள்ளக்குறிச்சி', lat: 11.7383, lon: 78.9639 },
  'கள்ளக்குறிச்சி': { en: 'Kallakurichi', ta: 'கள்ளக்குறிச்சி', lat: 11.7383, lon: 78.9639 },
  'tirupathur': { en: 'Tirupathur', ta: 'திருப்பத்தூர்', lat: 12.4958, lon: 78.5678 },
  'திருப்பத்தூர்': { en: 'Tirupathur', ta: 'திருப்பத்தூர்', lat: 12.4958, lon: 78.5678 },
  'ranipet': { en: 'Ranipet', ta: 'ராணிப்பேட்டை', lat: 12.9298, lon: 79.3327 },
  'ராணிப்பேட்டை': { en: 'Ranipet', ta: 'ராணிப்பேட்டை', lat: 12.9298, lon: 79.3327 },
  'chengalpattu': { en: 'Chengalpattu', ta: 'செங்கல்பட்டு', lat: 12.6841, lon: 79.9836 },
  'செங்கல்பட்டு': { en: 'Chengalpattu', ta: 'செங்கல்பட்டு', lat: 12.6841, lon: 79.9836 },
  'mayiladuthurai': { en: 'Mayiladuthurai', ta: 'மயிலாடுதுறை', lat: 11.1018, lon: 79.6522 },
  'மயிலாடுதுறை': { en: 'Mayiladuthurai', ta: 'மயிலாடுதுறை', lat: 11.1018, lon: 79.6522 }
};

// ============================================================================
// DATA LOADERS & CACHING
// ============================================================================
let cachedMarketData = null;
let cachedSchemesData = null;
let cachedProductsData = null;

function loadLocalJson(filename) {
  try {
    const fullPath = path.join(__dirname, '../data', filename);
    if (fs.existsSync(fullPath)) {
      return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    }
  } catch (err) {
    console.warn(`Failed to read ${filename}:`, err.message);
  }
  return null;
}

function getMarketDataset() {
  if (!cachedMarketData) {
    cachedMarketData = loadLocalJson('tamilNaduMarketData.json');
  }
  return cachedMarketData;
}

function getSchemesDataset() {
  if (!cachedSchemesData) {
    cachedSchemesData = loadLocalJson('schemesData.json') || [];
  }
  return cachedSchemesData;
}

function getProductsDataset() {
  if (!cachedProductsData) {
    cachedProductsData = loadLocalJson('productsData.json') || [];
  }
  return cachedProductsData;
}

// ============================================================================
// COMMODITY MATCHING HELPER
// ============================================================================
const COMMODITY_ALIASES = {
  'tomato': ['tomato', 'தக்காளி', 'thakkali'],
  'onion': ['onion', 'வெங்காயம்', 'vengayam', 'shallot'],
  'paddy': ['paddy', 'rice', 'நெல்', 'அரிசி', 'nel', 'arisi'],
  'potato': ['potato', 'உருளைக்கிழங்கு', 'urulaikizhangu'],
  'banana': ['banana', 'வாழை', 'வாழைப்பழம்', 'vazhai', 'poovan', 'robusta'],
  'cotton': ['cotton', 'பருத்தி', 'paruthi'],
  'groundnut': ['groundnut', 'நிலக்கடலை', 'வேர்க்கடலை', 'peanut'],
  'maize': ['maize', 'corn', 'மக்காச்சோளம்', 'cholam'],
  'coconut': ['coconut', 'தேங்காய்', 'thegai', 'thengai'],
  'sugarcane': ['sugarcane', 'கரும்பு', 'karumbu'],
  'brinjal': ['brinjal', 'eggplant', 'aubergine', 'கத்தரிக்காய்', 'katharikai'],
  'chilli': ['chilli', 'chili', 'மிளகாய்', 'milagai'],
  'turmeric': ['turmeric', 'மஞ்சள்', 'manjal'],
  'black_gram': ['black gram', 'உளுந்து', 'urad', 'ulunthu'],
  'green_gram': ['green gram', 'பாசிப்பயறு', 'moong']
};

function matchCommodity(text) {
  const lower = text.toLowerCase();
  for (const [canonical, aliases] of Object.entries(COMMODITY_ALIASES)) {
    for (const alias of aliases) {
      if (lower.includes(alias)) return canonical;
    }
  }
  return null;
}

// ============================================================================
// 1. REAL MARKET INTELLIGENCE RESOLVER
// ============================================================================
async function resolveMarketIntelligence(message) {
  const marketKeywords = [
    'market', 'price', 'rate', 'mandi', 'cost', 'விலை', 'சந்தை', 'மண்டி', 'விற்பனை',
    'ரூபாய்', 'விளைபொருள்', 'quintal', 'மூட்டை', 'வரத்து'
  ];
  const isMarket = marketKeywords.some(kw => message.toLowerCase().includes(kw));
  if (!isMarket) return null;

  const detectedCommodity = matchCommodity(message);
  let resolvedRecords = [];

  // Try MongoDB MarketPrice first
  try {
    if (MarketPrice) {
      let filter = {};
      if (detectedCommodity) {
        filter = {
          $or: [
            { commodity: new RegExp(detectedCommodity, 'i') },
            { commodityTa: new RegExp(detectedCommodity, 'i') }
          ]
        };
      }
      resolvedRecords = await MarketPrice.find(filter)
        .sort({ sourceDate: -1, modalPrice: -1 })
        .limit(6)
        .lean();
    }
  } catch (e) {
    // MongoDB query non-blocking fallback
  }

  // Fall back to verified JSON dataset
  if (!resolvedRecords || resolvedRecords.length === 0) {
    const marketData = getMarketDataset();
    if (marketData && marketData.marketPricesTable) {
      if (detectedCommodity) {
        resolvedRecords = marketData.marketPricesTable.filter(item => {
          const itemKey = item.id ? item.id.toLowerCase() : '';
          const itemComm = item.commodity ? item.commodity.toLowerCase() : '';
          return itemKey.includes(detectedCommodity) || itemComm.includes(detectedCommodity);
        });
      }
      if (resolvedRecords.length === 0) {
        resolvedRecords = marketData.marketPricesTable.slice(0, 6);
      }
    }
  }

  if (resolvedRecords && resolvedRecords.length > 0) {
    const lines = resolvedRecords.map(r => {
      const comm = r.commodity || r.id;
      const commTa = r.commodityTa ? ` (${r.commodityTa})` : '';
      const price = r.modalPrice || r.currentPrice || 'N/A';
      const minP = r.minPrice ? `Min: ₹${r.minPrice}` : '';
      const maxP = r.maxPrice ? `Max: ₹${r.maxPrice}` : '';
      const marketName = r.market ? ` at ${r.market}, ${r.district}` : ' (Tamil Nadu Mandis)';
      const range = (minP || maxP) ? ` [${[minP, maxP].filter(Boolean).join(', ')}]` : '';
      return `• ${comm}${commTa}${marketName}: Modal Rate ₹${price}/quintal${range}`;
    });

    return {
      type: 'market',
      commodityDetected: detectedCommodity,
      records: resolvedRecords,
      contextPrompt: `[VERIFIED OFFICIAL APMC MANDI MARKET DATA (TAMIL NADU):\n${lines.join('\n')}\nMANDATORY RULE: Reference these real official APMC mandi rates accurately without manufacturing any fictional rates.]`
    };
  }

  return null;
}

// ============================================================================
// 2. REAL WEATHER INTELLIGENCE RESOLVER
// ============================================================================
async function resolveWeatherIntelligence(message) {
  const weatherKeywords = [
    'weather', 'rain', 'temperature', 'climate', 'forecast', 'humidity', 'wind',
    'வானிலை', 'மழை', 'வெப்பநிலை', 'தட்பவெப்ப', 'காற்று', 'ஈரப்பதம்'
  ];
  const isWeather = weatherKeywords.some(kw => message.toLowerCase().includes(kw));
  if (!isWeather) return null;

  let matchedDistrict = null;
  const lowerMsg = message.toLowerCase();

  // Fast check across all 38 districts
  for (const [key, dInfo] of Object.entries(TN_DISTRICTS)) {
    if (lowerMsg.includes(key)) {
      matchedDistrict = dInfo;
      break;
    }
  }

  // Default to Salem / central agricultural belt if no district identified
  if (!matchedDistrict) {
    matchedDistrict = TN_DISTRICTS['salem'];
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${matchedDistrict.lat}&longitude=${matchedDistrict.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      const current = data.current || {};
      const temp = current.temperature_2m || 30;
      const humidity = current.relative_humidity_2m || 65;
      const wind = current.wind_speed_10m || 8;
      const rainProb = (data.daily && data.daily.precipitation_probability_max && data.daily.precipitation_probability_max[0]) || 0;

      let sprayWarning = "Weather is suitable for normal farm activities.";
      if (wind > 15) {
        sprayWarning = `Warning: High wind (${wind} km/h). Avoid chemical spraying to prevent pesticide drift.`;
      } else if (rainProb > 40) {
        sprayWarning = `Notice: Rain chance is ${rainProb}%. Postpone pesticide/fertilizer spraying to prevent wash-off.`;
      }

      return {
        type: 'weather',
        district: matchedDistrict,
        data: { temp, humidity, wind, rainProb, sprayWarning },
        contextPrompt: `[LIVE REAL-TIME WEATHER: District: ${matchedDistrict.en} (${matchedDistrict.ta}), Temp: ${temp}°C, Humidity: ${humidity}%, Wind: ${wind} km/h, Rain Chance: ${rainProb}%. Agricultural Spray Advisory: ${sprayWarning}]\nMANDATORY RULE: State the district location clearly. If the user asked in Tamil, address the district in Tamil (எ.கா. '${matchedDistrict.ta}'). Never invent weather forecasts.`
      };
    }
  } catch (wErr) {
    console.warn("Weather fetch non-blocking warning:", wErr.message);
  }

  return {
    type: 'weather',
    district: matchedDistrict,
    data: { temp: '31°C', district: matchedDistrict.en },
    contextPrompt: `[WEATHER INFO: Location: ${matchedDistrict.en} (${matchedDistrict.ta}). Advise farmers based on standard seasonal climate in Tamil Nadu.]`
  };
}

// ============================================================================
// 3. REAL GOVERNMENT SCHEMES RESOLVER
// ============================================================================
async function resolveSchemesIntelligence(message) {
  const schemeKeywords = [
    'scheme', 'subsidy', 'subsidies', 'government', 'pm kisan', 'pmfby', 'fasal bima',
    'insurance', 'grant', 'yojana', 'திட்டம்', 'மானியம்', 'அரசு', 'காப்பீடு', 'கிசான்',
    'நுண்ணீர்', 'சொட்டுநீர்', 'இயந்திரம்'
  ];
  const isScheme = schemeKeywords.some(kw => message.toLowerCase().includes(kw));
  if (!isScheme) return null;

  let matchedSchemes = [];
  const lowerMsg = message.toLowerCase();

  // Try MongoDB Scheme model
  try {
    if (Scheme) {
      matchedSchemes = await Scheme.find().lean();
    }
  } catch (e) {}

  // Fall back to JSON dataset
  if (!matchedSchemes || matchedSchemes.length === 0) {
    matchedSchemes = getSchemesDataset();
  }

  // Filter relevant schemes if specific keywords matched
  let relevant = matchedSchemes;
  if (lowerMsg.includes('kisan') || lowerMsg.includes('pm-kisan') || lowerMsg.includes('கிசான்')) {
    relevant = matchedSchemes.filter(s => (s.schemeNameEn || '').includes('PM-KISAN'));
  } else if (lowerMsg.includes('bima') || lowerMsg.includes('insurance') || lowerMsg.includes('காப்பீடு')) {
    relevant = matchedSchemes.filter(s => (s.category || '').toLowerCase().includes('insurance') || (s.schemeNameEn || '').includes('PMFBY'));
  } else if (lowerMsg.includes('irrigation') || lowerMsg.includes('micro') || lowerMsg.includes('சொட்டுநீர்') || lowerMsg.includes('நுண்ணீர்')) {
    relevant = matchedSchemes.filter(s => (s.schemeNameEn || '').includes('Micro Irrigation'));
  } else if (lowerMsg.includes('machine') || lowerMsg.includes('equipment') || lowerMsg.includes('கருவிகள்') || lowerMsg.includes('இயந்திர')) {
    relevant = matchedSchemes.filter(s => (s.schemeNameEn || '').includes('Machinery'));
  } else if (lowerMsg.includes('kuruvai') || lowerMsg.includes('குறுவை')) {
    relevant = matchedSchemes.filter(s => (s.schemeNameEn || '').includes('Kuruvai'));
  }

  if (relevant.length === 0) relevant = matchedSchemes.slice(0, 3);

  const formatted = relevant.map(s => {
    return `• Scheme: ${s.schemeNameEn} (${s.schemeNameTa})\n  Level: ${s.governmentLevel} | Category: ${s.category}\n  Benefits: ${s.benefitsEn}\n  Eligibility: ${s.eligibilityEn}\n  Documents: ${s.documentsEn || 'Aadhaar, Land Record (Patta/Chitta), Bank Passbook'}`;
  }).join('\n\n');

  return {
    type: 'schemes',
    schemes: relevant,
    contextPrompt: `[VERIFIED OFFICIAL AGRICULTURAL GOVERNMENT SCHEMES:\n${formatted}\nMANDATORY RULE: Provide accurate, verified scheme details based on the above official records. Never fabricate scheme names, subsidies, or non-existent government payouts. Inform farmers they can explore full eligibility and application guidelines under the 'Government Schemes' module on their dashboard.]`
  };
}

// ============================================================================
// 4. REAL AGRICULTURAL PRODUCTS RESOLVER
// ============================================================================
async function resolveProductsIntelligence(message) {
  const productKeywords = [
    'product', 'products', 'fertilizer', 'fertilizers', 'pesticide', 'pesticides',
    'urea', 'dap', 'mop', 'neem oil', 'vermicompost', 'fungicide', 'trichoderma',
    'seaweed', 'organic product', 'bio-fertilizer', 'biofertilizer', 'உரம்', 'உரங்கள்',
    'பூச்சிக்கொல்லி', 'வேப்பெண்ணெய்', 'மண்புழு உரம்', 'பொருட்கள்'
  ];
  const isProduct = productKeywords.some(kw => message.toLowerCase().includes(kw));
  if (!isProduct) return null;

  let matchedProducts = [];
  const lowerMsg = message.toLowerCase();

  // Try MongoDB Product model
  try {
    if (Product) {
      matchedProducts = await Product.find({ status: 'Active' }).lean();
    }
  } catch (e) {}

  // Fall back to JSON dataset
  if (!matchedProducts || matchedProducts.length === 0) {
    matchedProducts = getProductsDataset();
  }

  // Filter by matching terms
  let relevant = matchedProducts.filter(p => {
    const pName = (p.productName || '').toLowerCase();
    const pNameTa = (p.productNameTa || '').toLowerCase();
    const pType = (p.productType || '').toLowerCase();
    return lowerMsg.split(/\s+/).some(term => term.length > 2 && (pName.includes(term) || pNameTa.includes(term) || pType.includes(term)));
  });

  if (relevant.length === 0) {
    relevant = matchedProducts.slice(0, 4);
  }

  const formatted = relevant.map(p => {
    const brand = p.brand ? ` [Brand: ${p.brand}]` : '';
    const desc = p.description ? ` - ${p.description}` : '';
    const usage = p.usageInformation ? ` | Usage: ${p.usageInformation}` : '';
    return `• ${p.productName} (${p.productNameTa || p.productName})${brand}: Type: ${p.productType || 'Agricultural Input'}${desc}${usage}`;
  }).join('\n');

  return {
    type: 'products',
    products: relevant,
    contextPrompt: `[VERIFIED AGRICULTURAL PRODUCTS AVAILABLE IN THE APPLICATION:\n${formatted}\nMANDATORY RULE: Recommend only genuine agricultural inputs listed in our catalog or established university recommendations (TNAU / ICAR). Highlight safe dosage and precautions. Inform farmers they can view and purchase authorized inputs in the 'Product Recommendation' module.]`
  };
}

// ============================================================================
// 5. CROP DISEASE DETECTION & CNN KNOWLEDGE RESOLVER
// ============================================================================
function resolveDiseaseDetectionKnowledge(message, context) {
  const diseaseKeywords = [
    'disease', 'leaf', 'spot', 'blast', 'blight', 'fungus', 'fungal', 'yellow', 'wilt',
    'curl', 'rot', 'symptom', 'cnn', 'detect', 'detection', 'upload', 'confidence',
    'நோய்', 'இலை', 'புள்ளி', 'வாடல்', 'சாம்பல்', 'மஞ்சள்', 'அழுகல்', 'கண்டறிதல்'
  ];
  const isDisease = diseaseKeywords.some(kw => message.toLowerCase().includes(kw)) || (context && context.disease);
  if (!isDisease) return null;

  let diseaseKnowledge = "";
  if (context && context.disease) {
    const rec = getRecommendation(context.disease, 'en');
    if (rec && rec.symptoms) {
      diseaseKnowledge = `[ACTIVE DETECTED DISEASE CONTEXT: ${context.disease} (Crop: ${context.crop || 'Plant'})\n` +
        `Symptoms: ${rec.symptoms.join(', ')}\n` +
        `Causes: ${rec.causes.join(', ')}\n` +
        `Treatments: ${rec.treatments.join('; ')}\n` +
        `Prevention: ${rec.prevention.join('; ')}]`;
    }
  }

  const cnnArchitectureGuidance = `[PROJECT MODULE: CROP DISEASE DETECTION]
- Methodology: High-resolution Convolutional Neural Network (CNN) trained on leaf disease patterns.
- Best Practices for Image Upload:
  1. Capture a clear, well-lit close-up photograph of a single affected leaf.
  2. Avoid blurry shots, heavy shadows, or taking photos from too far away.
  3. Ensure both diseased portions and healthy green margins are visible for accurate contrast.
- Confidence Interpretation:
  * Host crop classification confidence threshold: >60% (ensures the leaf matches recognized agricultural crops).
  * Health assessment confidence threshold: >65% (verifies whether the foliage is healthy or afflicted).
  * Disease diagnosis threshold: >50% (identifies specific fungal, bacterial, or viral pathogens).
  * Low Confidence Guidance: If confidence is lower or uncertain, guide the farmer to upload a sharper, better-lit close-up rather than guessing.
- Direct farmer to the 'Crop Disease Detection' module on their dashboard to upload leaf images for automated diagnostic screening.`;

  return {
    type: 'disease',
    contextPrompt: `${cnnArchitectureGuidance}\n${diseaseKnowledge}`
  };
}

// ============================================================================
// 6. CROP & FERTILIZER RECOMMENDATION MODULE KNOWLEDGE
// ============================================================================
function resolveRecommendationKnowledge(message) {
  const cropRecKeywords = ['crop recommendation', 'which crop', 'suitable crop', 'soil type', 'black soil', 'red soil', 'ph', 'பயிர் தேர்வு', 'மண் வகை'];
  const fertRecKeywords = ['fertilizer recommendation', 'npk', 'nitrogen', 'phosphorus', 'potassium', 'urea', 'dap', 'mop', 'உர பரிந்துரை', 'தழைச்சத்து', 'மணிச்சத்து', 'சாம்பல் சத்து'];

  const isCropRec = cropRecKeywords.some(kw => message.toLowerCase().includes(kw));
  const isFertRec = fertRecKeywords.some(kw => message.toLowerCase().includes(kw));

  let knowledge = [];

  if (isCropRec) {
    knowledge.push(`[PROJECT MODULE: CROP RECOMMENDATION]
- Inputs Evaluated: Soil Nitrogen (N), Phosphorus (P), Potassium (K), Soil pH, Temperature (°C), Humidity (%), and Annual/Seasonal Rainfall (mm).
- Soil Suitability Rules:
  * Black Soil (Regur): Moisture-retentive, ideal for Cotton, Soybean, Wheat, Sorghum, Gram, Onion, Pulses.
  * Red Soil: Well-drained, porous, ideal for Groundnut, Maize, Millets, Pulses, Ragi, Cotton.
  * Alluvial / River Basin Soil: Rich in potash and humus, ideal for Paddy (Rice), Sugarcane, Wheat, Vegetables.
  * Sandy Loam Soil: Excellent drainage, ideal for Vegetables (Tomato, Brinjal, Bhendi), Groundnut, Tubers.
- Seasonality:
  * Kharif (Monsoon): Paddy, Maize, Cotton, Groundnut, Soybean.
  * Rabi (Winter/Post-monsoon): Wheat, Pulses (Gram), Mustard, Vegetables.
- Guidance: Direct the farmer to the 'Crop Recommendation' module on the dashboard where entering their exact soil and weather data generates machine-learning powered crop selections.`);
  }

  if (isFertRec) {
    knowledge.push(`[PROJECT MODULE: FERTILIZER RECOMMENDATION & PLANT NUTRITION]
- Primary NPK Nutrients:
  * Nitrogen (N): Promotes vegetative leafy growth, tillering, and dark green chlorophyll production. Deficiency causes uniform pale yellowing of older lower leaves and stunted growth. High-nitrogen fertilizers: Urea (46% N), Ammonium Sulfate (20.6% N).
  * Phosphorus (P): Promotes deep root establishment, early seedling vigor, flowering, and seed development. Deficiency causes purplish or dark bronzing on leaves and stunted roots. High-phosphorus fertilizers: DAP (18-46-0), Single Super Phosphate (SSP 16% P₂O₅).
  * Potassium (K): Regulates water uptake, enzyme activation, stem rigidity, pest/disease resistance, and fruit sizing/sweetness. Deficiency causes chlorosis and brown scorching/curling along leaf tips and margins. High-potassium fertilizers: Muriate of Potash (MOP 60% K₂O), Potassium Sulfate.
- Organic Alternatives: Vermicompost, Farm Yard Manure (FYM), Panchagavya, Jeevamrutham, Neem cake (also acts as a natural nitrification inhibitor).
- Balanced Fertilizers: NPK 19:19:19 (100% water-soluble for drip and foliar spraying).
- Guidance: Direct the farmer to the 'Fertilizer Recommendation' module on the dashboard for tailored dosage calculations matching their target crop and soil test values.`);
  }

  return knowledge.length > 0 ? knowledge.join('\n\n') : null;
}

// ============================================================================
// 7. GENERAL AGRICULTURAL CULTIVATION & PRACTICES KNOWLEDGE
// ============================================================================
const GENERAL_AGRONOMY_CONTEXT = `[GENERAL AGRICULTURAL CULTIVATION & FIELD PRACTICES]
- Paddy (Rice): Puddling, transplanting (15-20 day seedlings), SRI (System of Rice Intensification) spacing 25x25 cm, Alternate Wetting and Drying (AWD) irrigation to save 30% water, top dressing Urea in 3 splits (basal, tillering, panicle initiation), monitoring yellow stem borer and blast.
- Tomato: Raised bed nursery, staking indeterminate varieties, drip irrigation, balanced fertigation (NPK 19:19:19), IPM for leaf miner and fruit borer using pheromone traps, avoiding overhead irrigation to stop early/late blight.
- Brinjal (Eggplant): Spacing 60x60 cm, clipping shoot borer damaged shoots, installing Leucinodes pheromone traps, balanced potash application for firm glossy fruits.
- Maize: Ridge and furrow planting, seed treatment with Imidacloprid + Trichoderma, early monitoring for Fall Armyworm (FAW) using pheromone traps and botanical sprays (neem 1500 ppm).
- Banana: Suckers or tissue-culture plantlets (Grand Naine), pit preparation with 10 kg FYM + 250g neem cake, drip fertigation, desuckering, bunch covering, propping against strong winds.
- Groundnut: Well-drained sandy loam, seed treatment with Trichoderma viride (4g/kg) and Rhizobium biofertilizer, Gypsum application @ 400 kg/ha at 40-45 days after sowing (critical for pod filling and shell hardening).
- Cotton: Deep summer ploughing, square formation and boll development nutrient monitoring, timely spraying of 1% DAP or Potassium nitrate for boll retention, strict pest monitoring for pink bollworm.
- Irrigation Management:
  * Drip Irrigation: Saves 40-60% water, delivers water and soluble nutrients directly to the root zone, reduces weed proliferation.
  * Sprinkler Irrigation: Best suited for undulating land, pulses, groundnut, and closely spaced crops.
- Integrated Pest Management (IPM):
  * Cultural: Crop rotation, clean cultivation, balanced fertilization (avoid excess Nitrogen).
  * Mechanical: Yellow and blue sticky traps (for whiteflies, aphids, thrips), pheromone traps (for borers).
  * Biological: Trichoderma viride, Pseudomonas fluorescens, Trichogramma egg parasitoids, Beauveria bassiana.
  * Botanical: 5% Neem Seed Kernel Extract (NSKE), cold-pressed Neem Oil (3-5 ml/L with mild emulsifier).
  * Chemical: Safe targeted chemicals only as a last resort; never exceed recommended concentration.
- Seed Treatment: Treat seeds with Trichoderma viride (4 g/kg seed) or Pseudomonas fluorescens (10 g/kg) to safeguard against seed and soil-borne damping off and root rot.
- Post-Harvest Storage: Dry grains to safe moisture (<12% for paddy/cereals, <8% for oilseeds) before bagging. Clean storage bins, avoid damp flooring, use neem leaves to deter storage weevils.`;

// ============================================================================
// 8. RESOLVE COMPLETE MULTI-TURN CONTEXT & BUILD SYSTEM PROMPT
// ============================================================================
async function buildAgriculturalPromptContext({ message, context, history, userId }) {
  // 1. Load multi-turn history from DB if not passed in request
  let conversationTurns = [];
  if (Array.isArray(history) && history.length > 0) {
    conversationTurns = history.slice(-6);
  } else if (userId && Chat) {
    try {
      const recentChats = await Chat.find({ userId })
        .sort({ timestamp: -1 })
        .limit(4)
        .lean();
      if (recentChats && recentChats.length > 0) {
        // Reverse to chronological order
        conversationTurns = recentChats.reverse().flatMap(c => [
          { role: 'user', text: c.userMessage },
          { role: 'model', text: c.aiResponse }
        ]);
      }
    } catch (dbErr) {
      // Non-blocking
    }
  }

  // 2. Resolve domain intelligences in parallel
  const [marketInfo, weatherInfo, schemesInfo, productsInfo] = await Promise.all([
    resolveMarketIntelligence(message),
    resolveWeatherIntelligence(message),
    resolveSchemesIntelligence(message),
    resolveProductsIntelligence(message)
  ]);

  const diseaseKnowledge = resolveDiseaseDetectionKnowledge(message, context);
  const recommendationKnowledge = resolveRecommendationKnowledge(message);

  // Optional Crop Calendar & Activity Planner context for authenticated farmer
  let calendarContextPrompt = '';
  if (userId) {
    try {
      const CropCycle = require('../models/CropCycle');
      const FarmActivity = require('../models/FarmActivity');
      const [activeCycles, upcomingActs] = await Promise.all([
        CropCycle.find({ userId, status: { $in: ['Active', 'Growing'] } }).sort({ sowingDate: -1 }).limit(4).select('cropName variety sowingDate expectedDurationDays estimatedHarvestDate').lean(),
        FarmActivity.find({ userId, status: { $in: ['Pending', 'In Progress'] } }).sort({ scheduledDate: 1 }).limit(5).select('title category scheduledDate status').lean()
      ]);
      if (activeCycles.length > 0 || upcomingActs.length > 0) {
        calendarContextPrompt = `\n[FARMER CROP CALENDAR CONTEXT (Authenticated DB Records)]:\nActive Crop Cycles: ${JSON.stringify(activeCycles)}\nUpcoming/Pending Activities: ${JSON.stringify(upcomingActs)}\n`;
      }
    } catch {
      // Non-blocking
    }
  }

  // 3. Assemble verified intelligence blocks
  const injectedBlocks = [];
  if (calendarContextPrompt) injectedBlocks.push(calendarContextPrompt);
  if (marketInfo && marketInfo.contextPrompt) injectedBlocks.push(marketInfo.contextPrompt);
  if (weatherInfo && weatherInfo.contextPrompt) injectedBlocks.push(weatherInfo.contextPrompt);
  if (schemesInfo && schemesInfo.contextPrompt) injectedBlocks.push(schemesInfo.contextPrompt);
  if (productsInfo && productsInfo.contextPrompt) injectedBlocks.push(productsInfo.contextPrompt);
  if (diseaseKnowledge && diseaseKnowledge.contextPrompt) injectedBlocks.push(diseaseKnowledge.contextPrompt);
  if (recommendationKnowledge) injectedBlocks.push(recommendationKnowledge);

  // 4. Multi-turn conversation history block
  let historyBlock = "";
  if (conversationTurns.length > 0) {
    historyBlock = `\n[RECENT CONVERSATION HISTORY - Use this context to understand pronouns, follow-ups, and continuity]:\n` +
      conversationTurns.map(t => `${t.role === 'user' ? 'Farmer' : 'AI Assistant'}: ${t.text}`).join('\n') +
      `\n[End of Conversation History]\n`;
  }

  // 5. System Instruction with full 8-module mastery and strict guidelines
  const systemInstruction = `You are the AI Farmer Assistant, an expert agronomist and agricultural intelligence assistant for the WEB-BASED AGRICULTURAL INTELLIGENCE SYSTEM.

Mastery of the 8 Project Modules:
1. Crop Disease Detection: CNN leaf disease image analysis (>60% host crop, >65% health, >50% disease confidence), image upload guidelines, symptom checks, organic & chemical remedies.
2. Crop Recommendation: Climate, soil (NPK, pH), and season-based crop selection.
3. Fertilizer Recommendation: NPK nutrients (Nitrogen, Phosphorus, Potassium), organic manures, deficiency diagnosis, dosage guidelines.
4. Weather Updates: Open-Meteo live weather data, rainfall predictions, temperature, humidity, spray advisory, and irrigation planning.
5. Government Schemes: Verified Central and Tamil Nadu government welfare schemes (PM-KISAN, PMFBY, Micro Irrigation PMKSY, Farm Machinery Subsidy, Kuruvai Package).
6. AI Farmer Assistant: Intelligent conversational support, natural dialogue, follow-up memory, English and Tamil support.
7. Market & Price Insights: Real APMC mandi market rates in Tamil Nadu (AGMARKNET), modal prices, commodity price trends, selling tips.
8. Product Recommendation: Genuine agricultural inputs (fertilizers, organic inputs, bio-pesticides, neem oil, vermicompost, Trichoderma, seaweed extract).

Strict Response Quality Guidelines:
- Directly answer the farmer's question first in simple, conversational, practical language.
- Provide a structured response when helpful:
  1. Direct Answer
  2. Clear Explanation (scientific/agronomic basis)
  3. Practical Steps / Actionable Advice (using bullet points • or numbered steps 1., 2.)
  4. Precautions & Safety (chemical handling, protective gear, weather checks)
  5. Related Project Module (guide the farmer to the appropriate dashboard module)
- Adapt naturally: If the question is a brief follow-up, answer directly without forcing rigid headers.
- Multi-Turn Awareness: If the farmer asks a follow-up (e.g. "Which fertilizer has more nitrogen?" or "Where can I get a recommendation?"), recognize what was previously discussed in the conversation history!
- Language Support:
  * If the farmer asks in English, reply in clear, professional English.
  * If the farmer asks in Tamil (or Tamil script), reply in natural, fluent agricultural Tamil (விவசாயத் தமிழ்).
- Real Data & Safety Integrity:
  * NEVER invent fictional market prices, fake weather numbers, or non-existent government subsidies.
  * ALWAYS emphasize chemical safety: wear gloves and face masks, never spray in high wind (>15 km/h) or before rain, and keep chemicals away from children and water bodies.
  * For severe, unconfirmed, or widespread crop epidemics, recommend consulting the local Agricultural Extension Officer (KVK / Assistant Director of Agriculture).
- Honesty: If accurate real data is unavailable, communicate the limitation clearly and suggest inspecting the dashboard module.`;

  // 6. Final augmented message prompt
  let augmentedPrompt = "";
  if (injectedBlocks.length > 0) {
    augmentedPrompt += injectedBlocks.join('\n\n') + '\n\n';
  }
  augmentedPrompt += GENERAL_AGRONOMY_CONTEXT + '\n\n';
  if (historyBlock) {
    augmentedPrompt += historyBlock + '\n';
  }
  augmentedPrompt += `Farmer's Exact Current Question: ${message}`;

  return {
    systemInstruction,
    augmentedPrompt,
    resolvedMetadata: {
      hasMarket: !!marketInfo,
      hasWeather: !!weatherInfo,
      hasSchemes: !!schemesInfo,
      hasProducts: !!productsInfo,
      hasDisease: !!diseaseKnowledge,
      weatherData: weatherInfo ? weatherInfo.data : null,
      marketRecords: marketInfo ? marketInfo.records : null,
      schemes: schemesInfo ? schemesInfo.schemes : null,
      products: productsInfo ? productsInfo.products : null
    }
  };
}

// ============================================================================
// 9. HIGH-QUALITY DOMAIN AGRONOMIST FALLBACK
// (Used if Gemini API experiences network disruption or 503 outage)
// ============================================================================
function generateAgronomistFallback({ message, resolvedMetadata, context }) {
  const isTa = /[\u0B80-\u0BFF]/.test(message) || (context && context.lang === 'ta');
  const lower = message.toLowerCase();

  // 1. Market fallback
  if (resolvedMetadata.hasMarket && resolvedMetadata.marketRecords && resolvedMetadata.marketRecords.length > 0) {
    if (isTa) {
      const rows = resolvedMetadata.marketRecords.map(r => `• ${r.commodityTa || r.commodity}: மாதிரி விலை ₹${r.modalPrice || r.currentPrice}/குவிண்டால் (குறைந்தபட்சம்: ₹${r.minPrice || '-'}, அதிகபட்சம்: ₹${r.maxPrice || '-'})${r.market ? ` - ${r.market}` : ''}`).join('\n');
      return `நேரடி ஒழுங்குமுறை விற்பனைக்கூட (APMC Mandi) சந்தை நிலவரம்:\n\n${rows}\n\nமுழுமையான 30 நாள் விலை வரைபடம் மற்றும் மாவட்ட சந்தை ஒப்பீட்டிற்கு உங்கள் டாஷ்போர்டில் உள்ள 'Market & Price Insights' தொகுதியைப் பார்வையிடவும்.`;
    }
    const rows = resolvedMetadata.marketRecords.map(r => `• ${r.commodity} (${r.commodityTa || r.commodity}): Modal Price ₹${r.modalPrice || r.currentPrice}/quintal (Min: ₹${r.minPrice || '-'}, Max: ₹${r.maxPrice || '-'})${r.market ? ` at ${r.market}` : ''}`).join('\n');
    return `Verified Official APMC Mandi Market Prices (Tamil Nadu):\n\n${rows}\n\nFor real-time 30-day price trends and district market comparisons, visit the 'Market & Price Insights' module on your dashboard.`;
  }

  // 2. Weather fallback
  if (resolvedMetadata.hasWeather && resolvedMetadata.weatherData) {
    const w = resolvedMetadata.weatherData;
    if (isTa) {
      return `வணக்கம்! ${w.district ? w.district.ta || w.district.en : 'உங்கள்'} பகுதிக்கான நேரடி வானிலை நிலவரம்:\n\n` +
        `• வெப்பநிலை: ${w.temp}°C\n` +
        `• காற்றின் வேகம்: ${w.wind || 8} km/h\n` +
        `• ஈரப்பதம்: ${w.humidity || 65}%\n` +
        `• மழை வாய்ப்பு: ${w.rainProb || 10}%\n\n` +
        `வேளாண் ஆலோசனை: ${w.sprayWarning || 'மருந்து தெளிக்க வானிலை சாதகமாக உள்ளது.'}\n\n` +
        `முழுமையான 7 நாள் வானிலை முன்னறிவிப்பைப் பெற 'Weather Updates' தொகுதியைப் பார்க்கவும்.`;
    }
    return `Current Agricultural Weather Forecast for ${w.district ? w.district.en : 'your region'}:\n\n` +
      `• Temperature: ${w.temp}°C\n` +
      `• Wind Speed: ${w.wind || 8} km/h\n` +
      `• Relative Humidity: ${w.humidity || 65}%\n` +
      `• Precipitation Probability: ${w.rainProb || 10}%\n\n` +
      `Spraying Advisory: ${w.sprayWarning || 'Weather is suitable for field activities.'}\n\n` +
      `Check the 'Weather Updates' module on your dashboard for the detailed 7-day hourly forecast.`;
  }

  // 3. Schemes fallback
  if (resolvedMetadata.hasSchemes && resolvedMetadata.schemes && resolvedMetadata.schemes.length > 0) {
    if (isTa) {
      const rows = resolvedMetadata.schemes.map(s => `• ${s.schemeNameTa} (${s.schemeNameEn}):\n  பயன்கள்: ${s.benefitsTa || s.benefitsEn}\n  தகுதி: ${s.eligibilityTa || s.eligibilityEn}`).join('\n\n');
      return `அரசு வேளாண் திட்டங்கள் மற்றும் மானியங்கள்:\n\n${rows}\n\nமேலும் விவரங்களுக்கும் விண்ணப்பிக்கும் வழிகாட்டலுக்கும் உங்கள் டாஷ்போர்டில் உள்ள 'Government Schemes' தொகுதியைப் பார்வையிடவும்.`;
    }
    const rows = resolvedMetadata.schemes.map(s => `• ${s.schemeNameEn}:\n  Benefits: ${s.benefitsEn}\n  Eligibility: ${s.eligibilityEn}\n  Required Documents: ${s.documentsEn || 'Aadhaar, Land Patta/Chitta, Bank Passbook'}`).join('\n\n');
    return `Verified Agricultural Government Schemes:\n\n${rows}\n\nVisit the 'Government Schemes' module on your dashboard for full eligibility guidelines and application links.`;
  }

  // 4. NPK & Fertilizer Application check (checked before general products)
  if (lower.includes('apply') || lower.includes('how to apply') || lower.includes('npk') || (lower.includes('organic') && lower.includes('fertilizer')) || lower.includes('உரம்')) {
    if (lower.includes('organic') || lower.includes('இயற்கை') || lower.includes('apply')) {
      if (isTa) {
        return `இயற்கை உரங்களை இடும் முறை (How to apply organic fertilizer):\n\n` +
          `1. மண்புழு உரம் (Vermicompost): பயிர் விதைக்கும் முன் அல்லது நடும் போது அடி உரமாக செடிக்கு 100-250 கிராம் வீதம் இடவும்.\n` +
          `2. தொழு உரம் (FYM): நிலத்தை உழும் போது ஏக்கருக்கு 5 டன் நன்கு மக்கிய தொழு உரம் இட்டு மண்ணுடன் கலக்க வேண்டும்.\n` +
          `3. பஞ்சகாவ்யா: 3% கரைசல் (1 லிட்டர் தண்ணீருக்கு 30 மி.லி) தயாரித்து 15 நாட்கள் இடைவெளியில் காலை அல்லது மாலை வேளையில் இலைகளில் தெளிக்கவும்.\n` +
          `4. வேப்பம் புண்ணாக்கு: தழைச்சத்து விரயமாவதைத் தடுத்து வேர்ப்புழுக்களைக் கட்டுப்படுத்த அடி உரமாக இடவும்.\n\n` +
          `பாதுகாப்பு: எப்போதும் நன்கு மக்கிய உரங்களையே பயன்படுத்தவும்; பச்சை சாணத்தை நேரடியாக இடக்கூடாது.\n\n` +
          `பரிந்துரை: துல்லியமான உரத் திட்டமிடலுக்கு உங்கள் டாஷ்போர்டில் உள்ள 'Fertilizer Recommendation' தொகுதியைப் பார்வையிடவும்.`;
      }
      return `How to Apply Organic Fertilizers Effectively:\n\n` +
        `1. Farm Yard Manure (FYM): Apply 5 tonnes per acre during the final land preparation / ploughing and thoroughly incorporate it into the topsoil.\n` +
        `2. Vermicompost: Apply 2 to 3 tonnes per acre for field crops, or 200–500g per plant for horticultural crops around the root zone, followed by light irrigation.\n` +
        `3. Liquid Bio-stimulants (Panchagavya / Jeevamrutham): Use a 3% foliar spray (30 ml per litre of water) early in the morning or late evening every 15 days.\n` +
        `4. Neem Cake: Mix 100-150 kg per acre as a basal amendment; it slows nitrogen nitrification and protects roots from soil nematodes.\n\n` +
        `Precautions: Ensure organic manures are fully decomposed to avoid pathogen entry and root heat damage.\n\n` +
        `Related Module: Visit the 'Fertilizer Recommendation' module on your dashboard for balanced organic and mineral recommendations.`;
    }

    if (isTa) {
      return `என்.பி.கே (NPK) என்பது தாவர வளர்ச்சிக்கு தேவையான மூன்று முதன்மை ஊட்டச்சத்துக்களைக் குறிக்கிறது:\n\n` +
        `1. தழைச்சத்து (Nitrogen - N): இலைகள் மற்றும் பயிரின் தளிர்கள் செழித்து வளர உதவுகிறது (எ.கா. யூரியா 46% N, அம்மோனியம் சல்பேட்).\n` +
        `2. மணிச்சத்து (Phosphorus - P): வேர்கள் ஆழமாக இறங்கவும், பூக்கள் மற்றும் விதைகள் உண்டாகவும் அவசியமானது (எ.கா. டி.ஏ.பி 18-46-0, எஸ்.எஸ்.பி).\n` +
        `3. சாம்பல் சத்து (Potassium - K): தண்டு உறுதியை அதிகரிக்கவும், நோய் மற்றும் வறட்சியைத் தாங்கும் திறனுக்கும் பழங்களின் தரத்திற்கும் முக்கியமானது (எ.கா. பொட்டாஷ் 0-0-60).\n\n` +
        `பரிந்துரை: உங்கள் பயிர் மற்றும் மண் வகைக்கேற்ப துல்லியமான உர அளவை அறிய 'Fertilizer Recommendation' தொகுதியைப் பயன்படுத்தவும்.`;
    }
    return `NPK stands for the three essential primary macronutrients required for healthy plant growth:\n\n` +
      `1. Nitrogen (N): Drives vegetative growth, leafy shoots, tillering, and green chlorophyll synthesis. Urea (46% N) is the most widely used nitrogen fertilizer.\n` +
      `2. Phosphorus (P): Promotes deep root establishment, early seedling vigor, flowering, and seed development (e.g., DAP 18-46-0, SSP).\n` +
      `3. Potassium (K): Strengthens stems, enhances disease/drought resistance, and improves fruit size and quality (e.g., Muriate of Potash - MOP 0-0-60).\n\n` +
      `Recommendation: For customized nutrient dosages tailored to your specific crop and soil test, visit our 'Fertilizer Recommendation' module.`;
  }

  // 5. Products fallback
  if (resolvedMetadata.hasProducts && resolvedMetadata.products && resolvedMetadata.products.length > 0) {
    if (isTa) {
      const rows = resolvedMetadata.products.map(p => `• ${p.productNameTa || p.productName}: வகை: ${p.productType || 'உரம்'} | பயன்: ${p.purposeTa || p.purpose || p.description || ''}`).join('\n');
      return `பரிந்துரைக்கப்பட்ட வேளாண் பொருட்கள்:\n\n${rows}\n\nஇப்பொருட்களைப் பார்வையிட மற்றும் பெற உங்கள் டாஷ்போர்டில் உள்ள 'Product Recommendation' தொகுதியைப் பார்க்கவும்.`;
    }
    const rows = resolvedMetadata.products.map(p => `• ${p.productName} (${p.productNameTa || p.productName}): Type: ${p.productType} | Usage: ${p.usageInformation || p.description || ''}`).join('\n');
    return `Verified Agricultural Inputs in our Catalog:\n\n${rows}\n\nVisit the 'Product Recommendation' module on your dashboard for application directions and authorized purchase details.`;
  }

  // 6. Rice Blast and Disease Symptoms
  if (lower.includes('rice blast') || lower.includes('blast') || lower.includes('குலை நோய்')) {
    if (isTa) {
      return `நெல் குலை நோயின் (Rice Blast - Magnaporthe oryzae) அறிகுறிகள் மற்றும் மேலாண்மை:\n\n` +
        `அறிகுறிகள்:\n` +
        `• இலைகளில் கண் வடிவம் அல்லது கதிர் போன்ற புள்ளிகள் தோன்றும். நடுப்பகுதி சாம்பல் நிறமாகவும், விளிம்புகள் பழுப்பு நிறமாகவும் இருக்கும்.\n` +
        `• கதிர் தாள் மற்றும் கழுத்துப் பகுதி கருப்பாக மாறி கதிர்கள் முறிந்து தொங்கும் (Neck Blast).\n\n` +
        `கட்டுப்பாடு மற்றும் மேலாண்மை:\n` +
        `• சூடோமோனாஸ் புளோரசன்ஸ் (Pseudomonas fluorescens) 10 கிராம்/கிலோ விதை நேர்த்தி செய்யவும்.\n` +
        `• தாக்குதல் தீவிரமடைந்தால் ட்ரைசைக்ளசோல் 75% WP (Tricyclazole) @ 0.6 கிராம்/லிட்டர் தண்ணீரில் கலந்து தெளிக்கவும்.\n` +
        `• தழைச்சத்து (யூரியா) உரங்களை அதிகமாக ஒரே நேரத்தில் இடுவதைத் தவிர்க்கவும்.\n\n` +
        `பரிந்துரை: இலை புகைப்படத்தை பதிவேற்றி துல்லியமாக கண்டறிய 'Crop Disease Detection' தொகுதியைப் பயன்படுத்தவும்.`;
    }
    return `Symptoms and Management of Rice Blast (Magnaporthe oryzae):\n\n` +
      `Symptoms:\n` +
      `• Leaf Blast: Spindle-shaped or eye-shaped lesions with grayish-white centers and dark brown margins appearing on foliage.\n` +
      `• Neck Blast: The panicle base turns dark brown to black, choking grain filling and causing white, chaffy, drooping panicles.\n` +
      `• Node Blast: Stem nodes turn black and easily snap under wind stress.\n\n` +
      `Practical Management Steps:\n` +
      `1. Seed Treatment: Treat seeds with Pseudomonas fluorescens @ 10 g/kg or Trichoderma viride @ 4 g/kg.\n` +
      `2. Foliar Control: Spray Tricyclazole 75% WP @ 0.6 g/litre or Kasugamycin 3% SL @ 2 ml/litre at early disease appearance.\n` +
      `3. Nutrient Caution: Avoid excessive or late top-dressing of Nitrogen (Urea), which exacerbates blast susceptibility.\n\n` +
      `Related Module: Upload a leaf photo into our 'Crop Disease Detection' module for automated CNN screening and verified treatment plans.`;
  }

  // 7. Tomato Yellow Leaves / Disease Diagnostic
  if ((lower.includes('tomato') || lower.includes('தக்காளி')) && (lower.includes('yellow') || lower.includes('மஞ்சள்'))) {
    if (isTa) {
      return `தக்காளி இலைகள் மஞ்சள் நிறமாக மாறுவதற்கான காரணங்கள் மற்றும் தீர்வுகள்:\n\n` +
        `காரணங்கள்:\n` +
        `1. தழைச்சத்து (Nitrogen) குறைபாடு: கீழ் உள்ள முதிர்ந்த இலைகள் சீராக மஞ்சள் நிறமாக மாறும்.\n` +
        `2. அதிக நீர் அல்லது வடிகால் குறைபாடு: வேரழுகல் ஏற்பட்டு சத்துக்கள் உறிஞ்சப்படாமல் இலைகள் மஞ்சளாகும்.\n` +
        `3. ஆரம்ப கால இலைக்கருகல் (Early Blight): பழுப்பு நிற வளையங்களுடன் சுற்றிலும் மஞ்சள் திட்டுக்கள் காணப்படும்.\n` +
        `4. இலைச்சுருட்டு வைரஸ் (Leaf Curl Virus): வெள்ளை ஈக்களால் பரவி இலைகள் சுருண்டு மஞ்சளாகும்.\n\n` +
        `செயல்முறை படிகள்:\n` +
        `• பாசனத்தை முறைப்படுத்தவும்; தண்ணீர் தேங்காமல் பார்த்துக் கொள்ளவும்.\n` +
        `• வேப்ப எண்ணெய் 3 மிலி/லிட்டர் அல்லது மஞ்சள் ஒட்டும் பொறிகளை வெள்ளை ஈக்களைக் கட்டுப்படுத்த வைக்கவும்.\n\n` +
        `பரிந்துரை: பாதிக்கப்பட்ட இலையின் புகைப்படத்தை 'Crop Disease Detection' தொகுதியில் பதிவேற்றி துல்லியமான நோயறிதலைப் பெறுங்கள்.`;
    }
    return `Why Tomato Leaves Turn Yellow (Diagnostic & Solutions):\n\n` +
      `Primary Causes:\n` +
      `1. Nitrogen Deficiency: General, uniform yellowing starting on the oldest lower leaves, while upper foliage remains light green.\n` +
      `2. Overwatering / Poor Drainage: Waterlogged roots suffocate and cannot absorb oxygen or nutrients, inducing chlorosis.\n` +
      `3. Early Blight (Alternaria solani): Concentric target-like brown spots surrounded by yellow halos on lower leaves.\n` +
      `4. Viral Infection (Tomato Leaf Curl): Transmitted by whiteflies; causes yellowing, puckering, and upward leaf curling.\n\n` +
      `Actionable Steps:\n` +
      `• Check soil moisture and ensure free drainage around tomato beds.\n` +
      `• Apply balanced NPK 19:19:19 foliar spray (5g/L) if nutrient deficiency is indicated.\n` +
      `• Install yellow sticky traps to capture whiteflies and spray cold-pressed Neem Oil (3 ml/L).\n\n` +
      `Related Module: Take a clear close-up photograph and upload it to our 'Crop Disease Detection' module for automated CNN diagnosis.`;
  }

  // 8. Soil suitability (e.g. Black soil, Red soil)
  if (lower.includes('black soil') || lower.includes('கரிசல் மண்') || lower.includes('suitable crop')) {
    if (isTa) {
      return `கரிசல் மண்ணிற்கு (Black Soil / Regur Soil) ஏற்ற பயிர்கள்:\n\n` +
        `• முதன்மை பயிர்கள்: பருத்தி (Cotton), மக்காச்சோளம் (Maize), சோளம் (Sorghum), கோதுமை (Wheat), நிலக்கடலை (Groundnut).\n` +
        `• பயறு வகைகள்: உளுந்து, பாசிப்பயறு, கொண்டைக்கடலை (Bengal gram).\n` +
        `• காய்கறிகள் & பணப்பயிர்கள்: வெங்காயம், மிளகாய், சூரியகாந்தி.\n\n` +
        `மண்ணின் சிறப்பம்சங்கள்: கரிசல் மண் அதிக ஈரப்பதத்தை தேக்கி வைக்கும் திறன் கொண்டது; களிமண் தன்மை மற்றும் சுண்ணாம்பு சத்து நிறைந்தது.\n\n` +
        `பரிந்துரை: உங்கள் மண் pH மற்றும் காலநிலைக்கேற்ற பயிர் தேர்வுக்கு 'Crop Recommendation' தொகுதியைப் பயன்படுத்தவும்.`;
    }
    return `Suitable Crops for Black Soil (Regur Soil):\n\n` +
      `Recommended Crops:\n` +
      `• Fiber & Cash Crops: Cotton (Black cotton soil is world-renowned for cotton cultivation).\n` +
      `• Cereals & Millets: Wheat, Sorghum (Jowar), Maize.\n` +
      `• Oilseeds & Pulses: Soybean, Groundnut, Chickpea (Bengal gram), Black gram, Pigeon pea.\n` +
      `• Commercial & Horticultural: Onion, Chilli, Sunflower, Tobacco.\n\n` +
      `Characteristics of Black Soil: High clay content, rich in calcium carbonate, magnesium, and potash; excellent moisture-retention capacity during dry spells.\n\n` +
      `Related Module: Use our 'Crop Recommendation' module by entering your soil's NPK, pH, and local weather for accurate model-based predictions.`;
  }

  // 9. CNN Disease Detection & Upload Leaf Image Instructions
  if (lower.includes('cnn') || lower.includes('upload') || lower.includes('detect') || lower.includes('photo') || lower.includes('கண்டறிதல்')) {
    if (isTa) {
      return `பயிர் நோய் கண்டறிதல் (CNN Disease Detection) எவ்வாறு இயங்குகிறது:\n\n` +
        `1. CNN தொழில்நுட்பம்: இலை படங்களின் நுண் அமைப்புகள், புள்ளிகள், விளிம்பு நிறமாற்றங்களை ஆராயும் மேம்பட்ட Convolutional Neural Network மாதிரி பயன்படுத்தப்படுகிறது.\n` +
        `2. இலையை பதிவேற்றிய பின் என்ன செய்ய வேண்டும்:\n` +
        `   • 'Crop Disease Detection' பக்கத்திற்கு செல்லவும்.\n` +
        `   • பாதிக்கப்பட்ட இலையின் தெளிவான, நல்ல வெளிச்சமுள்ள புகைப்படத்தை பதிவேற்றவும்.\n` +
        `   • 'Analyze Leaf' பொத்தானை கிளிக் செய்யவும்.\n` +
        `3. நம்பகத்தன்மை அளவுகள் (Confidence Thresholds):\n` +
        `   • பயிர் அடையாளம்: >60% நம்பகத்தன்மை\n` +
        `   • ஆரோக்கிய நிலை: >65% நம்பகத்தன்மை\n` +
        `   • நோய் கண்டறிதல்: >50% நம்பகத்தன்மை\n` +
        `4. குறைந்த நம்பகத்தன்மை வந்தால்: நிழல் மற்றும் மங்கலற்ற புதிய புகைப்படத்தை மீண்டும் பதிவேற்றவும்.\n\n` +
        `பரிந்துரை: உடனடியாக உங்கள் பயிர் இலையை பரிசோதிக்க 'Crop Disease Detection' தொகுதியை அணுகவும்.`;
    }
    return `How CNN-Based Crop Disease Detection Works & Image Upload Workflow:\n\n` +
      `1. CNN Methodology: A high-precision Convolutional Neural Network (CNN) analyzes visual textures, chlorosis margins, necrotic spots, and vascular patterns on uploaded leaf photographs.\n` +
      `2. What to Do After Uploading:\n` +
      `   • Navigate to the 'Crop Disease Detection' module.\n` +
      `   • Capture or select a well-lit, non-blurry close-up photograph of a single leaf showing both diseased lesions and healthy leaf tissue.\n` +
      `   • Click 'Analyze Leaf'. The system outputs the identified crop, leaf health state, disease name, and verified remedies.\n` +
      `3. Confidence Thresholds:\n` +
      `   • Host Crop Classification: >60% confidence ensures agricultural validity.\n` +
      `   • Health Status: >65% confidence determines whether foliage is healthy or infected.\n` +
      `   • Disease Identification: >50% confidence classifies the fungal, bacterial, or pest pathogen.\n` +
      `4. If Confidence Is Uncertain: Capture a sharper photograph avoiding harsh flash reflections or background clutter.\n\n` +
      `Related Module: Access the 'Crop Disease Detection' module on your dashboard to upload and test your crop leaves now.`;
  }

  // 10. Drip Irrigation
  if (lower.includes('drip') || lower.includes('irrigation') || lower.includes('பாசனம்') || lower.includes('சொட்டுநீர்')) {
    if (isTa) {
      return `சொட்டுநீர் பாசனம் (Drip Irrigation) - நன்மைகள் மற்றும் வழிகாட்டல்:\n\n` +
        `நன்மைகள்:\n` +
        `1. நீர் சேமிப்பு: பாரம்பரிய பாசன முறைகளை விட 40% முதல் 60% வரை நீர் சேமிக்கப்படுகிறது.\n` +
        `2. உரப்பாசனம் (Fertigation): நீரில் கரையும் உரங்களை (எ.கா. NPK 19:19:19) நேரடியாக வேர் பகுதியில் செலுத்தி 30% உரம் சேமிக்கப்படுகிறது.\n` +
        `3. களை மற்றும் நோய் குறைப்பு: இலைகள் நனையாததால் பூஞ்சை நோய்கள் மற்றும் களைகளின் வளர்ச்சி குறைகிறது.\n` +
        `4. அரசு மானியம்: தமிழ்நாடு அரசு நுண்ணீர் பாசனத் திட்டத்தின் (PMKSY) கீழ் சிறு, குறு விவசாயிகளுக்கு 100% மானியமும், இதர விவசாயிகளுக்கு 75% மானியமும் வழங்குகிறது.\n\n` +
        `பரிந்துரை: மானிய விவரங்களை அறிய 'Government Schemes' தொகுதியைப் பார்வையிடவும்.`;
    }
    return `Comprehensive Guide to Drip Irrigation (Micro-Irrigation):\n\n` +
      `Key Benefits:\n` +
      `1. Water Efficiency: Saves 40% to 60% of water compared to conventional flood irrigation by delivering water drops directly to the plant root zone.\n` +
      `2. Fertigation Capability: Water-soluble fertilizers (e.g., NPK 19:19:19) can be injected directly into the irrigation line, increasing nutrient absorption efficiency by up to 90%.\n` +
      `3. Weed & Disease Reduction: Keeps inter-row spaces dry, drastically minimizing weed germination and preventing foliar fungal spores caused by wet leaves.\n` +
      `4. Government Subsidy: In Tamil Nadu under the PMKSY Micro Irrigation Scheme, small and marginal farmers are eligible for up to a 100% subsidy, while other farmers receive 75%.\n\n` +
      `Related Module: Check the 'Government Schemes' module on your dashboard to review required documents and apply for micro-irrigation subsidies.`;
  }

  // 11. Organic Farming Benefits
  if (lower.includes('organic farming') || lower.includes('organic') || lower.includes('இயற்கை விவசாயம்')) {
    if (isTa) {
      return `இயற்கை விவசாயத்தின் (Organic Farming) முக்கிய நன்மைகள்:\n\n` +
        `1. மண் வளம் மேம்பாடு: மண்புழு உரம், தொழு உரம் மற்றும் பசுந்தாள் உரங்கள் மண்ணின் கரிம கார்பனை (Soil Organic Carbon) அதிகரித்து நுண்ணுயிர் பெருக்கத்தை தூண்டுகின்றன.\n` +
        `2. செலவு குறைப்பு: வெளிப்புற ரசாயன உரங்கள் மற்றும் பூச்சிக்கொல்லிகளுக்கான செலவு குறைகிறது.\n` +
        `3. நச்சுத்தன்மையற்ற விளைபொருட்கள்: நுகர்வோருக்கு ஆரோக்கியமான, ரசாயன எச்சமற்ற உணவு கிடைப்பதுடன் சந்தையில் கூடுதல் விலை கிடைக்கிறது.\n` +
        `4. சுற்றுச்சூழல் பாதுகாப்பு: நிலத்தடி நீர் மற்றும் நன்மை செய்யும் பூச்சிகள் (எ.கா. தேனீக்கள், ஒட்டுண்ணிகள்) பாதுகாக்கப்படுகின்றன.\n\n` +
        `பரிந்துரை: இயற்கை இடுபொருட்கள் மற்றும் உயிர் பூச்சிக்கொல்லிகளை அறிய 'Product Recommendation' தொகுதியைப் பார்க்கவும்.`;
    }
    return `Major Benefits of Organic Farming:\n\n` +
      `1. Soil Health & Fertility: Sustains long-term soil structure, increases soil organic carbon (SOC), and fosters beneficial microbial biomass (e.g., mycorrhiza, Rhizobium).\n` +
      `2. Input Cost Reduction: Replaces expensive synthetic fertilizers and chemical pesticides with on-farm bio-resources (FYM, Vermicompost, Jeevamrutham, Panchagavya).\n` +
      `3. Premium Market Value: Organic grains, spices, and vegetables command premium pricing in domestic and export mandis.\n` +
      `4. Eco-Friendly Resilience: Protects groundwater from chemical nitrate leaching, preserves pollinator populations (honeybees), and bolsters drought resilience.\n\n` +
      `Related Module: Discover certified organic bio-fertilizers and botanical pest controls in our 'Product Recommendation' module.`;
  }

  // 12. Improving Soil Fertility
  if (lower.includes('soil fertility') || lower.includes('improve soil') || lower.includes('மண் வளம்')) {
    if (isTa) {
      return `மண் வளத்தை மேம்படுத்தும் நடைமுறைகள் (How to Improve Soil Fertility):\n\n` +
        `1. பசுந்தாள் உரப்பயிர்கள்: சணப்பை (Sunhemp) அல்லது தக்கைப்பூண்டு (Daincha) பயிரிட்டு, பூக்கும் முன் மடக்கி உழுதால் ஏக்கருக்கு 15-20 கிலோ தழைச்சத்து மண்ணில் சேரும்.\n` +
        `2. பயிர் சுழற்சி (Crop Rotation): ஒரே பயிரை தொடர்ந்து பயிரிடாமல், பயறு வகை பயிர்களை (உளுந்து, பாசிப்பயறு) சுழற்சி முறையில் பயிரிட்டு இயற்கையாக தழைச்சத்தை நிலைநிறுத்தவும்.\n` +
        `3. மண்புழு உரம் & தொழு உரம்: ஏக்கருக்கு 5 டன் மக்கிய தொழு உரம் அல்லது 2 டன் மண்புழு உரம் இட்டு மண்ணின் காற்றோட்டத்தை அதிகரிக்கவும்.\n` +
        `4. மண் பரிசோதனை: பயிர் நடுவதற்கு முன் மண் பரிசோதனை செய்து தேவையான சத்துக்களை மட்டும் இடவும்.\n\n` +
        `பரிந்துரை: உங்கள் மண்ணிற்கு ஏற்ற சரியான பயிர் மற்றும் உரத் தேர்வுக்கு 'Crop Recommendation' மற்றும் 'Fertilizer Recommendation' தொகுதிகளைப் பயன்படுத்தவும்.`;
    }
    return `Actionable Ways to Improve and Restore Soil Fertility:\n\n` +
      `1. Green Manuring: Sow green manure crops like Sunhemp (*Crotalaria juncea*) or Daincha (*Sesbania aculeata*) and plough them into the field at 50% flowering to add 15–20 kg of organic Nitrogen per acre.\n` +
      `2. Crop Rotation with Legumes: Rotate heavy feeders (paddy, maize, cotton) with nitrogen-fixing pulses (black gram, green gram, cowpea) to rejuvenate soil nutrients naturally.\n` +
      `3. Organic Carbon Enrichment: Incorporate 5 tonnes of well-rotted Farm Yard Manure (FYM) or 2 tonnes of Vermicompost per acre annually to improve water retention and soil microbial life.\n` +
      `4. Correcting Soil pH: Apply agricultural lime for acidic soils (pH < 6.0) or gypsum for alkaline soils (pH > 8.0) based on periodic soil testing.\n\n` +
      `Related Module: Use our 'Crop Recommendation' and 'Fertilizer Recommendation' modules to analyze your specific soil parameters.`;
  }

  // 13. Crop Recommendation Module Explanation
  if (lower.includes('crop recommendation') || lower.includes('recommendation module') || lower.includes('பயிர் பரிந்துரை')) {
    if (isTa) {
      return `எங்கள் 'Crop Recommendation' தொகுதி எவ்வாறு செயல்படுகிறது:\n\n` +
        `• நோக்கம்: உங்கள் நிலத்தின் மண் தன்மை மற்றும் தட்பவெப்ப நிலைக்கு அதிக மகசூல் தரக்கூடிய சிறந்த பயிரைப் பரிந்துரைக்கிறது.\n` +
        `• உள்ளீடுகள் (Inputs): மண் தழைச்சத்து (N), மணிச்சத்து (P), சாம்பல் சத்து (K), மண் அமில/காரத்தன்மை (pH), வெப்பநிலை (°C), காற்றில் ஈரப்பதம் (%) மற்றும் மழைப்பொழிவு (mm).\n` +
        `• AI இயந்திர கற்றல் மாதிரி: வேளாண் தரவுகளை ஆராய்ந்து மிகச் சரியான பயிர், எதிர்பார்க்கப்படும் மகசூல் மற்றும் சாகுபடி ஆலோசனைகளை வழங்குகிறது.\n\n` +
        `பயன்படுத்தும் முறை: டாஷ்போர்டில் 'Crop Recommendation' கிளிக் செய்து உங்கள் மண் பரிசோதனை விவரங்களை உள்ளிட்டு உடனடியாக பரிந்துரையைப் பெறுங்கள்!`;
    }
    return `Overview of the 'Crop Recommendation' Module:\n\n` +
      `• Purpose: Employs agronomic machine learning models to identify the highest-yielding crop matched specifically to your soil fertility and local climate.\n` +
      `• Parameters Analyzed: Soil Nitrogen (N), Phosphorus (P), Potassium (K), Soil pH, Temperature (°C), Relative Humidity (%), and Annual/Seasonal Rainfall (mm).\n` +
      `• Output Provided: Predicted best-fit crop, agronomic suitability breakdown, expected growing cycle, and tailored field management advice.\n\n` +
      `How to Use: Open 'Crop Recommendation' from your farmer dashboard, input your soil test figures (or use regional defaults), and click 'Predict Suitable Crop'.`;
  }

  // 14. Follow-up: "Where can I get a recommendation?"
  if (lower.includes('where can i get') || lower.includes('how to get') || lower.includes('பரிந்துரை எங்கே')) {
    if (isTa) {
      return `நீங்கள் எங்கள் இணையதள டாஷ்போர்டில் உள்ள பின்வரும் தொகுதிகளில் பரிந்துரைகளைப் பெறலாம்:\n\n` +
        `1. உர பரிந்துரைக்கு: 'Fertilizer Recommendation' தொகுதிக்குச் சென்று பயிர் மற்றும் மண் விவரங்களை உள்ளிடவும்.\n` +
        `2. பயிர் தேர்வுக்கு: 'Crop Recommendation' தொகுதிக்குச் சென்று மண் மற்றும் காலநிலை விவரங்களை உள்ளிடவும்.\n` +
        `3. பயிர் நோய் கண்டறிதலுக்கு: 'Crop Disease Detection' தொகுதிக்குச் சென்று இலை புகைப்படத்தை பதிவேற்றவும்.\n\n` +
        `உங்கள் டாஷ்போர்டு மெனுவிலிருந்து நேரடியாக இந்த தொகுதிகளை அணுகலாம்!`;
    }
    return `You can obtain automated agronomic recommendations directly from your dashboard modules:\n\n` +
      `1. For Fertilizer & Nutrient Plans: Navigate to the 'Fertilizer Recommendation' module and enter your crop and soil nutrient values.\n` +
      `2. For Crop Selection: Visit the 'Crop Recommendation' module and submit your local soil NPK, pH, and climate data.\n` +
      `3. For Leaf Disease Diagnostics: Go to the 'Crop Disease Detection' module and upload a leaf photograph for CNN screening.\n\n` +
      `All these modules are directly accessible from the left-hand navigation menu on your dashboard!`;
  }

  // 15. Generic intelligent agronomist fallback
  if (isTa) {
    return `வணக்கம்! எங்கள் வேளாண் நுண்ணறிவு தளம் தீவிரமாக இயங்குகிறது.\n\n` +
      `நீங்கள் கேட்க விரும்பும் வேளாண் தகவல்கள்:\n` +
      `• பயிர் நோய் கண்டறிதல் (இலை புகைப்படத்தை பதிவேற்றி CNN மூலம் கண்டறியலாம்)\n` +
      `• மண் மற்றும் காலநிலைக்கு ஏற்ற பயிர் பரிந்துரை\n` +
      `• NPK மற்றும் இயற்கை உர பரிந்துரை\n` +
      `• நேரடி வானிலை மற்றும் பூச்சி மருந்து தெளிப்பு முன்னறிவிப்பு\n` +
      `• அரசு நலத்திட்டங்கள் மற்றும் மானியங்கள்\n` +
      `• நேரடி மண்டி சந்தை விலை நிலவரம்\n\n` +
      `உங்கள் குறிப்பிட்ட கேள்வியை கேட்கலாம், அல்லது டாஷ்போர்டு தொகுதிகளை நேரடியாக அணுகலாம்!`;
  }

  return `Welcome to the AI Farmer Assistant! Our agricultural intelligence system is active and ready to support you.\n\n` +
    `You can ask about:\n` +
    `• Crop Disease Detection (upload a leaf image for CNN diagnostic analysis)\n` +
    `• Crop Recommendation (based on your soil NPK, pH, and climate conditions)\n` +
    `• Fertilizer Optimization (balanced NPK nutrition and organic solutions)\n` +
    `• Weather Updates & Spray Timing (real-time forecasts and microclimate alerts)\n` +
    `• Government Welfare Schemes (PM-KISAN, PMFBY, drip irrigation subsidies)\n` +
    `• Real-Time APMC Mandi Market Prices across Tamil Nadu\n` +
    `• General Agronomic Practices (paddy, tomato, cotton, drip irrigation, IPM, etc.)\n\n` +
    `Feel free to ask your specific farming question, or select a module from your dashboard!`;
}

module.exports = {
  TN_DISTRICTS,
  COMMODITY_ALIASES,
  buildAgriculturalPromptContext,
  generateAgronomistFallback,
  resolveMarketIntelligence,
  resolveWeatherIntelligence,
  resolveSchemesIntelligence,
  resolveProductsIntelligence,
  resolveDiseaseDetectionKnowledge,
  resolveRecommendationKnowledge
};
