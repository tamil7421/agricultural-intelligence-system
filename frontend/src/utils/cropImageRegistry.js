/**
 * Crop Image Registry and Resolver
 * Provides verified local crop photographs, comprehensive multilingual synonyms (English/Tamil),
 * accessibility alt text, and Wikimedia Commons attribution.
 */

export const CROP_CATALOG = {
  banana: {
    id: 'banana',
    names: ['banana', 'plantain', 'வாழை', 'வாழைப்பழம்', 'வாழைக்காய்'],
    imageSrc: '/crops/banana.jpg',
    alt: 'Fresh green and yellow bananas on the stalk',
    altTa: 'புதிய வாழைப் பழங்கள்',
    attribution: 'Agricultural Intelligence System / Verified Media',
    license: 'CC BY-SA 4.0'
  },
  black_gram: {
    id: 'black_gram',
    names: ['black gram', 'blackgram', 'urad', 'urad dal', 'ulundu', 'உளுந்து', 'கருப்பு உளுந்து'],
    imageSrc: '/crops/black_gram.jpg',
    alt: 'Dried black gram lentils (Vigna mungo)',
    altTa: 'உளுந்தம் பருப்பு (கருப்பு உளுந்து)',
    attribution: 'Wikimedia Commons / CC BY-SA 4.0',
    license: 'CC BY-SA 4.0'
  },
  brinjal: {
    id: 'brinjal',
    names: ['brinjal', 'eggplant', 'aubergine', 'கத்தரி', 'கத்திரிக்காய்'],
    imageSrc: '/crops/brinjal.jpg',
    alt: 'Glossy purple brinjal eggplant growing on vine',
    altTa: 'புதிய ஊதா நிற கத்திரிக்காய்',
    attribution: 'Wikimedia Commons / CC BY-SA 3.0',
    license: 'CC BY-SA 3.0'
  },
  cabbage: {
    id: 'cabbage',
    names: ['cabbage', 'முட்டைக்கோஸ்', 'கோஸ்'],
    imageSrc: '/crops/cabbage.jpg',
    alt: 'Fresh green cabbage head with clean cross-section',
    altTa: 'புதிய பச்சை முட்டைக்கோஸ்',
    attribution: 'Wikimedia Commons / CC BY-SA 3.0',
    license: 'CC BY-SA 3.0'
  },
  carrot: {
    id: 'carrot',
    names: ['carrot', 'கேரட்'],
    imageSrc: '/crops/carrot.jpg',
    alt: 'Crisp orange carrots with green leafy stalks',
    altTa: 'புதிய ஆரஞ்சு கேரட்',
    attribution: 'Wikimedia Commons / CC BY-SA 3.0',
    license: 'CC BY-SA 3.0'
  },
  chilli: {
    id: 'chilli',
    names: ['chilli', 'chili', 'green chilli', 'red chilli', 'hot pepper', 'மிளகாய்', 'பச்சை மிளகாய்', 'சிவப்பு மிளகாய்'],
    imageSrc: '/crops/chilli.jpg',
    alt: 'Bright red and green farm chillies',
    altTa: 'புதிய கார மிளகாய்',
    attribution: 'Wikimedia Commons / CC BY-SA 3.0',
    license: 'CC BY-SA 3.0'
  },
  coconut: {
    id: 'coconut',
    names: ['coconut', 'தென்னை', 'தேங்காய்', 'இளநீர்'],
    imageSrc: '/crops/coconut.jpg',
    alt: 'Whole and cracked fresh coconuts showing rich white flesh',
    altTa: 'முழு மற்றும் உடைந்த புதிய தேங்காய்',
    attribution: 'Wikimedia Commons / CC BY-SA 3.0',
    license: 'CC BY-SA 3.0'
  },
  cotton: {
    id: 'cotton',
    names: ['cotton', 'raw cotton', 'பருத்தி'],
    imageSrc: '/crops/cotton.jpg',
    alt: 'Fluffy white cotton bolls ready for harvest',
    altTa: 'அறுவடைக்கு தயாரான வெள்ளை பருத்தி',
    attribution: 'Agricultural Intelligence System / Verified Media',
    license: 'CC BY-SA 4.0'
  },
  finger_millet: {
    id: 'finger_millet',
    names: ['finger millet', 'ragi', 'kelvaragu', 'கேழ்வரகு', 'ராகி'],
    imageSrc: '/crops/finger_millet.jpg',
    alt: 'Finger millet heads with mature red grain seeds',
    altTa: 'முதிர்ந்த கேழ்வரகு (ராகி) கதிர்',
    attribution: 'USDA ARS / Public Domain',
    license: 'Public Domain'
  },
  ginger: {
    id: 'ginger',
    names: ['ginger', 'இஞ்சி', 'சுக்கு'],
    imageSrc: '/crops/ginger.jpg',
    alt: 'Fresh ginger root rhizomes with clean skin',
    altTa: 'புதிய கார இஞ்சி வேர்க்கிழங்கு',
    attribution: 'Wikimedia Commons / CC BY-SA 4.0',
    license: 'CC BY-SA 4.0'
  },
  green_gram: {
    id: 'green_gram',
    names: ['green gram', 'greengram', 'mung', 'mung bean', 'moong dal', 'moong', 'பாசிப்பயறு', 'பாசிப்பருப்பு', 'பயறு'],
    imageSrc: '/crops/green_gram.jpg',
    alt: 'Sun-dried green gram mung beans',
    altTa: 'புதிய பாசிப்பயறு / பாசிப்பருப்பு',
    attribution: 'Wikimedia Commons / CC BY-SA 4.0',
    license: 'CC BY-SA 4.0'
  },
  groundnut: {
    id: 'groundnut',
    names: ['groundnut', 'peanut', 'நிலக்கடலை', 'வேர்க்கடலை', 'மணிலா பயிர்'],
    imageSrc: '/crops/groundnut.jpg',
    alt: 'Fresh harvested groundnuts in intact shells',
    altTa: 'புதிய நிலக்கடலை / வேர்க்கடலை',
    attribution: 'Agricultural Intelligence System / Verified Media',
    license: 'CC BY-SA 4.0'
  },
  maize: {
    id: 'maize',
    names: ['maize', 'corn', 'sweet corn', 'மக்காச்சோளம்', 'சோளம் (மக்கா)'],
    imageSrc: '/crops/maize.jpg',
    alt: 'Golden ripe corn on the cob harvest',
    altTa: 'பொன்னிற மக்காச்சோள கதிர்',
    attribution: 'Agricultural Intelligence System / Verified Media',
    license: 'CC BY-SA 4.0'
  },
  mango: {
    id: 'mango',
    names: ['mango', 'மாங்காய்', 'மாம்பழம்', 'மா'],
    imageSrc: '/crops/mango.jpg',
    alt: 'Fresh ripe tropical mango sliced showing succulent pulp',
    altTa: 'சுவையான பழுத்த மாம்பழம்',
    attribution: 'Wikimedia Commons / CC BY-SA 3.0',
    license: 'CC BY-SA 3.0'
  },
  onion: {
    id: 'onion',
    names: ['onion', 'shallot', 'red onion', 'வெங்காயம்', 'சின்ன வெங்காயம்', 'பெரிய வெங்காயம்'],
    imageSrc: '/crops/onion.jpg',
    alt: 'Fresh red farm onions with papery skin',
    altTa: 'புதிய சிவப்பு வெங்காயம்',
    attribution: 'Agricultural Intelligence System / Verified Media',
    license: 'CC BY-SA 4.0'
  },
  pearl_millet: {
    id: 'pearl_millet',
    names: ['pearl millet', 'bajra', 'kambu', 'கம்பு'],
    imageSrc: '/crops/pearl_millet.jpg',
    alt: 'Dense spike of pearl millet bajra during early grain fill',
    altTa: 'முதிர்ந்த கம்பு கதிர்',
    attribution: 'USDA ARS / Public Domain',
    license: 'Public Domain'
  },
  potato: {
    id: 'potato',
    names: ['potato', 'உருளைக்கிழங்கு', 'உருளை'],
    imageSrc: '/crops/potato.jpg',
    alt: 'Freshly harvested brown skin farm potatoes',
    altTa: 'புதிய உருளைக்கிழங்கு',
    attribution: 'Wikimedia Commons / CC BY-SA 4.0',
    license: 'CC BY-SA 4.0'
  },
  red_gram: {
    id: 'red_gram',
    names: ['red gram', 'pigeon pea', 'pigeonpea', 'toor dal', 'arhar', 'துவரம்பருப்பு', 'துவரை'],
    imageSrc: '/crops/red_gram.jpg',
    alt: 'Fresh pigeon peas (red gram) in green pod',
    altTa: 'புதிய துவரை / துவரம்பருப்பு',
    attribution: 'Wikimedia Commons / CC BY-SA 3.0',
    license: 'CC BY-SA 3.0'
  },
  rice: {
    id: 'rice',
    names: ['rice', 'paddy', 'grain', 'நெல்', 'அரிசி', 'பச்சரிசி', 'புழுங்கல் அரிசி'],
    imageSrc: '/crops/rice.jpg',
    alt: 'Golden paddy rice stalks ready for harvest',
    altTa: 'அறுவடைக்கு தயாரான பொன்னிற நெற்கதிர்',
    attribution: 'Agricultural Intelligence System / Verified Media',
    license: 'CC BY-SA 4.0'
  },
  sorghum: {
    id: 'sorghum',
    names: ['sorghum', 'jowar', 'cholam', 'சோளம்', 'வெள்ளை சோளம்'],
    imageSrc: '/crops/sorghum.jpg',
    alt: 'Sorghum bicolor grain panicle in agricultural field',
    altTa: 'முதிர்ந்த சோளக் கதிர்',
    attribution: 'Wikimedia Commons / CC BY-SA 3.0',
    license: 'CC BY-SA 3.0'
  },
  soybean: {
    id: 'soybean',
    names: ['soybean', 'soya bean', 'soya', 'சோயாபீன்ஸ்', 'சோயாபீன்', 'சோயா'],
    imageSrc: '/crops/soybean.jpg',
    alt: 'Healthy soybean plant with developing pods',
    altTa: 'சோயாபீன்ஸ் செடி மற்றும் காய்கள்',
    attribution: 'USDA ARS / Public Domain',
    license: 'Public Domain'
  },
  sugarcane: {
    id: 'sugarcane',
    names: ['sugarcane', 'sugar cane', 'கரும்பு'],
    imageSrc: '/crops/sugarcane.jpg',
    alt: 'Tall purple-green sugarcane stalks growing in field',
    altTa: 'வயலில் செழித்து வளரும் கரும்பு',
    attribution: 'Agricultural Intelligence System / Verified Media',
    license: 'CC BY-SA 4.0'
  },
  sunflower: {
    id: 'sunflower',
    names: ['sunflower', 'சூரியகாந்தி'],
    imageSrc: '/crops/sunflower.jpg',
    alt: 'Bright yellow sunflower against clear blue sky',
    altTa: 'மலர்ந்த மஞ்சள் சூரியகாந்தி மலர்',
    attribution: 'Wikimedia Commons / CC BY-SA 3.0',
    license: 'CC BY-SA 3.0'
  },
  tomato: {
    id: 'tomato',
    names: ['tomato', 'தக்காளி'],
    imageSrc: '/crops/tomato.jpg',
    alt: 'Ripe vibrant red farm tomatoes on the vine',
    altTa: 'செடியில் பழுத்த செந்நிற தக்காளி',
    attribution: 'Agricultural Intelligence System / Verified Media',
    license: 'CC BY-SA 4.0'
  },
  turmeric: {
    id: 'turmeric',
    names: ['turmeric', 'haldi', 'manjal', 'மஞ்சள்', 'விரலி மஞ்சள்', 'பச்சை மஞ்சள்'],
    imageSrc: '/crops/turmeric.jpg',
    alt: 'Fresh golden turmeric root rhizomes ready for market',
    altTa: 'புதிய விரலி மஞ்சள் கிழங்குகள்',
    attribution: 'Wikimedia Commons / CC BY-SA 4.0',
    license: 'CC BY-SA 4.0'
  },
  watermelon: {
    id: 'watermelon',
    names: ['watermelon', 'தர்பூசணி', 'தண்ணீர் பழம்'],
    imageSrc: '/crops/watermelon.jpg',
    alt: 'Large green striped watermelon growing on organic farm',
    altTa: 'இயற்கை பண்ணையில் விளைந்த தர்பூசணி',
    attribution: 'Wikimedia Commons / CC BY-SA 3.0',
    license: 'CC BY-SA 3.0'
  },
  wheat: {
    id: 'wheat',
    names: ['wheat', 'கோதுமை'],
    imageSrc: '/crops/wheat.jpg',
    alt: 'Amber wheat ears glowing in sunlight',
    altTa: 'சூரிய ஒளியில் ஒளிரும் தங்க கோதுமை',
    attribution: 'Agricultural Intelligence System / Verified Media',
    license: 'CC BY-SA 4.0'
  }
};

export const CROP_PLACEHOLDER = {
  id: 'placeholder',
  imageSrc: '/crops/crop_placeholder.svg',
  alt: 'Crop image unavailable',
  altTa: 'பயிர் படம் கிடைக்கவில்லை',
  attribution: 'Agricultural Intelligence System',
  license: 'System Asset',
  isPlaceholder: true
};

/**
 * Normalizes an input string for matching against crop catalog names
 */
export function normalizeCropName(name) {
  if (!name || typeof name !== 'string') return '';
  return name
    .toLowerCase()
    .replace(/[_-]/g, ' ')
    .replace(/[^\w\s\u0B80-\u0BFF]/g, '') // keep letters, numbers, spaces, and Tamil unicode
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Resolves a crop name (English or Tamil) to its verified image and metadata.
 * Returns CROP_PLACEHOLDER if no genuine match is found.
 */
export function getCropImage(cropName, preferredLang = 'en') {
  const norm = normalizeCropName(cropName);
  if (!norm) return { ...CROP_PLACEHOLDER, isPlaceholder: true };

  // 1. Direct match on id
  if (CROP_CATALOG[norm]) {
    const item = CROP_CATALOG[norm];
    return {
      id: item.id,
      imageSrc: item.imageSrc,
      alt: preferredLang === 'ta' && item.altTa ? item.altTa : item.alt,
      attribution: item.attribution,
      license: item.license,
      isPlaceholder: false
    };
  }

  // 2. Exact match against registered aliases
  for (const item of Object.values(CROP_CATALOG)) {
    for (const alias of item.names) {
      if (normalizeCropName(alias) === norm) {
        return {
          id: item.id,
          imageSrc: item.imageSrc,
          alt: preferredLang === 'ta' && item.altTa ? item.altTa : item.alt,
          attribution: item.attribution,
          license: item.license,
          isPlaceholder: false
        };
      }
    }
  }

  // 3. Substring / Token match (e.g. "hybrid tomato", "organic wheat flour", "மஞ்சள் தூள்")
  for (const item of Object.values(CROP_CATALOG)) {
    for (const alias of item.names) {
      const normAlias = normalizeCropName(alias);
      if (normAlias.length >= 3) {
        // match whole word or contains
        const regex = new RegExp(`(^|\\s)${normAlias}(\\s|$)`, 'i');
        if (regex.test(norm) || norm.includes(normAlias)) {
          return {
            id: item.id,
            imageSrc: item.imageSrc,
            alt: preferredLang === 'ta' && item.altTa ? item.altTa : item.alt,
            attribution: item.attribution,
            license: item.license,
            isPlaceholder: false
          };
        }
      }
    }
  }

  // Fallback to neutral placeholder
  return {
    ...CROP_PLACEHOLDER,
    alt: preferredLang === 'ta' ? CROP_PLACEHOLDER.altTa : CROP_PLACEHOLDER.alt,
    isPlaceholder: true
  };
}

/**
 * Safe image fallback helper for <img> elements:
 * <img src={img.imageSrc} alt={img.alt} onError={handleCropImageError} />
 */
export function handleCropImageError(e) {
  if (e?.target && e.target.src !== CROP_PLACEHOLDER.imageSrc) {
    e.target.onerror = null; // Prevent infinite error loop
    e.target.src = CROP_PLACEHOLDER.imageSrc;
  }
}

export default getCropImage;
