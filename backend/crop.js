const express = require('express');
const router = express.Router();
const { GoogleGenAI } = require('@google/genai');
const CropRecommendation = require('./models/CropRecommendation');
const { logActivity } = require('./utils/activityLogger');
const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('./config/jwtConfig');

// ============================================================================
// GEMINI API CLIENT INITIALIZATION (Never log or reveal API key)
// ============================================================================
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

// Helper: Call Gemini with timeout control, abort signal, and fallback between 3.6-flash and 3.8-flash
async function callGeminiCropAdvisory(prompt, retries = 1) {
  if (!ai) return null;
  const models = ['gemini-3.6-flash', 'gemini-3.8-flash'];
  const REQUEST_TIMEOUT_MS = 20000;

  for (const modelName of models) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      try {
        const timeoutPromise = new Promise((_, reject) => {
          controller.signal.addEventListener('abort', () => reject(new Error('TIMEOUT')), { once: true });
        });

        const apiPromise = ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.2,
            abortSignal: controller.signal,
            httpOptions: { timeout: REQUEST_TIMEOUT_MS }
          }
        });

        const response = await Promise.race([apiPromise, timeoutPromise]);
        const text = response && response.text ? response.text.trim() : '';
        if (text) {
          const parsed = JSON.parse(text);
          return { ...parsed, modelUsed: modelName };
        }
      } catch (err) {
        const is429 = err.status === 429 || err.code === 429 || (err.message && err.message.includes('429'));
        const isTimeout = err.name === 'AbortError' || err.message === 'TIMEOUT' || (err.message && err.message.includes('abort'));

        // Do not repeat the same model after HTTP 429 or timeout
        if (is429 || isTimeout) {
          break; // Advance immediately to next model in sequence
        }

        // Only retry once on transient 503 High Demand if attempt < retries
        const is503 = err.status === 503 || (err.message && err.message.includes('503'));
        if (!is503 || attempt >= retries) {
          break; // Non-retryable error, try next model
        }
        await new Promise(r => setTimeout(r, 1000));
      } finally {
        clearTimeout(timeoutId);
      }
    }
  }
  return null;
}

// ============================================================================
// ============================================================================
// AUTOMATIC AGRO-CLIMATIC & SEASONAL ENGINE (Calendar-grounded in TNAU/ICAR Agricultural Normals)
// ============================================================================
function getAgroClimaticAssessment(soilKey) {
  const now = new Date();
  const month = now.getMonth(); // 0 = Jan, 9 = Oct

  // Regional Cropping Seasons (Documented TNAU / ICAR Cropping Calendar for Tamil Nadu / South India)
  let seasonEn = "Kharif (Monsoon)";
  let seasonTa = "காரிஃப் (மழைக்காலம்)";

  if (month >= 5 && month <= 8) {
    // June - Sept: Southwest Monsoon (Kuruvai / Kharif)
    seasonEn = "Kharif / Kuruvai (Monsoon)";
    seasonTa = "காரிஃப் / குறுவை (மழைக்காலம்)";
  } else if (month >= 9 && month <= 11) {
    // Oct - Dec: Northeast Monsoon / Post-Monsoon (Samba / Thaladi / Kharif)
    seasonEn = "Kharif / Samba (Post-Monsoon)";
    seasonTa = "காரிஃப் / சம்பா (மழைக்காலம்)";
  } else if (month === 0 || month === 1) {
    // Jan - Feb: Winter / Navarai (Late Rabi)
    seasonEn = "Rabi / Navarai (Winter)";
    seasonTa = "ரபி / நவரை (குளிர்காலம்)";
  } else {
    // Mar - May: Summer / Chithirai Pattam (Zaid)
    seasonEn = "Zaid / Summer (Chithirai)";
    seasonTa = "சையத் / கோடை (சித்திரை பட்டம்)";
  }

  // Climatological normals by soil zone (Substantiated: TNAU Agritech Portal / ICAR-CRIDA / IMD 30-Year Normals)
  // Note: These represent historical agro-ecological zone normals, NOT live field weather readings.
  const climaticProfiles = {
    clay: {
      temperature: "26 - 32 °C",
      rainfall: "800 - 1200 mm"
    },
    black: {
      temperature: "25 - 34 °C",
      rainfall: "600 - 950 mm"
    },
    loamy: {
      temperature: "24 - 31 °C",
      rainfall: "750 - 1100 mm"
    },
    sandy: {
      temperature: "28 - 38 °C",
      rainfall: "450 - 750 mm"
    },
    red: {
      temperature: "26 - 33 °C",
      rainfall: "600 - 900 mm"
    },
    alluvial: {
      temperature: "26 - 32 °C",
      rainfall: "850 - 1300 mm"
    },
    laterite: {
      temperature: "25 - 33 °C",
      rainfall: "1200 - 2000 mm"
    },
    silty: {
      temperature: "22 - 30 °C",
      rainfall: "700 - 1050 mm"
    }
  };

  const profile = climaticProfiles[soilKey] || climaticProfiles.clay;

  return {
    seasonEn,
    seasonTa,
    seasonStatusEn: "TNAU Cropping Calendar Assessment",
    seasonStatusTa: "TNAU பயிர் பருவ நாள்காட்டி மதிப்பீடு",
    temperature: `${profile.temperature} (Agro-normal)`,
    temperatureNumeric: 28,
    temperatureStatusEn: "Historical Climatological Normal (TNAU / IMD)",
    temperatureStatusTa: "வரலாற்று தட்பவெப்பநிலை சராசரி (TNAU / IMD)",
    rainfall: `${profile.rainfall} (Annual normal)`,
    rainfallNumeric: 950,
    rainfallStatusEn: "Historical Precipitation Normal (IMD / TNAU)",
    rainfallStatusTa: "வரலாற்று மழைப்பொழிவு சராசரி (IMD / TNAU)",
    sourcesEn: "TNAU Agritech Portal / ICAR-CRIDA Agro-Climatic Atlas / IMD Normals",
    sourcesTa: "TNAU வேளாண் போர்டல் / ICAR-CRIDA வேளாண் தட்பவெப்ப வரைபடம் / IMD சராசரிகள்",
    sourcesStatusEn: "Documented Agricultural Normals (Historical)",
    sourcesStatusTa: "ஆவணப்படுத்தப்பட்ட வரலாற்று வேளாண் சராசரிகள்"
  };
}

// ============================================================================
// VERIFIED AGRICULTURAL KNOWLEDGE BASE (TNAU / ICAR / STATE AGRI GUIDELINES)
// ============================================================================
const SOIL_CROP_KNOWLEDGE_BASE = {
  clay: {
    soilNameEn: "Clay Soil",
    soilNameTa: "களிமண் (Clay Soil)",
    rankedCrops: [
      {
        rank: 1,
        isBestMatch: true,
        cropNameEn: "Rice (Paddy)",
        cropNameTa: "நெல் (Rice / Paddy)",
        fertilizerCropKey: "Rice",
        image: "/crops/rice.jpg",
        reasonEn: "Heavy clay and clay-loam textures have high water retention and minimal percolation after puddling, creating the impermeable soil layer essential for wetland paddy cultivation (documented optimal pH: 5.5 – 6.5).",
        reasonTa: "களிமண் மற்றும் களிமண்-வண்டல் நிலங்கள் அதிக நீர் தேக்கும் திறன் மற்றும் சேற்றுழவுக்குப் பின் குறைந்த நீர்க்கசிவைக் கொண்டிருப்பதால், நன்செய் நெல் சாகுபடிக்கு மிகவும் உகந்தது (ஆவணப்படுத்தப்பட்ட உகந்த pH: 5.5 - 6.5).",
        suitableSeasonEn: "Kharif (Monsoon) / Samba",
        suitableSeasonTa: "காரிஃப் (மழைக்காலம்) / சம்பா",
        growingDurationEn: "110 – 150 days",
        growingDurationTa: "110 – 150 நாட்கள்",
        waterRequirementEn: "High",
        waterRequirementTa: "அதிகம்",
        seedRateEn: "20 – 30 kg/acre",
        seedRateTa: "20 – 30 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "2 – 3 cm (puddled soil)",
          sowingDepthTa: "2 – 3 செ.மீ (சேற்றுழவு நிலம்)",
          irrigationEn: "Standing water (2–5 cm during tillering & heading)",
          irrigationTa: "தேங்கிய நீர் (தூர்கட்டும் மற்றும் கதிர் பருவத்தில் 2-5 செ.மீ)",
          harvestTimeEn: "Nov – Dec / Jan",
          harvestTimeTa: "நவம்பர் – டிசம்பர் / ஜனவரி",
          averageYieldEn: "2.4 – 3.2 tons/acre",
          averageYieldTa: "2.4 – 3.2 டன்/ஏக்கர்"
        }
      },
      {
        rank: 2,
        isBestMatch: false,
        cropNameEn: "Sugarcane",
        cropNameTa: "கரும்பு (Sugarcane)",
        fertilizerCropKey: "Sugarcane",
        image: "/crops/sugarcane.jpg",
        reasonEn: "Performs well in deep, fertile clay or clay-loam soils; in wetland conditions after paddy, forming dedicated field drainage channels is required to prevent waterlogging.",
        reasonTa: "ஆழமான, வளமான களிமண் அல்லது களிமண்-வண்டல் நிலங்களுக்கு ஏற்றது; நன்செய் நிலங்களில் நெல்லுக்குப் பின் பயிரிடும்போது வேர் அழுகலைத் தடுக்க வடிகால் வாய்க்கால்கள் அமைப்பது அவசியம்.",
        suitableSeasonEn: "Annual (region based)",
        suitableSeasonTa: "வருடாந்திர பயிர்",
        growingDurationEn: "300 – 360 days",
        growingDurationTa: "300 – 360 நாட்கள்",
        waterRequirementEn: "High",
        waterRequirementTa: "அதிகம்",
        seedRateEn: "6,000 – 8,000 setts/acre",
        seedRateTa: "6,000 – 8,000 கரணைகள்/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "8 – 10 cm in furrows",
          sowingDepthTa: "பார் சால் முறையில் 8 – 10 செ.மீ ஆழம்",
          irrigationEn: "Furrow irrigation every 7–10 days",
          irrigationTa: "7-10 நாட்களுக்கு ஒருமுறை பார் பாசனம்",
          harvestTimeEn: "Dec – March (10–12 months)",
          harvestTimeTa: "டிசம்பர் – மார்ச் (10-12 மாதங்கள்)",
          averageYieldEn: "45 – 55 tons/acre",
          averageYieldTa: "45 – 55 டன்/ஏக்கர்"
        }
      },
      {
        rank: 3,
        isBestMatch: false,
        cropNameEn: "Banana",
        cropNameTa: "வாழை (Banana)",
        fertilizerCropKey: "Banana",
        image: "/crops/banana.jpg",
        reasonEn: "Suitable only on fertile, well-drained clay-loam or loamy soils with high organic matter (preferred pH: 6.0 – 7.5); ill-drained, poorly aerated, or extremely heavy clay soils are documented as unsuitable due to rhizome and root rot risks.",
        reasonTa: "வளமான, நல்ல வடிகால் வசதி கொண்ட களிமண்-வண்டல் அல்லது வண்டல் நிலங்களுக்கு மட்டுமே ஏற்றது (விருப்பமான pH: 6.0 - 7.5); நீர் வடியாத, போதிய காற்றோட்டமில்லாத அதீத களிமண் நிலங்கள் கிழங்கு மற்றும் வேரழுகல் அபாயம் கொண்டவை என்பதால் வாழைக்கு உகந்தவை அல்ல.",
        suitableSeasonEn: "Round the year",
        suitableSeasonTa: "ஆண்டு முழுவதும்",
        growingDurationEn: "9 – 12 months",
        growingDurationTa: "9 – 12 மாதங்கள்",
        waterRequirementEn: "High",
        waterRequirementTa: "அதிகம்",
        seedRateEn: "1,600 – 2,200 suckers/acre",
        seedRateTa: "1,600 – 2,200 கன்றுகள்/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "45 x 45 x 45 cm pit planting",
          sowingDepthTa: "45 x 45 x 45 செ.மீ குழி நடவு",
          irrigationEn: "Drip or basin irrigation (15–20 L/day/plant)",
          irrigationTa: "சொட்டுநீர் அல்லது பாத்தி பாசனம்",
          harvestTimeEn: "10 – 12 months after planting",
          harvestTimeTa: "நட்ட 10-12 மாதங்களில்",
          averageYieldEn: "30 – 40 tons/acre",
          averageYieldTa: "30 – 40 டன்/ஏக்கர்"
        }
      }
    ],
    whyTheseCropsEn: [
      "Wetland rice is agronomically suited to heavy clay and clay-loam soils due to high water-holding capacity and low percolation after puddling.",
      "Sugarcane can adapt to fertile clay and clay-loam soils with structured field drainage; banana requires lighter, well-drained fertile clay-loam conditions and is unsuitable for extremely heavy, poorly drained clay.",
      "Clay soils offer high cation exchange capacity (CEC), retaining essential plant nutrients against leaching losses during heavy irrigation.",
      "General crop suitability must be distinguished from site-specific success; actual performance depends on field slope, drainage, soil pH, and local seasonal water supply."
    ],
    whyTheseCropsTa: [
      "களிமண் நிலங்களில் சேற்றுழவு செய்யும் போது நீர் கசிவு குறைந்து, அதிக நீர் தேங்கும் திறன் கிடைப்பதால் ஈரநில நெல் சாகுபடிக்கு மிகவும் சிறந்தது.",
      "கரும்பு முறையான வடிகால் வசதியுடன் களிமண் மற்றும் களிமண்-வண்டல் நிலங்களுக்கு பொருந்தும்; ஆனால் வாழை நல்ல வடிகால் உள்ள வளமான களிமண்-வண்டல் நிலங்களுக்கு மட்டுமே உகந்தது, நீர் தேங்கும் அதீத களிமண்ணிற்கு ஏற்றதல்ல.",
      "களிமண் அதிக ஊட்டச்சத்து பிடிப்புத் திறன் (CEC) கொண்டிருப்பதால், உரச்சத்துக்கள் நீரில் எளிதில் அடித்துச் செல்லப்படாமல் பயிருக்குக் கிடைக்கும்.",
      "பொதுவான மண் பொருத்தம் என்பது கள அளவிலான நிலையை பொறுத்தது; நிலத்தின் வடிகால் வசதி, மண்ணின் கார அமிலத்தன்மை (pH) மற்றும் பருவ கால நீர் இருப்பை கருத்தில் கொள்ள வேண்டும்."
    ],
    suitableConditionsEn: [
      "Heavy clay to clay-loam texture with adequate soil depth and level topography for puddling and moisture regulation",
      "Reliable irrigation availability for wetland rice puddling, or structured field drainage channels for sugarcane and fertile clay-loam banana",
      "Crop-specific pH requirements: optimal pH for wetland rice is 5.5 – 6.5 (TNAU Paddy), whereas fertile clay-loam for banana prefers pH 6.0 – 7.5 (TNAU Banana); mandatory lab soil testing is required rather than assuming a universal pH threshold",
      "Cropping season aligned with regional water schedule (e.g., Kuruvai/Samba for paddy) and local monsoon patterns"
    ],
    suitableConditionsTa: [
      "சேற்றுழவு மற்றும் ஈரப்பதத்தை சீராக பராமரிக்க ஏதுவான சமதள அமைப்பு மற்றும் ஆழமான களிமண் அல்லது களிமண்-வண்டல் நிலப்பரப்பு",
      "நன்செய் நெல் சேற்றுழவுக்கு நம்பகமான பாசன நீர் அல்லது கரும்பு மற்றும் வளமான களிமண்-வண்டல் வாழைக்கு முறையான வடிகால் வழிகள் அமைக்கப்பட்டிருத்தல்",
      "பயிர் சார்ந்த கார அமிலத்தன்மை (pH) தேவைகள்: நெல்லுக்கு உகந்த pH வரம்பு 5.5 - 6.5 (TNAU நெல் வழிகாட்டி), வாழைக்கு pH 6.0 - 7.5 பரிந்துரைக்கப்படுகிறது (TNAU வாழை வழிகாட்டி); அனைத்து பயிர்களுக்கும் ஒரே pH வரம்பை கருதாமல் மண் பரிசோதனை மேற்கொள்வது அவசியம்",
      "பிராந்திய பாசன நீர் அட்டவணை (எ.கா. குறுவை / சம்பா) மற்றும் பருவமழை நீர் இருப்புடன் ஒத்துப்போகும் பயிர் பருவம்"
    ],
    growingGuidanceEn: [
      "Perform thorough puddling for wetland rice to create an impermeable subsoil layer and minimize water percolation (TNAU Paddy).",
      "Incorporate green manure (e.g., Sesbania aculeata / daincha @ 6.25–10 t/ha) or well-decomposed FYM to enhance clay structure, porosity, and aeration (TNAU Paddy).",
      "In wetland sugarcane cultivation following paddy, establish drainage channels 40 cm deep and 30 cm wide at 6 m intervals across the field to prevent waterlogging (TNAU Sugarcane FAQ).",
      "For banana, verify adequate natural subsoil drainage; do not plant in waterlogged or heavy impervious clay, and maintain surface drainage to protect roots from stagnation (TNAU Banana).",
      "Conduct a lab soil test before applying soil amendments; avoid indiscriminate blanket applications of gypsum or lime without confirmed soil test indications (TNAU Soil Testing Services)."
    ],
    growingGuidanceTa: [
      "நன்செய் நெல் சாகுபடிக்கு நிலத்தை நன்கு சேற்றுழவு செய்து, அடிமட்டத்தில் நீர் கசிவைக் குறைத்து நீரைத் தேக்க உகந்ததாக மாற்றவும் (TNAU நெல் வழிகாட்டி).",
      "களிமண்ணின் கட்டமைப்பு மற்றும் காற்றோட்டத்தை மேம்படுத்த தக்கைப்பூண்டு போன்ற பசுந்தாள் உரம் (ஹெக்டேருக்கு 6.25-10 டன்) அல்லது மக்கிய தொழு உரம் இட்டு உழவு செய்யவும் (TNAU நெல் வழிகாட்டி).",
      "நன்செய் நிலங்களில் நெல்லுக்குப் பின் கரும்பு சாகுபடி செய்யும்போது, வயலின் குறுக்கே 6 மீட்டர் இடைவெளியில் 40 செ.மீ ஆழமும் 30 செ.மீ அகலமும் கொண்ட வடிகால் வாய்க்கால்களை அமைக்கவும் (TNAU கரும்பு வழிகாட்டி).",
      "வாழை சாகுபடிக்கு நிலத்தில் போதிய இயற்கை வடிகால் இருப்பதை உறுதி செய்யவும்; நீர் தேங்கும் அதீத களிமண் நிலங்களைத் தவிர்த்து, வேரைச் சுற்றி நீர் நிற்காதவாறு வடிகால் அமைக்கவும் (TNAU வாழை வழிகாட்டி).",
      "மண் பரிசோதனை செய்த பின்னரே நிலச்சீர்திருத்தங்களை மேற்கொள்ள வேண்டும்; பரிசோதனை இன்றி கண்மூடித்தனமாக ஜிப்சம் அல்லது சுண்ணாம்பு இட வேண்டாம் (TNAU மண் பரிசோதனை மையம்)."
    ],
    dataSources: [
      {
        name: "TNAU Agritech Portal — Paddy Main Field Preparation & Soil Requirements",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — நெல் வயல் தயாரிப்பு மற்றும் மண் தேவைகள்",
        url: "https://agritech.tnau.ac.in/expert_system/paddy/cultivationpractices1.html"
      },
      {
        name: "TNAU Agritech Portal — Sugarcane Wetland Drainage & Soil FAQ",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — கரும்பு நன்செய் வடிகால் மற்றும் மண் வழிகாட்டல்",
        url: "https://agritech.tnau.ac.in/expert_system/sugar/faq.html"
      },
      {
        name: "TNAU Agritech Portal — Banana Soil Requirements & Drainage Suitability",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — வாழை மண் தேவைகள் மற்றும் வடிகால் பொருத்தம்",
        url: "https://agritech.tnau.ac.in/expert_system/banana/cultivation.html"
      },
      {
        name: "TNAU Agritech Portal — Soil Testing Services & Problem Soil Advisory",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — மண் பரிசோதனை மற்றும் மண் மேலாண்மை வழிகாட்டல்",
        url: "https://agritech.tnau.ac.in/agriculture/agri_soil_tnau_soiltestingservices.html"
      }
    ]
  },

  black: {
    soilNameEn: "Black Soil (Regur)",
    soilNameTa: "கரிசல் மண் (Black Soil)",
    rankedCrops: [
      {
        rank: 1,
        isBestMatch: true,
        cropNameEn: "Cotton",
        cropNameTa: "பருத்தி (Cotton)",
        fertilizerCropKey: "Cotton",
        image: "/crops/cotton.jpg",
        reasonEn: "Thrives in deep black cotton soils with high clay content and moisture retention.",
        reasonTa: "கரிசல் மண்ணின் அதீத ஈரப்பதம் தக்கவைக்கும் தன்மைக்கு ஏற்ற முதன்மை பணப்பயிர்.",
        suitableSeasonEn: "Kharif / Winter",
        suitableSeasonTa: "காரிஃப் / குளிர்காலம்",
        growingDurationEn: "150 – 180 days",
        growingDurationTa: "150 – 180 நாட்கள்",
        waterRequirementEn: "Medium",
        waterRequirementTa: "நடுத்தரம்",
        seedRateEn: "2.5 – 3.5 kg/acre",
        seedRateTa: "2.5 – 3.5 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "3 – 5 cm deep",
          sowingDepthTa: "3 – 5 செ.மீ ஆழம்",
          irrigationEn: "4 – 6 irrigations at square & boll formation",
          irrigationTa: "பூ மொட்டு மற்றும் காய் பிடிக்கும் பருவத்தில் 4-6 முறை பாசனம்",
          harvestTimeEn: "Dec – Feb",
          harvestTimeTa: "டிசம்பர் – பிப்ரவரி",
          averageYieldEn: "1.0 – 1.4 tons/acre",
          averageYieldTa: "1.0 – 1.4 டன்/ஏக்கர்"
        }
      },
      {
        rank: 2,
        isBestMatch: false,
        cropNameEn: "Soybean",
        cropNameTa: "சோயாபீன் (Soybean)",
        fertilizerCropKey: "Soybean",
        image: "/crops/soybean.jpg",
        reasonEn: "Excellent nitrogen-fixing legume well adapted to nutrient-rich black soils.",
        reasonTa: "கரிசல் மண்ணில் தழைச்சத்தை நிலைநிறுத்தி அதிக புரத மகசூல் தரும் பருப்பு வகை.",
        suitableSeasonEn: "Kharif",
        suitableSeasonTa: "காரிஃப்",
        growingDurationEn: "90 – 105 days",
        growingDurationTa: "90 – 105 நாட்கள்",
        waterRequirementEn: "Medium",
        waterRequirementTa: "நடுத்தரம்",
        seedRateEn: "25 – 30 kg/acre",
        seedRateTa: "25 – 30 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "3 – 4 cm deep",
          sowingDepthTa: "3 – 4 செ.மீ ஆழம்",
          irrigationEn: "2 – 3 critical irrigations at pod filling",
          irrigationTa: "காய் பிடிக்கும் பருவத்தில் 2-3 முக்கிய பாசனங்கள்",
          harvestTimeEn: "Oct – Nov",
          harvestTimeTa: "அக்டோபர் – நவம்பர்",
          averageYieldEn: "1.0 – 1.5 tons/acre",
          averageYieldTa: "1.0 – 1.5 டன்/ஏக்கர்"
        }
      },
      {
        rank: 3,
        isBestMatch: false,
        cropNameEn: "Sorghum (Jowar)",
        cropNameTa: "சோளம் (Sorghum / Jowar)",
        fertilizerCropKey: "Sorghum",
        image: "/crops/sorghum.jpg",
        reasonEn: "Deep taproot system efficiently extracts stored moisture from heavy black soil.",
        reasonTa: "கரிசல் மண்ணின் ஆழமான ஈரப்பதத்தை உறிஞ்சி வறட்சியிலும் வளரும் சிறந்த தானியம்.",
        suitableSeasonEn: "Kharif / Rabi",
        suitableSeasonTa: "காரிஃப் / ரபி",
        growingDurationEn: "100 – 115 days",
        growingDurationTa: "100 – 115 நாட்கள்",
        waterRequirementEn: "Low to Medium",
        waterRequirementTa: "குறைவு முதல் நடுத்தரம்",
        seedRateEn: "4 – 5 kg/acre",
        seedRateTa: "4 – 5 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "3 – 4 cm deep",
          sowingDepthTa: "3 – 4 செ.மீ ஆழம்",
          irrigationEn: "1 – 2 protective irrigations",
          irrigationTa: "1-2 பாதுகாப்பு நீர்ப்பாசனங்கள்",
          harvestTimeEn: "Nov – Dec",
          harvestTimeTa: "நவம்பர் – டிசம்பர்",
          averageYieldEn: "1.4 – 1.8 tons/acre",
          averageYieldTa: "1.4 – 1.8 டன்/ஏக்கர்"
        }
      }
    ],
    whyTheseCropsEn: [
      "High montmorillonite clay content with rich calcium & potash",
      "Retains deep subsoil moisture even in dry spells",
      "Superior boll & pod development in cracking soils",
      "Proven commercial cash crop profitability in black soil belts"
    ],
    whyTheseCropsTa: [
      "சுண்ணாம்பு மற்றும் பொட்டாஷ் சத்துக்கள் நிறைந்த கரிசல் மண் அமைப்பு",
      "வறண்ட காலத்திலும் அடித்தட்டு ஈரப்பதத்தை பாதுகாக்கும்",
      "பருத்தி காய்கள் மற்றும் தானியங்கள் நன்கு திரள உதவும்",
      "கரிசல் மண் பகுதிகளில் அதிக வருமானம் ஈட்டும் நிரூபிக்கப்பட்ட பயிர்கள்"
    ],
    suitableConditionsEn: [
      "Black soil retains moisture for long durations",
      "Ideal soil pH (7.2 – 8.5) with rich mineral reserves",
      "Supports deep-rooted commercial crops",
      "Excellent response to split fertilizer management"
    ],
    suitableConditionsTa: [
      "நீண்ட நாட்களுக்கு மண்ணில் ஈரப்பதம் நீடிக்கும்",
      "ஏற்ற கார அமில நிலை (pH 7.2 - 8.5) மற்றும் தாதுக்கள்",
      "ஆழமான வேரமைப்பு கொண்ட பணப்பயிர்களுக்கு மிகச் சிறந்தது",
      "பிரித்து உரமிடும் மேலாண்மைக்கு சிறந்த பலன் தரும்"
    ],
    growingGuidanceEn: [
      "Avoid excess moisture during seedling emergence to prevent damping off",
      "Ensure broad bed and furrow (BBF) method for drainage",
      "Apply gypsum or organic manure to prevent severe soil crusting",
      "Monitor for bollworm and sucking pests proactively"
    ],
    growingGuidanceTa: [
      "நாற்று பருவத்தில் அழுகல் நோயைத் தடுக்க அதிக நீர் தேங்குவதை தவிர்க்கவும்",
      "பாத்தி சால் முறையில் வடிகால் வசதியை ஏற்படுத்தவும்",
      "மண் இறுகுவதைத் தடுக்க ஜிப்சம் அல்லது தொழு உரம் இடவும்",
      "காய் புழுக்கள் மற்றும் சாறு உறிஞ்சும் பூச்சிகளை முன்கூட்டியே கண்காணிக்கவும்"
    ],
    dataSources: [
      {
        name: "TNAU Agritech Portal — Cotton Package of Practices",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — பருத்தி சாகுபடி வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/agriculture/CropProduction/Fibre%20crops/fibrecrops_cotton.html"
      },
      {
        name: "TNAU Agritech Portal — Sorghum Cultivation Practices",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — சோளம் சாகுபடி முறைகள்",
        url: "https://agritech.tnau.ac.in/agriculture/millets_sorghum.html"
      },
      {
        name: "TNAU Agritech Portal — Soil Management FAQ (Black Soil Cracking & Moisture Conservation)",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — கரிசல் மண் மேலாண்மை வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/agriculture/agri_faqs_soil.html"
      }
    ]
  },

  loamy: {
    soilNameEn: "Loamy Soil",
    soilNameTa: "வண்டல் மண் / செம்மண் கலவை (Loamy Soil)",
    rankedCrops: [
      {
        rank: 1,
        isBestMatch: true,
        cropNameEn: "Tomato",
        cropNameTa: "தக்காளி (Tomato)",
        fertilizerCropKey: "Tomato",
        image: "/crops/tomato.jpg",
        reasonEn: "Ideal balanced soil texture provides optimal root aeration and rapid fruit development.",
        reasonTa: "வளமான வண்டல் மண்ணில் நல்ல காற்று மற்றும் நீர் வடிகால் வசதியால் செழித்து வளரும்.",
        suitableSeasonEn: "Kharif / Rabi / Zaid",
        suitableSeasonTa: "முப்பருவமும் ஏற்றது",
        growingDurationEn: "100 – 120 days",
        growingDurationTa: "100 – 120 நாட்கள்",
        waterRequirementEn: "Medium",
        waterRequirementTa: "நடுத்தரம்",
        seedRateEn: "150 – 200 g/acre (Hybrid)",
        seedRateTa: "150 – 200 கிராம்/ஏக்கர் (வீரிய ரகம்)",
        fullDetails: {
          sowingDepthEn: "Nursery bed transplanting at 25–30 days",
          sowingDepthTa: "25-30 நாள் நாற்று நடவு",
          irrigationEn: "Drip fertigation every alternate day",
          irrigationTa: "சொட்டுநீர் பாசனம் ஒரு நாள் விட்டு ஒரு நாள்",
          harvestTimeEn: "60 – 110 days (multiple pickings)",
          harvestTimeTa: "60-110 நாட்களில் தொடர் பறிப்பு",
          averageYieldEn: "12 – 18 tons/acre",
          averageYieldTa: "12 – 18 டன்/ஏக்கர்"
        }
      },
      {
        rank: 2,
        isBestMatch: false,
        cropNameEn: "Maize (Corn)",
        cropNameTa: "மக்காச்சோளம் (Maize / Corn)",
        fertilizerCropKey: "Maize",
        image: "/crops/maize.jpg",
        reasonEn: "Fast vegetative biomass production and high ear development in well-aerated loam.",
        reasonTa: "நல்ல வடிகால் வசதியுள்ள வண்டல் மண்ணில் துரித வளர்ச்சியும் திரட்சியான கதிர்களும் தரும்.",
        suitableSeasonEn: "Kharif / Rabi",
        suitableSeasonTa: "காரிஃப் / ரபி",
        growingDurationEn: "95 – 115 days",
        growingDurationTa: "95 – 115 நாட்கள்",
        waterRequirementEn: "Medium",
        waterRequirementTa: "நடுத்தரம்",
        seedRateEn: "7 – 8 kg/acre",
        seedRateTa: "7 – 8 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "4 – 5 cm deep",
          sowingDepthTa: "4 – 5 செ.மீ ஆழம்",
          irrigationEn: "Critical at tasseling and silking stages",
          irrigationTa: "பூ மற்றும் கதிர் உருவாகும் தருணத்தில் பாசனம்",
          harvestTimeEn: "90 – 105 days",
          harvestTimeTa: "90 – 105 நாட்களில்",
          averageYieldEn: "2.8 – 3.5 tons/acre",
          averageYieldTa: "2.8 – 3.5 டன்/ஏக்கர்"
        }
      },
      {
        rank: 3,
        isBestMatch: false,
        cropNameEn: "Wheat",
        cropNameTa: "கோதுமை (Wheat)",
        fertilizerCropKey: "Wheat",
        image: "/crops/wheat.jpg",
        reasonEn: "Excellent tillering efficiency and uniform root spread in fertile neutral loam.",
        reasonTa: "நடுநிலை pH கொண்ட வளமான வண்டல் மண்ணில் குளிர்காலத்தில் அதிக கிளைப்புத் திறன் தரும்.",
        suitableSeasonEn: "Rabi (Winter)",
        suitableSeasonTa: "ரபி (குளிர்காலம்)",
        growingDurationEn: "115 – 130 days",
        growingDurationTa: "115 – 130 நாட்கள்",
        waterRequirementEn: "Medium",
        waterRequirementTa: "நடுத்தரம்",
        seedRateEn: "40 – 45 kg/acre",
        seedRateTa: "40 – 45 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "4 – 5 cm deep",
          sowingDepthTa: "4 – 5 செ.மீ ஆழம்",
          irrigationEn: "4 – 5 critical crown root and milking irrigations",
          irrigationTa: "முடிச்சு வேர் மற்றும் பால் பிடிக்கும் தருணத்தில் பாசனம்",
          harvestTimeEn: "March – April",
          harvestTimeTa: "மார்ச் – ஏப்ரல்",
          averageYieldEn: "1.8 – 2.2 tons/acre",
          averageYieldTa: "1.8 – 2.2 டன்/ஏக்கர்"
        }
      }
    ],
    whyTheseCropsEn: [
      "Balanced sand, silt, and clay ratio ensures maximum root respiration",
      "Moderate moisture holding capacity with zero waterlogging danger",
      "High nutrient availability and cation exchange efficiency",
      "Versatile suitability across vegetables, cereals, and pulses"
    ],
    whyTheseCropsTa: [
      "மணல், வண்டல், களிமண் சமச்சீர் விகிதம் வேர் சுவாசத்தை அதிகரிக்கும்",
      "நீர் தேங்காமல் தேவையான ஈரப்பதத்தை சீராகத் தக்கவைக்கும்",
      "மண்ணில் உள்ள ஊட்டச்சத்துக்களை பயிர்கள் எளிதில் உறிஞ்சும்",
      "காய்கறிகள், தானியங்கள் மற்றும் பயறு வகைகளுக்கு உகந்தது"
    ],
    suitableConditionsEn: [
      "Ideal agricultural loam texture (pH 6.5 – 7.5)",
      "Excellent response to both drip fertigation and furrow systems",
      "High microbial biodiversity and active earthworm activity",
      "Accommodates quick seasonal crop rotation cycles"
    ],
    suitableConditionsTa: [
      "விவசாயத்திற்கு மிக உகந்த மண் தரம் (pH 6.5 - 7.5)",
      "சொட்டுநீர் உரப்பாசனம் மற்றும் பார் பாசனத்திற்கு சிறந்தது",
      "மண்ணில் நுண்ணுயிர் பெருக்கம் மற்றும் மண் வளம் அதிகம்",
      "விரைவான பயிர் சுழற்சிக்கு மிகவும் வசதியானது"
    ],
    growingGuidanceEn: [
      "Incorporate 5–8 tons of FYM or vermicompost per acre during basal ploughing",
      "Adopt raised bed or ridge & furrow system for optimal root development",
      "Maintain mulch layer to conserve topsoil moisture during dry spells",
      "Follow balanced NPK with micronutrient foliar sprays"
    ],
    growingGuidanceTa: [
      "கடைசி உழவில் ஏக்கருக்கு 5-8 டன் தொழு உரம் அல்லது மண்புழு உரம் இடவும்",
      "மேட்டுப்பாத்தி அமைத்து வேர் வளர்ச்சியை ஊக்குவிக்கவும்",
      "ஈரப்பதத்தை பாதுகாக்க மூடாக்கு முறையைப் பயன்படுத்தவும்",
      "சமச்சீர் NPK உடன் நுண்ணூட்ட தெளிப்புகளை மேற்கொள்ளவும்"
    ],
    dataSources: [
      {
        name: "TNAU Agritech Portal — Tomato Production Guide",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — தக்காளி சாகுபடி வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/horticulture/horti_vegetables_tomato_index.html"
      },
      {
        name: "TNAU Agritech Portal — Maize Cultivation Practices",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — மக்காச்சோளம் சாகுபடி முறைகள்",
        url: "https://agritech.tnau.ac.in/agriculture/millets_maize.html"
      },
      {
        name: "TNAU Agritech Portal — Soil Management FAQ (Loam Tilth & Nutrient Dynamics)",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — வண்டல் மண் மேலாண்மை வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/agriculture/agri_faqs_soil.html"
      }
    ]
  },

  sandy: {
    soilNameEn: "Sandy Soil",
    soilNameTa: "மணற்பாங்கான மண் (Sandy Soil)",
    rankedCrops: [
      {
        rank: 1,
        isBestMatch: true,
        cropNameEn: "Pearl Millet (Bajra)",
        cropNameTa: "கம்பு (Pearl Millet / Bajra)",
        fertilizerCropKey: "Pearl Millet",
        image: "/crops/pearl_millet.jpg",
        reasonEn: "Exceptional heat tolerance and shallow water resilience in free-draining sandy soil.",
        reasonTa: "மணற்பாங்கான நிலத்தின் வறட்சி மற்றும் வெப்பத்தைத் தாங்கி குறைந்த நீரில் சிறந்த மகசூல் தரும்.",
        suitableSeasonEn: "Kharif / Summer",
        suitableSeasonTa: "காரிஃப் / கோடை",
        growingDurationEn: "75 – 90 days",
        growingDurationTa: "75 – 90 நாட்கள்",
        waterRequirementEn: "Low",
        waterRequirementTa: "குறைவு",
        seedRateEn: "1.5 – 2.0 kg/acre",
        seedRateTa: "1.5 – 2.0 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "2 – 3 cm deep",
          sowingDepthTa: "2 – 3 செ.மீ ஆழம்",
          irrigationEn: "2 – 3 protective irrigations only",
          irrigationTa: "2-3 பாதுகாப்பு பாசனங்கள் போதும்",
          harvestTimeEn: "Sept – Oct / June",
          harvestTimeTa: "செப்டம்பர் – அக்டோபர் / ஜூன்",
          averageYieldEn: "1.2 – 1.6 tons/acre",
          averageYieldTa: "1.2 – 1.6 டன்/ஏக்கர்"
        }
      },
      {
        rank: 2,
        isBestMatch: false,
        cropNameEn: "Groundnut",
        cropNameTa: "நிலக்கடலை (Groundnut)",
        fertilizerCropKey: "Groundnut",
        image: "/crops/groundnut.jpg",
        reasonEn: "Friable sandy structure allows effortless gynophore peg penetration and pod expansion.",
        reasonTa: "மணல் கலந்த இலகுவான மண்ணில் விழுதுகள் எளிதில் இறங்கி திரட்சியான காய்கள் பிடிக்கும்.",
        suitableSeasonEn: "Kharif / Rabi",
        suitableSeasonTa: "காரிஃப் / ரபி",
        growingDurationEn: "105 – 120 days",
        growingDurationTa: "105 – 120 நாட்கள்",
        waterRequirementEn: "Low to Medium",
        waterRequirementTa: "குறைவு முதல் நடுத்தரம்",
        seedRateEn: "50 – 55 kg/acre (Kernels)",
        seedRateTa: "50 – 55 கிலோ/ஏக்கர் (பருப்பு)",
        fullDetails: {
          sowingDepthEn: "4 – 5 cm deep",
          sowingDepthTa: "4 – 5 செ.மீ ஆழம்",
          irrigationEn: "Critical during flowering & pegging (40–45 days)",
          irrigationTa: "பூக்கும் மற்றும் விழுது இறங்கும் தருணத்தில் பாசனம்",
          harvestTimeEn: "Nov – Dec / April",
          harvestTimeTa: "நவம்பர் – டிசம்பர் / ஏப்ரல்",
          averageYieldEn: "1.0 – 1.4 tons/acre",
          averageYieldTa: "1.0 – 1.4 டன்/ஏக்கர்"
        }
      },
      {
        rank: 3,
        isBestMatch: false,
        cropNameEn: "Watermelon",
        cropNameTa: "தர்பூசணி (Watermelon)",
        fertilizerCropKey: "Tomato",
        image: "/crops/watermelon.jpg",
        reasonEn: "Warm sandy soil warms rapidly in spring, accelerating sweet fruit ripening.",
        reasonTa: "சூடான மணல் நிலத்தில் கொடிகள் வேகமாகப் படர்ந்து இனிப்பான பழங்களை உருவாக்கும்.",
        suitableSeasonEn: "Zaid / Summer",
        suitableSeasonTa: "கோடைகாலம்",
        growingDurationEn: "80 – 95 days",
        growingDurationTa: "80 – 95 நாட்கள்",
        waterRequirementEn: "Low to Medium (Drip)",
        waterRequirementTa: "குறைவு (சொட்டுநீர்)",
        seedRateEn: "1.2 – 1.5 kg/acre",
        seedRateTa: "1.2 – 1.5 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "2 – 3 cm deep in pits",
          sowingDepthTa: "குழி முறையில் 2 – 3 செ.மீ ஆழம்",
          irrigationEn: "Drip irrigation; withhold 5 days before harvest",
          irrigationTa: "சொட்டுநீர்; அறுவடைக்கு 5 நாள் முன் நீரை நிறுத்தவும்",
          harvestTimeEn: "March – May",
          harvestTimeTa: "மார்ச் – மே",
          averageYieldEn: "15 – 22 tons/acre",
          averageYieldTa: "15 – 22 டன்/ஏக்கர்"
        }
      }
    ],
    whyTheseCropsEn: [
      "Exceptional drainage eliminates water stagnation and root rot risks",
      "Loose soil facilitates uninterrupted root and pod development",
      "Rapid soil temperature warming promotes fast seedling emergence",
      "Minimal risk of soil compaction or crusting"
    ],
    whyTheseCropsTa: [
      "நீர் தேங்காத வடிகால் அமைப்பு வேரழுகல் நோய்களைத் தவிர்க்கும்",
      "இலகுவான மண் அமைப்பு வேர் மற்றும் காய் வளர்ச்சியை எளிதாக்கும்",
      "மண் விரைவில் சூடாகி விதைகள் வேகமாக முளைக்கும்",
      "மண் இறுகும் அபாயம் இல்லாததால் உழவு எளிதானது"
    ],
    suitableConditionsEn: [
      "Free-draining porous sandy matrix",
      "Suited for drought-hardy millets, oilseeds, and cucurbits",
      "High aeration promotes healthy nitrogen-fixing Rhizobium bacteria",
      "Adaptable with split fertigation and organic enrichment"
    ],
    suitableConditionsTa: [
      "நல்ல காற்றோட்டம் கொண்ட நுண்துளை மணல் அமைப்பு",
      "வறட்சியைத் தாங்கும் சிறுதானியங்கள் மற்றும் நிலக்கடலைக்கு சிறந்தது",
      "ரைசோபியம் போன்ற நன்மை செய்யும் நுண்ணுயிர்கள் செழிக்கும்",
      "தொழு உரம் மற்றும் சொட்டுநீர் உரப்பாசனத்திற்கு சிறந்த பலன் தரும்"
    ],
    growingGuidanceEn: [
      "Apply split doses of fertilizers to avoid nutrient leaching losses",
      "Add liberal coir pith, farmyard manure, or green manure to build humus",
      "Use drip irrigation with plastic mulching to conserve moisture",
      "Apply gypsum for enhanced oil formation in groundnut"
    ],
    growingGuidanceTa: [
      "சத்துக்கள் வீணாவதைத் தடுக்க உரங்களை பிரித்து இடவும்",
      "மண்ணின் ஈரத்தை தக்கவைக்க தென்னை நார்க்கழிவு அல்லது தொழு உரம் இடவும்",
      "சொட்டுநீர் மற்றும் பிளாஸ்டிக் மூடாக்கு மூலம் நீரைச் சேமிக்கவும்",
      "நிலக்கடலையில் எண்ணெய் சத்தை அதிகரிக்க ஜிப்சம் இடவும்"
    ],
    dataSources: [
      {
        name: "TNAU Agritech Portal — Cumbu (Pearl Millet) Cultivation",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — கம்பு சாகுபடி வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/agriculture/millets_cumbu.html"
      },
      {
        name: "TNAU Agritech Portal — Groundnut Production Practices",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — நிலக்கடலை சாகுபடி நெறிமுறைகள்",
        url: "https://agritech.tnau.ac.in/agriculture/agri_cropproduction_oilseeds%20index%20ground%20nut.html"
      },
      {
        name: "TNAU Agritech Portal — Soil Management FAQ (Sandy Soil Mulching & Moisture Retention)",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — மணற்பாங்கான மண் மேலாண்மை வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/agriculture/agri_faqs_soil.html"
      }
    ]
  },

  red: {
    soilNameEn: "Red Soil (Alfisols)",
    soilNameTa: "செம்மண் (Red Soil)",
    rankedCrops: [
      {
        rank: 1,
        isBestMatch: true,
        cropNameEn: "Groundnut",
        cropNameTa: "நிலக்கடலை (Groundnut)",
        fertilizerCropKey: "Groundnut",
        image: "/crops/groundnut.jpg",
        reasonEn: "Porous iron-rich red sandy loam provides ideal friable soil for peg penetration.",
        reasonTa: "இரும்புச்சத்து நிறைந்த செம்மண்ணின் மிருதுவான தன்மை நிலக்கடலை விழுது இறங்க மிகவும் சிறந்தது.",
        suitableSeasonEn: "Kharif / Rabi",
        suitableSeasonTa: "காரிஃப் / ரபி",
        growingDurationEn: "105 – 120 days",
        growingDurationTa: "105 – 120 நாட்கள்",
        waterRequirementEn: "Medium",
        waterRequirementTa: "நடுத்தரம்",
        seedRateEn: "50 – 55 kg/acre",
        seedRateTa: "50 – 55 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "4 – 5 cm deep",
          sowingDepthTa: "4 – 5 செ.மீ ஆழம்",
          irrigationEn: "4 – 5 irrigations (critical at flowering & pod fill)",
          irrigationTa: "4-5 முறை பாசனம் (பூக்கும் மற்றும் காய் பிடிக்கும் தருணம்)",
          harvestTimeEn: "Nov – Dec / April",
          harvestTimeTa: "நவம்பர் – டிசம்பர் / ஏப்ரல்",
          averageYieldEn: "1.2 – 1.6 tons/acre",
          averageYieldTa: "1.2 – 1.6 டன்/ஏக்கர்"
        }
      },
      {
        rank: 2,
        isBestMatch: false,
        cropNameEn: "Finger Millet (Ragi)",
        cropNameTa: "கேழ்வரகு (Finger Millet / Ragi)",
        fertilizerCropKey: "Finger Millet",
        image: "/crops/finger_millet.jpg",
        reasonEn: "Remarkable resilience in red upland soils with high calcium and iron absorption.",
        reasonTa: "செம்மண் மேட்டுநிலங்களில் வறட்சியைத் தாங்கி அதிக சத்துக்களுடன் வளரும் சிறந்த தானியம்.",
        suitableSeasonEn: "Kharif / Rabi",
        suitableSeasonTa: "காரிஃப் / ரபி",
        growingDurationEn: "95 – 110 days",
        growingDurationTa: "95 – 110 நாட்கள்",
        waterRequirementEn: "Low to Medium",
        waterRequirementTa: "குறைவு முதல் நடுத்தரம்",
        seedRateEn: "4 – 5 kg/acre",
        seedRateTa: "4 – 5 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "Transplant 20-day nursery or sow 2–3 cm deep",
          sowingDepthTa: "20 நாள் நாற்று நடுவு அல்லது 2-3 செ.மீ விதைப்பு",
          irrigationEn: "2 – 3 irrigations at tillering and grain filling",
          irrigationTa: "தூர்கட்டும் மற்றும் தானியம் நிறையும் தருணத்தில் பாசனம்",
          harvestTimeEn: "Nov – Dec / May",
          harvestTimeTa: "நவம்பர் – டிசம்பர் / மே",
          averageYieldEn: "1.4 – 1.8 tons/acre",
          averageYieldTa: "1.4 – 1.8 டன்/ஏக்கர்"
        }
      },
      {
        rank: 3,
        isBestMatch: false,
        cropNameEn: "Red Gram (Pigeonpea)",
        cropNameTa: "துவரை (Red Gram / Pigeonpea)",
        fertilizerCropKey: "Black Gram",
        image: "/crops/red_gram.jpg",
        reasonEn: "Deep taproot system pierces red soil profile and fixes atmospheric nitrogen naturally.",
        reasonTa: "செம்மண்ணின் ஆழத்தில் வேரூன்றி வறட்சியைத் தாங்கி இயற்கை தழைச்சத்தை நிலைநிறுத்தும்.",
        suitableSeasonEn: "Kharif",
        suitableSeasonTa: "காரிஃப்",
        growingDurationEn: "150 – 180 days",
        growingDurationTa: "150 – 180 நாட்கள்",
        waterRequirementEn: "Low",
        waterRequirementTa: "குறைவு",
        seedRateEn: "6 – 8 kg/acre",
        seedRateTa: "6 – 8 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "4 – 5 cm deep",
          sowingDepthTa: "4 – 5 செ.மீ ஆழம்",
          irrigationEn: "Protective irrigation at flowering and pod set",
          irrigationTa: "பூக்கும் மற்றும் காய் பிடிக்கும் தருணத்தில் பாதுகாப்பு பாசனம்",
          harvestTimeEn: "Dec – Jan",
          harvestTimeTa: "டிசம்பர் – ஜனவரி",
          averageYieldEn: "0.8 – 1.2 tons/acre",
          averageYieldTa: "0.8 – 1.2 டன்/ஏக்கர்"
        }
      }
    ],
    whyTheseCropsEn: [
      "Excellent permeable subsoil prevents water stagnation",
      "Naturally high iron, manganese, and potassium content",
      "Permits rapid taproot growth without physical impedance",
      "Ideal for high-value oilseeds, millets, and pulses"
    ],
    whyTheseCropsTa: [
      "மண்ணின் நல்ல ஊடுருவும் தன்மை நீர் தேங்குவதைத் தடுக்கும்",
      "இயற்கையிலேயே இரும்பு, மாங்கனீசு மற்றும் பொட்டாஷ் சத்துக்கள் நிறைந்தது",
      "ஆழமான வேர் வளர்ச்சிக்கு எந்தவித தடையுமின்றி உதவும்",
      "அதிக மதிப்புள்ள எண்ணெய் வித்துக்கள், சிறுதானியங்கள் மற்றும் பயறுகளுக்கு ஏற்றது"
    ],
    suitableConditionsEn: [
      "Porous red sandy loam or clay loam matrix",
      "Slightly acidic to neutral pH (6.0 – 7.2)",
      "High sunlight interception in semi-arid plains",
      "Excellent response to phosphorus and gypsum application"
    ],
    suitableConditionsTa: [
      "நுண்துளை செம்மண் அல்லது செம்மண் கலந்த வண்டல் அமைப்பு",
      "சற்று அமில அல்லது நடுநிலை pH (6.0 - 7.2)",
      "அதிக சூரிய வெளிச்சம் உள்ள பகுதிகளில் சிறந்த வளர்ச்சி",
      "பாஸ்பரஸ் மற்றும் ஜிப்சம் உரங்களுக்கு சிறந்த பலன் தரும்"
    ],
    growingGuidanceEn: [
      "Apply lime or dolomite if soil test indicates pH below 5.8",
      "Incorporate 200 kg gypsum per acre at 40 days for groundnut",
      "Maintain broad bed and furrow system to harvest rainwater in-situ",
      "Apply zinc sulphate and borax to prevent micronutrient deficiencies"
    ],
    growingGuidanceTa: [
      "மண் பரிசோதனையில் pH 5.8-க்கு குறைவாக இருந்தால் சுண்ணாம்பு இடவும்",
      "நிலக்கடலைக்கு 40-வது நாளில் ஏக்கருக்கு 200 கிலோ ஜிப்சம் இடவும்",
      "மழைநீரை நிலத்திலேயே சேமிக்க பாத்தி சால் முறையை அமைக்கவும்",
      "நுண்ணூட்ட குறைபாட்டைத் தடுக்க துத்தநாக சல்பேட் மற்றும் போராக்ஸ் இடவும்"
    ],
    dataSources: [
      {
        name: "TNAU Agritech Portal — Ragi (Finger Millet) Cultivation",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — ராகி / கேழ்வரகு சாகுபடி வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/agriculture/millets_ragi.html"
      },
      {
        name: "TNAU Agritech Portal — Redgram (Pigeon Pea) Production Guide",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — துவரை சாகுபடி முறைகள்",
        url: "https://agritech.tnau.ac.in/agriculture/CropProduction/Pulses/pulses_redgram.html"
      },
      {
        name: "TNAU Agritech Portal — Soil Management FAQ (Red Soil Aeration & Micronutrients)",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — செம்மண் மேலாண்மை வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/agriculture/agri_faqs_soil.html"
      }
    ]
  },

  alluvial: {
    soilNameEn: "Alluvial Soil",
    soilNameTa: "வண்டல் மண் / டெல்டா மண் (Alluvial Soil)",
    rankedCrops: [
      {
        rank: 1,
        isBestMatch: true,
        cropNameEn: "Rice (Paddy)",
        cropNameTa: "நெல் (Rice / Paddy)",
        fertilizerCropKey: "Rice",
        image: "/crops/rice.jpg",
        reasonEn: "Highest agricultural fertility from river silt deposit with abundant water retention.",
        reasonTa: "ஆற்று வண்டல் படிவுகளால் அதிக இயற்கை வளம் மற்றும் நீர் தேங்கும் திறன் கொண்ட முதன்மைப் பயிர்.",
        suitableSeasonEn: "Kharif / Samba",
        suitableSeasonTa: "காரிஃப் / சம்பா",
        growingDurationEn: "115 – 145 days",
        growingDurationTa: "115 – 145 நாட்கள்",
        waterRequirementEn: "High",
        waterRequirementTa: "அதிகம்",
        seedRateEn: "20 – 25 kg/acre",
        seedRateTa: "20 – 25 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "2 – 3 cm (puddled delta soil)",
          sowingDepthTa: "சேற்றுழவில் 2 – 3 செ.மீ ஆழம்",
          irrigationEn: "Continuous shallow standing water (2–4 cm)",
          irrigationTa: "தொடர்ச்சியான மேலோட்டமான நீர் வசதி",
          harvestTimeEn: "Dec – Feb",
          harvestTimeTa: "டிசம்பர் – பிப்ரவரி",
          averageYieldEn: "2.8 – 3.6 tons/acre",
          averageYieldTa: "2.8 – 3.6 டன்/ஏக்கர்"
        }
      },
      {
        rank: 2,
        isBestMatch: false,
        cropNameEn: "Sugarcane",
        cropNameTa: "கரும்பு (Sugarcane)",
        fertilizerCropKey: "Sugarcane",
        image: "/crops/sugarcane.jpg",
        reasonEn: "Deep organic silt layer supports heavy cane tonnage and high sucrose recovery.",
        reasonTa: "ஆழமான வண்டல் மண்ணில் தடிமனான கரும்புகள் உருவாகி அதிக சர்க்கரை அளவு தரும்.",
        suitableSeasonEn: "Annual",
        suitableSeasonTa: "ஆண்டுப் பயிர்",
        growingDurationEn: "300 – 360 days",
        growingDurationTa: "300 – 360 நாட்கள்",
        waterRequirementEn: "High",
        waterRequirementTa: "அதிகம்",
        seedRateEn: "6,000 – 7,500 setts/acre",
        seedRateTa: "6,000 – 7,500 கரணைகள்/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "8 – 10 cm in furrows",
          sowingDepthTa: "பார் சால் முறையில் 8-10 செ.மீ ஆழம்",
          irrigationEn: "Every 7–10 days during grand growth phase",
          irrigationTa: "வளர்ச்சி பருவத்தில் 7-10 நாட்களுக்கு ஒருமுறை",
          harvestTimeEn: "Jan – April",
          harvestTimeTa: "ஜனவரி – ஏப்ரல்",
          averageYieldEn: "50 – 60 tons/acre",
          averageYieldTa: "50 – 60 டன்/ஏக்கர்"
        }
      },
      {
        rank: 3,
        isBestMatch: false,
        cropNameEn: "Maize (Corn)",
        cropNameTa: "மக்காச்சோளம் (Maize / Corn)",
        fertilizerCropKey: "Maize",
        image: "/crops/maize.jpg",
        reasonEn: "Abundant potash and nitrogen reserves power exceptional cob development.",
        reasonTa: "வண்டல் மண்ணில் உள்ள இயற்கையான பொட்டாஷ் மற்றும் தழைச்சத்து கதிர்களை பெருக்க உதவும்.",
        suitableSeasonEn: "Kharif / Rabi",
        suitableSeasonTa: "காரிஃப் / ரபி",
        growingDurationEn: "95 – 110 days",
        growingDurationTa: "95 – 110 நாட்கள்",
        waterRequirementEn: "Medium",
        waterRequirementTa: "நடுத்தரம்",
        seedRateEn: "7 – 8 kg/acre",
        seedRateTa: "7 – 8 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "4 – 5 cm deep",
          sowingDepthTa: "4 – 5 செ.மீ ஆழம்",
          irrigationEn: "4 – 5 irrigations at critical flowering phases",
          irrigationTa: "பூக்கும் மற்றும் கதிர் பருவத்தில் 4-5 முறை பாசனம்",
          harvestTimeEn: "Nov – Dec / April",
          harvestTimeTa: "நவம்பர் – டிசம்பர் / ஏப்ரல்",
          averageYieldEn: "3.2 – 4.0 tons/acre",
          averageYieldTa: "3.2 – 4.0 டன்/ஏக்கர்"
        }
      }
    ],
    whyTheseCropsEn: [
      "Richest natural soil fertility replenished by river basins",
      "Optimum loam to silt clay ratio with abundant humus",
      "High cation exchange capacity ensures maximum fertilizer efficiency",
      "Historically the highest-yielding agro-ecological zone"
    ],
    whyTheseCropsTa: [
      "ஆற்றுப் படுகைகளால் புதுப்பிக்கப்படும் இயற்கை வளம்",
      "மக்கிய சத்துக்கள் நிறைந்த உகந்த வண்டல் களிமண் அமைப்பு",
      "இடப்படும் உரங்களை பயிர்கள் மிகத் திறமையாக உறிஞ்சும்",
      "வரலாற்று ரீதியாக அதிகபட்ச விளைச்சல் தரும் முதன்மை மண் மண்டலம்"
    ],
    suitableConditionsEn: [
      "Deep riverine silt with neutral pH (6.8 – 7.8)",
      "High water table and robust canal or tubewell irrigation access",
      "Rich in potash and phosphoric compounds",
      "Supports multi-crop annual rotations"
    ],
    suitableConditionsTa: [
      "ஆழமான ஆற்று வண்டல் மற்றும் நடுநிலை pH (6.8 - 7.8)",
      "நிலத்தடி நீர் மற்றும் கால்வாய் பாசன வசதிக்கு மிகவும் உகந்தது",
      "பொட்டாஷ் மற்றும் பாஸ்பரஸ் சத்துக்கள் நிறைந்தது",
      "ஆண்டிற்கு பல பயிர்கள் சுழற்சி செய்ய ஏற்றது"
    ],
    growingGuidanceEn: [
      "Maintain proper field bunding to prevent surface runoff of fertile silt",
      "Practice Azolla bio-fertilizer incorporation in paddy fields",
      "Rotate cereals with short-duration pulses (black gram / green gram)",
      "Monitor for stem borer and blast disease during high humidity periods"
    ],
    growingGuidanceTa: [
      "வளமான வண்டல் மண் அடித்துச் செல்லப்படாமல் இருக்க வரப்புகளை பலப்படுத்தவும்",
      "நெல் வயல்களில் அசோலா உயிரி உரத்தை பயன்படுத்தவும்",
      "தானியங்களுக்குப் பின் உளுந்து அல்லது பாசிப்பயறு சுழற்சி பயிரிடவும்",
      "அதிக ஈரப்பதம் இருக்கும் போது குருத்துப்பூச்சி மற்றும் குலைநோயைக் கண்காணிக்கவும்"
    ],
    dataSources: [
      {
        name: "TNAU Agritech Portal — Cauvery Delta Cropping Pattern & Crop Planning",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — காவேரி டெல்டா பயிர் திட்டம் மற்றும் திட்டமிடல்",
        url: "https://agritech.tnau.ac.in/agriculture/agri_agrometeorology_cropplanning5.html"
      },
      {
        name: "TNAU Agritech Portal — Paddy Main Field Preparation",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — நெல் வயல் தயாரிப்பு வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/expert_system/paddy/cultivationpractices1.html"
      },
      {
        name: "TNAU Agritech Portal — Blackgram (Rice Fallow Pulses) Cultivation",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — உளுந்து (நெல் தரிசு பயறு) சாகுபடி",
        url: "https://agritech.tnau.ac.in/agriculture/CropProduction/Pulses/agri_cropproduction_pluses_blackgram_index.html"
      }
    ]
  },

  laterite: {
    soilNameEn: "Laterite Soil",
    soilNameTa: "சரளை மண் / செம்பொறை மண் (Laterite Soil)",
    rankedCrops: [
      {
        rank: 1,
        isBestMatch: true,
        cropNameEn: "Banana",
        cropNameTa: "வாழை (Banana)",
        fertilizerCropKey: "Banana",
        image: "/crops/banana.jpg",
        reasonEn: "Thrives on elevated laterite terrain with high rainfall and good organic mulch.",
        reasonTa: "அதிக மழையளவு மற்றும் இயற்கை உரமிட்ட சரளை மண் மேட்டு நிலங்களில் சிறந்த விளைச்சல் தரும்.",
        suitableSeasonEn: "Round the year",
        suitableSeasonTa: "ஆண்டு முழுவதும்",
        growingDurationEn: "10 – 12 months",
        growingDurationTa: "10 – 12 மாதங்கள்",
        waterRequirementEn: "High",
        waterRequirementTa: "அதிகம்",
        seedRateEn: "1,600 – 2,000 suckers/acre",
        seedRateTa: "1,600 – 2,000 கன்றுகள்/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "50 x 50 x 50 cm pits filled with FYM & compost",
          sowingDepthTa: "தொழு உரம் நிரப்பிய 50 x 50 செ.மீ குழி நடவு",
          irrigationEn: "Basin or drip irrigation; moisture mulching essential",
          irrigationTa: "பாத்தி அல்லது சொட்டுநீர்; மூடாக்கு அவசியம்",
          harvestTimeEn: "10 – 12 months after planting",
          harvestTimeTa: "நட்ட 10-12 மாதங்களில்",
          averageYieldEn: "28 – 35 tons/acre",
          averageYieldTa: "28 – 35 டன்/ஏக்கர்"
        }
      },
      {
        rank: 2,
        isBestMatch: false,
        cropNameEn: "Turmeric",
        cropNameTa: "மஞ்சள் (Turmeric)",
        fertilizerCropKey: "Turmeric",
        image: "/crops/turmeric.jpg",
        reasonEn: "Requires well-drained porous lateritic loam enriched with farmyard manure for rhizome expansion.",
        reasonTa: "நீர் தேங்காத வடிகால் கொண்ட சரளை மண்ணில் கிழங்கு திரட்சியடைய தொழு உரத்துடன் வளரும்.",
        suitableSeasonEn: "Kharif",
        suitableSeasonTa: "காரிஃப்",
        growingDurationEn: "240 – 270 days",
        growingDurationTa: "240 – 270 நாட்கள்",
        waterRequirementEn: "Medium to High",
        waterRequirementTa: "நடுத்தரம் முதல் அதிகம்",
        seedRateEn: "800 – 1,000 kg/acre (Rhizomes)",
        seedRateTa: "800 – 1,000 கிலோ/ஏக்கர் (விதைக்கிழங்கு)",
        fullDetails: {
          sowingDepthEn: "5 – 7 cm on raised ridges",
          sowingDepthTa: "மேட்டுப்பாத்திகளில் 5 – 7 செ.மீ ஆழம்",
          irrigationEn: "Every 5–7 days in absence of rains",
          irrigationTa: "மழை இல்லாத போது 5-7 நாட்களுக்கு ஒருமுறை",
          harvestTimeEn: "Jan – March",
          harvestTimeTa: "ஜனவரி – மார்ச்",
          averageYieldEn: "8 – 11 tons/acre (Fresh)",
          averageYieldTa: "8 – 11 டன்/ஏக்கர் (பச்சை மஞ்சள்)"
        }
      },
      {
        rank: 3,
        isBestMatch: false,
        cropNameEn: "Ginger",
        cropNameTa: "இஞ்சி (Ginger)",
        fertilizerCropKey: "Ginger",
        image: "/crops/ginger.jpg",
        reasonEn: "Tolerates acidic laterite slope soils when provided with shade and thick green mulch.",
        reasonTa: "வடிகால் வசதியுள்ள சரிவான சரளை நிலங்களில் மூடாக்குடன் அதிக நறுமணத்துடன் விளையும்.",
        suitableSeasonEn: "Kharif",
        suitableSeasonTa: "காரிஃப்",
        growingDurationEn: "210 – 240 days",
        growingDurationTa: "210 – 240 நாட்கள்",
        waterRequirementEn: "Medium to High",
        waterRequirementTa: "நடுத்தரம் முதல் அதிகம்",
        seedRateEn: "600 – 750 kg/acre (Rhizomes)",
        seedRateTa: "600 – 750 கிலோ/ஏக்கர் (விதைக்கிழங்கு)",
        fullDetails: {
          sowingDepthEn: "4 – 5 cm deep with quick green leaf mulching",
          sowingDepthTa: "4-5 செ.மீ ஆழம் மற்றும் தழை மூடாக்கு",
          irrigationEn: "Frequent light sprinkler or drip irrigation",
          irrigationTa: "லேசான தெளிப்பு அல்லது சொட்டுநீர் பாசனம்",
          harvestTimeEn: "Dec – Feb",
          harvestTimeTa: "டிசம்பர் – பிப்ரவரி",
          averageYieldEn: "6 – 8 tons/acre",
          averageYieldTa: "6 – 8 டன்/ஏக்கர்"
        }
      }
    ],
    whyTheseCropsEn: [
      "Sloped lateritic topography prevents rhizome rot and standing water",
      "High natural iron and aluminum oxide resistance",
      "Responds dramatically to organic composting and lime correction",
      "Ideal for commercial plantation spices and fruit crops"
    ],
    whyTheseCropsTa: [
      "சரிவான சரளை நில அமைப்பு வேர் அழுகல் மற்றும் நீர் தேங்குவதைத் தடுக்கும்",
      "இரும்பு மற்றும் அலுமினிய தாதுக்கள் நிறைந்த மண் அமைப்பு",
      "இயற்கை தொழு உரம் மற்றும் சுண்ணாம்பு இடுவதற்கு சிறந்த பலன் தரும்",
      "வணிக நறுமணப் பயிர்கள் மற்றும் தோட்டக்கலை பழப் பயிர்களுக்கு ஏற்றது"
    ],
    suitableConditionsEn: [
      "Acidic soil profile (pH 4.8 – 6.0) with high leaching vulnerability",
      "High regional rainfall zones (Western & Eastern Ghats foothill zones)",
      "Excellent porosity with rapid gravitational drainage",
      "Requires active humus conservation against tropical weathering"
    ],
    suitableConditionsTa: [
      "அமிலத்தன்மை கொண்ட மண் (pH 4.8 - 6.0)",
      "அதிக மழைப்பொழிவு உள்ள மலை மற்றும் அடிவாரப் பகுதிகள்",
      "விரைவாக நீர் வடியும் நுண்துளை அமைப்பு",
      "மக்கிய சத்துக்களை தொடர்ந்து பாதுகாக்க வேண்டிய மண்"
    ],
    growingGuidanceEn: [
      "Apply agricultural lime or dolomite @ 1–2 tons/acre based on soil pH test",
      "Apply heavy organic mulch (leaves, straw) to prevent intense topsoil drying",
      "Provide supplemental phosphorus and rock phosphate near root zones",
      "Ensure ridge & furrow alignment across hill contours to stop soil erosion"
    ],
    growingGuidanceTa: [
      "மண் பரிசோதனைப்படி ஏக்கருக்கு 1-2 டன் சுண்ணாம்பு அல்லது டோலமைட் இடவும்",
      "மேல்மண் காயாமல் இருக்க காய்ந்த இலைகளால் கனமான மூடாக்கு போடவும்",
      "வேர்ப் பகுதியில் பாறை பாஸ்பேட் மற்றும் மணிச்சத்து உரங்களை இடவும்",
      "மண் அரிப்பைத் தடுக்க சரிவுக்கு குறுக்காக பாத்திகளை அமைக்கவும்"
    ],
    dataSources: [
      {
        name: "TNAU Agritech Portal — Turmeric Production Practices",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — மஞ்சள் சாகுபடி வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/horticulture/horti_spice%20crops_turmeric.html"
      },
      {
        name: "TNAU Agritech Portal — Ginger Cultivation Practices",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — இஞ்சி சாகுபடி நெறிமுறைகள்",
        url: "https://agritech.tnau.ac.in/horticulture/horti_spice%20crops_ginger.html"
      },
      {
        name: "TNAU Agritech Portal — Soil Management FAQ (Acid Soil Liming & Organic Matter)",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — அமில மண் மேலாண்மை வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/agriculture/agri_faqs_soil.html"
      }
    ]
  },

  silty: {
    soilNameEn: "Silty Soil",
    soilNameTa: "வண்டல் சேறு மண் (Silty Soil)",
    rankedCrops: [
      {
        rank: 1,
        isBestMatch: true,
        cropNameEn: "Wheat",
        cropNameTa: "கோதுமை (Wheat)",
        fertilizerCropKey: "Wheat",
        image: "/crops/wheat.jpg",
        reasonEn: "Fine, velvety silt texture retains optimal capillary moisture for deep tillering.",
        reasonTa: "மென்மையான வண்டல் துகள்கள் ஈரப்பதத்தை சீராகப் பிடித்து வைத்து அதிக கிளைப்புகள் தரும்.",
        suitableSeasonEn: "Rabi (Winter)",
        suitableSeasonTa: "ரபி (குளிர்காலம்)",
        growingDurationEn: "110 – 125 days",
        growingDurationTa: "110 – 125 நாட்கள்",
        waterRequirementEn: "Medium",
        waterRequirementTa: "நடுத்தரம்",
        seedRateEn: "40 – 45 kg/acre",
        seedRateTa: "40 – 45 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "4 – 5 cm deep",
          sowingDepthTa: "4 – 5 செ.மீ ஆழம்",
          irrigationEn: "4 – 5 irrigations (crown root & flowering stages)",
          irrigationTa: "முடிச்சு வேர் மற்றும் பூக்கும் பருவத்தில் 4-5 பாசனம்",
          harvestTimeEn: "March – April",
          harvestTimeTa: "மார்ச் – ஏப்ரல்",
          averageYieldEn: "2.0 – 2.5 tons/acre",
          averageYieldTa: "2.0 – 2.5 டன்/ஏக்கர்"
        }
      },
      {
        rank: 2,
        isBestMatch: false,
        cropNameEn: "Potato",
        cropNameTa: "உருளைக்கிழங்கு (Potato)",
        fertilizerCropKey: "Potato",
        image: "/crops/potato.jpg",
        reasonEn: "Smooth, friable silt provides zero mechanical resistance for uniform tuber expansion.",
        reasonTa: "இறுகாத மென்மையான வண்டல் மண்ணில் கிழங்குகள் உருண்டையாக தடையின்றி பெருக்கும்.",
        suitableSeasonEn: "Rabi (Winter)",
        suitableSeasonTa: "ரபி (குளிர்காலம்)",
        growingDurationEn: "90 – 110 days",
        growingDurationTa: "90 – 110 நாட்கள்",
        waterRequirementEn: "Medium",
        waterRequirementTa: "நடுத்தரம்",
        seedRateEn: "600 – 800 kg/acre (Seed tubers)",
        seedRateTa: "600 – 800 கிலோ/ஏக்கர் (விதைக்கிழங்கு)",
        fullDetails: {
          sowingDepthEn: "6 – 8 cm in ridges with earthing up at 30 days",
          sowingDepthTa: "பார் சால் முறையில் 6-8 செ.மீ ஆழம்; 30-ம் நாள் மண் அணைத்தல்",
          irrigationEn: "Light, frequent furrow irrigation",
          irrigationTa: "லேசான தொடர் பார் பாசனம்",
          harvestTimeEn: "Jan – Feb",
          harvestTimeTa: "ஜனவரி – பிப்ரவரி",
          averageYieldEn: "8 – 12 tons/acre",
          averageYieldTa: "8 – 12 டன்/ஏக்கர்"
        }
      },
      {
        rank: 3,
        isBestMatch: false,
        cropNameEn: "Green Gram (Moong)",
        cropNameTa: "பாசிப்பயறு (Green Gram / Moong)",
        fertilizerCropKey: "Green Gram",
        image: "/crops/green_gram.jpg",
        reasonEn: "Short duration pulse thrives on residual soil moisture in silty riverbanks.",
        reasonTa: "வண்டல் மண்ணின் எஞ்சிய ஈரப்பதத்தில் குறுகிய காலத்தில் அதிக பலன் தரும் பயறு வகை.",
        suitableSeasonEn: "Zaid / Summer / Rabi",
        suitableSeasonTa: "சையத் / கோடை / ரபி",
        growingDurationEn: "65 – 75 days",
        growingDurationTa: "65 – 75 நாட்கள்",
        waterRequirementEn: "Low",
        waterRequirementTa: "குறைவு",
        seedRateEn: "8 – 10 kg/acre",
        seedRateTa: "8 – 10 கிலோ/ஏக்கர்",
        fullDetails: {
          sowingDepthEn: "3 – 4 cm deep",
          sowingDepthTa: "3 – 4 செ.மீ ஆழம்",
          irrigationEn: "1 – 2 protective irrigations only",
          irrigationTa: "1-2 பாதுகாப்பு பாசனங்கள்",
          harvestTimeEn: "65 – 75 days after sowing",
          harvestTimeTa: "விதைத்த 65-75 நாட்களில்",
          averageYieldEn: "0.5 – 0.8 tons/acre",
          averageYieldTa: "0.5 – 0.8 டன்/ஏக்கர்"
        }
      }
    ],
    whyTheseCropsEn: [
      "High capillary moisture retention without heavy clay clodding",
      "Fine textured particles hold vital micronutrients securely",
      "Rapid seed germination and excellent early root anchoring",
      "Smooth harvest with clean root and tuber separation"
    ],
    whyTheseCropsTa: [
      "களிமண் போல் இறுகாமல் தேவையான ஈரப்பதத்தை சீராக வைத்திருக்கும்",
      "நுண்ணிய மண் துகள்கள் அத்தியாவசிய சத்துக்களை பிடித்து வைத்திருக்கும்",
      "விதைகள் விரைவாக முளைத்து வேர்கள் நன்கு ஊடுருவும்",
      "அறுவடையின் போது கிழங்குகள் மற்றும் வேர்கள் எளிதில் வெளியேறும்"
    ],
    suitableConditionsEn: [
      "Smooth river silt texture with high fertility index",
      "Neutral to slightly alkaline pH (6.8 – 7.6)",
      "Vulnerable to surface crusting if over-irrigated",
      "Responds exceptionally to organic matter incorporation"
    ],
    suitableConditionsTa: [
      "ஆற்று வண்டல் துகள்கள் மற்றும் அதிக இயற்கை வளம்",
      "நடுநிலை முதல் மிதமான கார நிலை (pH 6.8 - 7.6)",
      "அதிக நீர் பாய்ச்சினால் மேல்மண் இறுகும் வாய்ப்பு உள்ளதால் கவனம் தேவை",
      "இயற்கை தொழு உரத்திற்கு மிகச் சிறந்த விளைச்சல் தரும்"
    ],
    growingGuidanceEn: [
      "Avoid heavy flood irrigation that can cause surface crusting",
      "Incorporate compost or coarse organic material to maintain soil structure",
      "Perform shallow inter-cultivation to break capillary crust after rain",
      "Ensure timely harvest of tubers to avoid rot in high moisture silt"
    ],
    growingGuidanceTa: [
      "மேல்மண் இறுகுவதைத் தவிர்க்க வெள்ளப் பாசனத்தை தவிர்க்கவும்",
      "மண் இளக்கமாக இருக்க தொழு உரம் அல்லது மக்கிய உரம் இடவும்",
      "மழைக்குப் பின் மேல்மண் ஓட்டை உடைக்க லேசான களையெடுப்பு செய்யவும்",
      "ஈரப்பதம் அதிகமாகும் முன் கிழங்குகளை குறித்த காலத்தில் அறுவடை செய்யவும்"
    ],
    dataSources: [
      {
        name: "TNAU Agritech Portal — Potato Production Guide",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — உருளைக்கிழங்கு சாகுபடி வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/horticulture/horti_vegetables_potato.html"
      },
      {
        name: "TNAU Agritech Portal — Green Gram Cultivation Practices",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — பாசிப்பயறு சாகுபடி வழிகாட்டி",
        url: "https://agritech.tnau.ac.in/agriculture/CropProduction/Pulses/agri_cropproduction_pulses%20_%20index_green%20gram.html"
      },
      {
        name: "TNAU Agritech Portal — Soil Management FAQ (Silt Aeration & Crusting Management)",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழகம் — வண்டல் மண் காற்றோட்டம் மற்றும் மேலாண்மை",
        url: "https://agritech.tnau.ac.in/agriculture/agri_faqs_soil.html"
      }
    ]
  }
};

// Normalized soil alias lookup
function normalizeSoilKey(input) {
  if (!input) return 'clay';
  const clean = input.toString().toLowerCase().trim();
  if (clean.includes('clay')) return 'clay';
  if (clean.includes('black')) return 'black';
  if (clean.includes('loam')) return 'loamy';
  if (clean.includes('sand')) return 'sandy';
  if (clean.includes('red')) return 'red';
  if (clean.includes('alluv')) return 'alluvial';
  if (clean.includes('later')) return 'laterite';
  if (clean.includes('silt')) return 'silty';
  return 'clay'; // default fallback
}

// ============================================================================
// MAIN CROP RECOMMENDATION ENDPOINT
// ============================================================================
router.post('/recommend', async (req, res) => {
  try {
    const { soilType, language } = req.body;

    if (!soilType || !soilType.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please select a soil type to get crop recommendations.'
      });
    }

    const lang = language === 'ta' ? 'ta' : 'en';
    const soilKey = normalizeSoilKey(soilType);
    const agroKnowledge = SOIL_CROP_KNOWLEDGE_BASE[soilKey] || SOIL_CROP_KNOWLEDGE_BASE.clay;
    const autoAnalysis = getAgroClimaticAssessment(soilKey);

    // ========================================================================
    // GEMINI AI INTEGRATION (Grounded in Verified TNAU Agricultural Facts)
    // ========================================================================
    let geminiAdvisory = null;
    if (ai) {
      const topCropsList = agroKnowledge.rankedCrops.map(c => c.cropNameEn).join(', ');
      const prompt = `You are a Senior Agronomist at Tamil Nadu Agricultural University (TNAU).
The farmer has selected the following soil type:
- Soil Type: ${agroKnowledge.soilNameEn} (${soilKey})
- Agro-Climatic Season: ${autoAnalysis.seasonEn}
- Regional Temperature Normal: ${autoAnalysis.temperature}
- Regional Rainfall Normal: ${autoAnalysis.rainfall}
- Grounded Verified Best Match Crops: ${topCropsList}

Return a STRICT valid JSON object (no markdown, no backticks, pure JSON) with the following structure:
{
  "whyTheseCropsEn": [
    "Fact-based point 1 in English",
    "Fact-based point 2 in English",
    "Fact-based point 3 in English",
    "Fact-based point 4 in English"
  ],
  "whyTheseCropsTa": [
    "அதே காரணி தமிழில் புள்ளி 1",
    "அதே காரணி தமிழில் புள்ளி 2",
    "அதே காரணி தமிழில் புள்ளி 3",
    "அதே காரணி தமிழில் புள்ளி 4"
  ],
  "suitableConditionsEn": [
    "Agronomic condition 1 in English",
    "Agronomic condition 2 in English",
    "Agronomic condition 3 in English",
    "Agronomic condition 4 in English"
  ],
  "suitableConditionsTa": [
    "உகந்த சூழல் தமிழில் புள்ளி 1",
    "உகந்த சூழல் தமிழில் புள்ளி 2",
    "உகந்த சூழல் தமிழில் புள்ளி 3",
    "உகந்த சூழல் தமிழில் புள்ளி 4"
  ],
  "growingGuidanceEn": [
    "Practical farmer guidance 1 in English",
    "Practical farmer guidance 2 in English",
    "Practical farmer guidance 3 in English",
    "Practical farmer guidance 4 in English"
  ],
  "growingGuidanceTa": [
    "விவசாய வழிகாட்டுதல் தமிழில் புள்ளி 1",
    "விவசாய வழிகாட்டுதல் தமிழில் புள்ளி 2",
    "விவசாய வழிகாட்டுதல் தமிழில் புள்ளி 3",
    "விவசாய வழிகாட்டுதல் தமிழில் புள்ளி 4"
  ]
}`;

      geminiAdvisory = await callGeminiCropAdvisory(prompt);
    }

    // Blend Gemini insights or verified TNAU fallback
    const whyTheseCropsEn = (geminiAdvisory && Array.isArray(geminiAdvisory.whyTheseCropsEn) && geminiAdvisory.whyTheseCropsEn.length > 0)
      ? geminiAdvisory.whyTheseCropsEn
      : agroKnowledge.whyTheseCropsEn;

    const whyTheseCropsTa = (geminiAdvisory && Array.isArray(geminiAdvisory.whyTheseCropsTa) && geminiAdvisory.whyTheseCropsTa.length > 0)
      ? geminiAdvisory.whyTheseCropsTa
      : agroKnowledge.whyTheseCropsTa;

    const suitableConditionsEn = (geminiAdvisory && Array.isArray(geminiAdvisory.suitableConditionsEn) && geminiAdvisory.suitableConditionsEn.length > 0)
      ? geminiAdvisory.suitableConditionsEn
      : agroKnowledge.suitableConditionsEn;

    const suitableConditionsTa = (geminiAdvisory && Array.isArray(geminiAdvisory.suitableConditionsTa) && geminiAdvisory.suitableConditionsTa.length > 0)
      ? geminiAdvisory.suitableConditionsTa
      : agroKnowledge.suitableConditionsTa;

    const growingGuidanceEn = (geminiAdvisory && Array.isArray(geminiAdvisory.growingGuidanceEn) && geminiAdvisory.growingGuidanceEn.length > 0)
      ? geminiAdvisory.growingGuidanceEn
      : agroKnowledge.growingGuidanceEn;

    const growingGuidanceTa = (geminiAdvisory && Array.isArray(geminiAdvisory.growingGuidanceTa) && geminiAdvisory.growingGuidanceTa.length > 0)
      ? geminiAdvisory.growingGuidanceTa
      : agroKnowledge.growingGuidanceTa;

    // Standardized Official Data Sources with Verified URLs
    const dataSources = [
      {
        name: "TNAU Crop Production Guide",
        nameTa: "தமிழ்நாடு வேளாண் பல்கலைக்கழக பயிர் வழிகாட்டி (TNAU)",
        url: "https://agritech.tnau.ac.in/expert_system/paddy/index.html"
      },
      {
        name: "ICAR Agricultural Guidelines",
        nameTa: "இந்திய வேளாண் ஆராய்ச்சிக் கழகம் (ICAR) வழிகாட்டுதல்",
        url: "https://icar.org.in/"
      },
      {
        name: "State Agriculture Department",
        nameTa: "மாநில வேளாண்மைத் துறை வழிகாட்டல்கள்",
        url: "https://www.tnagrisnet.tn.gov.in/"
      },
      {
        name: "Verified regional crop databases",
        nameTa: "சரிபார்க்கப்பட்ட பிராந்திய பயிர் தரவுத்தளம்",
        url: "https://farmer.gov.in/"
      }
    ];

    // Build the primary recommended crop (Rank 1) for backward compatibility
    const bestCrop = agroKnowledge.rankedCrops[0];

    // Extract authenticated farmer ID if token provided
    let userId = null;
    const authHeader = req.headers['authorization'] || req.headers['x-auth-token'];
    if (authHeader) {
      try {
        const rawToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;
        const decoded = jwt.verify(rawToken, getJwtSecret());
        userId = decoded.user?.id || decoded.user?._id;
      } catch (tokenErr) { }
    }

    // Save to Database (safely with catch)
    try {
      const newRecommendation = new CropRecommendation({
        userId,
        soilType: agroKnowledge.soilNameEn,
        season: autoAnalysis.seasonEn,
        temperature: parseFloat(autoAnalysis.temperature) || 30,
        rainfall: 1000,
        recommendedCrop: bestCrop.cropNameEn,
        rankedCrops: agroKnowledge.rankedCrops,
        autoAnalysis: {
          season: autoAnalysis.seasonEn,
          temperature: autoAnalysis.temperature,
          rainfall: autoAnalysis.rainfall,
          sources: autoAnalysis.sourcesEn
        },
        suitableConditions: Array.isArray(suitableConditionsEn) ? suitableConditionsEn.join(' • ') : suitableConditionsEn,
        reasoning: Array.isArray(whyTheseCropsEn) ? whyTheseCropsEn.join(' • ') : whyTheseCropsEn,
        growingInformation: Array.isArray(growingGuidanceEn) ? growingGuidanceEn.join(' • ') : growingGuidanceEn
      });
      await newRecommendation.save().catch(e => console.log('Crop DB save notice:', e.message));
    } catch (saveErr) {
      console.log('Notice saving crop recommendation to DB:', saveErr.message);
    }

    logActivity(req, {
      userId,
      module: 'Crop Recommendation',
      action: `Queried Crop Recommendation for ${soilType} (${bestCrop.cropNameEn})`,
      status: 'Success',
      details: { soilType, recommendedCrop: bestCrop.cropNameEn, geminiPowered: Boolean(geminiAdvisory) }
    });

    return res.status(200).json({
      success: true,
      data: {
        soilType: soilKey,
        soilNameEn: agroKnowledge.soilNameEn,
        soilNameTa: agroKnowledge.soilNameTa,
        autoAnalysis: {
          season: lang === 'ta' ? autoAnalysis.seasonTa : autoAnalysis.seasonEn,
          seasonEn: autoAnalysis.seasonEn,
          seasonTa: autoAnalysis.seasonTa,
          seasonStatus: lang === 'ta' ? autoAnalysis.seasonStatusTa : autoAnalysis.seasonStatusEn,
          temperature: autoAnalysis.temperature,
          temperatureStatus: lang === 'ta' ? autoAnalysis.temperatureStatusTa : autoAnalysis.temperatureStatusEn,
          rainfall: autoAnalysis.rainfall,
          rainfallStatus: lang === 'ta' ? autoAnalysis.rainfallStatusTa : autoAnalysis.rainfallStatusEn,
          sources: lang === 'ta' ? autoAnalysis.sourcesTa : autoAnalysis.sourcesEn,
          sourcesStatus: lang === 'ta' ? autoAnalysis.sourcesStatusTa : autoAnalysis.sourcesStatusEn
        },
        rankedCrops: agroKnowledge.rankedCrops,
        whyTheseCrops: lang === 'ta' ? whyTheseCropsTa : whyTheseCropsEn,
        whyTheseCropsEn,
        whyTheseCropsTa,
        suitableConditions: lang === 'ta' ? suitableConditionsTa : suitableConditionsEn,
        suitableConditionsEn,
        suitableConditionsTa,
        growingGuidance: lang === 'ta' ? growingGuidanceTa : growingGuidanceEn,
        growingGuidanceEn,
        growingGuidanceTa,
        dataSources: (agroKnowledge.dataSources || dataSources).map(ds => ({
          name: lang === 'ta' ? ds.nameTa : ds.name,
          url: ds.url
        })),
        recommendedCrop: lang === 'ta' ? bestCrop.cropNameTa : bestCrop.cropNameEn,
        recommendedCropEn: bestCrop.cropNameEn,
        recommendedCropTa: bestCrop.cropNameTa,
        geminiPowered: Boolean(geminiAdvisory && geminiAdvisory.modelUsed)
      }
    });

  } catch (error) {
    console.error("Crop recommendation error:", error);
    res.status(500).json({
      success: false,
      message: 'Server error during crop recommendation',
      error: error.message
    });
  }
});

module.exports = router;