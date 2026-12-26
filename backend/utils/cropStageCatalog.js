/**
 * Crop-Specific Growth Stage Catalog & Calendar Date Helpers
 *
 * NOTE ON SOURCES & ESTIMATES:
 * Stage day ranges below are general agronomic planning estimates compiled for
 * scheduling assistance only. Exact crop phenology varies by cultivar, season,
 * climate, and irrigation. Users should treat all calculated stages and harvest
 * dates as configurable estimates unless explicitly confirmed by the farmer.
 */

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates strict YYYY-MM-DD format and real Gregorian calendar validity.
 */
function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return (
    utc.getUTCFullYear() === y &&
    utc.getUTCMonth() === m - 1 &&
    utc.getUTCDate() === d
  );
}

/**
 * Returns today's calendar date (YYYY-MM-DD) in Asia/Kolkata (IST, UTC+05:30).
 */
function getTodayDateString(now = new Date()) {
  const istMs = now.getTime() + 330 * 60 * 1000;
  const d = new Date(istMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Adds integer days to a YYYY-MM-DD string using UTC calendar arithmetic.
 */
function addDaysToDateString(dateStr, days) {
  if (!isValidDateString(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + Number(days || 0)));
  const ry = utc.getUTCFullYear();
  const rm = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const rd = String(utc.getUTCDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

/**
 * Returns whole calendar day difference (endDateStr - startDateStr).
 */
function diffCalendarDays(startDateStr, endDateStr) {
  if (!isValidDateString(startDateStr) || !isValidDateString(endDateStr)) return null;
  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const [ey, em, ed] = endDateStr.split('-').map(Number);
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  return Math.round((endMs - startMs) / (24 * 60 * 60 * 1000));
}

const STAGE_LABELS = {
  land_preparation: { en: 'Land Preparation', ta: 'நிலம் தயாரிப்பு' },
  sowing: { en: 'Sowing / Planting', ta: 'விதைப்பு / நடவு' },
  vegetative: { en: 'Vegetative', ta: 'வளர்ச்சி நிலை' },
  reproductive: { en: 'Reproductive', ta: 'பூக்கும் / கதிர் நிலை' },
  maturity: { en: 'Maturity', ta: 'முதிர்ச்சி நிலை' },
  harvest: { en: 'Harvest', ta: 'அறுவடை' }
};

function makeStages(ranges) {
  return ranges.map(([key, startDay, endDay]) => ({
    key,
    labelEn: STAGE_LABELS[key].en,
    labelTa: STAGE_LABELS[key].ta,
    startDay,
    endDay
  }));
}

const CROP_STAGE_TEMPLATES = {
  rice: {
    canonicalCrop: 'Rice',
    defaultDurationDays: 120,
    stages: makeStages([
      ['land_preparation', -10, -1],
      ['sowing', 0, 15],
      ['vegetative', 16, 55],
      ['reproductive', 56, 90],
      ['maturity', 91, 115],
      ['harvest', 116, 120]
    ])
  },
  maize: {
    canonicalCrop: 'Maize',
    defaultDurationDays: 105,
    stages: makeStages([
      ['land_preparation', -7, -1],
      ['sowing', 0, 10],
      ['vegetative', 11, 50],
      ['reproductive', 51, 80],
      ['maturity', 81, 100],
      ['harvest', 101, 105]
    ])
  },
  groundnut: {
    canonicalCrop: 'Groundnut',
    defaultDurationDays: 110,
    stages: makeStages([
      ['land_preparation', -7, -1],
      ['sowing', 0, 10],
      ['vegetative', 11, 35],
      ['reproductive', 36, 80],
      ['maturity', 81, 105],
      ['harvest', 106, 110]
    ])
  },
  cotton: {
    canonicalCrop: 'Cotton',
    defaultDurationDays: 160,
    stages: makeStages([
      ['land_preparation', -10, -1],
      ['sowing', 0, 12],
      ['vegetative', 13, 60],
      ['reproductive', 61, 120],
      ['maturity', 121, 150],
      ['harvest', 151, 160]
    ])
  },
  sugarcane: {
    canonicalCrop: 'Sugarcane',
    defaultDurationDays: 330,
    stages: makeStages([
      ['land_preparation', -14, -1],
      ['sowing', 0, 35],
      ['vegetative', 36, 180],
      ['reproductive', 181, 270],
      ['maturity', 271, 315],
      ['harvest', 316, 330]
    ])
  },
  tomato: {
    canonicalCrop: 'Tomato',
    defaultDurationDays: 95,
    stages: makeStages([
      ['land_preparation', -7, -1],
      ['sowing', 0, 14],
      ['vegetative', 15, 40],
      ['reproductive', 41, 70],
      ['maturity', 71, 88],
      ['harvest', 89, 95]
    ])
  },
  brinjal: {
    canonicalCrop: 'Brinjal',
    defaultDurationDays: 120,
    stages: makeStages([
      ['land_preparation', -7, -1],
      ['sowing', 0, 15],
      ['vegetative', 16, 50],
      ['reproductive', 51, 90],
      ['maturity', 91, 112],
      ['harvest', 113, 120]
    ])
  },
  onion: {
    canonicalCrop: 'Onion',
    defaultDurationDays: 100,
    stages: makeStages([
      ['land_preparation', -7, -1],
      ['sowing', 0, 12],
      ['vegetative', 13, 50],
      ['reproductive', 51, 78],
      ['maturity', 79, 95],
      ['harvest', 96, 100]
    ])
  },
  chilli: {
    canonicalCrop: 'Chilli',
    defaultDurationDays: 135,
    stages: makeStages([
      ['land_preparation', -7, -1],
      ['sowing', 0, 18],
      ['vegetative', 19, 55],
      ['reproductive', 56, 100],
      ['maturity', 101, 125],
      ['harvest', 126, 135]
    ])
  },
  wheat: {
    canonicalCrop: 'Wheat',
    defaultDurationDays: 120,
    stages: makeStages([
      ['land_preparation', -7, -1],
      ['sowing', 0, 12],
      ['vegetative', 13, 55],
      ['reproductive', 56, 90],
      ['maturity', 91, 114],
      ['harvest', 115, 120]
    ])
  },
  banana: {
    canonicalCrop: 'Banana',
    defaultDurationDays: 330,
    stages: makeStages([
      ['land_preparation', -14, -1],
      ['sowing', 0, 30],
      ['vegetative', 31, 200],
      ['reproductive', 201, 280],
      ['maturity', 281, 318],
      ['harvest', 319, 330]
    ])
  },
  coconut: {
    canonicalCrop: 'Coconut',
    defaultDurationDays: 365,
    stages: makeStages([
      ['land_preparation', -14, -1],
      ['sowing', 0, 45],
      ['vegetative', 46, 180],
      ['reproductive', 181, 290],
      ['maturity', 291, 350],
      ['harvest', 351, 365]
    ])
  },
  turmeric: {
    canonicalCrop: 'Turmeric',
    defaultDurationDays: 240,
    stages: makeStages([
      ['land_preparation', -10, -1],
      ['sowing', 0, 30],
      ['vegetative', 31, 130],
      ['reproductive', 131, 190],
      ['maturity', 191, 228],
      ['harvest', 229, 240]
    ])
  },
  blackgram: {
    canonicalCrop: 'Black Gram',
    defaultDurationDays: 70,
    stages: makeStages([
      ['land_preparation', -5, -1],
      ['sowing', 0, 8],
      ['vegetative', 9, 30],
      ['reproductive', 31, 52],
      ['maturity', 53, 65],
      ['harvest', 66, 70]
    ])
  },
  greengram: {
    canonicalCrop: 'Green Gram',
    defaultDurationDays: 65,
    stages: makeStages([
      ['land_preparation', -5, -1],
      ['sowing', 0, 7],
      ['vegetative', 8, 28],
      ['reproductive', 29, 48],
      ['maturity', 49, 60],
      ['harvest', 61, 65]
    ])
  }
};

const CROP_ALIASES = {
  paddy: 'rice',
  rice: 'rice',
  corn: 'maize',
  maize: 'maize',
  peanut: 'groundnut',
  groundnut: 'groundnut',
  cotton: 'cotton',
  sugarcane: 'sugarcane',
  tomato: 'tomato',
  brinjal: 'brinjal',
  eggplant: 'brinjal',
  onion: 'onion',
  chilli: 'chilli',
  chili: 'chilli',
  wheat: 'wheat',
  banana: 'banana',
  coconut: 'coconut',
  turmeric: 'turmeric',
  blackgram: 'blackgram',
  urad: 'blackgram',
  greengram: 'greengram',
  moong: 'greengram'
};

function resolveCropTemplateKey(cropName) {
  if (!cropName || typeof cropName !== 'string') return null;
  const cleaned = cropName.toLowerCase().replace(/[^a-z]/g, '');
  if (CROP_ALIASES[cleaned]) return CROP_ALIASES[cleaned];
  for (const [alias, target] of Object.entries(CROP_ALIASES)) {
    if (cleaned.includes(alias)) return target;
  }
  return null;
}

/**
 * Generates a configurable crop-specific stage timeline.
 * Scales stages proportionally when a custom duration is supplied.
 */
function getCropStageTemplate(cropName, customDurationDays) {
  const key = resolveCropTemplateKey(cropName);
  const base = key ? CROP_STAGE_TEMPLATES[key] : null;
  const baseDuration = base ? base.defaultDurationDays : 100;
  const targetDuration =
    Number(customDurationDays) > 0 ? Math.round(Number(customDurationDays)) : baseDuration;

  const baseStages = base
    ? base.stages
    : makeStages([
        ['land_preparation', -7, -1],
        ['sowing', 0, 10],
        ['vegetative', 11, 45],
        ['reproductive', 46, 75],
        ['maturity', 76, 94],
        ['harvest', 95, 100]
      ]);

  const scale = targetDuration / baseDuration;
  const stages = baseStages.map((st, idx) => {
    if (st.endDay < 0) return { ...st };
    const startDay = idx === 1 ? 0 : Math.max(0, Math.round(st.startDay * scale));
    const endDay =
      idx === baseStages.length - 1
        ? targetDuration
        : Math.max(startDay, Math.round(st.endDay * scale));
    return { ...st, startDay, endDay };
  });

  return {
    canonicalCrop: base ? base.canonicalCrop : (cropName || 'Custom Crop'),
    isCatalogMatched: Boolean(base),
    defaultDurationDays: targetDuration,
    stages,
    sourceNote: 'Configurable agronomic estimate (not cultivar-guaranteed)'
  };
}

/**
 * Computes estimated growth stage from sowingDate + stageTimeline.
 * Always marks estimated calculations as `isEstimated: true`.
 */
function computeGrowthStageStatus(cycle, referenceDateStr = getTodayDateString()) {
  const totalDays = Math.max(1, Number(cycle?.expectedDurationDays) || 100);
  const timeline =
    Array.isArray(cycle?.stageTimeline) && cycle.stageTimeline.length > 0
      ? cycle.stageTimeline
      : getCropStageTemplate(cycle?.cropName, totalDays).stages;

  const rawElapsed = diffCalendarDays(cycle?.sowingDate, referenceDateStr);
  const dayIndex = rawElapsed === null ? 0 : rawElapsed;
  const clampedDay = Math.max(0, Math.min(totalDays, dayIndex));
  const progressPct = Math.max(0, Math.min(100, Math.round((clampedDay / totalDays) * 100)));

  let estimated = timeline[timeline.length - 1];
  if (dayIndex < 0) {
    estimated = timeline[0];
  } else {
    const found = timeline.find((s) => dayIndex >= s.startDay && dayIndex <= s.endDay);
    if (found) estimated = found;
  }

  const isFarmerConfirmed = cycle?.stageSource === 'FarmerConfirmed' && Boolean(cycle?.observedStage);
  const confirmedObj = isFarmerConfirmed
    ? timeline.find((s) => s.key === cycle.observedStage) || {
        key: cycle.observedStage,
        labelEn: STAGE_LABELS[cycle.observedStage]?.en || cycle.observedStage,
        labelTa: STAGE_LABELS[cycle.observedStage]?.ta || cycle.observedStage
      }
    : null;

  return {
    dayIndex,
    clampedDay,
    totalDays,
    progressPct,
    estimatedStage: {
      key: estimated.key,
      labelEn: estimated.labelEn,
      labelTa: estimated.labelTa,
      isEstimated: true
    },
    activeStage: isFarmerConfirmed
      ? {
          key: confirmedObj.key,
          labelEn: confirmedObj.labelEn,
          labelTa: confirmedObj.labelTa,
          isEstimated: false,
          source: 'FarmerConfirmed'
        }
      : {
          key: estimated.key,
          labelEn: estimated.labelEn,
          labelTa: estimated.labelTa,
          isEstimated: true,
          source: 'Estimated'
        },
    stageSource: isFarmerConfirmed ? 'FarmerConfirmed' : 'Estimated'
  };
}

module.exports = {
  DATE_REGEX,
  STAGE_LABELS,
  CROP_STAGE_TEMPLATES,
  isValidDateString,
  getTodayDateString,
  addDaysToDateString,
  diffCalendarDays,
  getCropStageTemplate,
  computeGrowthStageStatus
};
