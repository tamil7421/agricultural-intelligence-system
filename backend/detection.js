const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Detection = require('./models/Detection');
const { logActivity } = require('./utils/activityLogger');
const { verifyToken, checkRole } = require('./middleware/authMiddleware');
const { createIpRateLimiter } = require('./middleware/rateLimiter');
const { getUploadDir } = require('./config/uploadConfig');
const router = express.Router();

const detectionRateLimiter = createIpRateLimiter({
  maxRequests: 15,
  windowMs: 60 * 1000,
  endpointName: 'POST /api/detection/analyze'
});

// Configurable provisional confidence thresholds for testing
// Note: These provisional values are heuristic thresholds for verification, not proof of real-world accuracy.
const PROVISIONAL_CONFIDENCE_THRESHOLD = 0.60; // Host crop classification
const PROVISIONAL_HEALTHY_THRESHOLD = 0.65;    // Health assessment (is_healthy)
const PROVISIONAL_DISEASE_THRESHOLD = 0.50;    // Disease identification (disease.suggestions)
const REQUEST_TIMEOUT_MS = 45000;
const RECOVERY_TIMEOUT_MS = 8000;
const RECOVERY_MAX_ATTEMPTS = 2;
const RECOVERY_DELAY_MS = 2000;

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = getUploadDir();
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const ext = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mime = allowedTypes.test(file.mimetype);
    if (ext && mime) {
      return cb(null, true);
    }
    cb(new Error('Only image files (.jpg, .jpeg, .png, .webp) are allowed.'));
  }
});

const uploadSingle = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message || 'File upload error.' });
    }
    next();
  });
};

// 1. Exact Binomial Scientific Name Dictionary (Primary Tamil Nadu & Indian Agricultural Crops)
const BOTANICAL_SPECIES_MAP = {
  // Staple Cereals & Millets
  'oryza sativa': { en: 'Rice / Paddy', ta: 'நெல்' },
  'zea mays': { en: 'Maize / Corn', ta: 'மக்காச்சோளம்' },
  'triticum aestivum': { en: 'Wheat', ta: 'கோதுமை' },
  'eleusine coracana': { en: 'Finger Millet / Ragi', ta: 'கேழ்வரகு / ராகி' },
  'pennisetum glaucum': { en: 'Pearl Millet / Bajra', ta: 'கம்பு' },
  'sorghum bicolor': { en: 'Sorghum / Jowar', ta: 'சோளம்' },

  // Commercial, Fiber & Oilseeds
  'gossypium hirsutum': { en: 'Cotton', ta: 'பருத்தி' },
  'gossypium barbadense': { en: 'Cotton', ta: 'பருத்தி' },
  'saccharum officinarum': { en: 'Sugarcane', ta: 'கரும்பு' },
  'arachis hypogaea': { en: 'Groundnut', ta: 'நிலக்கடலை' },
  'sesamum indicum': { en: 'Sesame / Gingelly', ta: 'எள்' },
  'helianthus annuus': { en: 'Sunflower', ta: 'சூரியகாந்தி' },
  'ricinus communis': { en: 'Castor', ta: 'ஆமணக்கு' },
  'glycine max': { en: 'Soybean', ta: 'சோயாபீன்' },

  // Pulses & Legumes
  'vigna radiata': { en: 'Green Gram / Moong', ta: 'பச்சைப்பயறு' },
  'vigna mungo': { en: 'Black Gram / Urad', ta: 'உளுந்து' },
  'cajanus cajan': { en: 'Red Gram / Pigeon Pea', ta: 'துவரை' },
  'cicer arietinum': { en: 'Chickpea', ta: 'கொண்டைக்கடலை' },

  // Vegetables & Tuber Crops
  'solanum lycopersicum': { en: 'Tomato', ta: 'தக்காளி' },
  'solanum tuberosum': { en: 'Potato', ta: 'உருளைக்கிழங்கு' },
  'solanum melongena': { en: 'Eggplant / Brinjal', ta: 'கத்தரிக்காய்' },
  'capsicum annuum': { en: 'Chilli / Pepper', ta: 'மிளகாய்' },
  'capsicum frutescens': { en: 'Chilli / Birdseye', ta: 'காந்தாரி மிளகாய்' },
  'allium cepa': { en: 'Onion', ta: 'வெங்காயம்' },
  'allium sativum': { en: 'Garlic', ta: 'பூண்டு' },
  'manihot esculenta': { en: 'Tapioca / Cassava', ta: 'மரவள்ளிக்கிழங்கு' },
  'abelmoschus esculentus': { en: 'Okra / Lady\'s Finger', ta: 'வெண்டைக்காய்' },
  'momordica charantia': { en: 'Bitter Gourd', ta: 'பாகற்காய்' },
  'trichosanthes cucumerina': { en: 'Snake Gourd', ta: 'புடலங்காய்' },
  'lagenaria siceraria': { en: 'Bottle Gourd', ta: 'சுரைக்காய்' },
  'luffa acutangula': { en: 'Ribbed Gourd', ta: 'பீர்க்கங்காய்' },
  'benincasa hispida': { en: 'Ash Gourd', ta: 'வெண்பூசணி' },
  'cucurbita moschata': { en: 'Pumpkin', ta: 'பரங்கிக்காய்' },
  'cucumis sativus': { en: 'Cucumber', ta: 'வெள்ளரிக்காய்' },
  'citrullus lanatus': { en: 'Watermelon', ta: 'தர்பூசணி' },
  'moringa oleifera': { en: 'Moringa / Drumstick', ta: 'முருங்கை' },

  // Fruits & Plantation Crops
  'musa acuminata': { en: 'Banana', ta: 'வாழை' },
  'musa balbisiana': { en: 'Banana', ta: 'வாழை' },
  'musa paradisiaca': { en: 'Banana', ta: 'வாழை' },
  'mangifera indica': { en: 'Mango', ta: 'மாங்காய் / மாமரம்' },
  'cocos nucifera': { en: 'Coconut', ta: 'தென்னை' },
  'carica papaya': { en: 'Papaya', ta: 'பப்பாளி' },
  'psidium guajava': { en: 'Guava', ta: 'கொய்யா' },
  'camellia sinensis': { en: 'Tea', ta: 'தேயிலை' },
  'coffea arabica': { en: 'Coffee', ta: 'காபி' },
  'curcuma longa': { en: 'Turmeric', ta: 'மஞ்சள்' },
  'zingiber officinale': { en: 'Ginger', ta: 'இஞ்சி' },
  'piper nigrum': { en: 'Black Pepper', ta: 'மிளகு' },
  'elettaria cardamomum': { en: 'Cardamom', ta: 'ஏலக்காய்' }
};

// 2. Botanical Genus Dictionary (Fallback when specific species is unlisted but genus is definite)
const BOTANICAL_GENUS_MAP = {
  'oryza': { en: 'Rice / Paddy', ta: 'நெல்' },
  'gossypium': { en: 'Cotton', ta: 'பருத்தி' },
  'saccharum': { en: 'Sugarcane', ta: 'கரும்பு' },
  'arachis': { en: 'Groundnut', ta: 'நிலக்கடலை' },
  'musa': { en: 'Banana', ta: 'வாழை' },
  'zea': { en: 'Maize / Corn', ta: 'மக்காச்சோளம்' },
  'triticum': { en: 'Wheat', ta: 'கோதுமை' },
  'capsicum': { en: 'Chilli / Pepper', ta: 'மிளகாய்' },
  'curcuma': { en: 'Turmeric', ta: 'மஞ்சள்' },
  'mangifera': { en: 'Mango', ta: 'மாங்காய் / மாமரம்' },
  'cocos': { en: 'Coconut', ta: 'தென்னை' },
  'camellia': { en: 'Tea', ta: 'தேயிலை' },
  'coffea': { en: 'Coffee', ta: 'காபி' },
  'eleusine': { en: 'Finger Millet / Ragi', ta: 'கேழ்வரகு / ராகி' },
  'sorghum': { en: 'Sorghum / Jowar', ta: 'சோளம்' },
  'sesamum': { en: 'Sesame / Gingelly', ta: 'எள்' },
  'manihot': { en: 'Tapioca / Cassava', ta: 'மரவள்ளிக்கிழங்கு' },
  'carica': { en: 'Papaya', ta: 'பப்பாளி' },
  'psidium': { en: 'Guava', ta: 'கொய்யா' },
  'moringa': { en: 'Moringa / Drumstick', ta: 'முருங்கை' },
  'abelmoschus': { en: 'Okra / Lady\'s Finger', ta: 'வெண்டைக்காய்' },
  'momordica': { en: 'Bitter Gourd', ta: 'பாகற்காய்' },
  'zingiber': { en: 'Ginger', ta: 'இஞ்சி' },
  'piper': { en: 'Black Pepper', ta: 'மிளகு' },
  'elettaria': { en: 'Cardamom', ta: 'ஏலக்காய்' }
};

// 3. Normalized English Common Name Dictionary
const COMMON_NAME_MAP = {
  'tomato': { en: 'Tomato', ta: 'தக்காளி' },
  'garden tomato': { en: 'Tomato', ta: 'தக்காளி' },
  'rice': { en: 'Rice / Paddy', ta: 'நெல்' },
  'asian rice': { en: 'Rice / Paddy', ta: 'நெல்' },
  'paddy': { en: 'Rice / Paddy', ta: 'நெல்' },
  'cotton': { en: 'Cotton', ta: 'பருத்தி' },
  'upland cotton': { en: 'Cotton', ta: 'பருத்தி' },
  'sugarcane': { en: 'Sugarcane', ta: 'கரும்பு' },
  'sugar cane': { en: 'Sugarcane', ta: 'கரும்பு' },
  'groundnut': { en: 'Groundnut', ta: 'நிலக்கடலை' },
  'peanut': { en: 'Groundnut', ta: 'நிலக்கடலை' },
  'banana': { en: 'Banana', ta: 'வாழை' },
  'plantain': { en: 'Banana', ta: 'வாழை' },
  'maize': { en: 'Maize / Corn', ta: 'மக்காச்சோளம்' },
  'corn': { en: 'Maize / Corn', ta: 'மக்காச்சோளம்' },
  'wheat': { en: 'Wheat', ta: 'கோதுமை' },
  'potato': { en: 'Potato', ta: 'உருளைக்கிழங்கு' },
  'eggplant': { en: 'Eggplant / Brinjal', ta: 'கத்தரிக்காய்' },
  'brinjal': { en: 'Eggplant / Brinjal', ta: 'கத்தரிக்காய்' },
  'aubergine': { en: 'Eggplant / Brinjal', ta: 'கத்தரிக்காய்' },
  'chilli': { en: 'Chilli / Pepper', ta: 'மிளகாய்' },
  'chili': { en: 'Chilli / Pepper', ta: 'மிளகாய்' },
  'pepper': { en: 'Chilli / Pepper', ta: 'மிளகாய்' },
  'bell pepper': { en: 'Chilli / Pepper', ta: 'குடைமிளகாய்' },
  'onion': { en: 'Onion', ta: 'வெங்காயம்' },
  'garlic': { en: 'Garlic', ta: 'பூண்டு' },
  'turmeric': { en: 'Turmeric', ta: 'மஞ்சள்' },
  'sunflower': { en: 'Sunflower', ta: 'சூரியகாந்தி' },
  'soybean': { en: 'Soybean', ta: 'சோயாபீன்' },
  'green gram': { en: 'Green Gram / Moong', ta: 'பச்சைப்பயறு' },
  'mung bean': { en: 'Green Gram / Moong', ta: 'பச்சைப்பயறு' },
  'moong': { en: 'Green Gram / Moong', ta: 'பச்சைப்பயறு' },
  'black gram': { en: 'Black Gram / Urad', ta: 'உளுந்து' },
  'urad': { en: 'Black Gram / Urad', ta: 'உளுந்து' },
  'pigeon pea': { en: 'Red Gram / Pigeon Pea', ta: 'துவரை' },
  'red gram': { en: 'Red Gram / Pigeon Pea', ta: 'துவரை' },
  'toor': { en: 'Red Gram / Pigeon Pea', ta: 'துவரை' },
  'chickpea': { en: 'Chickpea', ta: 'கொண்டைக்கடலை' },
  'bengal gram': { en: 'Chickpea', ta: 'கொண்டைக்கடலை' },
  'ragi': { en: 'Finger Millet / Ragi', ta: 'கேழ்வரகு / ராகி' },
  'finger millet': { en: 'Finger Millet / Ragi', ta: 'கேழ்வரகு / ராகி' },
  'bajra': { en: 'Pearl Millet / Bajra', ta: 'கம்பு' },
  'pearl millet': { en: 'Pearl Millet / Bajra', ta: 'கம்பு' },
  'sorghum': { en: 'Sorghum / Jowar', ta: 'சோளம்' },
  'jowar': { en: 'Sorghum / Jowar', ta: 'சோளம்' },
  'sesame': { en: 'Sesame / Gingelly', ta: 'எள்' },
  'gingelly': { en: 'Sesame / Gingelly', ta: 'எள்' },
  'tapioca': { en: 'Tapioca / Cassava', ta: 'மரவள்ளிக்கிழங்கு' },
  'cassava': { en: 'Tapioca / Cassava', ta: 'மரவள்ளிக்கிழங்கு' },
  'mango': { en: 'Mango', ta: 'மாங்காய் / மாமரம்' },
  'coconut': { en: 'Coconut', ta: 'தென்னை' },
  'tea': { en: 'Tea', ta: 'தேயிலை' },
  'coffee': { en: 'Coffee', ta: 'காபி' },
  'papaya': { en: 'Papaya', ta: 'பப்பாளி' },
  'guava': { en: 'Guava', ta: 'கொய்யா' },
  'moringa': { en: 'Moringa / Drumstick', ta: 'முருங்கை' },
  'drumstick': { en: 'Moringa / Drumstick', ta: 'முருங்கை' },
  'okra': { en: 'Okra / Lady\'s Finger', ta: 'வெண்டைக்காய்' },
  'ladyfinger': { en: 'Okra / Lady\'s Finger', ta: 'வெண்டைக்காய்' },
  'ladies finger': { en: 'Okra / Lady\'s Finger', ta: 'வெண்டைக்காய்' },
  'bitter gourd': { en: 'Bitter Gourd', ta: 'பாகற்காய்' },
  'snake gourd': { en: 'Snake Gourd', ta: 'புடலங்காய்' },
  'bottle gourd': { en: 'Bottle Gourd', ta: 'சுரைக்காய்' },
  'ridge gourd': { en: 'Ribbed Gourd', ta: 'பீர்க்கங்காய்' },
  'ash gourd': { en: 'Ash Gourd', ta: 'வெண்பூசணி' },
  'pumpkin': { en: 'Pumpkin', ta: 'பரங்கிக்காய்' },
  'cucumber': { en: 'Cucumber', ta: 'வெள்ளரிக்காய்' },
  'watermelon': { en: 'Watermelon', ta: 'தர்பூசணி' },
  'ginger': { en: 'Ginger', ta: 'இஞ்சி' },
  'black pepper': { en: 'Black Pepper', ta: 'மிளகு' },
  'cardamom': { en: 'Cardamom', ta: 'ஏலக்காய்' }
};

// Common Agricultural Disease Mapping (Pathogens/Conditions to Bilingual Names)
const DISEASE_NAME_MAP = {
  'alternaria': { en: 'Early Blight', ta: 'இலை கருகல் நோய்' },
  'early blight': { en: 'Early Blight', ta: 'இலை கருகல் நோய்' },
  'late blight': { en: 'Late Blight', ta: 'பிற்பருவ கருகல் நோய்' },
  'phytophthora': { en: 'Late Blight', ta: 'பிற்பருவ கருகல் நோய்' },
  'magnaporthe': { en: 'Blast Disease', ta: 'குலை நோய்' },
  'blast': { en: 'Blast Disease', ta: 'குலை நோய்' },
  'xanthomonas': { en: 'Bacterial Blight', ta: 'பாக்டீரியா கருகல்' },
  'bacterial blight': { en: 'Bacterial Blight', ta: 'பாக்டீரியா கருகல்' },
  'colletotrichum': { en: 'Anthracnose / Red Rot', ta: 'செவ்வழுகல் / ஆந்த்ராக்னோஸ்' },
  'red rot': { en: 'Red Rot', ta: 'செவ்வழுகல் நோய்' },
  'cercospora': { en: 'Tikka Leaf Spot', ta: 'டிக்கா இலைப்புள்ளி நோய்' },
  'leaf spot': { en: 'Leaf Spot', ta: 'இலைப்புள்ளி நோய்' },
  'powdery mildew': { en: 'Powdery Mildew', ta: 'சாம்பல் நோய்' },
  'downy mildew': { en: 'Downy Mildew', ta: 'அடிச்சாம்பல் நோய்' },
  'fusarium': { en: 'Fusarium Wilt', ta: 'வாடல் நோய்' },
  'wilt': { en: 'Wilt Disease', ta: 'வாடல் நோய்' },
  'rust': { en: 'Rust Disease', ta: 'துரு நோய்' },
  'puccinia': { en: 'Rust Disease', ta: 'துரு நோய்' },
  'mosaic virus': { en: 'Mosaic Virus', ta: 'தேமல் வைரஸ் நோய்' },
  'leaf curl': { en: 'Leaf Curl Virus', ta: 'இலைச்சுருள் நோய்' }
};

// Helper: Resolve Crop Name (Scientific Name, Common Names -> Bilingual Display)
function resolveCropNames(suggestion) {
  if (!suggestion || !suggestion.name) {
    return {
      en: 'Unidentified Crop',
      ta: 'அடையாளம் தெரியாத பயிர்',
      isBotanicallyMapped: false
    };
  }

  const rawSciName = (suggestion.name || '').trim().toLowerCase();
  const binomial = rawSciName.split(/\s+/).slice(0, 2).join(' ');
  const genus = rawSciName.split(/\s+/)[0];
  const commonNames = Array.isArray(suggestion.details?.common_names)
    ? suggestion.details.common_names.map(c => String(c).trim().toLowerCase())
    : [];

  // 1. Direct Binomial Scientific Match (Highest botanical precision)
  if (BOTANICAL_SPECIES_MAP[binomial]) {
    return { ...BOTANICAL_SPECIES_MAP[binomial], isBotanicallyMapped: true };
  }

  // 2. Direct Common Name Exact Match
  for (const cn of commonNames) {
    if (COMMON_NAME_MAP[cn]) {
      return { ...COMMON_NAME_MAP[cn], isBotanicallyMapped: true };
    }
  }

  // 3. Genus Level Match
  if (BOTANICAL_GENUS_MAP[genus]) {
    return { ...BOTANICAL_GENUS_MAP[genus], isBotanicallyMapped: true };
  }

  // 4. Token boundary match on common names (e.g. "cultivated tomato" contains word "tomato")
  for (const cn of commonNames) {
    const tokens = cn.split(/[\s,/-]+/);
    for (const token of tokens) {
      if (COMMON_NAME_MAP[token]) {
        return { ...COMMON_NAME_MAP[token], isBotanicallyMapped: true };
      }
    }
  }

  // 5. Unmapped Species — Fallback to Provider's Official Supported Name (No Guessing!)
  const providerPrimaryCommon = (suggestion.details?.common_names && suggestion.details.common_names[0])
    ? suggestion.details.common_names[0]
    : suggestion.name;

  return {
    en: providerPrimaryCommon,
    ta: providerPrimaryCommon, // Maintain genuine provider name without inventing fake Tamil words
    isBotanicallyMapped: false
  };
}

// Helper: Resolve Disease Name (English & Tamil)
// Helper: Resolve Disease Name (English & Tamil)
function resolveDiseaseNames(diseaseItem, isHealthy, healthStatus = 'disease_detected') {
  if (isHealthy || healthStatus === 'healthy') {
    return {
      en: 'Healthy Crop (No Disease Detected)',
      ta: 'ஆரோக்கியமான பயிர் (நோய் எதுவும் கண்டறியப்படவில்லை)',
      isHealthy: true,
      isDiseaseMapped: true
    };
  }
  if (healthStatus === 'ambiguous_disease') {
    return {
      en: 'Ambiguous Disease Symptoms',
      ta: 'தெளிவற்ற நோய் அறிகுறிகள் (பல நோய்களின் சாத்தியம்)',
      isHealthy: false,
      isDiseaseMapped: false
    };
  }
  if (healthStatus === 'low_confidence_disease') {
    return {
      en: 'Inconclusive Disease Symptoms (Low Confidence)',
      ta: 'உறுதிப்படுத்தப்படாத நோய் அறிகுறிகள் (குறைந்த நம்பகத்தன்மை)',
      isHealthy: false,
      isDiseaseMapped: false
    };
  }
  if (healthStatus === 'inconclusive_health' || !diseaseItem || !diseaseItem.name) {
    return {
      en: 'Health Assessment Inconclusive',
      ta: 'சுகாதார மதிப்பீடு முடிவற்றது',
      isHealthy: false,
      isDiseaseMapped: false
    };
  }

  const nameLower = (diseaseItem.name || '').toLowerCase();
  const commonNames = Array.isArray(diseaseItem.details?.common_names) ? diseaseItem.details.common_names : [];

  for (const [key, val] of Object.entries(DISEASE_NAME_MAP)) {
    if (nameLower.includes(key)) return { ...val, isHealthy: false, isDiseaseMapped: true };
    for (const cn of commonNames) {
      if (cn.toLowerCase().includes(key)) return { ...val, isHealthy: false, isDiseaseMapped: true };
    }
  }

  // Unsupported or unmapped disease: preserve provider's genuine name, do not guess!
  const primaryName = commonNames[0] || diseaseItem.name;
  return {
    en: primaryName,
    ta: primaryName,
    isHealthy: false,
    isDiseaseMapped: false
  };
}

// Helper: Synthesize Rich 5-Pillar Agronomic Advice
function buildAgronomicAdvice(cropName, diseaseName, isHealthy, healthStatus = 'disease_detected', isDiseaseMapped = true) {
  if (isHealthy || healthStatus === 'healthy') {
    return {
      symptomsEn: [
        "Uniform green chlorophyll pigmentation across leaf lamina.",
        "No active fungal lesions, water-soaked margins, or necrotic halos observed.",
        "Normal venation structure and healthy cellular turgor pressure.",
        "Leaf margins and tips show healthy vegetative development.",
        "Zero signs of active pest feeding or pathogen sporulation."
      ],
      symptomsTa: [
        "இலை முழுவதும் சீரான பச்சை நிற குளோரோபில் காணப்படுகிறது.",
        "பூஞ்சை புள்ளிகள், அழுகிய விளிம்புகள் அல்லது கருகல் எதுவும் இல்லை.",
        "சீரான நரம்பு அமைப்பு மற்றும் ஆரோக்கியமான இலை வளர்ச்சி.",
        "இலை விளிம்புகள் மற்றும் நுனிகள் நல்ல வளர்ச்சியைக் காட்டுகின்றன.",
        "பூச்சி தாக்குதல் அல்லது நோய் தொற்றின் அறிகுறிகள் எதுவும் இல்லை."
      ],
      causesEn: [
        "Balanced macronutrient (N-P-K) and micronutrient uptake from soil.",
        "Favorable microclimate conditions with adequate sunlight and airflow.",
        "Optimal irrigation scheduling avoiding both drought and waterlogging.",
        "Good natural disease resistance of current crop stand.",
        "Effective field sanitation and absence of surrounding pathogen reservoirs."
      ],
      causesTa: [
        "மண்ணிலிருந்து சமநிலையான சத்துக்கள் (N-P-K) முறையாக கிடைத்துள்ளது.",
        "போதுமான சூரிய ஒளி மற்றும் காற்றோட்டத்துடன் கூடிய சாதகமான சூழல்.",
        "வறட்சி மற்றும் அதிக நீர் தேங்குதலைத் தவிர்க்கும் சீரான பாசனம்.",
        "பயிரின் சிறப்பான இயற்கையான நோய் எதிர்ப்பு திறன்.",
        "நல்ல வயல் சுகாதாரம் மற்றும் அருகில் நோய் கிருமிகள் இல்லாதிருத்தல்."
      ],
      treatmentsEn: [
        "No chemical fungicide or bactericide application required.",
        "Continue current scheduled irrigation intervals.",
        "Apply mild organic compost or bio-fertilizers as scheduled.",
        "Maintain regular scouting across other parts of the field.",
        "Preserve beneficial predator insects in the field ecosystem."
      ],
      treatmentsTa: [
        "ரசாயன பூஞ்சைக்கொல்லி அல்லது பூச்சிக்கொல்லி பயன்பாடு தேவையில்லை.",
        "வழக்கமான பாசன அட்டவணையை அப்படியே தொடரவும்.",
        "திட்டமிட்டபடி இயற்கை உரம் அல்லது உயிர் உரங்களை இடவும்.",
        "வயலின் பிற பகுதிகளையும் தொடர்ந்து கண்காணித்து வரவும்.",
        "பயிர்களுக்கு நன்மை செய்யும் நன்மை தரும் பூச்சிகளைப் பாதுகாக்கவும்."
      ],
      preventionEn: [
        "Maintain optimal plant-to-plant spacing for proper canopy ventilation.",
        "Keep field borders free from weeds that could host secondary pests.",
        "Practice balanced nitrogen management to avoid overly lush, susceptible foliage.",
        "Use clean, sanitized pruning tools when tending to crops.",
        "Inspect lower canopy leaves weekly for any early onset changes."
      ],
      preventionTa: [
        "நல்ல காற்றோட்டத்திற்கு செடிகளுக்கு இடையே சரியான இடைவெளியை பராமரிக்கவும்.",
        "பூச்சிகள் தங்கும் களைகளை வரப்புகளில் இருந்து அகற்றவும்.",
        "பயிர்கள் மென்மையாகி நோய் தாக்காமல் இருக்க சமநிலையான யூரியா இடவும்.",
        "செடிகளை கவாத்து செய்யும்போது சுத்தமான கருவிகளைப் பயன்படுத்தவும்.",
        "அடிப்புற இலைகளை வாரம் ஒருமுறை பரிசோதித்து கண்காணிக்கவும்."
      ],
      precautionsEn: [
        "Avoid unnecessary prophylactic chemical spraying on healthy plants.",
        "Do not over-irrigate during humid or cloudy periods.",
        "Ensure drainage channels remain clear before monsoon rains.",
        "Avoid physical damage to leaf surfaces during routine weeding.",
        "Document healthy field benchmarks for future comparison."
      ],
      precautionsTa: [
        "ஆரோக்கியமான பயிர்களுக்கு தேவையின்றி முன்கூட்டியே மருந்து தெளிக்க வேண்டாம்.",
        "மேகமூட்டம் அல்லது ஈரப்பதமான நாட்களில் அதிக நீர் பாய்ச்ச வேண்டாம்.",
        "மழைக்காலத்திற்கு முன் வடிகால் வாய்க்கால்களை தூர்வாரி வைக்கவும்.",
        "களை எடுக்கும் போது இலைகளுக்கு காயம் ஏற்படாமல் பார்த்துக் கொள்ளவும்.",
        "எதிர்கால ஒப்பீட்டிற்கு பயிர் நலனை தொடர்ந்து குறித்து வைக்கவும்."
      ]
    };
  }

  // Ambiguous Disease State
  if (healthStatus === 'ambiguous_disease') {
    return {
      symptomsEn: [
        "Foliage displays overlapping visual symptoms resembling multiple distinct pathogens.",
        "Spot morphology and chlorotic halos match several competing disease candidates.",
        "Statistical probability gap between top disease candidates is below the 5% margin.",
        "Visual leaf patterns are insufficient to isolate a single primary causative pathogen.",
        "Accurate pathological confirmation requires physical laboratory or extension verification."
      ],
      symptomsTa: [
        "இலையில் பல நோய்களுக்குரிய பொதுவான அறிகுறிகள் ஒரே நேரத்தில் காணப்படுகின்றன.",
        "புள்ளிகளின் வடிவம் மற்றும் பச்சைய இழப்பு பல நோய் சாத்தியங்களுடன் ஒத்துப்போகிறது.",
        "முதன்மை நோய் சாத்தியங்களுக்கு இடையிலான புள்ளியியல் இடைவெளி 5%-க்கும் குறைவாக உள்ளது.",
        "ஒரே ஒரு முதன்மை நோயை மட்டும் காட்சி அடிப்படையில் உறுதியாகப் பிரிக்க முடியவில்லை.",
        "துல்லியமான நோய் உறுதிப்படுத்தலுக்கு நேரடி ஆய்வக அல்லது களப் பரிசோதனை தேவை."
      ],
      causesEn: [
        "Co-infection of multiple fungal or bacterial strains on weakened foliage.",
        "Secondary saprophytic fungal growth masking primary lesion characteristics.",
        "Abiotic nutrient deficiencies overlapping with early foliar infections.",
        "Extreme humidity or weather fluctuations inducing atypical symptom expressions.",
        "Visual morphological ambiguity inherent to generalized leaf spot syndromes."
      ],
      causesTa: [
        "பலவீனமான இலைகளில் ஒன்றுக்கும் மேற்பட்ட பூஞ்சை அல்லது பாக்டீரியா தொற்று.",
        "முதன்மை நோய் அறிகுறிகளை மறைக்கும் இரண்டாம் நிலை பூஞ்சை வளர்ச்சி.",
        "ஊட்டச்சத்து குறைபாடுகளும் ஆரம்ப நோய் அறிகுறிகளும் ஒன்றாக வெளிப்படுதல்.",
        "அதிக ஈரப்பதம் மற்றும் வானிலை மாற்றங்களால் ஏற்படும் மாறுபட்ட அறிகுறிகள்.",
        "பொதுவான இலைப்புள்ளி நோய்களில் காணப்படும் இயற்கையான காட்சி ஒற்றுமை."
      ],
      treatmentsEn: [
        "A reliable disease-specific chemical recommendation cannot be made due to ambiguous symptoms.",
        "Do not apply synthetic fungicides or chemical pesticides without laboratory confirmation.",
        "Isolate severely affected plants and physically prune and safely burn infected foliage.",
        "Apply mild protective organic bio-agents (Trichoderma viride or Pseudomonas fluorescens).",
        "Consult your local Krishi Vigyan Kendra (KVK) or Assistant Agricultural Officer for diagnosis."
      ],
      treatmentsTa: [
        "தெளிவற்ற அறிகுறிகள் உள்ளதால் குறிப்பிட்ட ரசாயன மருந்துகளை பரிந்துரைக்க முடியாது.",
        "ஆய்வக உறுதிப்படுத்தல் இல்லாமல் ரசாயன பூஞ்சாணக்கொல்லிகளைப் பயன்படுத்த வேண்டாம்.",
        "பாதிக்கப்பட்ட பயிர்களைத் தனிமைப்படுத்தி, கருகிய இலைகளை வெட்டி பாதுகாப்பாக எரிக்கவும்.",
        "ட்ரைக்கோடெர்மா விரிடி அல்லது சூடோமோனாஸ் போன்ற பாதுகாப்பு உயிர் பூஞ்சாணங்களை இடவும்.",
        "சரியான நோயறிதலுக்கு உள்ளூர் வேளாண் அறிவியல் மையம் (KVK) அல்லது வேளாண் அலுவலரை அணுகவும்."
      ],
      preventionEn: [
        "Disinfect secateurs and tools with 70% alcohol between handling different plants.",
        "Ensure wide row spacing to accelerate canopy drying and reduce moisture stagnation.",
        "Avoid overhead sprinkler irrigation to minimize spore transmission between rows.",
        "Remove and safely compost weed hosts along field bunds.",
        "Keep field records of symptom progression across different crop zones."
      ],
      preventionTa: [
        "செடிகளை கவாத்து செய்யும்போது கருவிகளை 70% ஆல்கஹால் கொண்டு கிருமி நீக்கம் செய்யவும்.",
        "ஈரப்பதம் தேங்காமல் இலைகள் விரைவில் காய செடிகளுக்கு இடையே நல்ல இடைவெளி விடவும்.",
        "நோய்த்தொற்று பரவாமல் இருக்க இலைகளின் மேல் நீர் தெளிக்கும் பாசனத்தைத் தவிர்க்கவும்.",
        "வரப்புகளில் உள்ள களைகளை உடனுக்குடன் அகற்றி வயலை சுத்தமாக வைக்கவும்.",
        "வயலின் வெவ்வேறு பகுதிகளில் அறிகுறிகள் எவ்வாறு பரவுகின்றன என்பதைக் கண்காணிக்கவும்."
      ],
      precautionsEn: [
        "Off-label pesticide spraying can cause severe crop phytotoxicity and chemical burn.",
        "Applying fungicides for fungal blight when bacterial infection is present is ineffective and costly.",
        "Wait for confirmed pathogen identification before investing in chemical treatments.",
        "Never combine multiple untested chemical mixtures during ambiguous outbreaks.",
        "Adhere to biological safety intervals and protect beneficial field predators."
      ],
      precautionsTa: [
        "தவறான பூச்சிக்கொல்லி தெளிப்பு பயிரில் நச்சுத்தன்மையை ஏற்படுத்தி கருகலை உண்டாக்கும்.",
        "பாக்டீரியா நோய்க்கு பூஞ்சாணக்கொல்லி தெளிப்பது பயனற்றது மற்றும் செலவை அதிகரிக்கும்.",
        "நோயை உறுதிப்படுத்தும் முன் அவசரப்பட்டு விலை உயர்ந்த ரசாயனங்களை வாங்க வேண்டாம்.",
        "தெளிவற்ற சூழலில் பல ரசாயன மருந்துகளை ஒன்றாகக் கலந்து தெளிக்கவே வேண்டாம்.",
        "பயிர்களுக்கு நன்மை செய்யும் பூச்சிகளைப் பாதுகாக்கும் முறைகளைக் கடைப்பிடிக்கவும்."
      ]
    };
  }

  // Low-Confidence Disease State (< 50% Threshold)
  if (healthStatus === 'low_confidence_disease') {
    return {
      symptomsEn: [
        "Faint foliar discoloration or early superficial speckling detected on leaf blade.",
        "Pathological visual characteristics are below the provisional 50% confidence threshold.",
        "Lesion boundaries are indistinct and lack definitive sporulation or halo structures.",
        "Visual evidence is insufficient to verify an active pathological disease.",
        "Condition may represent minor abiotic stress rather than an active epidemic."
      ],
      symptomsTa: [
        "இலையில் லேசான நிறமாற்றம் அல்லது ஆரம்ப நிலை புள்ளிகள் தென்படுகின்றன.",
        "நோய்க்கான காட்சி அம்சங்கள் தேவையான 50% அளவீட்டிற்குக் குறைவாகவே உள்ளன.",
        "புள்ளிகளின் விளிம்புகள் தெளிவாக இல்லை மற்றும் தெளிவான நோய் அறிகுறிகள் இல்லை.",
        "செயலில் உள்ள நோயை உறுதிப்படுத்த காட்சி சான்றுகள் போதுமானதாக இல்லை.",
        "இது நோய்த்தொற்றாக இல்லாமல் தற்காலிக சுற்றுச்சூழல் அழுத்தமாகவும் இருக்கலாம்."
      ],
      causesEn: [
        "Transient abiotic stress from temporary water deficit or localized heat scorching.",
        "Minor mechanical abrasion from wind-blown soil particles or field implements.",
        "Early onset of minor micronutrient imbalance (iron, zinc, or magnesium).",
        "Sub-threshold initial contact with air-borne fungal spores that may not establish.",
        "Natural leaf senescence or aging on lower canopy leaves."
      ],
      causesTa: [
        "தற்காலிக நீர் பற்றாக்குறை அல்லது வெப்பத்தால் ஏற்பட்ட லேசான பாதிப்பு.",
        "காற்றினால் மண் துகள்கள் உரசியதால் ஏற்பட்ட சிறிய கீறல்கள்.",
        "இரும்பு, துத்தநாகம் அல்லது மெக்னீசியம் போன்ற நுண்ணூட்டச்சத்து குறைபாட்டின் ஆரம்ப நிலை.",
        "பயிரைத் தாக்க முடியாத ஆரம்ப நிலை பூஞ்சை வித்துக்களின் தொடர்பு.",
        "அடிப்புற இலைகளின் இயற்கையான முதிர்ச்சி அல்லது வயதான நிலை."
      ],
      treatmentsEn: [
        "No chemical fungicide or bactericide treatment is recommended at this unconfirmed stage.",
        "Do not apply synthetic chemical sprays based on low-confidence indications.",
        "Monitor the affected plant over 48 to 72 hours to see if spots expand or stabilize.",
        "If spots coalesce into defined active lesions, re-photograph in sharp daylight.",
        "Maintain normal irrigation and ensure optimal soil moisture balance."
      ],
      treatmentsTa: [
        "உறுதிப்படுத்தப்படாத இந்த நிலையில் எந்தவித ரசாயன மருந்துகளும் தேவையில்லை.",
        "குறைந்த நம்பகத்தன்மை கொண்ட தகவலின் அடிப்படையில் ரசாயன மருந்துகளைத் தெளிக்க வேண்டாம்.",
        "புள்ளிகள் பெரிதாகிறதா அல்லது மாறாமல் இருக்கிறதா என்று 2-3 நாட்கள் தொடர்ந்து கண்காணிக்கவும்.",
        "புள்ளிகள் தீவிரமடைந்தால் நல்ல வெளிச்சத்தில் தெளிவான புதிய புகைப்படம் எடுக்கவும்.",
        "சீரான பாசனத்தைப் பராமரித்து மண்ணில் சரியான ஈரப்பதம் இருக்குமாறு பார்த்துக் கொள்ளவும்."
      ],
      preventionEn: [
        "Ensure balanced soil moisture without subjecting crops to extreme wetting-drying cycles.",
        "Spray micronutrient mixture foliar feed if generalized yellowing persists.",
        "Maintain clean field borders to prevent pest-vector movement.",
        "Avoid excessive nitrogen fertilization that promotes overly soft, weak growth.",
        "Scout field twice weekly during overcast or high-humidity weather."
      ],
      preventionTa: [
        "மண்ணில் அதிக ஈரப்பதமோ அல்லது அதிக வறட்சியோ இல்லாமல் சீராகப் பராமரிக்கவும்.",
        "மஞ்சள் நிறம் தொடர்ந்தால் பரிந்துரைக்கப்பட்ட நுண்ணூட்டச்சத்து கலவையைத் தெளிக்கவும்.",
        "வரப்புகளை சுத்தமாக வைத்து சாறு உறிஞ்சும் பூச்சிகள் பரவுவதைத் தடுக்கவும்.",
        "அதிக தழைச்சத்து (யூரியா) இடுவதைத் தவிர்த்து பயிர் உறுதியாக வளர உதவவும்.",
        "மேகமூட்டமான நாட்களில் வாரத்திற்கு இரண்டு முறை வயலை ஆய்வு செய்யவும்."
      ],
      precautionsEn: [
        "Premature fungicide application on healthy foliage increases unnecessary farmer expenditure.",
        "Repeated sub-lethal chemical applications foster pathogen resistance in the long run.",
        "Do not mistake physical leaf tears or sun-scald for infectious fungal blights.",
        "Wait for diagnostic confirmation before making agrochemical purchases.",
        "Consult agricultural extension advisors if spot density noticeably increases."
      ],
      precautionsTa: [
        "தேவையின்றி முன்கூட்டியே மருந்து தெளிப்பது விவசாயிகளுக்கு வீண் செலவை ஏற்படுத்தும்.",
        "தேவையற்ற மருந்துகள் எதிர்காலத்தில் மருந்துகளுக்கு கட்டுப்படாத பூஞ்சைகளை உருவாக்கும்.",
        "இலை கிழிசல் அல்லது வெயில் தாக்கத்தை பூஞ்சை நோய் என்று தவறாக எண்ண வேண்டாம்.",
        "பூச்சிக்கொல்லி கடைகளில் மருந்து வாங்குவதற்கு முன் நோயை உறுதி செய்யவும்.",
        "புள்ளிகள் வேகமாக அதிகரித்தால் வேளாண் அதிகாரிகளின் ஆலோசனையைப் பெறவும்."
      ]
    };
  }

  // Inconclusive Health State (Missing or contradictory health fields)
  if (healthStatus === 'inconclusive_health') {
    return {
      symptomsEn: [
        "Foliar health status could not be conclusively determined from provider image evaluation.",
        "Visual leaf blade data is insufficient to establish health or confirm disease presence.",
        "Image may have lighting gradients, specular glare, or focus limitations obscuring tissue texture.",
        "Health classification is honestly deferred to prevent incorrect diagnosis.",
        "Re-imaging of foliage with direct perpendicular framing is strongly recommended."
      ],
      symptomsTa: [
        "படத்தின் அடிப்படையில் பயிரின் ஆரோக்கிய நிலையை உறுதியாக தீர்மானிக்க முடியவில்லை.",
        "நோய் உள்ளதா அல்லது ஆரோக்கியமாக உள்ளதா என்பதை அறிய காட்சித் தரவு போதுமானதாக இல்லை.",
        "அதிக வெளிச்சம், நிழல் அல்லது மங்கலான படம் இலை அமைப்பை மறைத்திருக்கலாம்.",
        "தவறான முடிவைத் தவிர்க்க சுகாதார மதிப்பீடு ஒத்திவைக்கப்பட்டுள்ளது.",
        "இலையை நேர்கோணத்தில் வைத்து புதிய தெளிவான படம் எடுப்பது அவசியமாகும்."
      ],
      causesEn: [
        "Camera sensor glare washing out leaf vein details and surface characteristics.",
        "Photograph taken under harsh afternoon sunlight or deep canopy shadow.",
        "Foliage photographed at an excessive distance where leaf margins cannot be resolved.",
        "Partial obstruction of target leaf by companion vegetation or debris.",
        "Provider recognition service returned inconclusive plant health indices."
      ],
      causesTa: [
        "கேமரா வெளிச்சம் இலையின் நரம்புகள் மற்றும் மேற்பரப்பு விவரங்களை மறைத்துள்ளது.",
        "கடுமையான நண்பகல் வெயில் அல்லது அடர்ந்த நிழலில் படம் எடுக்கப்பட்டுள்ளது.",
        "இலை மிக அதிக தூரத்திலிருந்து படம் பிடிக்கப்பட்டதால் விளிம்புகள் தெளிவாக இல்லை.",
        "பிற செடிகள் அல்லது குப்பைகளால் இலையின் ஒரு பகுதி மறைக்கப்பட்டுள்ளது.",
        "தொழில்நுட்ப மதிப்பீட்டில் தெளிவான சுகாதார குறியீடுகள் கிடைக்கவில்லை."
      ],
      treatmentsEn: [
        "No chemical treatment is indicated or recommended for inconclusive health evaluations.",
        "Do not apply fungicides, bactericides, or pesticides without confirmed symptoms.",
        "Take a new close-up photo directly facing the upper leaf blade surface.",
        "Ensure soft, uniform daylight without direct glare or harsh shadows.",
        "Hold camera steady 15 to 25 cm from the leaf for crisp optical focus."
      ],
      treatmentsTa: [
        "முடிவு தெரியாத இந்த நிலைக்கு எந்தவொரு ரசாயன சிகிச்சையும் தேவையில்லை.",
        "உறுதியான அறிகுறிகள் இல்லாமல் பூஞ்சாணக்கொல்லி அல்லது பூச்சிக்கொல்லிகளைப் பயன்படுத்த வேண்டாம்.",
        "இலையின் மேற்பகுதி தெளிவாகத் தெரியும் வகையில் புதிய புகைப்படம் எடுக்கவும்.",
        "நிழல் அல்லது அதிக கண் கூசும் வெளிச்சம் இல்லாமல் மிதமான பகல் வெளிச்சத்தில் படம் எடுக்கவும்.",
        "தெளிவான ஃபோகஸிற்காக கேமராவை இலையிலிருந்து 15-25 செ.மீ தூரத்தில் அசைக்காமல் பிடிக்கவும்."
      ],
      preventionEn: [
        "Clean camera lens with a microfiber cloth before photographing field crops.",
        "Position camera perpendicular (90 degrees) to the leaf surface.",
        "Place a neutral white card or your hand behind the leaf to isolate it.",
        "Select representative mature leaves rather than unusually degraded outliers.",
        "Maintain routine weekly field monitoring."
      ],
      preventionTa: [
        "வயலில் படம் எடுப்பதற்கு முன் கேமரா லென்ஸை சுத்தமான துணியால் துடைக்கவும்.",
        "கேமராவை இலைக்கு நேராக (90 டிகிரி) வைத்து படம் எடுக்கவும்.",
        "இலையைத் தனியாகக் காட்ட அதன் பின்புறம் ஒரு வெள்ளை காகிதத்தை வைக்கவும்.",
        "முழுமையாக காய்ந்து போன இலைகளைத் தவிர்த்து வழக்கமான இலைகளைப் படம் எடுக்கவும்.",
        "வாரம் ஒருமுறை வயலைத் தொடர்ந்து கண்காணித்து வரவும்."
      ],
      precautionsEn: [
        "Never base chemical procurement decisions on inconclusive assessments.",
        "Avoid spraying non-targeted agrochemicals that disrupt natural soil microbiome.",
        "Consult local agricultural extension officers if visual abnormalities persist.",
        "Check neighboring plants to see if symptoms are localized or widespread.",
        "Maintain honest record keeping of all field observations."
      ],
      precautionsTa: [
        "தெளிவற்ற முடிவுகளின் அடிப்படையில் ரசாயனங்களை வாங்க வேண்டாம்.",
        "மண்ணின் நுண்ணுயிர்களை அழிக்கும் தேவையற்ற ரசாயனங்களை தெளிப்பதைத் தவிர்க்கவும்.",
        "சந்தேகம் நீடித்தால் உள்ளூர் வேளாண் அதிகாரிகளை நேரில் அணுகவும்.",
        "வயல் முழுவதும் பல செடிகளைப் பரிசோதித்து அறிகுறிகளை உறுதிப்படுத்தவும்.",
        "கள அவதானிப்புகளை முறையாக குறித்து வைக்கவும்."
      ]
    };
  }

  // Unsupported Disease State (High-confidence provider disease not in local mapped advisory)
  if (!isDiseaseMapped) {
    return {
      symptomsEn: [
        `Foliar lesions and symptoms identified as ${diseaseName} on ${cropName} foliage.`,
        "Pathological visual characteristics match provider reference specimens for this species.",
        "Detailed regional Tamil Nadu agronomic advisory for this specific pathogen is unavailable in our local database.",
        "Chlorosis, foliar lesions, or necrotic spotting consistent with provider classification.",
        "Severity and localized spread should be evaluated by on-site agronomic inspection."
      ],
      symptomsTa: [
        `${cropName} பயிரில் ${diseaseName} நோய்க்கான காட்சி அறிகுறிகள் கண்டறியப்பட்டுள்ளன.`,
        "நோயின் காட்சி அமைப்புகள் மாதிரி தரவுகளுடன் ஒத்துப்போகின்றன.",
        "இந்த குறிப்பிட்ட நோய்க்கான பிராந்திய தமிழ்நாடு வேளாண் வழிகாட்டுதல் தற்போது தரவுத்தளத்தில் இல்லை.",
        "இலையில் பச்சைய இழப்பு அல்லது கருகிய புள்ளிகள் தென்படுகின்றன.",
        "நோயின் தீவிரம் மற்றும் பரவலை அறிய நேரடி கள ஆய்வு மேற்கொள்ளப்பட வேண்டும்."
      ],
      causesEn: [
        `Infection by ${diseaseName} pathogen or related physiological disorder.`,
        "Favorable microclimatic moisture and temperature promoting pathogen establishment.",
        "Air-borne or splash-dispersed inoculum from surrounding host vegetation.",
        "Potential regional emergence or less common localized disease occurrence.",
        "Specific environmental and soil predisposing factors require localized assessment."
      ],
      causesTa: [
        `${diseaseName} நோய்க்கிருமி அல்லது அதனுடன் தொடர்புடைய உடலியல் பாதிப்பு.`,
        "நோய் பெருகுவதற்கு சாதகமான காற்று ஈரப்பதம் மற்றும் தட்பவெப்பநிலை.",
        "காற்று அல்லது மழைநீர்த் துளிகள் மூலம் அருகில் உள்ள செடிகளிலிருந்து பரவியிருக்கலாம்.",
        "குறைவாகக் காணப்படும் பிராந்திய நோய் பாதிப்பாக இருக்கலாம்.",
        "சரியான காரணத்தை அறிய உள்ளூர் மண் மற்றும் சுற்றுச்சூழல் காரணிகள் ஆராயப்பட வேண்டும்."
      ],
      treatmentsEn: [
        `A reliable disease-specific chemical recommendation is currently unavailable for ${diseaseName}.`,
        "Do not apply unverified chemical mixtures, off-label fungicides, or unapproved pesticides.",
        `Physically prune and safely destroy heavily infected ${cropName} foliage to reduce inoculum.`,
        "Apply safe bio-control agents like Pseudomonas fluorescens or Trichoderma viride as a soil/foliar wash.",
        "Consult your local Krishi Vigyan Kendra (KVK) or Tamil Nadu Agricultural University (TNAU) extension officer for registered treatment."
      ],
      treatmentsTa: [
        `${diseaseName} நோய்க்குரிய நம்பகமான குறிப்பிட்ட ரசாயன சிகிச்சை தற்போது கிடைக்கப்பெறவில்லை.`,
        "உறுதிப்படுத்தப்படாத ரசாயனக் கலவைகளையோ அல்லது பரிந்துரைக்கப்படாத மருந்துகளையோ தெளிக்க வேண்டாம்.",
        `பாதிக்கப்பட்ட ${cropName} இலைகளை வெட்டி வயலுக்கு வெளியே கொண்டு சென்று பாதுகாப்பாக எரிக்கவும்.`,
        "சூடோமோனாஸ் அல்லது ட்ரைக்கோடெர்மா போன்ற பாதுகாப்பான உயிர் பூஞ்சாணங்களை இடவும்.",
        "அங்கீகரிக்கப்பட்ட சிகிச்சை முறைக்கு உள்ளூர் KVK அல்லது TNAU வேளாண் விரிவாக்க அலுவலரை அணுகவும்."
      ],
      preventionEn: [
        "Maintain strict field sanitation and remove fallen crop residues.",
        "Disinfect harvesting and pruning tools between rows with sanitizer or 70% alcohol.",
        "Optimize row spacing to ensure adequate sunlight penetration and airflow.",
        "Avoid overhead irrigation to keep leaf surfaces dry during evening hours.",
        "Monitor adjacent plots to verify if the condition is spreading."
      ],
      preventionTa: [
        "வயல் சுகாதாரத்தைப் பேணி உதிர்ந்த காய்ந்த இலைகளை அப்புறப்படுத்தவும்.",
        "செடிகளை நறுக்கும் கருவிகளை ஆல்கஹால் அல்லது கிருமிநாசினி கொண்டு சுத்தப்படுத்தவும்.",
        "சூரிய ஒளி மற்றும் நல்ல காற்றோட்டம் கிடைக்குமாறு செடிகளுக்கு இடையே இடைவெளியை பராமரிக்கவும்.",
        "மாலை நேரங்களில் இலைகளில் நீர் தங்குவதைத் தவிர்க்க மேல் தெளிப்பு பாசனத்தைத் தவிர்க்கவும்.",
        "அருகிலுள்ள பிற வயல்களுக்கும் நோய் பரவுகிறதா என்பதைக் கண்காணிக்கவும்."
      ],
      precautionsEn: [
        "Applying unregistered agrochemicals risks severe crop burn, yield loss, and chemical residues.",
        "Do not rely on commercial pesticide vendors for unverified chemical recipes.",
        "Always seek official recommendation from certified agronomic extension services.",
        "Wear personal protective equipment if handling any biological or chemical agent.",
        "Maintain field records of any new or unfamiliar disease occurrences."
      ],
      precautionsTa: [
        "பரிந்துரைக்கப்படாத ரசாயன மருந்துகள் பயிரைக் காய்ச்சி மகசூல் இழப்பை ஏற்படுத்தக்கூடும்.",
        "உறுதிப்படுத்தப்படாத மருந்துகளை பூச்சிக்கொல்லி விற்பனையாளர்களின் பேச்சை நம்பி வாங்க வேண்டாம்.",
        "எப்போதும் சான்றளிக்கப்பட்ட வேளாண் விரிவாக்க மையங்களின் அதிகாரப்பூர்வ ஆலோசனையைப் பெறவும்.",
        "எந்தவொரு மருந்தையும் கையாளும் போது தற்காப்பு ஆடைகளை அணியவும்.",
        "வயலில் புதிதாக தென்படும் நோய் விபரங்களை முறையாக குறித்து வைக்கவும்."
      ]
    };
  }

  // Verified Mapped Disease State (e.g., Early Blight, Blast, Rust, etc.)
  return {
    symptomsEn: [
      `Visible lesions or discoloration typical of ${diseaseName} on ${cropName} foliage.`,
      "Chlorosis or necrosis affecting photosynthetic leaf surface area.",
      "Impaired foliar vigor with potential impact on flowering or fruit set.",
      "Marginal browning or spot coalescence under humid microclimates.",
      "Stunted local leaf tissue development around infection foci."
    ],
    symptomsTa: [
      `${cropName} பயிரில் ${diseaseName} நோயின் சிறப்பியல்பு புள்ளிகள் அல்லது நிறமாற்றம்.`,
      "பச்சைய இழப்பு அல்லது இலை திசுக்கள் காய்ந்து போதல்.",
      "இலைகளின் வீரியம் குறைந்து பூக்கள் மற்றும் காய்கள் பிடிப்பதை பாதிக்கும் நிலை.",
      "ஈரப்பதமான வானிலையில் புள்ளிகள் பெரிதாகி இலைகள் கருகும் தன்மை.",
      "தொற்று ஏற்பட்ட பகுதியைச் சுற்றி இலை வளர்ச்சி குன்றுதல்."
    ],
    causesEn: [
      `Fungal, bacterial, or physiological stress inducing ${diseaseName}.`,
      "High ambient humidity coupled with prolonged leaf surface wetness.",
      "Excessive nitrogen application predisposing soft leaf tissue to infection.",
      "Inoculum carry-over from previous crop residues or infected soil.",
      "Restricted airflow within dense canopy favoring pathogen spore germination."
    ],
    causesTa: [
      `${diseaseName} நோயை உண்டாக்கும் பூஞ்சை, பாக்டீரியா அல்லது ஊட்டச்சத்து குறைபாடு.`,
      "அதிக காற்று ஈரப்பதம் மற்றும் இலைகளில் தொடர்ந்து நீர் தங்குதல்.",
      "அதிக யூரியா பயன்பாட்டினால் இலைகள் மென்மையாகி நோய்த்தொற்றுக்கு ஆளாதல்.",
      "முந்தைய பயிர்க் கழிவுகள் அல்லது மண்ணில் உள்ள நோய்க்கிருமி வித்துக்கள்.",
      "நெருக்கமான நடவால் காற்றோட்டம் குறைந்து பூஞ்சை வித்துக்கள் பெருகுதல்."
    ],
    treatmentsEn: [
      `Prune and safely destroy heavily infected lower ${cropName} leaves.`,
      "Apply recommended bio-control agents like Pseudomonas fluorescens or Trichoderma viride.",
      "If disease threshold is exceeded, apply registered target fungicide or bactericide according to label instructions.",
      "Delay further top-dress nitrogen applications until active lesions stabilize.",
      "Improve soil drainage around the root zone immediately."
    ],
    treatmentsTa: [
      `கடுமையாக பாதிக்கப்பட்ட ${cropName} கீழ் இலைகளை வெட்டி அப்புறப்படுத்தி எரிக்கவும்.`,
      "சூடோமோனாஸ் அல்லது ட்ரைக்கோடெர்மா விரிடி போன்ற உயிர் பூஞ்சாணக்கொல்லிகளை தெளிக்கவும்.",
      "தாக்கம் அதிகமாக இருந்தால் பரிந்துரைக்கப்பட்ட பூஞ்சாணக்கொல்லியை லேபிள் வழிகாட்டலின்படி தெளிக்கவும்.",
      "நோய் கட்டுப்படும் வரை யூரியா உரம் இடுவதை தற்காலிகமாக தள்ளிவைக்கவும்.",
      "வேர்ப்பகுதியில் நீர் தேங்காமல் உடனே வடிகால் வசதி செய்யவும்."
    ],
    preventionEn: [
      "Follow strict crop rotation with non-host botanical families.",
      "Treat seeds with recommended bio-agents before nursery sowing.",
      "Adopt wide row spacing to promote rapid morning leaf drying.",
      "Use disease-resistant certified seed varieties recommended for Tamil Nadu.",
      "Incorporate well-decomposed organic manure enriched with beneficial microbes."
    ],
    preventionTa: [
      "மாற்றுப் பயிர்களுடன் முறையான பயிர் சுழற்சியைப் பின்பற்றவும்.",
      "விதைக்கும் முன் பரிந்துரைக்கப்பட்ட உயிர் உரங்கள் கொண்டு விதை நேர்த்தி செய்யவும்.",
      "இலைகளில் உள்ள ஈரம் விரைவில் காயும் வகையில் சரியான இடைவெளியில் நடவு செய்யவும்.",
      "தமிழ்நாடு வேளாண்மைப் பல்கலைக்கழகத்தால் பரிந்துரைக்கப்பட்ட எதிர்ப்பு ரகங்களை பயிரிடவும்.",
      "நன்கு மக்கிய இயற்கை எருவுடன் நன்மை செய்யும் நுண்ணுயிரிகளை கலந்து இடவும்."
    ],
    preventionEn: [
      "Follow strict crop rotation with non-host botanical families.",
      "Treat seeds with recommended bio-agents before nursery sowing.",
      "Adopt wide row spacing to promote rapid morning leaf drying.",
      "Use disease-resistant certified seed varieties recommended for Tamil Nadu.",
      "Incorporate well-decomposed organic manure enriched with beneficial microbes."
    ],
    preventionTa: [
      "மாற்றுப் பயிர்களுடன் முறையான பயிர் சுழற்சியைப் பின்பற்றவும்.",
      "விதைக்கும் முன் பரிந்துரைக்கப்பட்ட உயிர் உரங்கள் கொண்டு விதை நேர்த்தி செய்யவும்.",
      "இலைகளில் உள்ள ஈரம் விரைவில் காயும் வகையில் சரியான இடைவெளியில் நடவு செய்யவும்.",
      "தமிழ்நாடு வேளாண்மைப் பல்கலைக்கழகத்தால் பரிந்துரைக்கப்பட்ட எதிர்ப்பு ரகங்களை பயிரிடவும்.",
      "நன்கு மக்கிய இயற்கை எருவுடன் நன்மை செய்யும் நுண்ணுயிரிகளை கலந்து இடவும்."
    ],
    precautionsEn: [
      "Avoid overhead sprinkler irrigation during active disease outbreaks.",
      "Do not walk through or spray wet fields to prevent spreading spores.",
      "Sanitize shears and spray nozzles before moving to unaffected plots.",
      "Wear protective gear during any chemical application and adhere to safety intervals.",
      "Monitor weather forecasts to time corrective applications before heavy rains."
    ],
    precautionsTa: [
      "நோய் தீவிரமாக இருக்கும்போது தெளிப்பு பாசனம் செய்வதைத் தவிர்க்கவும்.",
      "ஈரமான வயலில் நடமாடுவதையோ மருந்து தெளிப்பதையோ தவிர்க்கவும் (நோய் பரவாமல் தடுக்க).",
      "நோயுற்ற பகுதியில் பயன்படுத்திய கருவிகளை நல்ல பகுதிக்கு கொண்டு செல்லும் முன் சுத்தம் செய்யவும்.",
      "மருந்து தெளிக்கும் போது தற்காப்பு கவசங்களை அணியவும் மற்றும் பாதுகாப்பு கால அளவை பின்பற்றவும்.",
      "கனமழைக்கு முன் மருந்து தெளிக்கும் வகையில் வானிலை முன்னறிவிப்பைக் கவனிக்கவும்."
    ]
  };
}

// POST /api/detection/analyze — Secure Genuine Botanical Crop Disease Detector
router.post('/analyze', verifyToken, checkRole(['Farmer', 'Admin']), detectionRateLimiter, uploadSingle, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image uploaded. Please upload a valid crop leaf photo.' });
    }

    // 1. Authenticated User Extraction (Verified by verifyToken middleware)
    const userId = req.user?._id || req.user?.id || null;

    // 2. Validate Plant.id Configuration
    const plantApiUrl = process.env.PLANT_API_URL;
    const plantApiKey = process.env.PLANT_API_KEY;

    if (!plantApiUrl || !plantApiKey || plantApiKey === 'missing_key') {
      return res.status(503).json({
        success: false,
        status: 'missing_config',
        message: 'Plant.id API configuration is missing on the server. Please check PLANT_API_KEY and PLANT_API_URL settings.'
      });
    }

    // Validate configured URL
    let parsedUrl;
    try {
      parsedUrl = new URL(plantApiUrl);
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error('Invalid protocol');
      }
    } catch (urlErr) {
      return res.status(500).json({
        success: false,
        status: 'invalid_config',
        message: 'Configured PLANT_API_URL is not a valid HTTP/HTTPS URL.'
      });
    }

    // 3. Read & Encode Image to Base64
    const imageBuffer = fs.readFileSync(req.file.path);
    const base64Image = `data:${req.file.mimetype || 'image/jpeg'};base64,${imageBuffer.toString('base64')}`;

    // 4. Dispatch Secure Plant.id Identification Request (with AbortController Timeout)
    const customId = Date.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let apiResponse;
    let recoveredResponseData = null;

    try {
      apiResponse = await fetch(plantApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Api-Key': plantApiKey
        },
        body: JSON.stringify({
          images: [base64Image],
          custom_id: customId,
          latitude: 11.6643,
          longitude: 78.1460,
          classification_level: 'species',
          health: 'all'
        }),
        signal: controller.signal
      });
    } catch (netErr) {
      const isTimeoutOrSocketDrop = netErr.name === 'AbortError' ||
        netErr.name === 'TimeoutError' ||
        controller.signal.aborted ||
        netErr.code === 'ECONNRESET' ||
        netErr.cause?.code === 'UND_ERR_SOCKET' ||
        netErr.cause?.code === 'ECONNRESET';

      if (isTimeoutOrSocketDrop) {
        // Attempt free result recovery via GET /api/v3/identification/{custom_id}
        const retrievalUrl = `${parsedUrl.origin}/api/v3/identification/${customId}?details=common_names,url,description`;

        for (let attempt = 1; attempt <= RECOVERY_MAX_ATTEMPTS; attempt++) {
          try {
            await new Promise(resolve => setTimeout(resolve, RECOVERY_DELAY_MS));
            const recoveryController = new AbortController();
            const recoveryTimer = setTimeout(() => recoveryController.abort(), RECOVERY_TIMEOUT_MS);

            let recResponse;
            try {
              recResponse = await fetch(retrievalUrl, {
                method: 'GET',
                headers: {
                  'Content-Type': 'application/json',
                  'Api-Key': plantApiKey
                },
                signal: recoveryController.signal
              });
            } finally {
              clearTimeout(recoveryTimer);
            }

            if (recResponse.status === 404) {
              // Record does not exist on provider (request aborted before registration)
              break;
            }

            if (recResponse.status === 401 || recResponse.status === 403) {
              return res.status(502).json({
                success: false,
                status: 'invalid_credentials',
                message: 'Plant.id authentication error during recovery.'
              });
            }

            if (recResponse.status === 402 || recResponse.status === 429) {
              return res.status(503).json({
                success: false,
                status: 'quota_exhausted',
                message: 'Plant.id identification service quota exhausted or rate limit reached.'
              });
            }

            if (recResponse.ok) {
              const recJson = await recResponse.json();
              if (recJson && recJson.result) {
                recoveredResponseData = recJson;
                break;
              }
            }
          } catch (recErr) {
            // Transient retrieval error, continue to next bounded attempt or timeout fallback
          }
        }

        if (!recoveredResponseData) {
          return res.status(504).json({
            success: false,
            status: 'provider_timeout',
            message: 'Plant.id identification service timed out after 45 seconds. Please try again.'
          });
        }
      } else {
        return res.status(502).json({
          success: false,
          status: 'network_error',
          message: `Failed to connect to Plant.id service: ${netErr.message}`
        });
      }
    } finally {
      clearTimeout(timeoutId);
    }

    // 5. Handle Provider HTTP Error Responses (or use recovered data)
    let responseData = recoveredResponseData;

    if (!responseData) {
      if (!apiResponse.ok) {
        const errorStatus = apiResponse.status;
        let errorBody = {};
        try {
          errorBody = await apiResponse.json();
        } catch (e) {
          errorBody = { message: apiResponse.statusText };
        }

        if (errorStatus === 401 || errorStatus === 403) {
          return res.status(502).json({
            success: false,
            status: 'invalid_credentials',
            message: 'Plant.id authentication error: API key rejected.'
          });
        }
        if (errorStatus === 402 || errorStatus === 429) {
          return res.status(503).json({
            success: false,
            status: 'quota_exhausted',
            message: 'Plant.id identification service quota exhausted or rate limit reached. Please check service credits.'
          });
        }
        return res.status(502).json({
          success: false,
          status: 'provider_error',
          message: errorBody.message || `Plant.id provider returned HTTP ${errorStatus}`
        });
      }

      // 6. Parse and Validate Response Schema
      try {
        responseData = await apiResponse.json();
      } catch (parseErr) {
        return res.status(502).json({
          success: false,
          status: 'invalid_response',
          message: 'Invalid JSON returned by Plant.id provider.'
        });
      }
    }

    const result = responseData.result;
    if (!result) {
      return res.status(502).json({
        success: false,
        status: 'invalid_response',
        message: 'Malformed response schema: Missing result object from Plant.id.'
      });
    }

    // 7. Plant Verification Check (is_plant)
    const isPlant = result.is_plant?.binary !== false && (result.is_plant?.probability === undefined || result.is_plant.probability >= 0.50);
    if (!isPlant) {
      return res.status(200).json({
        success: true,
        status: 'non_plant',
        isPlant: false,
        detectionEngine: 'Kindwise Plant.id v3',
        cropNameEn: 'Non-Plant Subject Detected',
        cropNameTa: 'தாவரமல்லாத பொருள் கண்டறியப்பட்டது',
        diseaseNameEn: 'Not Applicable',
        diseaseNameTa: 'பொருந்தாது',
        confidence: `${Math.round((1 - (result.is_plant?.probability || 0)) * 100)}% non-plant confidence`,
        symptomsEn: [
          "No agricultural crop foliage, leaf blade, or plant tissue recognized in the image.",
          "Visual patterns do not correspond to botanical structures.",
          "Ensure the camera is focused on living crop foliage rather than non-crop objects.",
          "Background elements or non-crop objects appear to dominate the frame.",
          "Plant identification cannot proceed without clear plant matter."
        ],
        symptomsTa: [
          "படத்தில் வேளாண் பயிர் இலைகள் அல்லது தாவர திசுக்கள் எதுவும் கண்டறியப்படவில்லை.",
          "காட்சி வடிவங்கள் தாவர அமைப்புகளுடன் பொருந்தவில்லை.",
          "கேமரா வாழும் பயிர் இலைகளின் மீது குவிக்கப்பட்டுள்ளதா என்பதை உறுதிப்படுத்தவும்.",
          "பின்னணி அல்லது பிற பொருள்கள் படத்தில் ஆதிக்கம் செலுத்துகின்றன.",
          "தெளிவான தாவர இலை இல்லாமல் பயிர் அடையாளம் காண முடியாது."
        ],
        causesEn: [
          "Photo contains non-agricultural objects, equipment, soil, or background scenery.",
          "Camera lens was too far from the target plant.",
          "Subject matter does not contain leaf surface details.",
          "Image might be corrupted or poorly framed.",
          "Non-botanical subject submitted for analysis."
        ],
        causesTa: [
          "படத்தில் விவசாயக் கருவிகள், மண் அல்லது பின்னணிக் காட்சி மட்டுமே உள்ளது.",
          "கேமரா லென்ஸ் தாவரத்திலிருந்து அதிக தூரத்தில் இருந்தது.",
          "படத்தில் இலை மேற்பரப்பு விவரங்கள் இல்லை.",
          "படம் மங்கலாகவோ அல்லது தவறான கோணத்திலோ இருக்கலாம்.",
          "தாவரமல்லாத படம் பகுப்பாய்விற்கு அனுப்பப்பட்டுள்ளது."
        ],
        treatmentsEn: [
          "Capture a fresh photo focused directly on a single crop leaf.",
          "Hold your camera steady approximately 15-30 cm from the affected foliage.",
          "Ensure good, even natural daylight without harsh shadows or flash reflections.",
          "Place a single leaf in center focus against a plain, neutral background.",
          "Re-upload the clear leaf photograph for accurate diagnosis."
        ],
        treatmentsTa: [
          "ஒரு பயிர் இலையை மட்டும் மையப்படுத்தி புதிய புகைப்படம் எடுக்கவும்.",
          "பாதிக்கப்பட்ட இலையிலிருந்து சுமார் 15-30 செ.மீ தூரத்தில் கேமராவை அசைக்காமல் பிடிக்கவும்.",
          "நிழல்கள் அல்லது அதிக வெளிச்சம் இல்லாமல் நல்ல பகல் வெளிச்சத்தில் படம் எடுக்கவும்.",
          "இலையை மையத்தில் வைத்து தெளிவான பின்னணியுடன் படம் எடுக்கவும்.",
          "துல்லியமான நோயறிதலுக்கு தெளிவான இலை புகைப்படத்தை மீண்டும் பதிவேற்றவும்."
        ],
        preventionEn: [
          "Always frame the affected leaf so it covers at least 60% of the photograph.",
          "Avoid uploading wide-angle field shots where individual leaves cannot be resolved.",
          "Clean the camera lens before taking field photographs.",
          "Photograph leaves showing early symptoms for earliest detection.",
          "Ensure the leaf is in sharp focus before snapping."
        ],
        preventionTa: [
          "புகைப்படத்தின் 60% பகுதியை இலை நிரப்புமாறு படம் எடுக்கவும்.",
          "தனித்தனி இலைகள் தெரியாத தூரத்து வயல் புகைப்படங்களை பதிவேற்ற வேண்டாம்.",
          "படம் எடுப்பதற்கு முன் கேமரா லென்ஸை துடைத்து சுத்தம் செய்யவும்.",
          "ஆரம்ப அறிகுறிகள் தென்படும் இலைகளை உடனடியாக படம் எடுக்கவும்.",
          "படம் எடுப்பதற்கு முன் இலை தெளிவாகத் தெரிவதை உறுதிப்படுத்தவும்."
        ],
        precautionsEn: [
          "Do not upload screenshots or low-resolution compressed images.",
          "Avoid photographing dried, dead leaves that have lost all green pigment.",
          "Do not hold non-plant objects in front of the lens.",
          "Check photo sharpness on your screen before uploading.",
          "Ensure leaf edges and veins are visibly defined."
        ],
        precautionsTa: [
          "திரைப்படங்கள் (Screenshots) அல்லது தரம் குறைந்த படங்களை பதிவேற்ற வேண்டாம்.",
          "முழுமையாக காய்ந்து போன இலைகளை படம் எடுப்பதை தவிர்க்கவும்.",
          "லென்ஸுக்கு முன்னால் பிற பொருட்களை வைப்பதைத் தவிர்க்கவும்.",
          "பதிவேற்றுவதற்கு முன் படத்தின் தெளிவை சரிபார்க்கவும்.",
          "இலையின் விளிம்புகள் மற்றும் நரம்புகள் தெளிவாகத் தெரிவதை உறுதி செய்யவும்."
        ]
      });
    }

    // 8. Crop Classification and Confidence Evaluation
    const suggestions = Array.isArray(result.classification?.suggestions)
      ? result.classification.suggestions
      : [];

    // Safely handle missing or empty classification suggestions
    if (suggestions.length === 0) {
      return res.status(200).json({
        success: true,
        status: 'uncertain_crop',
        isUncertain: true,
        detectionEngine: 'Kindwise Plant.id v3',
        scientificName: null,
        providerProbability: 0,
        isBotanicallyMapped: false,
        cropNameEn: 'Crop Identification Uncertain',
        cropNameTa: 'பயிர் அடையாளம் நிச்சயமற்றது',
        diseaseNameEn: 'Health Assessment Deferred',
        diseaseNameTa: 'சுகாதார மதிப்பீடு ஒத்திவைக்கப்பட்டது',
        confidence: '0% (No Classification Suggestions)',
        possibleMatches: [],
        symptomsEn: [
          "No botanical classification candidates returned for the provided leaf image.",
          "Visual features could not be matched to known plant taxa.",
          "The specimen may be heavily degraded or unclassifiable from the current angle.",
          "Ensure the subject is well-framed and brightly illuminated.",
          "Disease assessment is deferred until a host plant candidate is established."
        ],
        symptomsTa: [
          "வழங்கப்பட்ட இலை படத்திற்கு தாவரவியல் வகைப்பாடு சாத்தியங்கள் எதுவும் கிடைக்கவில்லை.",
          "காட்சி அம்சங்களை அறியப்பட்ட தாவர வகைகளுடன் பொருத்த முடியவில்லை.",
          "மாதிரி மிகவும் சிதைந்திருக்கலாம் அல்லது தெளிவற்ற கோணத்தில் இருக்கலாம்.",
          "படம் நல்ல வெளிச்சத்தில் தெளிவாக எடுக்கப்பட்டுள்ளதா என்பதை உறுதிப்படுத்தவும்.",
          "தாவரம் அடையாளம் காணப்படும் வரை நோய் மதிப்பீடு ஒத்திவைக்கப்படுகிறது."
        ],
        causesEn: [
          "Subject matter lacks clear morphological leaf characteristics.",
          "Photo may be out of focus, motion-blurred, or severely underexposed.",
          "Leaf surface was obscured by shadows or dirt.",
          "Camera angle did not capture characteristic leaf shape or vein structure.",
          "Image does not match standard agricultural foliage profiles."
        ],
        causesTa: [
          "படத்தில் தெளிவான இலை அமைப்புகள் மற்றும் வடிவங்கள் இல்லை.",
          "படம் மங்கலாக, அசைவாக அல்லது குறைந்த வெளிச்சத்தில் இருக்கலாம்.",
          "இலை மேற்பரப்பு நிழல் அல்லது தூசியால் மறைக்கப்பட்டுள்ளது.",
          "கேமரா கோணம் இலையின் நரம்பு அமைப்பை தெளிவாகப் பிடிக்கவில்லை.",
          "படம் நிலையான விவசாய இலை வடிவங்களுடன் பொருந்தவில்லை."
        ],
        treatmentsEn: [
          "Take a new close-up photo directly facing the upper leaf blade surface.",
          "Ensure the leaf is steady and well-illuminated under soft natural daylight.",
          "Include the petiole (leaf stalk) and margin clearly in the frame.",
          "Place your hand or a sheet of plain paper behind the leaf to isolate it from weeds.",
          "Re-analyze the sharper photograph to achieve confident identification."
        ],
        treatmentsTa: [
          "இலையின் மேற்பகுதி தெளிவாகத் தெரியும்படி நேர் கோணத்தில் புதிய படம் எடுக்கவும்.",
          "இயற்கையான பகல் வெளிச்சத்தில் இலை அசையாமல் இருப்பதை உறுதி செய்யவும்.",
          "இலைக்காம்பு மற்றும் இலை விளிம்புகள் படத்தில் தெளிவாக இருக்குமாறு பார்க்கவும்.",
          "களைகளிலிருந்து இலையைத் தனியாகக் காட்ட இலையின் பின்புறம் கை அல்லது வெள்ளை காகிதத்தை வைக்கவும்.",
          "துல்லியமான முடிவைப் பெற தெளிவான படத்தை மீண்டும் பகுப்பாய்வு செய்யவும்."
        ],
        preventionEn: [
          "Position camera perpendicular (90 degrees) to the leaf surface.",
          "Capture typical mature leaves rather than unusually deformed or damaged outliers.",
          "Wipe clean any dust or soil droplets that obscure the leaf lamina.",
          "Avoid digital zoom; move the camera closer physically to maintain resolution.",
          "Ensure optical focus is locked before shooting."
        ],
        preventionTa: [
          "கேமராவை இலைக்கு நேராக (90 டிகிரி) வைத்து படம் எடுக்கவும்.",
          "அதிகமாக பாதிக்கப்பட்ட இலைக்கு பதிலாக ஆரம்ப நிலை இலைகளைப் படம் எடுக்கவும்.",
          "இலையில் படிந்துள்ள தூசி அல்லது சேற்றை துடைத்துவிட்டு படம் எடுக்கவும்.",
          "டிஜிட்டல் ஜூம் செய்வதைத் தவிர்த்து, கேமராவை அருகில் கொண்டு செல்லவும்.",
          "படம் எடுக்கும் முன் ஃபோகஸ் சரியாக உள்ளதா என்பதை உறுதிப்படுத்தவும்."
        ],
        precautionsEn: [
          "Do not apply chemicals based on an uncertain diagnosis.",
          "Wait for confirmed crop and disease verification before purchasing fungicides.",
          "Consult local agricultural extension officers if uncertainty persists.",
          "Check multiple plants across the plot to verify widespread vs isolated symptoms.",
          "Never rely on guessing when choosing crop treatments."
        ],
        precautionsTa: [
          "நிச்சயமற்ற நோயறிதலின் அடிப்படையில் ரசாயன மருந்துகளைப் பயன்படுத்த வேண்டாம்.",
          "பூஞ்சைக்கொல்லிகளை வாங்குவதற்கு முன் பயிர் மற்றும் நோயை உறுதிப்படுத்தவும்.",
          "சந்தேகம் நீடித்தால் உள்ளூர் வேளாண் அலுவலர்களை அணுகவும்.",
          "வயல் முழுவதும் பல செடிகளைப் பரிசோதித்து அறிகுறிகளை உறுதி செய்யவும்.",
          "பயிர் சிகிச்சைகளைத் தேர்ந்தெடுக்கும்போது ஒருபோதும் யூகங்களை நம்ப வேண்டாம்."
        ]
      });
    }

    // Safely inspect top suggestion
    const topSuggestion = suggestions[0];
    const topConfidence = (topSuggestion && typeof topSuggestion.probability === 'number' && !isNaN(topSuggestion.probability))
      ? topSuggestion.probability
      : 0;

    // Check against Provisional Confidence Threshold (0.60)
    if (!topSuggestion || !topSuggestion.name || topConfidence < PROVISIONAL_CONFIDENCE_THRESHOLD) {
      return res.status(200).json({
        success: true,
        status: 'uncertain_crop',
        isUncertain: true,
        detectionEngine: 'Kindwise Plant.id v3',
        scientificName: topSuggestion?.name || null,
        providerProbability: topConfidence,
        isBotanicallyMapped: false,
        cropNameEn: 'Crop Identification Uncertain',
        cropNameTa: 'பயிர் அடையாளம் நிச்சயமற்றது',
        diseaseNameEn: 'Health Assessment Deferred',
        diseaseNameTa: 'சுகாதார மதிப்பீடு ஒத்திவைக்கப்பட்டது',
        confidence: `${Math.round(topConfidence * 100)}% (Below ${Math.round(PROVISIONAL_CONFIDENCE_THRESHOLD * 100)}% Threshold)`,
        possibleMatches: suggestions.slice(0, 3).map(s => ({
          name: s.name,
          commonName: s.details?.common_names?.[0] || s.name,
          probability: `${Math.round((s.probability || 0) * 100)}%`
        })),
        symptomsEn: [
          "Leaf characteristics could not be matched with sufficient botanical confidence.",
          "Leaf margin, venation pattern, or phyllotaxy is partially obscured or ambiguous.",
          `Top candidate probability is below the required ${Math.round(PROVISIONAL_CONFIDENCE_THRESHOLD * 100)}% confidence threshold.`,
          "Visual features overlap with multiple plant species.",
          "Disease assessment is deferred until the host crop species is confirmed."
        ],
        symptomsTa: [
          "இலை அமைப்புகளை போதுமான தாவரவியல் நம்பிக்கையுடன் பொருத்த முடியவில்லை.",
          "இலையின் விளிம்பு, நரம்பு அமைப்பு அல்லது தண்டு அமைப்பு தெளிவாக இல்லை.",
          `முதன்மையான சாத்தியக்கூறு தேவையான ${Math.round(PROVISIONAL_CONFIDENCE_THRESHOLD * 100)}% அளவீட்டிற்குக் குறைவாக உள்ளது.`,
          "காட்சி அம்சங்கள் பல தாவர வகைகளுடன் ஒத்துப்போகின்றன.",
          "பயிர் வகை உறுதி செய்யப்படும் வரை நோய் மதிப்பீடு ஒத்திவைக்கப்படுகிறது."
        ],
        causesEn: [
          "Image may be slightly out of focus, motion-blurred, or underexposed.",
          "Leaf is photographed from an oblique angle obscuring key morphological diagnostic features.",
          "Unusual leaf variation, juvenile growth, or mixed foliage in the background.",
          "Harsh shadows or excessive direct sunlight glare washing out leaf textures.",
          "Crop species might be a regional wild relative or less common variety."
        ],
        causesTa: [
          "படம் சற்று மங்கலாக, அசைவாக அல்லது குறைந்த வெளிச்சத்தில் இருக்கலாம்.",
          "இலை சாய்ந்த கோணத்தில் படம் பிடிக்கப்பட்டதால் முக்கிய தாவர அம்சங்கள் மறைக்கப்பட்டுள்ளன.",
          "இளம் இலை வளர்ச்சி அல்லது பின்னணியில் உள்ள பிற செடிகளின் குறுக்கீடு.",
          "கடுமையான நிழல்கள் அல்லது அதிக சூரிய ஒளி இலையின் அமைப்பை மறைக்கிறது.",
          "பயிர் வகை குறைவாக பயிரிடப்படும் ரகமாக இருக்கலாம்."
        ],
        treatmentsEn: [
          "Take a new close-up photo directly facing the upper leaf blade surface.",
          "Ensure the leaf is steady and well-illuminated under soft natural daylight.",
          "Include the petiole (leaf stalk) and margin clearly in the frame.",
          "Place your hand or a sheet of plain paper behind the leaf to isolate it from weeds.",
          "Re-analyze the sharper photograph to achieve confident identification."
        ],
        treatmentsTa: [
          "இலையின் மேற்பகுதி தெளிவாகத் தெரியும்படி நேர் கோணத்தில் புதிய படம் எடுக்கவும்.",
          "இயற்கையான பகல் வெளிச்சத்தில் இலை அசையாமல் இருப்பதை உறுதி செய்யவும்.",
          "இலைக்காம்பு மற்றும் இலை விளிம்புகள் படத்தில் தெளிவாக இருக்குமாறு பார்க்கவும்.",
          "களைகளிலிருந்து இலையைத் தனியாகக் காட்ட இலையின் பின்புறம் கை அல்லது வெள்ளை காகிதத்தை வைக்கவும்.",
          "துல்லியமான முடிவைப் பெற தெளிவான படத்தை மீண்டும் பகுப்பாய்வு செய்யவும்."
        ],
        preventionEn: [
          "Position camera perpendicular (90 degrees) to the leaf surface.",
          "Capture typical mature leaves rather than unusually deformed or damaged outliers.",
          "Wipe clean any dust or soil droplets that obscure the leaf lamina.",
          "Avoid digital zoom; move the camera closer physically to maintain resolution.",
          "Ensure optical focus is locked before shooting."
        ],
        preventionTa: [
          "கேமராவை இலைக்கு நேராக (90 டிகிரி) வைத்து படம் எடுக்கவும்.",
          "அதிகமாக பாதிக்கப்பட்ட இலைக்கு பதிலாக ஆரம்ப நிலை இலைகளைப் படம் எடுக்கவும்.",
          "இலையில் படிந்துள்ள தூசி அல்லது சேற்றை துடைத்துவிட்டு படம் எடுக்கவும்.",
          "டிஜிட்டல் ஜூம் செய்வதைத் தவிர்த்து, கேமராவை அருகில் கொண்டு செல்லவும்.",
          "படம் எடுக்கும் முன் ஃபோகஸ் சரியாக உள்ளதா என்பதை உறுதிப்படுத்தவும்."
        ],
        precautionsEn: [
          "Do not apply chemicals based on an uncertain diagnosis.",
          "Wait for confirmed crop and disease verification before purchasing fungicides.",
          "Consult local agricultural extension officers if uncertainty persists.",
          "Check multiple plants across the plot to verify widespread vs isolated symptoms.",
          "Never rely on guessing when choosing crop treatments."
        ],
        precautionsTa: [
          "நிச்சயமற்ற நோயறிதலின் அடிப்படையில் ரசாயன மருந்துகளைப் பயன்படுத்த வேண்டாம்.",
          "பூஞ்சைக்கொல்லிகளை வாங்குவதற்கு முன் பயிர் மற்றும் நோயை உறுதிப்படுத்தவும்.",
          "சந்தேகம் நீடித்தால் உள்ளூர் வேளாண் அலுவலர்களை அணுகவும்.",
          "வயல் முழுவதும் பல செடிகளைப் பரிசோதித்து அறிகுறிகளை உறுதி செய்யவும்.",
          "பயிர் சிகிச்சைகளைத் தேர்ந்தெடுக்கும்போது ஒருபோதும் யூகங்களை நம்ப வேண்டாம்."
        ]
      });
    }

    // Ambiguity Check: When top suggestion and second suggestion have nearly identical probabilities
    // (< 0.05 margin) and represent different plant genera
    const secondSuggestion = suggestions[1];
    const secondConfidence = (secondSuggestion && typeof secondSuggestion.probability === 'number' && !isNaN(secondSuggestion.probability))
      ? secondSuggestion.probability
      : 0;

    const topGenus = (topSuggestion.name || '').trim().toLowerCase().split(/\s+/)[0];
    const secondGenus = (secondSuggestion?.name || '').trim().toLowerCase().split(/\s+/)[0];

    const isAmbiguous = secondSuggestion &&
      (topConfidence - secondConfidence < 0.05) &&
      (topGenus && secondGenus && topGenus !== secondGenus);

    if (isAmbiguous) {
      return res.status(200).json({
        success: true,
        status: 'uncertain_crop',
        isUncertain: true,
        isAmbiguous: true,
        detectionEngine: 'Kindwise Plant.id v3',
        scientificName: topSuggestion.name,
        providerProbability: topConfidence,
        isBotanicallyMapped: false,
        cropNameEn: 'Crop Identification Uncertain (Ambiguous Candidates)',
        cropNameTa: 'பயிர் அடையாளம் நிச்சயமற்றது (இரு வேறு பயிர் சாத்தியங்கள்)',
        diseaseNameEn: 'Health Assessment Deferred',
        diseaseNameTa: 'சுகாதார மதிப்பீடு ஒத்திவைக்கப்பட்டது',
        confidence: `${Math.round(topConfidence * 100)}% vs ${Math.round(secondConfidence * 100)}% (Ambiguous Margin)`,
        possibleMatches: suggestions.slice(0, 3).map(s => ({
          name: s.name,
          commonName: s.details?.common_names?.[0] || s.name,
          probability: `${Math.round((s.probability || 0) * 100)}%`
        })),
        symptomsEn: [
          `Visual characteristics resemble both ${topSuggestion.name} (${Math.round(topConfidence * 100)}%) and ${secondSuggestion.name} (${Math.round(secondConfidence * 100)}%).`,
          "Competing candidate probabilities are within a narrow 5% statistical margin.",
          "Leaf morphology exhibits features shared between multiple distinct botanical genera.",
          "Host crop classification is marked ambiguous to avoid misdiagnosis.",
          "Disease diagnosis is deferred until the true crop species is confirmed."
        ],
        symptomsTa: [
          `காட்சி அம்சங்கள் ${topSuggestion.name} (${Math.round(topConfidence * 100)}%) மற்றும் ${secondSuggestion.name} (${Math.round(secondConfidence * 100)}%) ஆகிய இரண்டையும் ஒத்திருக்கின்றன.`,
          "இரு வேறு பயிர் சாத்தியங்களின் நிகழ்தகவு 5% இடைவெளிக்குள் நெருக்கமாக உள்ளது.",
          "இலை அமைப்பு பல தாவர வகைகளுடன் பொதுவான பண்புகளைக் கொண்டுள்ளது.",
          "தவறான சிகிச்சையைத் தவிர்க்க பயிர் அடையாளம் நிச்சயமற்றதாக குறிக்கப்பட்டுள்ளது.",
          "பயிர் வகை உறுதி செய்யப்படும் வரை நோய் மதிப்பீடு ஒத்திவைக்கப்படுகிறது."
        ],
        causesEn: [
          "Foliage photographed without defining reproductive structures (flowers, pods, fruits).",
          "Juvenile foliage often lacks adult venation distinctiveness.",
          "Background contains mixed foliage or weeds causing visual feature blending.",
          "Partial lighting conditions emphasizing ambiguous surface contours.",
          "Species share very close morphological evolutionary traits."
        ],
        causesTa: [
          "பூக்கள், காய்கள் போன்ற தனித்துவமான தாவர பாகங்கள் இல்லாமல் இலை மட்டும் படம் பிடிக்கப்பட்டுள்ளது.",
          "இளம் இலைகள் முதிர்ந்த இலைகளின் தனித்துவமான நரம்பு அமைப்பைக் கொண்டிருக்காமல் இருக்கலாம்.",
          "பின்னணியில் பிற செடிகள் அல்லது களைகள் இருப்பது காட்சி அம்சங்களை குழப்பலாம்.",
          "ஒளியமைப்பு இலையின் வெளிப்புற அமைப்பில் மாறுபாட்டை ஏற்படுத்தியுள்ளது.",
          "இரு தாவர வகைகளும் மிக நெருக்கமான காட்சி அமைப்பைக் கொண்டுள்ளன."
        ],
        treatmentsEn: [
          "Capture an additional photo including a branch node, leaf petiole, or flower if available.",
          "Photograph mature, fully expanded canopy leaves.",
          "Ensure no weeds or surrounding foliage enter the camera frame.",
          "Use a neutral, contrasting background behind the leaf blade.",
          "Re-submit the clearer specimen image for definitive identification."
        ],
        treatmentsTa: [
          "கிளை, தண்டு அல்லது பூக்கள் உள்ளவாறு கூடுதல் புகைப்படம் எடுக்கவும்.",
          "முதிர்ந்த, முழுமையாக விரிந்த இலைகளைப் படம் எடுக்கவும்.",
          "களைகள் அல்லது பிற தாவரங்கள் கேமராவில் வராதவாறு உறுதி செய்யவும்.",
          "இலையின் பின்புறம் வெற்று காகிதம் அல்லது கையை வைத்து படம் எடுக்கவும்.",
          "தெளிவான பயிர் அடையாளத்திற்கு புதிய புகைப்படத்தை மீண்டும் பதிவேற்றவும்."
        ],
        preventionEn: [
          "Always frame the target crop leaf clearly separated from companion plants.",
          "Avoid shooting overlapping foliage clumps.",
          "Inspect plant in full natural daylight for clear edge contrast.",
          "Consult local agriculture extension service for regional variety verification.",
          "Never guess treatments on ambiguously identified crops."
        ],
        preventionTa: [
          "பிற தாவரங்களிலிருந்து தனித்து தெரியுமாறு பயிர் இலையை படம் எடுக்கவும்.",
          "ஒன்றோடொன்று பின்னிய இலைகளை படம் எடுப்பதைத் தவிர்க்கவும்.",
          "இயற்கை வெளிச்சத்தில் இலையின் விளிம்புகள் தெளிவாகத் தெரியுமாறு பார்க்கவும்.",
          "சந்தேகம் நீடித்தால் உள்ளூர் வேளாண் விரிவாக்க மையத்தை அணுகவும்.",
          "நிச்சயமற்ற பயிர் அடையாளத்தில் சிகிச்சைகளை ஒருபோதும் யூகிக்க வேண்டாம்."
        ],
        precautionsEn: [
          "Do not purchase or apply chemicals until host crop is verified.",
          "Different crops react adversely to off-label fungicide applications.",
          "Verify actual plant leaf margins with standard agricultural guides.",
          "Hold physical specimen inspection when field ambiguity occurs.",
          "Ensure farm records accurately reflect confirmed crop variety."
        ],
        precautionsTa: [
          "பயிர் உறுதி செய்யப்படும் வரை ரசாயன பூச்சிக்கொல்லிகளை வாங்கவோ பயன்படுத்தவோ வேண்டாம்.",
          "தவறான பயிர்களில் மருந்துகள் பயன்படுத்தப்படும்போது பயிர் கருகல் ஏற்படலாம்.",
          "நிலையான வேளாண் வழிகாட்டிகளுடன் இலையின் விளிம்புகளை ஒப்பிட்டுப் பார்க்கவும்.",
          "வயலில் சந்தேகம் ஏற்படும் போது நேரடி கள ஆய்வு மேற்கொள்ளவும்.",
          "விவசாய குறிப்பேடுகளில் சரியான பயிர் வகையை உறுதிப்படுத்தி பதிவு செய்யவும்."
        ]
      });
    }

    // 9. Resolve Confirmed Crop Name
    const cropNames = resolveCropNames(topSuggestion);
    const cropNameEn = cropNames.en;
    const cropNameTa = cropNames.ta;
    const scientificName = topSuggestion.name || null;
    const providerProbability = topConfidence;
    const isBotanicallyMapped = cropNames.isBotanicallyMapped;

    // 10. Independent Plant-Health Assessment (Host crop is strictly immutable)
    const isHealthyBinary = result.is_healthy?.binary;
    const isHealthyProb = (typeof result.is_healthy?.probability === 'number' && !isNaN(result.is_healthy.probability))
      ? result.is_healthy.probability
      : null;

    const diseaseSuggestions = Array.isArray(result.disease?.suggestions) ? result.disease.suggestions : [];
    const topDisease = diseaseSuggestions[0];
    const topDiseaseProb = (topDisease && typeof topDisease.probability === 'number' && !isNaN(topDisease.probability))
      ? topDisease.probability
      : 0;

    const secondDisease = diseaseSuggestions[1];
    const secondDiseaseProb = (secondDisease && typeof secondDisease.probability === 'number' && !isNaN(secondDisease.probability))
      ? secondDisease.probability
      : 0;

    let healthStatus = 'inconclusive_health';
    let isHealthy = false;

    // Rule 1: Clear Health Evidence
    // Provider indicates is_healthy is true, probability meets provisional healthy threshold,
    // and no disease suggestion exceeds the provisional disease threshold.
    if (isHealthyBinary === true && (isHealthyProb === null || isHealthyProb >= PROVISIONAL_HEALTHY_THRESHOLD) && topDiseaseProb < PROVISIONAL_DISEASE_THRESHOLD) {
      healthStatus = 'healthy';
      isHealthy = true;
    }
    // Rule 2: Confident Disease Detected (with Ambiguity Check)
    else if (topDisease && topDiseaseProb >= PROVISIONAL_DISEASE_THRESHOLD) {
      // Ambiguous disease: Competing disease suggestion with < 0.05 difference and distinct condition
      const isAmbiguousDisease = secondDisease &&
        (topDiseaseProb - secondDiseaseProb < 0.05) &&
        (topDisease.name !== secondDisease.name);

      if (isAmbiguousDisease) {
        healthStatus = 'ambiguous_disease';
        isHealthy = false;
      } else {
        healthStatus = 'disease_detected';
        isHealthy = false;
      }
    }
    // Rule 3: Low-Confidence Disease Suggestion (< Provisional Disease Threshold)
    else if (topDisease && topDiseaseProb > 0 && topDiseaseProb < PROVISIONAL_DISEASE_THRESHOLD) {
      healthStatus = 'low_confidence_disease';
      isHealthy = false;
    }
    // Rule 4: Inconclusive Health Evidence (Missing, null, or false is_healthy with no disease candidates)
    // Note: A plant is never assumed healthy merely because disease suggestions are absent.
    else {
      healthStatus = 'inconclusive_health';
      isHealthy = false;
    }

    // Resolve disease display name and dictionary status
    const diseaseNames = resolveDiseaseNames(topDisease, isHealthy, healthStatus);
    const diseaseNameEn = diseaseNames.en;
    const diseaseNameTa = diseaseNames.ta;
    const isDiseaseMapped = diseaseNames.isDiseaseMapped;

    // Independent Crop Confidence vs Disease Confidence
    const cropConfidenceNumeric = Math.round(topConfidence * 100);
    const diseaseConfidenceNumeric = (healthStatus === 'healthy' && isHealthyProb !== null)
      ? Math.round(isHealthyProb * 100)
      : Math.round(topDiseaseProb * 100);

    let confidenceDisplay = '';
    if (healthStatus === 'healthy') {
      confidenceDisplay = `${cropConfidenceNumeric}% (Crop: ${cropConfidenceNumeric}%, Health: ${diseaseConfidenceNumeric}% [Healthy])`;
    } else if (healthStatus === 'disease_detected') {
      confidenceDisplay = `${cropConfidenceNumeric}% (Crop: ${cropConfidenceNumeric}%, Disease: ${diseaseConfidenceNumeric}%)`;
    } else if (healthStatus === 'ambiguous_disease') {
      confidenceDisplay = `${cropConfidenceNumeric}% (Crop: ${cropConfidenceNumeric}%, Disease Ambiguous: ${Math.round(topDiseaseProb * 100)}% vs ${Math.round(secondDiseaseProb * 100)}%)`;
    } else if (healthStatus === 'low_confidence_disease') {
      confidenceDisplay = `${cropConfidenceNumeric}% (Crop: ${cropConfidenceNumeric}%, Disease Unconfirmed: ${diseaseConfidenceNumeric}%)`;
    } else {
      confidenceDisplay = `${cropConfidenceNumeric}% (Crop: ${cropConfidenceNumeric}%, Health: Inconclusive)`;
    }

    // 11. Build Rich 5-Pillar Agronomic Advice (Tailored to Health Status & Mapping)
    const advice = buildAgronomicAdvice(cropNameEn, diseaseNameEn, isHealthy, healthStatus, isDiseaseMapped);

    // 12. Save to Database (Tied Strictly to Authenticated User)
    if (userId) {
      try {
        await Detection.create({
          userId,
          imagePath: req.file.path,
          cropName: cropNameEn,
          diseaseName: diseaseNameEn,
          confidence: cropConfidenceNumeric,
          symptoms: advice.symptomsEn,
          causes: advice.causesEn,
          treatments: advice.treatmentsEn,
          prevention: advice.preventionEn,
          precautions: advice.precautionsEn
        });
      } catch (saveErr) {
        console.warn('Detection record save warning:', saveErr.message);
      }
    }

    logActivity(req, {
      userId,
      module: 'Crop Disease Detector',
      action: `Analyzed ${cropNameEn} Leaf (${diseaseNameEn})`,
      status: 'Success',
      details: { cropName: cropNameEn, diseaseName: diseaseNameEn, confidence: cropConfidenceNumeric, healthStatus }
    });

    // 13. Return Verified Genuine Response (Compatible with frontend/src/App.jsx)
    return res.status(200).json({
      success: true,
      detectionEngine: 'Kindwise Plant.id v3',
      scientificName,
      providerProbability,
      isBotanicallyMapped,
      cropNameEn,
      cropNameTa,
      diseaseNameEn,
      diseaseNameTa,
      confidence: confidenceDisplay,
      cropConfidence: cropConfidenceNumeric,
      diseaseConfidence: diseaseConfidenceNumeric,
      isHealthy,
      healthStatus,
      status: healthStatus,
      isDiseaseMapped,
      possibleMatches: suggestions.slice(0, 3).map(s => ({
        name: s.name,
        commonName: s.details?.common_names?.[0] || s.name,
        probability: `${Math.round((s.probability || 0) * 100)}%`
      })),
      possibleDiseases: diseaseSuggestions.slice(0, 3).map(d => ({
        name: d.name,
        commonName: d.details?.common_names?.[0] || d.name,
        probability: `${Math.round((d.probability || 0) * 100)}%`
      })),
      symptomsEn: advice.symptomsEn,
      symptomsTa: advice.symptomsTa,
      causesEn: advice.causesEn,
      causesTa: advice.causesTa,
      treatmentsEn: advice.treatmentsEn,
      treatmentsTa: advice.treatmentsTa,
      preventionEn: advice.preventionEn,
      preventionTa: advice.preventionTa,
      precautionsEn: advice.precautionsEn,
      precautionsTa: advice.precautionsTa
    });

  } catch (error) {
    console.error('Plant.id Backend Integration Error:', error.message);
    return res.status(500).json({
      success: false,
      status: 'server_error',
      message: 'Server error processing crop leaf image: ' + error.message
    });
  }
});

module.exports = router;