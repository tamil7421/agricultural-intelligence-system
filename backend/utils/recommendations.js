const recommendationsData = {
  en: {
    "Healthy / Not Detected": {
      symptoms: [
        "Vibrant green leaves with no visible lesions or spots",
        "Normal foliage growth and healthy stem structure"
      ],
      causes: [
        "Optimal nutrient availability and balanced watering",
        "Favorable environmental and soil conditions"
      ],
      treatments: [
        "No chemical or organic fungicide treatment required",
        "Continue regular irrigation and nutrient schedule"
      ],
      prevention: [
        "Maintain consistent soil moisture without overwatering",
        "Ensure adequate sunlight and proper spacing between plants",
        "Inspect leaves weekly for early signs of pests or discoloration"
      ],
      precautions: [
        "Avoid excess nitrogen fertilizers which can attract sucking pests",
        "Ensure proper drainage to prevent root rot during rainy periods"
      ]
    },
    "Early Blight": {
      symptoms: [
        "Dark brown to black spots with concentric rings on older leaves",
        "Yellowing around spots leading to premature leaf drop"
      ],
      causes: [
        "Fungal pathogen (Alternaria solani)",
        "Warm temperatures combined with high humidity and wet foliage"
      ],
      treatments: [
        "Apply Mancozeb 75% WP @ 2.5 g/litre of water or Copper Oxychloride",
        "Spray in the early morning or evening; repeat after 10-14 days if needed"
      ],
      prevention: [
        "Practice crop rotation with non-solanaceous crops for 2-3 years",
        "Use drip irrigation instead of overhead watering to keep foliage dry",
        "Mulch soil around the base to prevent fungal spores from splashing"
      ],
      precautions: [
        "Remove and safely destroy infected lower leaves",
        "Sterilize pruning tools between plants to prevent spreading"
      ]
    },
    "Late Blight": {
      symptoms: [
        "Water-soaked, dark lesions on leaf tips and margins",
        "White fungal growth on leaf undersides in humid conditions"
      ],
      causes: [
        "Oomycete pathogen (Phytophthora infestans)",
        "Cool, wet, and high humidity weather conditions"
      ],
      treatments: [
        "Apply Metalaxyl + Mancozeb @ 2 g/litre of water immediately upon detection",
        "Follow up with systemic fungicides as per agricultural officer guidance"
      ],
      prevention: [
        "Use certified disease-free seeds and resistant crop varieties",
        "Ensure excellent field drainage and avoid overhead sprinkler irrigation"
      ],
      precautions: [
        "Eradicate and burn heavily infected plants to stop rapid field spread",
        "Do not compost infected plant debris"
      ]
    },
    "Leaf Curl": {
      symptoms: [
        "Upward or downward curling and puckering of leaves",
        "Stunted plant growth, thickened leaves, and reduced fruit set"
      ],
      causes: [
        "Viral infection transmitted primarily by Whiteflies (Bemisia tabaci)"
      ],
      treatments: [
        "Spray Neem Oil @ 5 ml per litre of water with a mild surfactant",
        "Apply recommended insecticide (e.g., Imidacloprid) to control whitefly vectors"
      ],
      prevention: [
        "Install yellow sticky traps across the field (10-15 traps per acre)",
        "Use reflective silver mulch to repel whitefly populations"
      ],
      precautions: [
        "Uproot and destroy severely infected plants during early growth",
        "Do not smoke or use tobacco products near plants to prevent viral spread"
      ]
    },
    "default": {
      symptoms: [
        "Unspecified leaf discoloration, spotting, or growth irregularity"
      ],
      causes: [
        "Environmental stress, nutrient deficiency, or fungal/bacterial pathogens"
      ],
      treatments: [
        "Apply broad-spectrum organic bio-fungicide (e.g., Trichoderma viride or Neem extract)",
        "Consult local agricultural extension officer with a physical sample"
      ],
      prevention: [
        "Maintain balanced N-P-K fertilization and appropriate soil pH",
        "Ensure proper plant spacing for air circulation and adequate drainage"
      ],
      precautions: [
        "Isolate affected sections of the field where possible",
        "Avoid working in the field when leaves are wet"
      ]
    }
  },
  ta: {
    "Healthy / Not Detected": {
      symptoms: [
        "புள்ளிகள் அல்லது காயங்கள் இல்லாத பசுமையான இலைகள்",
        "சாதாரண இலை வளர்ச்சி மற்றும் ஆரோக்கியமான தண்டு அமைப்பு"
      ],
      causes: [
        "உகந்த ஊட்டச்சத்து கிடைப்பது மற்றும் சீரான நீர்ப்பாசனம்",
        "சாதகமான சுற்றுச்சூழல் மற்றும் மண் நிலைமைகள்"
      ],
      treatments: [
        "இரசாயன அல்லது இயற்கை பூஞ்சைக் கொல்லி சிகிச்சை தேவையில்லை",
        "வழக்கமான நீர்ப்பாசனம் மற்றும் ஊட்டச்சத்து முறையைத் தொடரவும்"
      ],
      prevention: [
        "அதிகப்படியான நீர்ப்பாசனத்தைத் தவிர்த்து, மண்ணின் ஈரப்பதத்தை சீராக பராமரிக்கவும்",
        "போதுமான சூரிய ஒளி மற்றும் செடிகளுக்கு இடையே சரியான இடைவெளியை உறுதி செய்யவும்",
        "பூச்சிகள் அல்லது நிறமாற்றத்தின் ஆரம்ப அறிகுறிகளுக்கு வாரந்தோறும் இலைகளை பரிசோதிக்கவும்"
      ],
      precautions: [
        "சாறு உறிஞ்சும் பூச்சிகளை ஈர்க்கும் அதிகப்படியான நைட்ரஜன் உரங்களைத் தவிர்க்கவும்",
        "மழைக்காலத்தில் வேர் அழுகுவதைத் தடுக்க சரியான வடிகால் வசதியை உறுதி செய்யவும்"
      ]
    },
    "Early Blight": {
      symptoms: [
        "பழைய இலைகளில் வட்ட வளையங்களுடன் அடர் பழுப்பு முதல் கருப்பு நிறப் புள்ளிகள்",
        "புள்ளிகளைச் சுற்றி மஞ்சள் நிறமாக மாறுவதால் இலைகள் முன்கூட்டியே உதிர்ந்துவிடும்"
      ],
      causes: [
        "பூஞ்சை கிருமி (Alternaria solani)",
        "அதிக ஈரப்பதம் மற்றும் ஈரமான இலைகளுடன் கூடிய வெப்பமான வெப்பநிலை"
      ],
      treatments: [
        "ஒரு லிட்டர் தண்ணீருக்கு 2.5 கிராம் மாங்கோசெப் 75% WP அல்லது காப்பர் ஆக்ஸிகுளோரைடு பயன்படுத்தவும்",
        "காலை அல்லது மாலை வேளையில் தெளிக்கவும்; தேவைப்பட்டால் 10-14 நாட்களுக்குப் பிறகு மீண்டும் செய்யவும்"
      ],
      prevention: [
        "2-3 ஆண்டுகளுக்கு மற்ற பயிர்களுடன் பயிர் சுழற்சியை மேற்கொள்ளவும்",
        "இலைகள் ஈரமாகாமல் இருக்க தெளிப்பு நீர் பாசனத்திற்குப் பதிலாக சொட்டு நீர் பாசனத்தைப் பயன்படுத்தவும்",
        "பூஞ்சை வித்துக்கள் தெறிப்பதைத் தடுக்க செடியின் அடிப்பகுதியைச் சுற்றி நிலப்போர்வை (Mulch) அமைக்கவும்"
      ],
      precautions: [
        "பாதிக்கப்பட்ட கீழ் இலைகளை அகற்றி பாதுகாப்பாக அழிக்கவும்",
        "நோய் பரவுவதைத் தடுக்க கத்தரிக்கும் கருவிகளை செடிகளுக்கு இடையே கிருமி நீக்கம் செய்யவும்"
      ]
    },
    "Late Blight": {
      symptoms: [
        "இலை விளிம்புகள் மற்றும் முனைகளில் நீர் கோர்த்தது போன்ற இருண்ட காயங்கள்",
        "ஈரப்பதமான நிலையில் இலைகளின் அடியில் வெள்ளை பூஞ்சை வளர்ச்சி"
      ],
      causes: [
        "ஊமைசீட் கிருமி (Phytophthora infestans)",
        "குளிர்ந்த, ஈரமான மற்றும் அதிக ஈரப்பதமான வானிலை"
      ],
      treatments: [
        "கண்டறியப்பட்டவுடன் ஒரு லிட்டர் தண்ணீருக்கு 2 கிராம் மெட்டலாக்சில் + மாங்கோசெப் பயன்படுத்தவும்",
        "வேளாண் அதிகாரியின் வழிகாட்டுதலின்படி முறையான பூஞ்சைக் கொல்லிகளைத் தொடரவும்"
      ],
      prevention: [
        "சான்றளிக்கப்பட்ட நோய் இல்லாத விதைகள் மற்றும் நோய் எதிர்ப்பு சக்தி கொண்ட பயிர் வகைகளைப் பயன்படுத்தவும்",
        "நிலத்தில் சிறந்த வடிகால் வசதியை உறுதி செய்யவும் மற்றும் தெளிப்பு நீர் பாசனத்தைத் தவிர்க்கவும்"
      ],
      precautions: [
        "வயலில் வேகமாகப் பரவுவதைத் தடுக்க, கடுமையாக பாதிக்கப்பட்ட செடிகளை பிடுங்கி எரிக்கவும்",
        "பாதிக்கப்பட்ட செடிகளின் கழிவுகளை உரமாக்க வேண்டாம்"
      ]
    },
    "Leaf Curl": {
      symptoms: [
        "இலைகள் மேல்நோக்கி அல்லது கீழ்நோக்கி சுருங்குதல் மற்றும் மடிதல்",
        "செடியின் வளர்ச்சி குன்றுதல், தடிமனான இலைகள் மற்றும் குறைவான மகசூல்"
      ],
      causes: [
        "முக்கியமாக வெள்ளை ஈக்களால் (Bemisia tabaci) பரவும் வைரஸ் தொற்று"
      ],
      treatments: [
        "ஒரு லிட்டர் தண்ணீருக்கு 5 மில்லி வேப்ப எண்ணெயை லேசான ஒட்டும் திரவத்துடன் கலந்து தெளிக்கவும்",
        "வெள்ளை ஈக்களைக் கட்டுப்படுத்த பரிந்துரைக்கப்பட்ட பூச்சிக்கொல்லியை (எ.கா., இமிடாகுளோப்ரிட்) பயன்படுத்தவும்"
      ],
      prevention: [
        "வயல் முழுவதும் மஞ்சள் ஒட்டும் பொறிகளை அமைக்கவும் (ஏக்கருக்கு 10-15 பொறிகள்)",
        "வெள்ளை ஈக்களை விரட்ட பிரதிபலிக்கும் வெள்ளி நிற பிளாஸ்டிக் விரிப்பைப் (Mulch) பயன்படுத்தவும்"
      ],
      precautions: [
        "ஆரம்ப வளர்ச்சியின் போது கடுமையாக பாதிக்கப்பட்ட செடிகளை வேருடன் பிடுங்கி அழிக்கவும்",
        "வைரஸ் பரவுவதைத் தடுக்க செடிகளுக்கு அருகில் புகைபிடிக்கவோ புகையிலை பொருட்களை பயன்படுத்தவோ கூடாது"
      ]
    },
    "default": {
      symptoms: [
        "குறிப்பிடப்படாத இலை நிறமாற்றம், புள்ளிகள் அல்லது சீரற்ற வளர்ச்சி"
      ],
      causes: [
        "சுற்றுச்சூழல் அழுத்தம், ஊட்டச்சத்து குறைபாடு அல்லது பூஞ்சை/பாக்டீரியா கிருமிகள்"
      ],
      treatments: [
        "பரவலான கரிம உயிரி-பூஞ்சைக் கொல்லியைப் பயன்படுத்தவும் (எ.கா., ட்ரைகோடெர்மா விரிடி அல்லது வேம்பு சாறு)",
        "உடல் மாதிரியுடன் உள்ளூர் வேளாண் அதிகாரியை அணுகவும்"
      ],
      prevention: [
        "சமநிலையான தழை-மணி-சாம்பல் (N-P-K) உரம் மற்றும் சரியான மண் pH அளவைப் பராமரிக்கவும்",
        "காற்று செல்வதற்கும் போதுமான வடிகாலுக்கும் செடிகளுக்கு இடையே சரியான இடைவெளியை உறுதி செய்யவும்"
      ],
      precautions: [
        "முடிந்தவரை வயலின் பாதிக்கப்பட்ட பகுதிகளை தனிமைப்படுத்தவும்",
        "இலைகள் ஈரமாக இருக்கும்போது வயலில் வேலை செய்வதைத் தவிர்க்கவும்"
      ]
    }
  }
};

// ADDED: Accept the 'language' parameter and fallback to 'en'
function getRecommendation(diseaseName, language = 'en') {
  // Ensure we only use 'en' or 'ta'. If something else is passed, default to 'en'
  const langKey = language === 'ta' ? 'ta' : 'en';
  const languageData = recommendationsData[langKey];

  if (!diseaseName) return languageData["default"];
  
  if (languageData[diseaseName]) {
    return languageData[diseaseName];
  }

  const lowerName = diseaseName.toLowerCase();
  for (const [key, value] of Object.entries(languageData)) {
    if (lowerName.includes(key.toLowerCase()) || key.toLowerCase().includes(lowerName)) {
      return value;
    }
  }

  return languageData["default"];
}

module.exports = { getRecommendation };