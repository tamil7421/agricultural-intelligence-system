const express = require('express');
const router = express.Router();

/**
 * Real-Time Multi-Tier Agricultural Advisory Engine
 * Evaluates real-time microclimate parameters (Temp, Humidity, Wind, Rain)
 */
function evaluateAdvisoryRules({ temp, humidity, windSpeed, condition, rainChance }) {
  const advisories = [];
  const t = parseFloat(temp) || 0;
  const h = parseFloat(humidity) || 0;
  const w = parseFloat(windSpeed) || 0;
  const rc = parseFloat(rainChance) || 0;
  const cond = (condition || '').toLowerCase();

  const isRaining = cond.includes('rain') || cond.includes('drizzle') || rc > 50;
  const isThunderstorm = cond.includes('thunderstorm') || cond.includes('heavy');
  const isHighWind = w > 15;

  // ==========================================
  // 1. SPRAYING & WIND ADVISORIES
  // ==========================================
  if ((isRaining || isThunderstorm) && isHighWind) {
    advisories.push({
      ruleId: 'MULTI_RAIN_WIND',
      category: 'Spraying Precaution',
      severity: 'Warning',
      messageEn: `High winds (${w} km/h) and expected rain detected. Do not spray today to prevent drift and wash-off.`,
      messageTa: `பலத்த காற்று (${w} km/h) மற்றும் மழை எதிர்பார்க்கப்படுகிறது. மருந்து வீணாவதைத் தவிர்க்க இன்று தெளிக்க வேண்டாம்.`,
      reasonEn: 'Wind causes spray drift and rain immediately washes away applied chemicals.',
      reasonTa: 'காற்று மருந்தை சிதறடிக்கும் மற்றும் மழை உடனடியாக ரசாயனங்களை கழுவிவிடும்.',
      triggeredConditionEn: `Wind: ${w} km/h, Rain/Condition: ${condition || 'Rain'}`,
      triggeredConditionTa: `காற்று: ${w} km/h, வானிலை: மழை`
    });
  } else if (isHighWind) {
    advisories.push({
      ruleId: 'WIND_01',
      category: 'Spraying Precaution',
      severity: 'Warning',
      messageEn: `Strong wind detected (${w} km/h). Avoid chemical spraying to prevent drift to adjacent fields.`,
      messageTa: `பலத்த காற்று (${w} km/h) வீசுகிறது. மருந்து காற்றில் பரவுவதைத் தவிர்க்க தெளிப்பதைத் தவிர்க்கவும்.`,
      reasonEn: 'Wind drift reduces application accuracy and risks contaminating surrounding areas.',
      reasonTa: 'காற்றின் வேகம் மருந்தின் துல்லியத்தை குறைத்து சுற்றியுள்ள பகுதிகளை மாசுபடுத்துகிறது.',
      triggeredConditionEn: `Wind Speed: ${w} km/h`,
      triggeredConditionTa: `காற்றின் வேகம்: ${w} km/h`
    });
  } else if (isRaining) {
    advisories.push({
      ruleId: 'RAIN_01',
      category: 'Spraying Precaution',
      severity: 'Warning',
      messageEn: 'Rain is expected. Postpone pesticide and foliar fertilizer spraying until the weather clears.',
      messageTa: 'மழை எதிர்பார்க்கப்படுகிறது. வானிலை சீராகும் வரை பூச்சிக்கொல்லி மற்றும் உரம் தெளிப்பதைத் தள்ளிவைக்கவும்.',
      reasonEn: 'Precipitation washes off foliar chemicals before absorption.',
      reasonTa: 'மழைநீர், பயிர்கள் உறிஞ்சும் முன் ரசாயனங்களை கழுவிவிடும்.',
      triggeredConditionEn: `Condition: ${condition}, Rain Chance: ${rc}%`,
      triggeredConditionTa: `வானிலை: மழை, மழை வாய்ப்பு: ${rc}%`
    });
  }

  // ==========================================
  // 2. DYNAMIC REAL-TIME DISEASE RISK TIERS
  // ==========================================
  if (h >= 85 && (isRaining || rc > 40)) {
    // Tier A: Extreme Moisture + Rain = Severe Blight / Blast Risk
    advisories.push({
      ruleId: 'DIS_SEVERE_FUNGAL',
      category: 'Disease Risk',
      severity: 'Critical',
      messageEn: `High fungal disease alert! Saturated humidity (${h}%) and wet leaves strongly favor leaf blast, late blight, and damping-off. Inspect crops immediately.`,
      messageTa: `தீவிர பூஞ்சை நோய் எச்சரிக்கை! அதிக ஈரப்பதம் (${h}%) மற்றும் ஈரமான இலைகள் இலைக்கருகல் மற்றும் அழுகல் நோய்களைத் தூண்டும். பயிர்களை உடனே கண்காணிக்கவும்.`,
      reasonEn: 'Prolonged leaf wetness with humidity > 85% enables rapid fungal spore germination.',
      reasonTa: '85% க்கு மேல் ஈரப்பதத்துடன் கூடிய இலைகளின் ஈரம் பூஞ்சை வித்துக்களை வேகமாக வளர்க்கிறது.',
      triggeredConditionEn: `Humidity: ${h}%, Rainfall/Wet foliage`,
      triggeredConditionTa: `ஈரப்பதம்: ${h}%, மழை/ஈரமான இலைகள்`
    });
  } else if (t >= 30 && h >= 75) {
    // Tier B: Warm + High Humidity = Bacterial Rot & Sheath Blight
    advisories.push({
      ruleId: 'DIS_WARM_BACTERIAL',
      category: 'Disease Risk',
      severity: 'Warning',
      messageEn: `Warm (${t}°C) and humid (${h}%) microclimate elevates bacterial wilt and sheath blight risks. Avoid excessive nitrogen fertilizers.`,
      messageTa: `வெப்பமான (${t}°C) மற்றும் ஈரப்பதமான (${h}%) சூழல் பாக்டீரியா வாடல் மற்றும் உறை அழுகல் அபாயத்தை அதிகரிக்கும். அதிக தழைச்சத்தை தவிர்க்கவும்.`,
      reasonEn: 'High ambient temperature coupled with moisture accelerates bacterial multiplication in crop tissues.',
      reasonTa: 'அதிக வெப்பநிலையும் ஈரப்பதமும் பயிர் திசுக்களில் பாக்டீரியா பெருக்கத்தை துரிதப்படுத்துகின்றன.',
      triggeredConditionEn: `Temperature: ${t}°C, Humidity: ${h}%`,
      triggeredConditionTa: `வெப்பநிலை: ${t}°C, ஈரப்பதம்: ${h}%`
    });
  } else if (h >= 75) {
    // Tier C: Moderate Humidity = Mildew / Rust Risk
    advisories.push({
      ruleId: 'DIS_MODERATE_MILDEW',
      category: 'Disease Risk',
      severity: 'Advisory',
      messageEn: `Elevated humidity (${h}%) may increase the risk of downy mildew and leaf rust. Monitor lower leaf surfaces and maintain aeration.`,
      messageTa: `அதிகரித்த ஈரப்பதம் (${h}%) கீழ் இலைகளில் பூஞ்சை மற்றும் துரு நோய் அபாயத்தை ஏற்படுத்தலாம். காற்றோட்டத்தை பராமரிக்கவும்.`,
      reasonEn: 'Relative humidity between 75% and 85% creates a receptive environment for airborne fungal spores.',
      reasonTa: '75% முதல் 85% வரையிலான ஈரப்பதம் காற்றில் பரவும் பூஞ்சை வித்துகளுக்கு சாதகமான சூழலை உருவாக்குகிறது.',
      triggeredConditionEn: `Humidity: ${h}%`,
      triggeredConditionTa: `ஈரப்பதம்: ${h}%`
    });
  } else if (t >= 32 && h < 55) {
    // Tier D: Hot & Dry = Sucking Pest Risk
    advisories.push({
      ruleId: 'PEST_DRY_HEAT',
      category: 'Disease Risk', // Categorized here to map nicely to your UI
      severity: 'Advisory',
      messageEn: `Dry and hot conditions (${t}°C, ${h}% humidity) increase the activity of sucking pests (thrips and mites). Check fresh tender shoots.`,
      messageTa: `வறண்ட வெப்ப நிலை (${t}°C, ${h}% ஈரப்பதம்) இலைப்பேன் மற்றும் அசுவினி போன்ற சாறு உறிஞ்சும் பூச்சிகளை அதிகரிக்கும். தளிர்களை கண்காணிக்கவும்.`,
      reasonEn: 'Low humidity and warmth accelerate reproduction cycles of mites and thrips.',
      reasonTa: 'குறைந்த ஈரப்பதம் மற்றும் வெப்பம் சிலந்தி மற்றும் பேன்களின் இனப்பெருக்கத்தை துரிதப்படுத்துகின்றன.',
      triggeredConditionEn: `Temperature: ${t}°C, Humidity: ${h}%`,
      triggeredConditionTa: `வெப்பநிலை: ${t}°C, ஈரப்பதம்: ${h}%`
    });
  } else {
    // Tier E: Safe / Low Disease Risk
    advisories.push({
      ruleId: 'DIS_LOW_RISK',
      category: 'General Farming',
      severity: 'Normal',
      messageEn: `Disease risk is currently low. Humidity (${h}%) and temperature (${t}°C) are within safe, manageable thresholds.`,
      messageTa: `தற்போது நோய் அபாயம் குறைவாக உள்ளது. ஈரப்பதம் (${h}%) மற்றும் வெப்பநிலை (${t}°C) பாதுகாப்பான வரம்பிற்குள் உள்ளன.`,
      reasonEn: 'Current weather metrics do not satisfy pathogenic threshold triggers.',
      reasonTa: 'தற்போதைய வானிலை அளவீடுகள் நோய்க்கிருமி தாக்கத்திற்கான வரம்புகளை எட்டவில்லை.',
      triggeredConditionEn: `Humidity: ${h}%, Temp: ${t}°C`,
      triggeredConditionTa: `ஈரப்பதம்: ${h}%, வெப்பநிலை: ${t}°C`
    });
  }

  // ==========================================
  // 3. TEMPERATURE & IRRIGATION MANAGEMENT
  // ==========================================
  if (t >= 38) {
    advisories.push({
      ruleId: 'TEMP_02',
      category: 'Extreme Weather Warning',
      severity: 'Critical',
      messageEn: `Severe heat stress (${t}°C). Irrigate during evening hours to maintain root-zone moisture and prevent blossom drop.`,
      messageTa: `கடுமையான வெப்ப அழுத்தம் (${t}°C). பூக்கள் உதிர்வதைத் தடுக்கவும் வேர் ஈரப்பதத்தை காக்கவும் மாலை வேளையில் நீர்ப்பாசனம் செய்யவும்.`,
      reasonEn: 'High ambient temperature causes intense evapotranspiration and physiological stress.',
      reasonTa: 'அதிக வெப்பநிலை தீவிர ஆவியாதல் மற்றும் பயிர் அழுத்தத்தை ஏற்படுத்துகிறது.',
      triggeredConditionEn: `Temperature: ${t}°C`,
      triggeredConditionTa: `வெப்பநிலை: ${t}°C`
    });
  } else if (t >= 34) {
    advisories.push({
      ruleId: 'TEMP_01',
      category: 'Irrigation & Spraying',
      severity: 'Advisory',
      messageEn: `High temperature (${t}°C) detected. Avoid foliar chemical application during peak midday sunshine.`,
      messageTa: `அதிக வெப்பநிலை (${t}°C). நண்பகல் உச்ச வெயிலில் இலைவழி மருந்து தெளிப்பதைத் தவிர்க்கவும்.`,
      reasonEn: 'Midday spraying in direct sunlight can cause droplet crystallization and scorch leaves.',
      reasonTa: 'நண்பகல் வெயிலில் மருந்து தெளிப்பது இலைகளை கருகச் செய்யும்.',
      triggeredConditionEn: `Temperature: ${t}°C`,
      triggeredConditionTa: `வெப்பநிலை: ${t}°C`
    });
  }

  // ==========================================
  // 4. SORT BY SEVERITY
  // ==========================================
  const priorityOrder = { 'Critical': 1, 'Warning': 2, 'Advisory': 3, 'Normal': 4 };
  advisories.sort((a, b) => priorityOrder[a.severity] - priorityOrder[b.severity]);

  return advisories;
}

// POST endpoint for evaluating agricultural advisory rules
router.post('/', (req, res) => {
  try {
    const { temp, humidity, windSpeed, condition, rainChance } = req.body;

    const advisories = evaluateAdvisoryRules({
      temp,
      humidity,
      windSpeed,
      condition,
      rainChance
    });

    return res.status(200).json({
      success: true,
      count: advisories.length,
      advisories
    });
  } catch (error) {
    console.error('Advisory API Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to evaluate agricultural advisory rules.'
    });
  }
});

module.exports = router;