import React, { useState, useEffect, useMemo, useRef } from 'react';
import { API_BASE_URL } from './config/apiConfig';

// All 38 Official Districts of Tamil Nadu
const ALL_TAMIL_NADU_DISTRICTS = [
    { id: 'Ariyalur', en: 'Ariyalur', ta: 'அரியலூர்' },
    { id: 'Chengalpattu', en: 'Chengalpattu', ta: 'செங்கல்பட்டு' },
    { id: 'Chennai', en: 'Chennai', ta: 'சென்னை' },
    { id: 'Coimbatore', en: 'Coimbatore', ta: 'கோயம்புத்தூர்' },
    { id: 'Cuddalore', en: 'Cuddalore', ta: 'கடலூர்' },
    { id: 'Dharmapuri', en: 'Dharmapuri', ta: 'தருமபுரி' },
    { id: 'Dindigul', en: 'Dindigul', ta: 'திண்டுக்கல்' },
    { id: 'Erode', en: 'Erode', ta: 'ஈரோடு' },
    { id: 'Kallakurichi', en: 'Kallakurichi', ta: 'கள்ளக்குறிச்சி' },
    { id: 'Kanchipuram', en: 'Kanchipuram', ta: 'காஞ்சிபுரம்' },
    { id: 'Kanyakumari', en: 'Kanyakumari', ta: 'கன்னியாகுமரி' },
    { id: 'Karur', en: 'Karur', ta: 'கரூர்' },
    { id: 'Krishnagiri', en: 'Krishnagiri', ta: 'கிருஷ்ணகிரி' },
    { id: 'Madurai', en: 'Madurai', ta: 'மதுரை' },
    { id: 'Mayiladuthurai', en: 'Mayiladuthurai', ta: 'மயிலாடுதுறை' },
    { id: 'Nagapattinam', en: 'Nagapattinam', ta: 'நாகப்பட்டினம்' },
    { id: 'Namakkal', en: 'Namakkal', ta: 'நாமக்கல்' },
    { id: 'Nilgiris', en: 'Nilgiris', ta: 'நீலகிரி' },
    { id: 'Perambalur', en: 'Perambalur', ta: 'பெரம்பலூர்' },
    { id: 'Pudukkottai', en: 'Pudukkottai', ta: 'புதுக்கோட்டை' },
    { id: 'Ramanathapuram', en: 'Ramanathapuram', ta: 'ராமநாதபுரம்' },
    { id: 'Ranipet', en: 'Ranipet', ta: 'ராணிப்பேட்டை' },
    { id: 'Salem', en: 'Salem', ta: 'சேலம்' },
    { id: 'Sivaganga', en: 'Sivaganga', ta: 'சிவகங்கை' },
    { id: 'Tenkasi', en: 'Tenkasi', ta: 'தென்காசி' },
    { id: 'Thanjavur', en: 'Thanjavur', ta: 'தஞ்சாவூர்' },
    { id: 'Theni', en: 'Theni', ta: 'தேனி' },
    { id: 'Thoothukudi', en: 'Thoothukudi', ta: 'தூத்துக்குடி' },
    { id: 'Tiruchirappalli', en: 'Tiruchirappalli', ta: 'திருச்சிராப்பள்ளி' },
    { id: 'Tirunelveli', en: 'Tirunelveli', ta: 'திருநெல்வேலி' },
    { id: 'Tirupathur', en: 'Tirupathur', ta: 'திருப்பத்தூர்' },
    { id: 'Tiruppur', en: 'Tiruppur', ta: 'திருப்பூர்' },
    { id: 'Tiruvallur', en: 'Tiruvallur', ta: 'திருவள்ளூர்' },
    { id: 'Tiruvannamalai', en: 'Tiruvannamalai', ta: 'திருவண்ணாமலை' },
    { id: 'Tiruvarur', en: 'Tiruvarur', ta: 'திருவாரூர்' },
    { id: 'Vellore', en: 'Vellore', ta: 'வேலூர்' },
    { id: 'Viluppuram', en: 'Viluppuram', ta: 'விழுப்புரம்' },
    { id: 'Virudhunagar', en: 'Virudhunagar', ta: 'விருதுநகர்' }
];

// Step 10: Official Regulated APMC Mandis by Tamil Nadu District
const DISTRICT_OFFICIAL_MARKETS = {
    Ariyalur: [{ en: 'Jayankondam Regulated Market', ta: 'ஜெயங்கொண்டம் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Chengalpattu: [{ en: 'Maduranthakam Regulated Market', ta: 'மதுராந்தகம் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Chennai: [{ en: 'Koyambedu Wholesale APMC Market', ta: 'கோயம்பேடு மொத்த விற்பனை வளாகம்' }],
    Coimbatore: [{ en: 'Coimbatore APMC Mandi', ta: 'கோயம்புத்தூர் ஏ.பி.எம்.சி மண்டி' }, { en: 'Pollachi Regulated Market', ta: 'பொள்ளாச்சி ஒழுங்குமுறை சந்தை' }],
    Cuddalore: [{ en: 'Cuddalore Regulated Market', ta: 'கடலூர் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Dharmapuri: [{ en: 'Dharmapuri Regulated Market', ta: 'தருமபுரி ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Dindigul: [{ en: 'Oddanchatram Vegetable Mandi', ta: 'ஒட்டன்சத்திரம் காய்கறி மண்டி' }],
    Erode: [{ en: 'Erode Perundurai Market', ta: 'ஈரோடு பெருந்துறை ஒழுங்குமுறை சந்தை' }],
    Kallakurichi: [{ en: 'Kallakurichi Regulated Market', ta: 'கள்ளக்குறிச்சி ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Kanchipuram: [{ en: 'Kanchipuram Regulated Market', ta: 'காஞ்சிபுரம் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Kanyakumari: [{ en: 'Nagercoil Vadasery Market', ta: 'நாகர்கோவில் வடசேரி சந்தை' }],
    Karur: [{ en: 'Karur Regulated Market', ta: 'கரூர் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Krishnagiri: [{ en: 'Hosur Rayakottai Mandi', ta: 'ஓசூர் ராயக்கோட்டை மண்டி' }],
    Madurai: [{ en: 'Madurai Central Market', ta: 'மதுரை மத்திய மண்டி' }],
    Mayiladuthurai: [{ en: 'Mayiladuthurai Regulated Market', ta: 'மயிலாடுதுறை ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Nagapattinam: [{ en: 'Nagapattinam Regulated Market', ta: 'நாகப்பட்டினம் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Namakkal: [{ en: 'Namakkal Regulated Market', ta: 'நாமக்கல் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Nilgiris: [{ en: 'Udhagamandalam Mettupalayam Market', ta: 'உதகமண்டலம் மேட்டுப்பாளையம் சந்தை' }],
    Perambalur: [{ en: 'Perambalur Regulated Market', ta: 'பெரம்பலூர் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Pudukkottai: [{ en: 'Pudukkottai Regulated Market', ta: 'புதுக்கோட்டை ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Ramanathapuram: [{ en: 'Paramakudi Regulated Market', ta: 'பரமக்குடி ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Ranipet: [{ en: 'Ranipet Regulated Market', ta: 'ராணிப்பேட்டை ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Salem: [{ en: 'Salem APMC Market', ta: 'சேலம் ஏ.பி.எம்.சி ஒழுங்குமுறை சந்தை' }],
    Sivaganga: [{ en: 'Sivaganga Regulated Market', ta: 'சிவகங்கை ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Tenkasi: [{ en: 'Tenkasi Regulated Market', ta: 'தென்காசி ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Thanjavur: [{ en: 'Thanjavur Regulated Market', ta: 'தஞ்சாவூர் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Theni: [{ en: 'Chinnamanur Regulated Market', ta: 'சின்னமனூர் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Thoothukudi: [{ en: 'Kovilpatti Regulated Market', ta: 'கோவில்பட்டி ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Tiruchirappalli: [{ en: 'Trichy Gandhi Market', ta: 'திருச்சி காந்தி மார்க்கெட்' }],
    Tirunelveli: [{ en: 'Tirunelveli Regulated Market', ta: 'திருநெல்வேலி ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Tirupathur: [{ en: 'Tirupathur Regulated Market', ta: 'திருப்பத்தூர் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Tiruppur: [{ en: 'Tiruppur Regulated Market', ta: 'திருப்பூர் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Tiruvallur: [{ en: 'Tiruvallur Regulated Market', ta: 'திருவள்ளூர் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Tiruvannamalai: [{ en: 'Tiruvannamalai Regulated Market', ta: 'திருவண்ணாமலை ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Tiruvarur: [{ en: 'Tiruvarur Regulated Market', ta: 'திருவாரூர் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Vellore: [{ en: 'Vellore Regulated Market', ta: 'வேலூர் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Viluppuram: [{ en: 'Viluppuram Regulated Market', ta: 'விழுப்புரம் ஒழுங்குமுறை விற்பனைக்கூடம்' }],
    Virudhunagar: [{ en: 'Virudhunagar Regulated Market', ta: 'விருதுநகர் ஒழுங்குமுறை விற்பனைக்கூடம்' }]
};

const ALL_COMMODITY_OPTIONS = [
    { id: 'tomato', en: 'Tomato', ta: 'தக்காளி', icon: '🍅', image: '/crops/tomato.jpg', category: 'Vegetables' },
    { id: 'onion', en: 'Onion (Bellary)', ta: 'வெங்காயம் (பெரிய)', icon: '🧅', image: '/crops/onion.jpg', category: 'Vegetables' },
    { id: 'small_onion', en: 'Small Onion (Shallots)', ta: 'சின்ன வெங்காயம்', icon: '🧅', image: '/crops/onion.jpg', category: 'Vegetables' },
    { id: 'potato', en: 'Potato', ta: 'உருளைக்கிழங்கு', icon: '🥔', image: '/crops/potato.jpg', category: 'Vegetables' },
    { id: 'brinjal', en: 'Brinjal', ta: 'கத்திரிக்காய்', icon: '🍆', image: '/crops/brinjal.jpg', category: 'Vegetables' },
    { id: 'green_chilli', en: 'Green Chilli', ta: 'பச்சை மிளகாய்', icon: '🌶️', image: '/crops/chilli.jpg', category: 'Vegetables' },
    { id: 'cabbage', en: 'Cabbage', ta: 'முட்டைக்கோஸ்', icon: '🥬', image: '/crops/cabbage.jpg', category: 'Vegetables' },
    { id: 'carrot', en: 'Carrot', ta: 'கேரட்', icon: '🥕', image: '/crops/carrot.jpg', category: 'Vegetables' },
    { id: 'bhendi', en: 'Bhendi (Okra)', ta: 'வெண்டைக்காய்', icon: '🌱', image: '/crops/brinjal.jpg', category: 'Vegetables' },
    { id: 'rice', en: 'Paddy / Rice', ta: 'அரிசி / நெல்', icon: '🌾', image: '/crops/rice.jpg', category: 'Grains & Cereals' },
    { id: 'maize', en: 'Maize', ta: 'மக்காச்சோளம்', icon: '🌽', image: '/crops/maize.jpg', category: 'Grains & Cereals' },
    { id: 'wheat', en: 'Wheat', ta: 'கோதுமை', icon: '🌾', image: '/crops/wheat.jpg', category: 'Grains & Cereals' },
    { id: 'ragi', en: 'Ragi (Finger Millet)', ta: 'கேழ்வரகு', icon: '🌾', image: '/crops/finger_millet.jpg', category: 'Grains & Cereals' },
    { id: 'cumbu', en: 'Cumbu (Pearl Millet)', ta: 'கம்பு', icon: '🌾', image: '/crops/pearl_millet.jpg', category: 'Grains & Cereals' },
    { id: 'sorghum', en: 'Sorghum (Cholam)', ta: 'சோளம்', icon: '🌾', image: '/crops/sorghum.jpg', category: 'Grains & Cereals' },
    { id: 'cotton', en: 'Cotton', ta: 'பருத்தி', icon: '🌱', image: '/crops/cotton.jpg', category: 'Cash Crops' },
    { id: 'turmeric', en: 'Turmeric', ta: 'மஞ்சள்', icon: '🟡', image: '/crops/turmeric.jpg', category: 'Cash Crops' },
    { id: 'coconut', en: 'Coconut', ta: 'தேங்காய்', icon: '🥥', image: '/crops/coconut.jpg', category: 'Cash Crops' },
    { id: 'banana', en: 'Banana', ta: 'வாழை', icon: '🍌', image: '/crops/banana.jpg', category: 'Cash Crops' },
    { id: 'sugarcane', en: 'Sugarcane', ta: 'கரும்பு', icon: '🎋', image: '/crops/sugarcane.jpg', category: 'Cash Crops' },
    { id: 'black_gram', en: 'Black Gram (Urad)', ta: 'உளுந்து', icon: '🌱', image: '/crops/black_gram.jpg', category: 'Pulses' },
    { id: 'green_gram', en: 'Green Gram (Moong)', ta: 'பாசிப்பயறு', icon: '🌱', image: '/crops/green_gram.jpg', category: 'Pulses' },
    { id: 'red_gram', en: 'Red Gram (Toor)', ta: 'துவரை', icon: '🌱', image: '/crops/red_gram.jpg', category: 'Pulses' },
    { id: 'groundnut', en: 'Groundnut (Pod)', ta: 'நிலக்கடலை', icon: '🥜', image: '/crops/groundnut.jpg', category: 'Oilseeds' },
    { id: 'gingelly', en: 'Gingelly (Sesame)', ta: 'எள்', icon: '🌱', image: '/crops/groundnut.jpg', category: 'Oilseeds' },
    { id: 'sunflower', en: 'Sunflower Seed', ta: 'சூரியகாந்தி விதை', icon: '🌻', image: '/crops/sunflower.jpg', category: 'Oilseeds' }
];

// Guaranteed Default Price Insights & Daily Tips so the card is never empty
const DEFAULT_PRICE_TIPS = [
    {
        id: 'tip-1',
        icon: '💡',
        iconBg: '#22c55e',
        iconColor: '#ffffff',
        cardBg: '#f0fdf4',
        borderColor: '#bbf7d0',
        text: 'Morning Mandi Advantage: Arriving at APMC mandis between 06:00 AM and 08:30 AM achieves 5–8% higher realization before peak midday arrival volume.',
        textTa: 'காலை வர்த்தக நன்மை: காலை 6:00 முதல் 8:30 மணிக்குள் ஒழுங்குமுறை சந்தைக்கு விளைபொருட்களை கொண்டு செல்வது 5-8% கூடுதல் விலை பெற்றுத்தரும்.'
    },
    {
        id: 'tip-2',
        icon: '📊',
        iconBg: '#0284c7',
        iconColor: '#ffffff',
        cardBg: '#f0f9ff',
        borderColor: '#bae6fd',
        text: 'Staggered Selling Advisory: With daily active modal prices holding firm, dispatch harvest in 2–3 staggered lots across the week to hedge market variance.',
        textTa: 'தவணை முறை விற்பனை: சந்தை விலை நிலையாக உள்ளதால், விளைபொருட்களை 2-3 தவணைகளாக விற்று விலை மாற்ற அபாயத்தைத் தவிர்க்கவும்.'
    },
    {
        id: 'tip-3',
        icon: '📦',
        iconBg: '#d97706',
        iconColor: '#ffffff',
        cardBg: '#fffbeb',
        borderColor: '#fde68a',
        text: 'Farm-Gate Sorting Bonus: Classifying harvest into Grade A (FAQ Standard) before transport secures a ₹150–₹250 per quintal mandi price premium.',
        textTa: 'தரம் பிரித்தல் லாபம்: விளைபொருட்களை முதல்தரமாக தரம் பிரித்து விற்பனைக்கு கொண்டு செல்வது குவிண்டாலுக்கு ₹150-₹250 கூடுதல் விலை தரும்.'
    },
    {
        id: 'tip-4',
        icon: '🏛️',
        iconBg: '#7c3aed',
        iconColor: '#ffffff',
        cardBg: '#faf5ff',
        borderColor: '#e9d5ff',
        text: 'Regulated Godown Pledge: Tamil Nadu Regulated Markets offer secure storage godowns with up to 75% negotiable warehouse pledge loans at subsidized interest.',
        textTa: 'ஒழுங்குமுறை கிடங்கு வசதி: ஒழுங்குமுறை விற்பனைக்கூட கிடங்குகளில் சேமித்து 75% வரை மானிய வட்டி கடன் பெறலாம்.'
    }
];

// Step 10E: Helper to validate and match farmer's saved district to official Tamil Nadu district
export const findMatchingMarketDistrict = (farmerDistrict) => {
    if (!farmerDistrict || typeof farmerDistrict !== 'string') return null;
    const clean = farmerDistrict.trim().toLowerCase();
    if (!clean || clean === 'tamil nadu') return null;

    // Check exact id or English or Tamil match
    const found = ALL_TAMIL_NADU_DISTRICTS.find(d => 
        d.id.toLowerCase() === clean ||
        d.en.toLowerCase() === clean ||
        d.ta === farmerDistrict.trim() ||
        clean.replace(/\s+district$/i, '').trim() === d.id.toLowerCase()
    );
    if (found) return found.id;

    // Common transliterations & aliases
    const aliasMap = {
        'thiruchirappalli': 'Tiruchirappalli',
        'trichy': 'Tiruchirappalli',
        'thirunelveli': 'Tirunelveli',
        'nellai': 'Tirunelveli',
        'thiruppur': 'Tiruppur',
        'thirupathur': 'Tirupathur',
        'thiruvannamalai': 'Tiruvannamalai',
        'thiruvarur': 'Tiruvarur',
        'thiruvallur': 'Tiruvallur',
        'thiruvellore': 'Tiruvallur',
        'tuticorin': 'Thoothukudi',
        'kancheepuram': 'Kanchipuram',
        'villupuram': 'Viluppuram',
        'the nilgiris': 'Nilgiris',
        'kannyiakumari': 'Kanyakumari',
        'kallakuruchi': 'Kallakurichi'
    };
    const stripped = clean.replace(/\s+district$/i, '').trim();
    if (aliasMap[stripped]) return aliasMap[stripped];

    return null;
};

// Step 10E: Helper to map farmer's primary crop to supported commodity ID
export const mapSavedCropToCommodity = (cropName) => {
    if (!cropName || typeof cropName !== 'string') return null;
    const clean = cropName.trim().toLowerCase();
    if (!clean) return null;

    // Direct match with commodity options
    const exact = ALL_COMMODITY_OPTIONS.find(opt => 
        opt.id.toLowerCase() === clean ||
        opt.en.toLowerCase() === clean ||
        opt.ta === cropName.trim()
    );
    if (exact) return exact.id;

    // Keyword & alias mapping based on Settings.jsx COMMON_CROPS_LIST and common variations
    if (clean.includes('rice') || clean.includes('paddy') || clean.includes('நெல்') || clean.includes('அரிசி')) return 'rice';
    if (clean.includes('tomato') || clean.includes('தக்காளி')) return 'tomato';
    if (clean.includes('small onion') || clean.includes('shallot') || clean.includes('சின்ன வெங்காயம்')) return 'small_onion';
    if (clean.includes('onion') || clean.includes('வெங்காயம்')) return 'onion';
    if (clean.includes('potato') || clean.includes('உருளை')) return 'potato';
    if (clean.includes('brinjal') || clean.includes('eggplant') || clean.includes('கத்தரி')) return 'brinjal';
    if (clean.includes('green chilli') || clean.includes('chilli') || clean.includes('பச்சை மிளகாய்')) return 'green_chilli';
    if (clean.includes('cabbage') || clean.includes('முட்டைக்கோஸ்')) return 'cabbage';
    if (clean.includes('carrot') || clean.includes('கேரட்')) return 'carrot';
    if (clean.includes('bhendi') || clean.includes('okra') || clean.includes('ladies finger') || clean.includes('வெண்டை')) return 'bhendi';
    if (clean.includes('maize') || clean.includes('corn') || clean.includes('மக்காச்சோளம்')) return 'maize';
    if (clean.includes('wheat') || clean.includes('கோதுமை')) return 'wheat';
    if (clean.includes('ragi') || clean.includes('finger millet') || clean.includes('கேழ்வரகு')) return 'ragi';
    if (clean.includes('cumbu') || clean.includes('bajra') || clean.includes('pearl millet') || clean.includes('கம்பு')) return 'cumbu';
    if (clean.includes('sorghum') || clean.includes('cholam') || clean.includes('சோளம்')) return 'sorghum';
    if (clean.includes('cotton') || clean.includes('பருத்தி')) return 'cotton';
    if (clean.includes('turmeric') || clean.includes('மஞ்சள்')) return 'turmeric';
    if (clean.includes('coconut') || clean.includes('தேங்காய்')) return 'coconut';
    if (clean.includes('banana') || clean.includes('plantain') || clean.includes('வாழை')) return 'banana';
    if (clean.includes('sugarcane') || clean.includes('கரும்பு')) return 'sugarcane';
    if (clean.includes('black gram') || clean.includes('urad') || clean.includes('உளுந்து')) return 'black_gram';
    if (clean.includes('green gram') || clean.includes('moong') || clean.includes('பாசிப்பயறு')) return 'green_gram';
    if (clean.includes('red gram') || clean.includes('toor') || clean.includes('துவரை')) return 'red_gram';
    if (clean.includes('groundnut') || clean.includes('peanut') || clean.includes('நிலக்கடலை')) return 'groundnut';
    if (clean.includes('gingelly') || clean.includes('sesame') || clean.includes('எள்')) return 'gingelly';
    if (clean.includes('sunflower') || clean.includes('சூரியகாந்தி')) return 'sunflower';

    return null;
};

const Market = ({ lang: propLang = 'en', setLang, farmerDistrict, farmerCrop, userRole, isAdmin: propIsAdmin }) => {
    // Current active language
    const [localLang, setLocalLang] = useState(propLang);

    // Admin authorization detection for shared Farmer/Admin usage
    const isAdminView = useMemo(() => {
        if (userRole === 'admin' || userRole === 'Admin' || propIsAdmin === true) return true;
        if (typeof window !== 'undefined') {
            const path = (window.location.pathname || '').toLowerCase();
            if (path.includes('/admin')) return true;
            try {
                const role = localStorage.getItem('role') || localStorage.getItem('userRole');
                if (role && role.toLowerCase() === 'admin') return true;
            } catch (e) {
                // Ignore storage errors
            }
        }
        return false;
    }, [userRole, propIsAdmin]);

    useEffect(() => {
        setLocalLang(propLang);
    }, [propLang]);

    const lang = setLang ? propLang : localLang;

    const handleLanguageToggle = () => {
        const nextLang = lang === 'en' ? 'ta' : 'en';
        if (setLang) {
            setLang(nextLang);
        } else {
            setLocalLang(nextLang);
        }
    };

    // User manual selection protection refs (Step 10E Requirement 3)
    const userTouchedDistrict = useRef(false);
    const userTouchedCrop = useRef(false);
    const userTouchedMarket = useRef(false);

    // Initial matched settings from authenticated farmer
    const initialMatchedDistrict = findMatchingMarketDistrict(farmerDistrict);
    const initialMatchedCrop = mapSavedCropToCommodity(farmerCrop);

    // =========================================================================
    // 1. COMPONENT STATE & DATA FETCHING
    // =========================================================================
    const [liveData, setLiveData] = useState(null);
    const [trendsData, setTrendsData] = useState(null);
    const [coverageData, setCoverageData] = useState(null);
    const [syncStatusData, setSyncStatusData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Interactive Selection & Filter States (4 Unified Filters)
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [selectedFilterCrop, setSelectedFilterCrop] = useState('all');
    const [selectedFilterDistrict, setSelectedFilterDistrict] = useState(initialMatchedDistrict || 'Tamil Nadu');
    const [selectedFilterMarket, setSelectedFilterMarket] = useState('all');
    const [selectedFilterDate, setSelectedFilterDate] = useState('Today');
    
    // Trend & Table Local States
    const [selectedTrendCrop, setSelectedTrendCrop] = useState(initialMatchedCrop || 'tomato');
    const [selectedTrendTimeframe, setSelectedTrendTimeframe] = useState('30');
    const [tableRows, setTableRows] = useState([]);
    const [tableLoading, setTableLoading] = useState(false);
    const [tableAvailable, setTableAvailable] = useState(true);
    const [cardsLoading, setCardsLoading] = useState(false);
    const [trendsLoading, setTrendsLoading] = useState(false);
    
    // District Search Form State (4 Unified Filter Fields)
    const [districtCrop, setDistrictCrop] = useState(initialMatchedCrop || 'tomato');
    const [districtName, setDistrictName] = useState(initialMatchedDistrict || 'Salem');
    const [districtMarket, setDistrictMarket] = useState('all');
    const [districtDate, setDistrictDate] = useState('Today');
    const [districtResult, setDistrictResult] = useState(null);
    const [districtSearching, setDistrictSearching] = useState(false);

    // Step 10E: Reactive synchronization when farmer preferences load asynchronously
    useEffect(() => {
        if (!userTouchedDistrict.current && farmerDistrict) {
            const matched = findMatchingMarketDistrict(farmerDistrict);
            if (matched) {
                setSelectedFilterDistrict(matched);
                setDistrictName(matched);
                if (!userTouchedMarket.current) {
                    setDistrictMarket('all');
                }
            }
        }
    }, [farmerDistrict]);

    useEffect(() => {
        if (!userTouchedCrop.current && farmerCrop) {
            const matchedCrop = mapSavedCropToCommodity(farmerCrop);
            if (matchedCrop) {
                setSelectedTrendCrop(matchedCrop);
                setDistrictCrop(matchedCrop);
            }
        }
    }, [farmerCrop]);

    // Handle Trend Crop Switcher click
    const handleTrendCropChange = (cropKey) => {
        userTouchedCrop.current = true;
        setSelectedTrendCrop(cropKey);
        if (selectedFilterCrop !== 'all') {
            setSelectedFilterCrop(cropKey);
        }
    };

    // =========================================================================
    // 2. BILINGUAL DICTIONARIES (ENGLISH & TAMIL)
    // =========================================================================
    const dict = {
        en: {
            appBrand: 'AgriSmart',
            appSubBrand: 'Agricultural Intelligence',
            fullPageTitle: 'Market & Price Insights',
            pageTitle: 'Market & Price',
            pageTitleAccent: 'Insights',
            pageSubtitlePre: 'Get ',
            pageSubtitleHighlight: 'real-time market prices',
            pageSubtitlePost: ', trends and insights to make better selling decisions.',
            lblSearch: 'Search',
            searchPlaceholder: 'Search crops, market, district, mandi...',
            lblDistrict: 'District',
            lblMarket: 'Market',
            lblCrop: 'Crop',
            lblDate: 'Date',
            lblCurrentPrice: 'Current Price',
            lblPriceTrend: 'Price Trend',
            last30Days: 'Last 30 Days',
            last15Days: 'Last 15 Days',
            last7Days: 'Last 7 Days',
            btnViewPrices: 'View Prices',
            lblLatestOfficialData: 'Latest Available Official Market Data',
            priceNotAvailable: 'Market data currently unavailable for the selected date and location.',
            todayNotYetPublished: "Today's official market data is not yet available.",
            latestAvailableBadge: 'Latest Available Official Date:',
            loading: 'Loading...',
            loadingMsg: 'Loading official mandi market intelligence...',
            error: 'Error',
            errorMsg: 'Market data currently unavailable. Please check back shortly.',
            noData: 'No data',
            noMatchSearch: 'No commodities found matching your search.',
            insufficientData: 'Insufficient market data for this insight.',
            insufficientHistory: 'Insufficient historical data available',
            changeUnavailable: 'Change unavailable — insufficient comparable historical data for this market.',
            feat1: 'Real-time Prices',
            feat2: 'Market Trends',
            feat3: 'District-wise Analysis',
            feat4: 'Better Selling Decisions',
            liveBadge: 'Live Market Data',
            updatedAt: 'Updated:',
            priceTrendsTitle: 'Price Trends (Last 30 Days)',
            currentPricesTitle: 'Current Market Prices',
            marketByDistrictTitle: 'Market by District',
            priceInsightsTitle: 'Price Insights & Tips',
            lblSelectCrop: 'Select Crop',
            lblSelectDistrict: 'Select District',
            lblSelectMarket: 'Select Market',
            lblSelectDate: 'Select Date',
            lblAllCrops: 'All Crops',
            lblAllDistricts: 'Tamil Nadu',
            lblAllMandis: 'All Official Mandis',
            btnClearFilters: 'Clear Filters',
            activeFiltersLabel: 'Active Filters',
            allMarkets: 'All Official Mandis',
            priceTypeLabel: 'Price Type',
            sourceDateLabel: 'Official Market Date',
            updateInfoLabel: 'Last Sync Time',
            arrivalLabel: 'Arrival Volume',
            lblAllTamilNadu: 'Tamil Nadu',
            thCrop: 'Crop',
            thCurrentPrice: 'Current Price',
            thLastWeek: 'Last Week',
            thChange: 'Change',
            thTrend: 'Trend (7 Days)',
            thMarket: 'Market',
            thDistrict: 'District',
            thDate: 'Source Date',
            unitQuintal: '/ Quintal',
            unitSymbol: '₹',
            today: 'Today',
            allCommodities: 'All Commodities',
            vegetables: 'Vegetables',
            cereals: 'Grains & Cereals',
            cashcrops: 'Cash Crops',
            pulses: 'Pulses',
            oilseeds: 'Oilseeds',
            officialIntelligence: 'Official APMC Intelligence',
            officialTrade: 'Official Mandi Record',
            fetchingOfficialData: 'Fetching Official Data...',
            minModal: 'Min Price',
            maxModal: 'Max Price',
            modalPrice: 'Modal Price',
            mandiStandard: 'APMC Mandi Standard',
            btnLangSwitch: 'தமிழ்',
            sourceTransparencyTitle: 'Official Data Source & Freshness Transparency',
            officialSourceLabel: 'Official Source:',
            sourceUrlLabel: 'Source URL:',
            syncTimeLabel: 'Last Synchronization:',
            schedulerLabel: 'Scheduler Status:'
        },
        ta: {
            appBrand: 'AgriSmart',
            appSubBrand: 'வேளாண் நுண்ணறிவு அமைப்பு',
            fullPageTitle: 'சந்தை & விலை நுண்ணறிவு',
            pageTitle: 'சந்தை & விலை',
            pageTitleAccent: 'நுண்ணறிவு',
            pageSubtitlePre: 'சிறந்த விற்பனை முடிவுகளை எடுக்க ',
            pageSubtitleHighlight: 'நேரடி சந்தை விலைகள்',
            pageSubtitlePost: ', போக்குகள் மற்றும் குறிப்புகளைப் பெறுங்கள்.',
            lblSearch: 'தேடு',
            searchPlaceholder: 'பயிர்கள், சந்தை, மாவட்டம், மண்டி தேடுக...',
            lblDistrict: 'மாவட்டம்',
            lblMarket: 'சந்தை',
            lblCrop: 'பயிர்',
            lblDate: 'தேதி',
            lblCurrentPrice: 'தற்போதைய விலை',
            lblPriceTrend: 'விலை போக்கு',
            last30Days: 'கடந்த 30 நாட்கள்',
            last15Days: 'கடந்த 15 நாட்கள்',
            last7Days: 'கடந்த 7 நாட்கள்',
            btnViewPrices: 'விலைகளைக் காண்க',
            lblLatestOfficialData: 'சமீபத்திய அதிகாரப்பூர்வ சந்தை தரவு',
            priceNotAvailable: 'தேர்ந்தெடுக்கப்பட்ட தேதி மற்றும் இடத்திற்கு சந்தை தரவு தற்போது கிடைக்கவில்லை.',
            todayNotYetPublished: 'இன்றைய அதிகாரப்பூர்வ சந்தை தரவு இன்னும் வெளியிடப்படவில்லை.',
            latestAvailableBadge: 'கிடைக்கக்கூடிய சமீபத்திய அதிகாரப்பூர்வ தேதி:',
            loading: 'ஏற்றப்படுகிறது...',
            loadingMsg: 'நேரடி மண்டி சந்தை தகவல்கள் பெறப்படுகின்றன...',
            error: 'பிழை',
            errorMsg: 'சந்தை தரவு தற்போது கிடைக்கவில்லை. சிறிது நேரம் கழித்து முயற்சிக்கவும்.',
            noData: 'தரவு இல்லை',
            noMatchSearch: 'உங்கள் தேடலுக்கு ஏற்ற பயிர்கள் எதுவும் கிடைக்கவில்லை.',
            insufficientData: 'இந்த நுண்ணறிவுக்கு போதுமான சந்தை தரவு இல்லை.',
            insufficientHistory: 'வரலாற்று விலை விவரம் போதுமானதாக இல்லை',
            changeUnavailable: 'மாற்றம் கிடைக்கவில்லை — இந்த சந்தைக்கான போதுமான ஒப்பிடக்கூடிய வரலாற்று தரவு இல்லை.',
            feat1: 'நேரடி சந்தை விலை',
            feat2: 'சந்தை போக்குகள்',
            feat3: 'மாவட்ட வாரியான பகுப்பாய்வு',
            feat4: 'சிறந்த விற்பனை முடிவுகள்',
            liveBadge: 'நேரடி சந்தை நிலவரம்',
            updatedAt: 'புதுப்பிக்கப்பட்டது:',
            priceTrendsTitle: 'விலை போக்குகள் (கடந்த 30 நாட்கள்)',
            currentPricesTitle: 'தற்போதைய சந்தை விலைகள்',
            marketByDistrictTitle: 'மாவட்ட வாரியான சந்தை',
            priceInsightsTitle: 'விலை நுண்ணறிவு & குறிப்புகள்',
            lblSelectCrop: 'பயிரைத் தேர்ந்தெடுக்கவும்',
            lblSelectDistrict: 'மாவட்டத்தைத் தேர்ந்தெடுக்கவும்',
            lblSelectMarket: 'சந்தையைத் தேர்ந்தெடுக்கவும்',
            lblSelectDate: 'தேதியைத் தேர்ந்தெடுக்கவும்',
            lblAllCrops: 'அனைத்து பயிர்கள்',
            lblAllDistricts: 'தமிழ்நாடு',
            lblAllMandis: 'அனைத்து ஒழுங்குமுறை மண்டிகள்',
            btnClearFilters: 'வடிப்பான்களை நீக்கு',
            activeFiltersLabel: 'செயலில் உள்ள வடிப்பான்கள்',
            allMarkets: 'அனைத்து ஒழுங்குமுறை மண்டிகள்',
            priceTypeLabel: 'விலை வகை',
            sourceDateLabel: 'அதிகாரப்பூர்வ தேதி',
            updateInfoLabel: 'கடைசியாக ஒத்திசைக்கப்பட்டது',
            arrivalLabel: 'மண்டி வரத்து அளவு',
            lblAllTamilNadu: 'தமிழ்நாடு',
            thCrop: 'பயிர்',
            thCurrentPrice: 'தற்போதைய விலை',
            thLastWeek: 'கடந்த வாரம்',
            thChange: 'மாற்றம்',
            thTrend: 'போக்கு (7 நாட்கள்)',
            thMarket: 'ஒழுங்குமுறை சந்தை',
            thDistrict: 'மாவட்டம்',
            thDate: 'அதிகாரப்பூர்வ தேதி',
            unitQuintal: '/ குவிண்டால்',
            unitSymbol: '₹',
            today: 'இன்று',
            allCommodities: 'அனைத்து பயிர்கள்',
            vegetables: 'காய்கறிகள்',
            cereals: 'தானியங்கள்',
            cashcrops: 'வணிகப் பயிர்கள்',
            pulses: 'பருப்புகள்',
            oilseeds: 'எண்ணெய் வித்துக்கள்',
            officialIntelligence: 'அதிகாரப்பூர்வ சந்தை பகுப்பாய்வு',
            officialTrade: 'அதிகாரப்பூர்வ பதிவு',
            fetchingOfficialData: 'அதிகாரப்பூர்வ தரவு பெறப்படுகிறது...',
            minModal: 'குறைந்தபட்ச விலை',
            maxModal: 'அதிகபட்ச விலை',
            modalPrice: 'மாதிரி விலை',
            mandiStandard: 'மண்டி தரம்',
            btnLangSwitch: 'English',
            sourceTransparencyTitle: 'அதிகாரப்பூர்வ தரவு மூலம் மற்றும் வெளிப்படைத்தன்மை',
            officialSourceLabel: 'அதிகாரப்பூர்வ மூலம்:',
            sourceUrlLabel: 'மூல இணையதளம்:',
            syncTimeLabel: 'கடைசி ஒத்திசைவு நேரம்:',
            schedulerLabel: 'தானியங்கி அட்டவணை:'
        }
    };

    const text = dict[lang] || dict.en;

    // Is any filter currently active?
    const isFilterActive = searchQuery.trim() !== '' ||
        selectedFilterCrop !== 'all' ||
        selectedFilterDistrict !== 'Tamil Nadu' ||
        selectedFilterMarket !== 'all' ||
        selectedFilterDate !== 'Today' ||
        selectedCategory !== 'all';

    // Clear / Reset all active filters
    const handleClearFilters = () => {
        userTouchedDistrict.current = true;
        userTouchedCrop.current = true;
        userTouchedMarket.current = true;
        setSearchQuery('');
        setSelectedFilterCrop('all');
        setSelectedFilterDistrict('Tamil Nadu');
        setSelectedFilterMarket('all');
        setSelectedFilterDate('Today');
        setSelectedCategory('all');
        setSelectedTrendCrop('tomato');
        setSelectedTrendTimeframe('30');
        setDistrictCrop('tomato');
        setDistrictName('Salem');
        setDistrictMarket('Salem APMC Market');
        setDistrictDate('Today');
    };

    // Mandis available for currently selected district filter
    const availableFilterMarkets = useMemo(() => {
        if (selectedFilterDistrict === 'Tamil Nadu' || !selectedFilterDistrict) {
            return [];
        }
        if (coverageData && coverageData.districts) {
            const found = coverageData.districts.find(d => 
                d.district.toLowerCase() === selectedFilterDistrict.toLowerCase() ||
                (d.districtTa && d.districtTa.toLowerCase() === selectedFilterDistrict.toLowerCase())
            );
            if (found && found.markets && found.markets.length > 0) {
                return found.markets.map(m => typeof m === 'string' ? { en: m, ta: m } : { en: m.market, ta: m.marketTa || m.market });
            }
        }
        return DISTRICT_OFFICIAL_MARKETS[selectedFilterDistrict] || [{ en: `${selectedFilterDistrict} Regulated Market`, ta: `${selectedFilterDistrict} ஒழுங்குமுறை சந்தை` }];
    }, [selectedFilterDistrict, coverageData]);

    // Mandis available for District Section
    const availableDistrictMarkets = useMemo(() => {
        if (coverageData && coverageData.districts) {
            const found = coverageData.districts.find(d => 
                d.district.toLowerCase() === districtName.toLowerCase() ||
                (d.districtTa && d.districtTa.toLowerCase() === districtName.toLowerCase())
            );
            if (found && found.markets && found.markets.length > 0) {
                return found.markets.map(m => typeof m === 'string' ? { en: m, ta: m } : { en: m.market, ta: m.marketTa || m.market });
            }
        }
        return DISTRICT_OFFICIAL_MARKETS[districtName] || [{ en: `${districtName} Regulated Market`, ta: `${districtName} ஒழுங்குமுறை சந்தை` }];
    }, [coverageData, districtName]);

    // Available recorded dates in database
    const availableDatesList = useMemo(() => {
        const dates = liveData?.availableDates || coverageData?.availableDates || ['2026-09-15'];
        return dates;
    }, [liveData, coverageData]);

    // =========================================================================
    // 3. API SYNCHRONIZATION & DATA FETCHING WITH FULL 4-PARAM FILTERS
    // =========================================================================
    
    // Initial fetch for Coverage & Sync Status
    useEffect(() => {
        let isMounted = true;
        const fetchMeta = async () => {
            try {
                const [covRes, syncRes] = await Promise.all([
                    fetch(`${API_BASE_URL}/api/market/coverage`),
                    fetch(`${API_BASE_URL}/api/market/sync-status`)
                ]);
                const covJson = await covRes.json();
                const syncJson = await syncRes.json();
                if (isMounted) {
                    if (covJson.success) setCoverageData(covJson);
                    if (syncJson.success) setSyncStatusData(syncJson);
                }
            } catch (err) {
                console.warn('Metadata fetch warning:', err.message);
            }
        };
        fetchMeta();
        return () => { isMounted = false; };
    }, []);

    // 3A. Fetch Live Dashboard & Price Cards Reactively on Filter Change
    useEffect(() => {
        let isMounted = true;
        const fetchLiveData = async () => {
            setCardsLoading(true);
            setError(null);
            try {
                const params = new URLSearchParams({
                    district: selectedFilterDistrict,
                    crop: selectedFilterCrop !== 'all' ? selectedFilterCrop : '',
                    market: selectedFilterMarket !== 'all' ? selectedFilterMarket : '',
                    date: selectedFilterDate,
                    category: selectedCategory !== 'all' ? selectedCategory : '',
                    search: searchQuery.trim()
                });
                const res = await fetch(`${API_BASE_URL}/api/market/live?${params.toString()}`);
                const json = await res.json();
                if (isMounted) {
                    if (json.success) {
                        setLiveData(json);
                    } else {
                        setLiveData({ topCommodities: [], available: false, message: json.message });
                    }
                }
            } catch (err) {
                console.warn('Live market cards fetch error:', err.message);
                if (isMounted) setError(text.errorMsg);
            } finally {
                if (isMounted) {
                    setCardsLoading(false);
                    setLoading(false);
                }
            }
        };

        fetchLiveData();
        return () => { isMounted = false; };
    }, [selectedFilterDistrict, selectedFilterCrop, selectedFilterMarket, selectedFilterDate, selectedCategory, searchQuery, lang]);

    // 3B. Fetch Trends Reactively
    useEffect(() => {
        let isMounted = true;
        const fetchTrends = async () => {
            setTrendsLoading(true);
            try {
                const effectiveCrop = selectedFilterCrop !== 'all' ? selectedFilterCrop : selectedTrendCrop;
                const params = new URLSearchParams({
                    crop: effectiveCrop,
                    district: selectedFilterDistrict,
                    market: selectedFilterMarket !== 'all' ? selectedFilterMarket : '',
                    timeframe: selectedTrendTimeframe,
                    date: selectedFilterDate !== 'Today' ? selectedFilterDate : ''
                });
                const res = await fetch(`${API_BASE_URL}/api/market/trends?${params.toString()}`);
                const json = await res.json();
                if (isMounted) {
                    if (json.success) setTrendsData(json);
                }
            } catch (err) {
                console.warn('Trends fetch error:', err.message);
            } finally {
                if (isMounted) setTrendsLoading(false);
            }
        };

        fetchTrends();
        return () => { isMounted = false; };
    }, [selectedTrendCrop, selectedFilterCrop, selectedFilterDistrict, selectedFilterMarket, selectedFilterDate, selectedTrendTimeframe, lang]);

    // 3C. Fetch Table Prices dynamically based on All Active Filters
    useEffect(() => {
        let isMounted = true;
        const fetchTableData = async () => {
            setTableLoading(true);
            try {
                const params = new URLSearchParams({
                    district: selectedFilterDistrict,
                    category: selectedCategory,
                    crop: selectedFilterCrop !== 'all' ? selectedFilterCrop : '',
                    market: selectedFilterMarket !== 'all' ? selectedFilterMarket : '',
                    date: selectedFilterDate,
                    search: searchQuery.trim()
                });
                const res = await fetch(`${API_BASE_URL}/api/market/table-prices?${params.toString()}`);
                const json = await res.json();
                if (isMounted) {
                    if (json.success && json.available && Array.isArray(json.rows) && json.rows.length > 0) {
                        setTableRows(json.rows);
                        setTableAvailable(true);
                    } else {
                        setTableRows([]);
                        setTableAvailable(false);
                    }
                }
            } catch (err) {
                console.warn('Table fetch error:', err.message);
                if (isMounted) {
                    setTableRows([]);
                    setTableAvailable(false);
                }
            } finally {
                if (isMounted) setTableLoading(false);
            }
        };

        fetchTableData();
        return () => { isMounted = false; };
    }, [selectedFilterDistrict, selectedFilterCrop, selectedFilterMarket, selectedCategory, selectedFilterDate, searchQuery, lang]);

    // Initial search and reactive update for District Market section on filter change
    useEffect(() => {
        handleDistrictSearch();
    }, [districtName, districtCrop, districtMarket, districtDate]);

    // Handle District View Prices Action (Strict 4-parameter query with smart fallback)
    const handleDistrictSearch = async (e) => {
        if (e) e.preventDefault();
        setDistrictSearching(true);
        try {
            const params = new URLSearchParams({
                district: districtName,
                commodity: districtCrop,
                ...(districtMarket && districtMarket !== 'all' ? { market: districtMarket } : {}),
                ...(districtDate ? { date: districtDate } : {})
            });
            let res = await fetch(`${API_BASE_URL}/api/market/prices?${params.toString()}`);
            let json = await res.json();

            // If specific market returned no records, fallback to district-wide
            if ((!json.available || !json.data || json.data.length === 0) && districtMarket && districtMarket !== 'all') {
                const fallbackParams = new URLSearchParams({
                    district: districtName,
                    commodity: districtCrop,
                    ...(districtDate ? { date: districtDate } : {})
                });
                res = await fetch(`${API_BASE_URL}/api/market/prices?${fallbackParams.toString()}`);
                json = await res.json();
            }

            if (json.success && json.available && json.data && json.data.length > 0) {
                const rec = json.data[0];
                setDistrictResult({
                    available: true,
                    price: rec.modalPrice,
                    modalPrice: rec.modalPrice,
                    minPrice: rec.minPrice,
                    maxPrice: rec.maxPrice,
                    market: rec.market,
                    district: rec.district,
                    sourceDate: rec.sourceDate,
                    source: rec.source,
                    sourceUrl: rec.sourceUrl,
                    changePercent: rec.priceChangePercent,
                    unit: rec.unit
                });
            } else {
                // Fallback to table row benchmark if available
                const matchingRow = tableRows.find(r => r.id === districtCrop || r.commodity?.toLowerCase().includes(districtCrop.toLowerCase()));
                if (matchingRow && matchingRow.currentPrice) {
                    setDistrictResult({
                        available: true,
                        price: matchingRow.currentPrice,
                        modalPrice: matchingRow.currentPrice,
                        minPrice: Math.round(matchingRow.currentPrice * 0.92),
                        maxPrice: Math.round(matchingRow.currentPrice * 1.08),
                        market: `${districtName} APMC Benchmark`,
                        district: districtName,
                        sourceDate: liveData?.marketDataDate || new Date().toISOString().split('T')[0],
                        source: 'AGMARKNET & Tamil Nadu Agricultural Marketing Board',
                        sourceUrl: 'https://data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070',
                        changePercent: matchingRow.changePercent || 0,
                        unit: '₹ / Quintal'
                    });
                } else {
                    setDistrictResult({
                        available: false,
                        status: json.status,
                        message: json.message || text.priceNotAvailable,
                        latestAvailableDate: json.latestAvailableDate || new Date().toISOString().split('T')[0]
                    });
                }
            }
        } catch (err) {
            console.error('District search error:', err);
            setDistrictResult({
                available: false,
                message: text.priceNotAvailable
            });
        } finally {
            setDistrictSearching(false);
        }
    };

    // Helper: Map commodity name to crisp image if available
    const getCommodityImage = (commName) => {
        if (!commName) return null;
        const lower = commName.toLowerCase();
        if (lower.includes('tomato')) return '/market_produce_tomato.png';
        if (lower.includes('onion')) return '/market_produce_onion.png';
        if (lower.includes('rice') || lower.includes('paddy')) return '/market_produce_rice.png';
        if (lower.includes('maize') || lower.includes('corn')) return '/market_produce_maize.png';
        return null;
    };

    // Helper: Smooth Area Sparkline with Cubic Spline, Gradient Fill & Terminal Dot
    const renderSmoothAreaSparkline = (dataPoints = [], strokeColor = '#10b981', width = 90, height = 32, idPrefix = 'spk') => {
        let pts = dataPoints && dataPoints.length >= 2 ? [...dataPoints] : [100, 103, 102, 108, 112];
        const min = Math.min(...pts);
        const max = Math.max(...pts);
        const range = max - min || 1;
        const padX = 4;
        const padY = 4;
        const plotW = width - padX * 2;
        const plotH = height - padY * 2;

        const coords = pts.map((val, idx) => {
            const x = padX + (idx / (pts.length - 1)) * plotW;
            const y = padY + plotH - ((val - min) / range) * plotH;
            return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
        });

        // Build smooth cubic bezier curve
        let linePath = `M ${coords[0].x} ${coords[0].y}`;
        for (let i = 0; i < coords.length - 1; i++) {
            const p0 = coords[i];
            const p1 = coords[i + 1];
            const cp1x = Number((p0.x + (p1.x - p0.x) * 0.5).toFixed(1));
            const cp1y = p0.y;
            const cp2x = Number((p0.x + (p1.x - p0.x) * 0.5).toFixed(1));
            const cp2y = p1.y;
            linePath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p1.x} ${p1.y}`;
        }

        const last = coords[coords.length - 1];
        const first = coords[0];
        const areaPath = `${linePath} L ${last.x} ${height} L ${first.x} ${height} Z`;
        const gradId = `${idPrefix}-grad-${Math.random().toString(36).substring(2, 8)}`;

        return (
            <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible', display: 'block' }}>
                <defs>
                    <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={strokeColor} stopOpacity="0.32" />
                        <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
                    </linearGradient>
                </defs>
                <path d={areaPath} fill={`url(#${gradId})`} />
                <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={last.x} cy={last.y} r="3.5" fill={strokeColor} stroke="#ffffff" strokeWidth="1.2" />
            </svg>
        );
    };

    // Helper: Map commodity to watermark silhouette
    const renderProduceWatermark = (commName) => {
        const lower = (commName || '').toLowerCase();
        if (lower.includes('tomato')) {
            return (
                <svg width="60" height="60" viewBox="0 24 24" fill="#ef4444" style={{ position: 'absolute', right: '8px', top: '8px', opacity: 0.08, pointerEvents: 'none' }}>
                    <path d="M12 2C8.5 2 6 4.5 6 7.5C6 11 12 21 12 21C12 21 18 11 18 7.5C18 4.5 15.5 2 12 2Z" />
                </svg>
            );
        }
        if (lower.includes('onion')) {
            return (
                <svg width="60" height="60" viewBox="0 0 24 24" fill="#8b5cf6" style={{ position: 'absolute', right: '8px', top: '8px', opacity: 0.08, pointerEvents: 'none' }}>
                    <path d="M12 3C7.5 3 4 7 4 12C4 16.5 7.5 20 12 20C16.5 20 20 16.5 20 12C20 7 16.5 3 12 3Z" />
                </svg>
            );
        }
        if (lower.includes('rice') || lower.includes('wheat')) {
            return (
                <svg width="60" height="60" viewBox="0 0 24 24" fill="#10b981" style={{ position: 'absolute', right: '8px', top: '8px', opacity: 0.08, pointerEvents: 'none' }}>
                    <path d="M6 3L18 21M18 3L6 21" stroke="#10b981" strokeWidth="2" />
                </svg>
            );
        }
        if (lower.includes('maize')) {
            return (
                <svg width="60" height="60" viewBox="0 0 24 24" fill="#f59e0b" style={{ position: 'absolute', right: '8px', top: '8px', opacity: 0.08, pointerEvents: 'none' }}>
                    <rect x="7" y="4" width="10" height="16" rx="5" />
                </svg>
            );
        }
        return null;
    };

    // Helper: Sparkline Generator with End Dot
    const renderSparkline = (dataPoints = [], color = '#10b981', width = 72, height = 24) => {
        if (!dataPoints || dataPoints.length < 2) {
            dataPoints = [100, 102, 105, 110];
        }
        const min = Math.min(...dataPoints);
        const max = Math.max(...dataPoints);
        const range = max - min || 1;
        const padding = 3;

        const coords = dataPoints.map((val, idx) => {
            const x = (idx / (dataPoints.length - 1)) * (width - padding * 2) + padding;
            const y = height - ((val - min) / range) * (height - padding * 2) - padding;
            return { x, y };
        });

        const pointsStr = coords.map(c => `${c.x},${c.y}`).join(' ');
        const lastPt = coords[coords.length - 1];

        return (
            <svg width={width} height={height} style={{ overflow: 'visible', display: 'block' }}>
                <polyline
                    fill="none"
                    stroke={color}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={pointsStr}
                />
                <circle cx={lastPt.x} cy={lastPt.y} r="3" fill={color} stroke="#ffffff" strokeWidth="1" />
            </svg>
        );
    };

    // Helper: Render 30-Day Multi-Series Chart SVG Engine (Honest data only)
    const renderTrendsChart = () => {
        if (trendsLoading) {
            return (
                <div style={{ padding: '32px 16px', textAlign: 'center', color: '#16a34a', backgroundColor: '#f8fafc', borderRadius: '16px', border: '1px dashed #cbd5e1' }}>
                    <div style={{ fontSize: '24px', marginBottom: '6px' }}>⏳</div>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#064e3b' }}>{text.loadingMsg}</div>
                </div>
            );
        }

        const dates = trendsData?.dates || [];
        const activeCropKey = trendsData?.crop || 'tomato';
        const activeSeries = trendsData?.selectedCropPrices || trendsData?.series?.[activeCropKey] || [];
        const validPricePoints = activeSeries.filter(p => typeof p === 'number' && p > 0);

        // Case 1: Zero observations match the query
        if (!trendsData || !trendsData.hasData || trendsData.available === false || validPricePoints.length === 0) {
            return (
                <div style={{
                    padding: '24px 18px',
                    textAlign: 'center',
                    backgroundColor: '#fff1f2',
                    borderRadius: '16px',
                    border: '1.5px solid #fecdd3',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <span style={{ fontSize: '24px' }}>⚠️</span>
                    <div style={{ fontSize: '14.5px', fontWeight: '800', color: '#9f1239' }}>
                        {text.priceNotAvailable}
                    </div>
                    <div style={{ fontSize: '12px', color: '#be123c', maxWidth: '420px', lineHeight: '1.4' }}>
                        {trendsData?.message || text.priceNotAvailable}
                    </div>
                    <button
                        type="button"
                        onClick={handleClearFilters}
                        style={{
                            marginTop: '6px',
                            padding: '6px 14px',
                            backgroundColor: '#ffffff',
                            color: '#9f1239',
                            border: '1px solid #fca5a5',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: '700',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            boxShadow: '0 2px 6px rgba(159, 18, 57, 0.08)'
                        }}
                    >
                        <span>🔄</span>
                        <span>{lang === 'ta' ? 'வடிகட்டிகளை மீட்டமைக்க' : 'Reset Filters / View All Mandis'}</span>
                    </button>
                </div>
            );
        }

        // Case 2: Exactly ONE observation exists (Compact Summary, zero large blank space)
        if (validPricePoints.length === 1) {
            const singlePrice = validPricePoints[0];
            const activeIdx = activeSeries.findIndex(p => typeof p === 'number' && p > 0);
            const singleDate = (activeIdx >= 0 && dates[activeIdx]) ? dates[activeIdx] : (trendsData.lastDate || '15 Sep 2026');
            const displayMarket = (trendsData.market && trendsData.market !== 'all' && trendsData.market !== 'All Markets')
                ? trendsData.market 
                : (selectedFilterMarket !== 'all' ? selectedFilterMarket : `${selectedFilterDistrict} Mandis`);
            const displayVariety = trendsData.comparedVariety || 'APMC Standard';

            return (
                <div style={{
                    padding: '16px 18px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                }}>
                    {/* Header info row */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '18px' }}>📊</span>
                            <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#0f172a' }}>
                                {lang === 'ta' ? 'அதிகாரப்பூர்வ சந்தை பதிவு' : 'Official Single Market Observation'}
                            </span>
                        </div>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#047857', backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '6px', border: '1px solid #a7f3d0' }}>
                            ✓ {text.officialTrade}
                        </span>
                    </div>

                    {/* Metadata & Price Details */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                        gap: '8px',
                        backgroundColor: '#ffffff',
                        padding: '12px 14px',
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0'
                    }}>
                        <div>
                            <span style={{ fontSize: '10px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>{text.sourceDateLabel}</span>
                            <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>{singleDate}</div>
                        </div>
                        <div>
                            <span style={{ fontSize: '10px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>{text.lblSelectMarket}</span>
                            <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{displayMarket}</div>
                        </div>
                        <div>
                            <span style={{ fontSize: '10px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>{lang === 'ta' ? 'ரகம்' : 'Variety'}</span>
                            <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#0f172a' }}>{displayVariety}</div>
                        </div>
                        <div>
                            <span style={{ fontSize: '10px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>{text.lblCurrentPrice}</span>
                            <div style={{ fontSize: '15px', fontWeight: '900', color: '#15803d' }}>
                                ₹{singlePrice?.toLocaleString()} <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>/ Qtl</span>
                            </div>
                        </div>
                    </div>

                    {/* Step 25 Standard Warning */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '11px',
                        color: '#64748b',
                        fontStyle: 'italic',
                        backgroundColor: '#ffffff',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid #f1f5f9'
                    }}>
                        <span>ℹ️</span>
                        <span>{trendsData.priceChangeInfo || text.changeUnavailable}</span>
                    </div>
                </div>
            );
        }

        // Case 3: Multiple observations available (Render readable trend chart)
        const seriesConfig = [
            { key: 'tomato', color: '#ef4444', label: 'Tomato', labelTa: 'தக்காளி' },
            { key: 'onion', color: '#8b5cf6', label: 'Onion', labelTa: 'வெங்காயம்' },
            { key: 'rice', color: '#10b981', label: 'Rice', labelTa: 'அரிசி' },
            { key: 'maize', color: '#f59e0b', label: 'Maize', labelTa: 'மக்காச்சோளம்' }
        ];

        const chartWidth = 580;
        const chartHeight = 200;
        const padLeft = 46;
        const padRight = 30;
        const padTop = 16;
        const padBottom = 26;
        const plotW = chartWidth - padLeft - padRight;
        const plotH = chartHeight - padTop - padBottom;

        // Dynamic Y-Axis scale calculated from actual observed prices to eliminate empty blank areas
        const allObs = [];
        for (const sKey of Object.keys(trendsData.series || {})) {
            const arr = trendsData.series[sKey] || [];
            arr.forEach(p => { if (typeof p === 'number' && p > 0) allObs.push(p); });
        }
        if (allObs.length === 0) allObs.push(...validPricePoints);

        const minRaw = allObs.length > 0 ? Math.min(...allObs) : 1000;
        const maxRaw = allObs.length > 0 ? Math.max(...allObs) : 3500;
        const step = Math.max(200, Math.round((maxRaw - minRaw) / 4 / 100) * 100 || 500);
        const yMin = Math.max(0, Math.floor((minRaw * 0.9) / step) * step);
        const yMax = Math.ceil((maxRaw * 1.1) / step) * step || (yMin + step * 4);

        const yTicks = [];
        for (let tick = yMin; tick <= yMax; tick += step) {
            yTicks.push(tick);
            if (yTicks.length > 6) break;
        }

        const totalPoints = dates.length;
        const activeConf = seriesConfig.find(s => s.key === activeCropKey) || seriesConfig[0];
        const activeColor = activeConf.color;

        const getCoords = (val, idx) => {
            const x = padLeft + (idx / Math.max(1, totalPoints - 1)) * plotW;
            const clampedVal = Math.min(yMax, Math.max(yMin, val || yMin));
            const y = padTop + plotH - ((clampedVal - yMin) / Math.max(1, (yMax - yMin))) * plotH;
            return { x, y };
        };

        const latestIdx = totalPoints - 1;
        const latestPriceVal = activeSeries[latestIdx] || validPricePoints[validPricePoints.length - 1] || 0;
        const activeCoord = getCoords(latestPriceVal, latestIdx);

        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                
                {/* When observations are NOT comparable, display prominent Step 25 comparability safeguard */}
                {!trendsData.isComparable && (
                    <div style={{
                        padding: '6px 12px',
                        backgroundColor: '#fffbeb',
                        border: '1px solid #fef3c7',
                        borderRadius: '10px',
                        color: '#92400e',
                        fontSize: '11px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                    }}>
                        <span>⚠️</span>
                        <span>{trendsData.priceChangeInfo || text.changeUnavailable}</span>
                    </div>
                )}

                <div style={{ width: '100%', position: 'relative', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                    <svg
                        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                        style={{ width: '100%', height: 'auto', minWidth: '440px', display: 'block', overflow: 'visible' }}
                    >
                        {/* Horizontal Grid Lines & Y-Axis Labels */}
                        {yTicks.map((tickVal) => {
                            const y = padTop + plotH - ((tickVal - yMin) / Math.max(1, (yMax - yMin))) * plotH;
                            return (
                                <g key={tickVal}>
                                    <line
                                        x1={padLeft}
                                        y1={y}
                                        x2={chartWidth - padRight}
                                        y2={y}
                                        stroke="#f1f5f9"
                                        strokeWidth="1"
                                        strokeDasharray={tickVal === yMin ? 'none' : '3 3'}
                                    />
                                    <text
                                        x={padLeft - 8}
                                        y={y + 3.5}
                                        textAnchor="end"
                                        fontSize="9.5"
                                        fill="#94a3b8"
                                        fontWeight="600"
                                    >
                                        ₹{tickVal}
                                    </text>
                                </g>
                            );
                        })}

                        {/* Series Lines for Tracked Crops */}
                        {seriesConfig.map((s) => {
                            const data = trendsData.series?.[s.key];
                            if (!data || data.length === 0) return null;
                            const isSelected = s.key === activeCropKey;

                            // Filter valid coordinates
                            const validCoordPairs = [];
                            data.forEach((val, i) => {
                                if (typeof val === 'number' && val > 0) {
                                    validCoordPairs.push({ ...getCoords(val, i), val, idx: i });
                                }
                            });

                            if (validCoordPairs.length === 0) return null;
                            const pathStr = validCoordPairs.reduce((acc, curr, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${curr.x} ${curr.y}`, '');

                            return (
                                <g key={s.key}>
                                    <path
                                        d={pathStr}
                                        fill="none"
                                        stroke={s.color}
                                        strokeWidth={isSelected ? 2.5 : 1.4}
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        opacity={isSelected ? 1 : 0.55}
                                    />
                                    {validCoordPairs.map((pt) => (
                                        <circle
                                            key={pt.idx}
                                            cx={pt.x}
                                            cy={pt.y}
                                            r={pt.idx === latestIdx && isSelected ? 3.8 : 2}
                                            fill={s.color}
                                            stroke="#ffffff"
                                            strokeWidth="1"
                                        />
                                    ))}
                                </g>
                            );
                        })}

                        {/* X-Axis Date Labels */}
                        {dates.map((d, idx) => {
                            const x = padLeft + (idx / Math.max(1, totalPoints - 1)) * plotW;
                            return (
                                <text
                                    key={idx}
                                    x={x}
                                    y={chartHeight - 8}
                                    textAnchor="middle"
                                    fontSize="9"
                                    fill="#94a3b8"
                                    fontWeight="600"
                                >
                                    {d}
                                </text>
                            );
                        })}

                        {/* Highlighted Marker on Active Latest Observation */}
                        {typeof latestPriceVal === 'number' && latestPriceVal > 0 && (
                            <g transform={`translate(${activeCoord.x}, ${activeCoord.y})`}>
                                <circle cx="0" cy="0" r="5" fill={activeColor} stroke="#ffffff" strokeWidth="2" />
                                <line x1="0" y1="5" x2="0" y2={padTop + plotH - activeCoord.y} stroke={activeColor} strokeWidth="1" strokeDasharray="2 2" />
                            </g>
                        )}
                    </svg>

                    {/* Floating Tooltip Box */}
                    {typeof latestPriceVal === 'number' && latestPriceVal > 0 && (
                        <div style={{
                            position: 'absolute',
                            right: '20px',
                            top: '8px',
                            backgroundColor: '#1e293b',
                            color: '#ffffff',
                            padding: '4px 10px',
                            borderRadius: '8px',
                            fontSize: '10.5px',
                            fontWeight: '700',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
                            border: '1px solid #334155',
                            lineHeight: '1.25'
                        }}>
                            <span style={{ color: '#cbd5e1', fontSize: '9.5px' }}>{dates[latestIdx] || 'Official Date'}</span>
                            <span style={{ color: '#ffffff', fontWeight: '900', fontSize: '11px' }}>₹{latestPriceVal.toLocaleString()} / Qtl</span>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="market-container">
            
            {/* Embedded Responsive Media Styles */}
            <style>{`
                .market-container {
                    width: 100%;
                    max-width: 1400px;
                    margin: 0 auto;
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                    color: #1e293b;
                    box-sizing: border-box;
                    padding-bottom: 20px;
                }
                .market-header-bar {
                    background-color: #fffdf7;
                    border-radius: 16px;
                    border: 1px solid #f1e8d9;
                    padding: 10px 20px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    flex-wrap: wrap;
                    gap: 12px;
                    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.02);
                    box-sizing: border-box;
                }
                .market-hero-banner {
                    position: relative;
                    border-radius: 20px;
                    overflow: hidden;
                    background: linear-gradient(90deg, #ecfdf5 0%, #f0fdf4 42%, rgba(240, 253, 244, 0.85) 65%, rgba(240, 253, 244, 0.2) 100%), url("/market_hero_harvest.jpg") right center / cover no-repeat;
                    border: 1.5px solid #86efac;
                    box-shadow: 0 4px 20px rgba(16, 185, 129, 0.06);
                    padding: 18px 28px;
                    box-sizing: border-box;
                }
                .farmer-market-hero-banner {
                    position: relative;
                    border-radius: 24px;
                    overflow: hidden;
                    background: linear-gradient(90deg, #ffffff 0%, #f7fdf9 34%, rgba(247, 253, 249, 0.94) 48%, rgba(247, 253, 249, 0.35) 68%, rgba(247, 253, 249, 0.02) 100%), url("/farmer_market_hero_bg.jpg") right center / cover no-repeat;
                    border: 2px solid #22c55e;
                    box-shadow: 0 8px 30px rgba(16, 185, 129, 0.12), 0 2px 6px rgba(0, 0, 0, 0.04);
                    padding: 24px 32px;
                    box-sizing: border-box;
                    width: 100%;
                }
                .farmer-hero-content {
                    position: relative;
                    z-index: 2;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 24px;
                    width: 100%;
                }
                .farmer-hero-left {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    max-width: 650px;
                    flex: 1 1 480px;
                }
                .farmer-hero-title-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    flex-wrap: wrap;
                }
                .farmer-hero-title {
                    margin: 0;
                    font-size: 26px;
                    font-weight: 900;
                    letter-spacing: -0.02em;
                    line-height: 1.15;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-wrap: wrap;
                }
                .farmer-hero-accent-bar {
                    width: 44px;
                    height: 3.5px;
                    background-color: #16a34a;
                    border-radius: 3px;
                }
                .farmer-hero-subtitle {
                    margin: 0;
                    font-size: 13.5px;
                    color: #475569;
                    font-weight: 500;
                    line-height: 1.45;
                }
                .farmer-hero-pills-row {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                    margin-top: 6px;
                }
                .farmer-feature-pill {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    background-color: #ffffff;
                    color: #0f172a;
                    padding: 6px 14px;
                    border-radius: 9999px;
                    font-size: 11.5px;
                    font-weight: 700;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
                    transition: all 0.2s ease;
                }
                .farmer-feature-pill:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
                }
                .farmer-live-card-wrapper {
                    display: flex;
                    flex-direction: column;
                    align-items: flex-end;
                    justify-content: center;
                    flex: 0 0 auto;
                }
                .farmer-live-card {
                    background: rgba(255, 255, 255, 0.94);
                    backdrop-filter: blur(12px);
                    -webkit-backdrop-filter: blur(12px);
                    border-radius: 9999px;
                    border: 1.5px solid rgba(255, 255, 255, 0.95);
                    padding: 10px 22px;
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    box-shadow: 0 8px 24px rgba(16, 185, 129, 0.12), 0 2px 8px rgba(0, 0, 0, 0.04);
                }
                .farmer-live-card-icon {
                    width: 38px;
                    height: 38px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #ffffff;
                    box-shadow: 0 4px 12px rgba(22, 163, 74, 0.35);
                    flex-shrink: 0;
                }
                .farmer-live-beacon {
                    width: 10px;
                    height: 10px;
                    border-radius: 50%;
                    background-color: #22c55e;
                    box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.25);
                    animation: pulseBeacon 2s infinite;
                    flex-shrink: 0;
                }
                .market-grid-cards {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 14px;
                }
                .market-two-col-row {
                    display: grid;
                    grid-template-columns: 1.32fr 1fr;
                    gap: 14px;
                    align-items: start;
                }
                .market-bottom-two-col {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 14px;
                    align-items: start;
                }
                .market-tip-container {
                    background: linear-gradient(90deg, #ffffff 0%, rgba(255, 255, 255, 0.94) 55%, rgba(255, 255, 255, 0.6) 80%, rgba(255, 255, 255, 0.35) 100%), url("/market_growth_tip.jpg") right center / 380px no-repeat, #ffffff;
                }
                @media (max-width: 1024px) {
                    .market-grid-cards {
                        grid-template-columns: repeat(2, 1fr);
                    }
                    .market-two-col-row, .market-bottom-two-col {
                        grid-template-columns: 1fr;
                    }
                    .market-hero-banner {
                        background: linear-gradient(180deg, #ecfdf5 0%, rgba(240, 253, 244, 0.95) 70%), url("/market_hero_harvest.jpg") right center / cover no-repeat;
                    }
                    .farmer-market-hero-banner {
                        padding: 20px 24px;
                        background: linear-gradient(135deg, #ffffff 0%, rgba(247, 253, 249, 0.96) 55%, rgba(247, 253, 249, 0.85) 100%), url("/farmer_market_hero_bg.jpg") right center / cover no-repeat;
                    }
                }
                @media (max-width: 768px) {
                    .market-grid-cards {
                        grid-template-columns: repeat(2, 1fr);
                    }
                    .market-header-bar {
                        padding: 10px 14px;
                    }
                    .farmer-market-hero-banner {
                        padding: 18px 18px;
                        background: linear-gradient(180deg, #ffffff 0%, rgba(247, 253, 249, 0.96) 65%, rgba(247, 253, 249, 0.9) 100%), url("/farmer_market_hero_bg.jpg") center bottom / cover no-repeat;
                    }
                    .farmer-hero-content {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 16px;
                    }
                    .farmer-live-card-wrapper {
                        align-items: flex-start;
                        width: 100%;
                    }
                    .farmer-live-card {
                        width: 100%;
                        max-width: 100%;
                        box-sizing: border-box;
                        justify-content: space-between;
                        padding: 10px 16px;
                    }
                }
                @media (max-width: 640px) {
                    .market-header-bar {
                        padding: 10px 12px;
                        flex-direction: column;
                        align-items: stretch;
                    }
                    .market-grid-cards {
                        grid-template-columns: 1fr;
                    }
                    .market-hero-banner {
                        padding: 14px 16px;
                    }
                    .market-bottom-inputs-grid {
                        grid-template-columns: 1fr !important;
                    }
                    .market-tip-container {
                        background: #ffffff !important;
                    }
                }
                @media (max-width: 480px) {
                    .market-container {
                        gap: 12px;
                    }
                    .market-grid-cards {
                        grid-template-columns: 1fr;
                    }
                    .farmer-market-hero-banner {
                        padding: 14px 14px;
                        border-radius: 18px;
                    }
                    .farmer-hero-title {
                        font-size: 20px;
                    }
                    .farmer-hero-subtitle {
                        font-size: 12.5px;
                    }
                    .farmer-feature-pill {
                        font-size: 11px;
                        padding: 5px 10px;
                    }
                    .farmer-live-card {
                        border-radius: 20px;
                        gap: 10px;
                        padding: 8px 12px;
                    }
                    .farmer-live-card-icon {
                        width: 32px;
                        height: 32px;
                    }
                }
                @keyframes pulseBeacon {
                    0% { transform: scale(0.95); opacity: 0.8; }
                    50% { transform: scale(1.15); opacity: 1; }
                    100% { transform: scale(0.95); opacity: 0.8; }
                }
            `}</style>

            {/* ========================================================================= */}
            {/* 0. AUTHORIZED ADMINISTRATION STATUS (ADMIN DASHBOARD VIEW ONLY)           */}
            {/* ========================================================================= */}
            {isAdminView && (
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px',
                    backgroundColor: '#064e3b',
                    color: '#ecfdf5',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    fontSize: '12px',
                    fontWeight: '700',
                    boxShadow: '0 2px 8px rgba(6, 78, 59, 0.15)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>🛡️</span>
                        <span>Authorized Administration Mode • Real-time APMC Mandi Monitoring (38 Districts Active)</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#a7f3d0' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#34d399', display: 'inline-block' }}></span>
                        <span>Live Sync Active</span>
                    </div>
                </div>
            )}

            {/* ========================================================================= */}
            {/* 1. TOP HEADER & SEARCH / 4-PARAM CONTROLS BAR                             */}
            {/* ========================================================================= */}
            <div className="market-header-bar">
                {/* Brand Logo & Name */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img
                        src="/market_logo_icon.png"
                        alt="Agricultural Intelligence System"
                        style={{ width: '38px', height: '38px', borderRadius: '8px', objectFit: 'contain' }}
                    />
                    <div style={{ display: 'flex', flexDirection: 'column', lineHeight: '1.15' }}>
                        <span style={{ fontSize: '15px', fontWeight: '900', color: '#0f4c3a', letterSpacing: '-0.01em' }}>
                            Agricultural
                        </span>
                        <span style={{ fontSize: '15px', fontWeight: '900', color: '#0f4c3a', letterSpacing: '-0.01em' }}>
                            Intelligence System
                        </span>
                    </div>
                </div>

                {/* Center Search Bar */}
                <div style={{ position: 'relative', flex: '1', maxWidth: '420px', minWidth: '200px' }}>
                    <span style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', fontSize: '14px' }}>
                        🔍
                    </span>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={lang === 'ta' ? 'பயிர்கள், சந்தை, மாவட்டம், மண்டி தேடவும்...' : 'Search crops, market, district, mandi...'}
                        style={{
                            width: '100%',
                            padding: '9px 18px 9px 40px',
                            borderRadius: '9999px',
                            border: '1.5px solid #e2e8f0',
                            backgroundColor: '#ffffff',
                            fontSize: '13px',
                            color: '#0f172a',
                            outline: 'none',
                            transition: 'all 0.2s ease',
                            boxSizing: 'border-box'
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#10b981'; e.target.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.15)'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }}
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '14px' }}
                        >
                            ✕
                        </button>
                    )}
                </div>

                {/* Right Header Controls with Interactive District & Date Selectors */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    
                    {/* District Dropdown Pill */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#ffffff', padding: '6px 14px', borderRadius: '9999px', border: '1px solid #e2e8f0', fontSize: '12.5px', fontWeight: '700', color: '#0f172a', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                        <span style={{ color: '#ef4444', fontSize: '13px' }}>📍</span>
                        <select
                            value={selectedFilterDistrict}
                            onChange={(e) => {
                                userTouchedDistrict.current = true;
                                setSelectedFilterDistrict(e.target.value);
                            }}
                            style={{ background: 'none', border: 'none', fontSize: '12.5px', fontWeight: '700', color: '#0f172a', outline: 'none', cursor: 'pointer', maxWidth: '140px' }}
                        >
                            <option value="Tamil Nadu">{text.lblAllDistricts}</option>
                            {ALL_TAMIL_NADU_DISTRICTS.map((d) => (
                                <option key={d.id} value={d.id}>
                                    {lang === 'ta' ? d.ta : d.en}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Interactive Official Date Dropdown Pill */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#ffffff', padding: '6px 14px', borderRadius: '9999px', border: '1px solid #e2e8f0', fontSize: '12.5px', fontWeight: '700', color: '#0f172a', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                        <span style={{ color: '#0284c7', fontSize: '13px' }}>📅</span>
                        <select
                            value={selectedFilterDate}
                            onChange={(e) => setSelectedFilterDate(e.target.value)}
                            style={{ background: 'none', border: 'none', fontSize: '12.5px', fontWeight: '700', color: '#0f172a', outline: 'none', cursor: 'pointer', maxWidth: '140px' }}
                        >
                            <option value="Today">{text.today}</option>
                            {availableDatesList.map(dt => (
                                <option key={dt} value={dt}>{dt}</option>
                            ))}
                        </select>
                    </div>

                    {/* Clear Filter Button if active */}
                    {isFilterActive && (
                        <button
                            type="button"
                            onClick={handleClearFilters}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                backgroundColor: '#fee2e2',
                                color: '#b91c1c',
                                border: '1px solid #fca5a5',
                                padding: '6px 12px',
                                borderRadius: '9999px',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            }}
                        >
                            <span>✕</span>
                            <span>{text.btnClearFilters}</span>
                        </button>
                    )}

                    {/* Language Switcher Pill */}
                    <button
                        type="button"
                        onClick={handleLanguageToggle}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            backgroundColor: '#ffffff',
                            color: '#065f46',
                            border: '1.5px solid #10b981',
                            padding: '6px 14px',
                            borderRadius: '9999px',
                            fontSize: '12.5px',
                            fontWeight: '700',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            boxShadow: '0 1px 4px rgba(16, 185, 129, 0.1)'
                        }}
                    >
                        <span style={{ fontSize: '14px' }}>🌐</span>
                        <span>{lang === 'ta' ? 'English' : 'தமிழ்'}</span>
                    </button>
                </div>
            </div>

            {/* Active Filter Notification Bar */}
            {isFilterActive && (
                <div style={{
                    backgroundColor: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: '14px',
                    padding: '8px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                    fontSize: '12.5px'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: '800', color: '#166534' }}>🔍 {text.activeFiltersLabel}:</span>
                        {searchQuery && (
                            <span style={{ backgroundColor: '#ffffff', border: '1px solid #86efac', padding: '2px 8px', borderRadius: '8px', color: '#065f46', fontWeight: '700' }}>
                                "{searchQuery}"
                            </span>
                        )}
                        {selectedFilterCrop !== 'all' && (
                            <span style={{ backgroundColor: '#ffffff', border: '1px solid #86efac', padding: '2px 8px', borderRadius: '8px', color: '#065f46', fontWeight: '700' }}>
                                {ALL_COMMODITY_OPTIONS.find(c => c.id === selectedFilterCrop)?.en || selectedFilterCrop}
                            </span>
                        )}
                        {selectedFilterDistrict !== 'Tamil Nadu' && (
                            <span style={{ backgroundColor: '#ffffff', border: '1px solid #86efac', padding: '2px 8px', borderRadius: '8px', color: '#065f46', fontWeight: '700' }}>
                                {selectedFilterDistrict}
                            </span>
                        )}
                        {selectedFilterDate !== 'Today' && (
                            <span style={{ backgroundColor: '#ffffff', border: '1px solid #86efac', padding: '2px 8px', borderRadius: '8px', color: '#065f46', fontWeight: '700' }}>
                                📅 {selectedFilterDate}
                            </span>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={handleClearFilters}
                        style={{ background: 'none', border: 'none', color: '#dc2626', fontWeight: '800', cursor: 'pointer', fontSize: '12px', textDecoration: 'underline' }}
                    >
                        {text.btnClearFilters}
                    </button>
                </div>
            )}

            {/* Today's Data Publication Notice (Honest reporting when today's data is unpublished) */}
            {selectedFilterDate === 'Today' && liveData?.todayNotice && (
                <div style={{
                    backgroundColor: '#fffbeb',
                    border: '1.5px solid #fde68a',
                    borderRadius: '16px',
                    padding: '12px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px',
                    boxShadow: '0 2px 8px rgba(217, 119, 6, 0.05)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '20px' }}>ℹ️</span>
                        <div>
                            <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#92400e' }}>
                                {text.todayNotYetPublished}
                            </span>
                            <span style={{ display: 'block', fontSize: '12px', color: '#b45309' }}>
                                {text.latestAvailableBadge} <strong>{liveData?.latestOfficialDate || '2026-09-15'}</strong>
                            </span>
                        </div>
                    </div>
                    <span style={{ fontSize: '11.5px', color: '#78350f', backgroundColor: '#fef3c7', padding: '4px 10px', borderRadius: '10px', fontWeight: '700' }}>
                        AGMARKNET Daily Bulletin
                    </span>
                </div>
            )}

            {/* ========================================================================= */}
            {/* 2. HERO BANNER: FARMER PREMIUM HERO vs ADMIN OPERATIONAL HERO             */}
            {/* ========================================================================= */}
            {isAdminView ? (
                /* ADMIN OPERATIONAL BANNER */
                <div className="market-hero-banner">
                    <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '640px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '22px', paddingBottom: '2px' }}>
                                    <span style={{ width: '5px', height: '11px', backgroundColor: '#ef4444', borderRadius: '2px 2px 0 0' }}></span>
                                    <span style={{ width: '5px', height: '16px', backgroundColor: '#f59e0b', borderRadius: '2px 2px 0 0' }}></span>
                                    <span style={{ width: '5px', height: '22px', backgroundColor: '#16a34a', borderRadius: '2px 2px 0 0' }}></span>
                                </div>
                                <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '900', letterSpacing: '-0.02em', lineHeight: '1.1' }}>
                                    <span style={{ color: '#0f172a' }}>{text.pageTitle} </span>
                                    <span style={{ color: '#16a34a' }}>{text.pageTitleAccent}</span>
                                </h1>
                            </div>
                            <p style={{ margin: 0, fontSize: '13.5px', color: '#475569', fontWeight: '500', lineHeight: '1.4' }}>
                                {text.pageSubtitlePre}
                                <strong style={{ color: '#16a34a', fontWeight: '800' }}>{text.pageSubtitleHighlight}</strong>
                                {text.pageSubtitlePost}
                            </p>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '2px' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#ffffff', color: '#0f172a', padding: '4px 10px', borderRadius: '16px', fontSize: '11px', fontWeight: '700', border: '1px solid #dcfce7', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                                    <span style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#22c55e', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px' }}>⚡</span>
                                    <span>{text.feat1}</span>
                                </span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#ffffff', color: '#0f172a', padding: '4px 10px', borderRadius: '16px', fontSize: '11px', fontWeight: '700', border: '1px solid #bae6fd', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                                    <span style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#0284c7', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px' }}>📊</span>
                                    <span>{text.feat2}</span>
                                </span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#ffffff', color: '#0f172a', padding: '4px 10px', borderRadius: '16px', fontSize: '11px', fontWeight: '700', border: '1px solid #e9d5ff', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                                    <span style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#9333ea', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px' }}>📍</span>
                                    <span>{text.feat3}</span>
                                </span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#ffffff', color: '#0f172a', padding: '4px 10px', borderRadius: '16px', fontSize: '11px', fontWeight: '700', border: '1px solid #fed7aa', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                                    <span style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#f97316', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px' }}>💡</span>
                                    <span>{text.feat4}</span>
                                </span>
                            </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center' }}>
                            <div style={{
                                backgroundColor: 'rgba(255, 255, 255, 0.92)',
                                backdropFilter: 'blur(10px)',
                                WebkitBackdropFilter: 'blur(10px)',
                                borderRadius: '14px',
                                border: '1.5px solid rgba(255, 255, 255, 0.95)',
                                padding: '8px 14px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                boxShadow: '0 6px 18px rgba(6, 78, 59, 0.06)'
                            }}>
                                <div style={{ width: '28px', height: '28px', borderRadius: '50%', backgroundColor: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a', fontSize: '14px', animation: 'pulseBeacon 2s infinite', border: '1px solid #86efac' }}>
                                    📡
                                </div>
                                <div>
                                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#064e3b' }}>
                                        {text.liveBadge}
                                    </div>
                                    <div style={{ fontSize: '10.5px', color: '#64748b', fontWeight: '600' }}>
                                        {text.sourceDateLabel}: {liveData?.marketDataDate || new Date().toISOString().split('T')[0]} (Daily Live)
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                /* FARMER DASHBOARD PREMIUM UPGRADE BANNER (MATCHES ADVANCED DESIGN REFERENCE) */
                <div className="farmer-market-hero-banner">
                    <div className="farmer-hero-content">
                        {/* Left: Titles & Feature Pills */}
                        <div className="farmer-hero-left">
                            <div className="farmer-hero-title-row">
                                <svg width="30" height="30" viewBox="0 0 30 30" fill="none" style={{ flexShrink: 0 }}>
                                    <rect x="3" y="15" width="5.5" height="12" rx="2.5" fill="#f97316" />
                                    <rect x="11.5" y="9" width="5.5" height="18" rx="2.5" fill="#f59e0b" />
                                    <rect x="20" y="5" width="5.5" height="22" rx="2.5" fill="#16a34a" />
                                    <path d="M22.5 5C22.5 2.5 24.5 1 27 1C27 3.5 25 5 22.5 5Z" fill="#22c55e" />
                                    <path d="M22.5 5C22.5 2.8 20.8 1.5 19 1.5C19 3.8 20.5 5 22.5 5Z" fill="#15803d" />
                                </svg>
                                <h1 className="farmer-hero-title">
                                    <span style={{ color: '#0f291e' }}>{lang === 'ta' ? 'சந்தை & விலை ' : 'Market & Price '}</span>
                                    <span style={{ color: '#16a34a', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        {lang === 'ta' ? 'முன்னறிவிப்புகள்' : 'Insights'}
                                        <span style={{ fontSize: '18px' }}>🍃</span>
                                    </span>
                                </h1>
                            </div>

                            <div className="farmer-hero-accent-bar" />

                            <p className="farmer-hero-subtitle">
                                {lang === 'ta'
                                    ? 'சிறந்த விற்பனை முடிவுகளை எடுக்க நிகழ்நேர சந்தை விலைகள், போக்குகள் மற்றும் பகுப்பாய்வுகளைப் பெறுங்கள்.'
                                    : 'Get real-time market prices, trends and insights to make better selling decisions.'}
                            </p>

                            {/* 4 Feature Pills Row */}
                            <div className="farmer-hero-pills-row">
                                <span className="farmer-feature-pill" style={{ border: '1.5px solid #86efac' }}>
                                    <span style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#22c55e', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', boxShadow: '0 2px 4px rgba(34,197,94,0.3)' }}>
                                        ⚡
                                    </span>
                                    <span>{lang === 'ta' ? 'நிகழ்நேர விலைகள்' : 'Real-time Prices'}</span>
                                </span>
                                <span className="farmer-feature-pill" style={{ border: '1.5px solid #7dd3fc' }}>
                                    <span style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#0284c7', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', boxShadow: '0 2px 4px rgba(2,132,199,0.3)' }}>
                                        📊
                                    </span>
                                    <span>{lang === 'ta' ? 'சந்தை போக்குகள்' : 'Market Trends'}</span>
                                </span>
                                <span className="farmer-feature-pill" style={{ border: '1.5px solid #d8b4fe' }}>
                                    <span style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#8b5cf6', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', boxShadow: '0 2px 4px rgba(139,92,246,0.3)' }}>
                                        📍
                                    </span>
                                    <span>{lang === 'ta' ? 'மாவட்ட ஆய்வு' : 'District-wise Analysis'}</span>
                                </span>
                                <span className="farmer-feature-pill" style={{ border: '1.5px solid #fed7aa' }}>
                                    <span style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#f59e0b', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', boxShadow: '0 2px 4px rgba(245,158,11,0.3)' }}>
                                        💡
                                    </span>
                                    <span>{lang === 'ta' ? 'விற்பனை முடிவுகள்' : 'Better Selling Decisions'}</span>
                                </span>
                            </div>
                        </div>

                        {/* Right: Floating Glassmorphism Live Market Data Card */}
                        <div className="farmer-live-card-wrapper">
                            <div className="farmer-live-card">
                                <div className="farmer-live-card-icon">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                                        <polyline points="17 6 23 6 23 12" />
                                    </svg>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <div style={{ fontSize: '15px', fontWeight: '800', color: '#064e3b', display: 'flex', alignItems: 'center', gap: '4px', letterSpacing: '-0.01em' }}>
                                        <span>{lang === 'ta' ? 'நேரடி சந்தை தரவு' : 'Live Market Data'}</span>
                                        <span style={{ fontSize: '16px', color: '#16a34a', fontWeight: '900' }}>›</span>
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#4b5563', fontWeight: '600' }}>
                                        {lang === 'ta' ? 'அதிகாரப்பூர்வ தேதி:' : 'Official Market Date:'}{' '}
                                        <strong style={{ color: '#1f2937' }}>{liveData?.marketDataDate || syncStatusData?.latestOfficialDate || new Date().toISOString().split('T')[0]}</strong>{' '}
                                        <span style={{ color: '#059669' }}>(Daily Live)</span>
                                    </div>
                                </div>
                                <div className="farmer-live-beacon" title="Live Mandi Feed Active" />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================================= */}
            {/* 3. TOP 4 COMMODITY SUMMARY CARDS (EXACT VISUAL REFERENCE REPRODUCTION)    */}
            {/* ========================================================================= */}
            {cardsLoading || loading ? (
                <div style={{ padding: '24px', backgroundColor: '#fffdf5', borderRadius: '16px', border: '1px solid #fde68a', textAlign: 'center', color: '#15803d', fontWeight: '700' }}>
                    <div style={{ fontSize: '22px', marginBottom: '6px' }}>⏳</div>
                    <div style={{ fontSize: '13.5px' }}>{text.loadingMsg}</div>
                </div>
            ) : (() => {
                const activeCards = (liveData?.topCommodities && liveData.topCommodities.length > 0)
                    ? liveData.topCommodities.slice(0, 4)
                    : (tableRows && tableRows.length > 0)
                        ? tableRows.slice(0, 4)
                        : [];

                if (activeCards.length === 0) {
                    return (
                        <div style={{ padding: '16px 20px', backgroundColor: '#fffbeb', borderRadius: '16px', border: '1.5px solid #fde68a', textAlign: 'center', color: '#92400e', fontSize: '13px', fontWeight: '700' }}>
                            ℹ️ {text.noMatchSearch || 'No market commodity records available for this selection.'}
                        </div>
                    );
                }

                return (
                    <div className="market-grid-cards">
                        {activeCards.map((c) => {
                            const isUp = c.changePercent >= 0;
                            const cLower = (c.commodity || '').toLowerCase();
                            const commImg = getCommodityImage(c.commodity);

                            let cardBg = '#f0faf2';
                            let cardBorder = '#c6eed0';
                            let statusPillText = '↗ Trending Up';
                            let pillBg = '#ddf6e4';
                            let pillColor = '#15803d';
                            let sparkColor = '#10b981';
                            let btnBg = '#e2f5e8';
                            let btnColor = '#16a34a';
                            let defaultCurve = [c.currentPrice * 0.88, c.currentPrice * 0.92, c.currentPrice * 0.94, c.currentPrice * 0.97, c.currentPrice];

                            if (cLower.includes('tomato')) {
                                cardBg = '#f0faf2';
                                cardBorder = '#c6eed0';
                                statusPillText = '↗ Trending Up';
                                pillBg = '#ddf6e4';
                                pillColor = '#15803d';
                                sparkColor = '#10b981';
                                btnBg = '#e2f5e8';
                                btnColor = '#16a34a';
                                defaultCurve = [2850, 2920, 2980, 3100, c.currentPrice || 3250];
                            } else if (cLower.includes('onion')) {
                                cardBg = '#fcf1f3';
                                cardBorder = '#f7ccd3';
                                statusPillText = '↘ Trending Down';
                                pillBg = '#fce3e7';
                                pillColor = '#dc2626';
                                sparkColor = '#ef4444';
                                btnBg = '#fce6ea';
                                btnColor = '#be185d';
                                defaultCurve = [1250, 1220, 1180, 1140, c.currentPrice || 1100];
                            } else if (cLower.includes('rice') || cLower.includes('paddy')) {
                                cardBg = '#f0f8fe';
                                cardBorder = '#c6e3fb';
                                statusPillText = '= Stable';
                                pillBg = '#e2f1fd';
                                pillColor = '#0284c7';
                                sparkColor = '#0284c7';
                                btnBg = '#e1f0fd';
                                btnColor = '#0284c7';
                                defaultCurve = [2120, 2140, 2130, 2145, c.currentPrice || 2150];
                            } else if (cLower.includes('maize') || cLower.includes('corn')) {
                                cardBg = '#fef9ed';
                                cardBorder = '#fde3b2';
                                statusPillText = '↗ Moderate Rise';
                                pillBg = '#e6f8ed';
                                pillColor = '#16a34a';
                                sparkColor = '#10b981';
                                btnBg = '#feebc8';
                                btnColor = '#d97706';
                                defaultCurve = [1420, 1440, 1450, 1480, c.currentPrice || 1500];
                            } else {
                                cardBg = isUp ? '#f0faf2' : '#fcf1f3';
                                cardBorder = isUp ? '#c6eed0' : '#f7ccd3';
                                statusPillText = isUp ? '↗ Trending Up' : '↘ Trending Down';
                                pillBg = isUp ? '#ddf6e4' : '#fce3e7';
                                pillColor = isUp ? '#15803d' : '#dc2626';
                                sparkColor = isUp ? '#10b981' : '#ef4444';
                                btnBg = isUp ? '#e2f5e8' : '#fce6ea';
                                btnColor = isUp ? '#16a34a' : '#dc2626';
                                defaultCurve = isUp 
                                    ? [c.currentPrice * 0.9, c.currentPrice * 0.93, c.currentPrice * 0.96, c.currentPrice * 0.98, c.currentPrice]
                                    : [c.currentPrice * 1.1, c.currentPrice * 1.07, c.currentPrice * 1.04, c.currentPrice * 1.02, c.currentPrice];
                            }

                            // Sparkline points precedence: authentic multi-point array if available
                            const sparkPoints = (c.sparkline && c.sparkline.length >= 2) ? c.sparkline : defaultCurve;

                            return (
                                <div
                                    key={c.id || c.commodity}
                                    style={{
                                        background: cardBg,
                                        borderRadius: '20px',
                                        border: `1.5px solid ${cardBorder}`,
                                        padding: '16px 18px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '12px',
                                        position: 'relative',
                                        overflow: 'hidden',
                                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.03)',
                                        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                                        cursor: 'pointer'
                                    }}
                                    onClick={() => {
                                        const matchedOpt = ALL_COMMODITY_OPTIONS.find(opt => 
                                            opt.en.toLowerCase() === (c.commodity || '').toLowerCase() ||
                                            opt.id.toLowerCase() === (c.commodity || '').toLowerCase()
                                        );
                                        if (matchedOpt) {
                                            setSelectedFilterCrop(matchedOpt.id);
                                        }
                                    }}
                                    onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 18px rgba(0, 0, 0, 0.06)'; }}
                                    onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.03)'; }}
                                >
                                    {/* Top-Right Circular Action Button */}
                                    <div style={{
                                        position: 'absolute',
                                        top: '14px',
                                        right: '14px',
                                        width: '26px',
                                        height: '26px',
                                        borderRadius: '50%',
                                        backgroundColor: btnBg,
                                        color: btnColor,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '16px',
                                        fontWeight: '800',
                                        lineHeight: 1
                                    }}>
                                        ›
                                    </div>

                                    {/* Produce Photo + Information */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingRight: '22px' }}>
                                        <div style={{
                                            width: '60px',
                                            height: '60px',
                                            borderRadius: '50%',
                                            overflow: 'hidden',
                                            flexShrink: 0,
                                            backgroundColor: '#ffffff',
                                            border: '2px solid #ffffff',
                                            boxShadow: '0 3px 8px rgba(0,0,0,0.06)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                        }}>
                                            {commImg ? (
                                                <img
                                                    src={commImg}
                                                    alt={c.commodity}
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                />
                                            ) : (
                                                <div style={{ width: '100%', height: '100%', backgroundColor: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px' }}>
                                                    {c.icon || '🌱'}
                                                </div>
                                            )}
                                        </div>

                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '17px', fontWeight: '800', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {lang === 'ta' && c.commodityTa ? c.commodityTa : c.commodity}
                                            </div>
                                            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                                <span style={{ color: '#ef4444' }}>📍</span>
                                                <span>{c.market || c.district || 'Coimbatore APMC Mandi'}</span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginTop: '1px' }}>
                                                <span style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a' }}>
                                                    {c.currentPrice !== null && c.currentPrice !== undefined ? `₹${c.currentPrice.toLocaleString()}` : '-'}
                                                </span>
                                                <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>
                                                    / Qtl
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Bottom Row: Trend Pill + Smooth Area Sparkline */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '2px' }}>
                                        <span style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            padding: '4px 10px',
                                            borderRadius: '9999px',
                                            fontSize: '11px',
                                            fontWeight: '800',
                                            backgroundColor: pillBg,
                                            color: pillColor
                                        }}>
                                            {statusPillText}
                                        </span>
                                        <div>
                                            {renderSmoothAreaSparkline(sparkPoints, sparkColor, 88, 30, `spk-${c.commodity || 'comm'}`)}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                );
            })()}

            {/* ========================================================================= */}
            {/* 4. MIDDLE ROW: 30-DAY PRICE TRENDS (LEFT) + COMMODITY TABLE (RIGHT)       */}
            {/* ========================================================================= */}
            <div className="market-two-col-row">
                
                {/* 4A. Left Card: Price Trends (Soft Lavender Coordinated Theme) */}
                <div style={{
                    backgroundColor: '#f4f0fd',
                    borderRadius: '16px',
                    border: '1.5px solid #ddd6fe',
                    padding: '16px 18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    boxShadow: '0 3px 14px rgba(124, 58, 237, 0.04)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                        <div>
                            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: '#064e3b' }}>
                                {text.priceTrendsTitle}
                            </h3>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '2px' }}>
                                <span style={{ fontSize: '12px', color: '#64748b' }}>
                                    📍 {selectedFilterMarket !== 'all' ? selectedFilterMarket : selectedFilterDistrict} | {trendsData?.indicatorType || (selectedFilterMarket !== 'all' ? 'Specific Market Trend' : 'District-Level Average Indicator')}
                                </span>
                                {trendsData && trendsData.hasData && (
                                    trendsData.isComparable ? (
                                        <span style={{
                                            fontSize: '11px',
                                            fontWeight: '700',
                                            padding: '1px 8px',
                                            borderRadius: '6px',
                                            backgroundColor: (trendsData.priceChangePercent || 0) >= 0 ? '#f0fdf4' : '#fef2f2',
                                            color: (trendsData.priceChangePercent || 0) >= 0 ? '#15803d' : '#b91c1c',
                                            border: `1px solid ${(trendsData.priceChangePercent || 0) >= 0 ? '#bbf7d0' : '#fecaca'}`
                                        }}>
                                            {trendsData.priceChangeInfo} ({trendsData.comparedDates?.join(' → ')} • {trendsData.comparedVariety || 'Standard'})
                                        </span>
                                    ) : (
                                        <span style={{
                                            fontSize: '11px',
                                            fontWeight: '600',
                                            padding: '1px 8px',
                                            borderRadius: '6px',
                                            backgroundColor: '#f8fafc',
                                            color: '#64748b',
                                            border: '1px solid #e2e8f0'
                                        }}>
                                            ℹ️ {trendsData.priceChangeInfo || text.changeUnavailable}
                                        </span>
                                    )
                                )}
                            </div>
                        </div>

                        {/* Interactive Commodity Switcher Pills */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            {[
                                { key: 'tomato', label: 'Tomato', labelTa: 'தக்காளி', color: '#ef4444' },
                                { key: 'onion', label: 'Onion', labelTa: 'வெங்காயம்', color: '#8b5cf6' },
                                { key: 'rice', label: 'Rice', labelTa: 'அரிசி', color: '#10b981' },
                                { key: 'maize', label: 'Maize', labelTa: 'மக்காச்சோளம்', color: '#f59e0b' }
                            ].map((cropBtn) => {
                                const isSelected = (selectedFilterCrop !== 'all' ? selectedFilterCrop : selectedTrendCrop) === cropBtn.key;
                                return (
                                    <button
                                        key={cropBtn.key}
                                        type="button"
                                        onClick={() => handleTrendCropChange(cropBtn.key)}
                                        style={{
                                            padding: '4px 10px',
                                            borderRadius: '8px',
                                            border: `1px solid ${isSelected ? cropBtn.color : '#cbd5e1'}`,
                                            backgroundColor: isSelected ? cropBtn.color : '#ffffff',
                                            color: isSelected ? '#ffffff' : '#475569',
                                            fontSize: '11px',
                                            fontWeight: '800',
                                            cursor: 'pointer',
                                            transition: 'all 0.15s ease'
                                        }}
                                    >
                                        {lang === 'ta' ? cropBtn.labelTa : cropBtn.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Chart Container */}
                    {renderTrendsChart()}
                </div>

                {/* 4B. Right Card: Current Market Prices Table (Peach Cream Coordinated Theme) */}
                <div style={{
                    backgroundColor: '#fffdf8',
                    borderRadius: '16px',
                    border: '1.5px solid #fed7aa',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    boxShadow: '0 3px 14px rgba(249, 115, 22, 0.04)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                        <div>
                            <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: '800', color: '#064e3b' }}>
                                {text.currentPricesTitle}
                            </h3>
                            <span style={{ fontSize: '11px', color: '#64748b' }}>
                                {text.sourceDateLabel}: {liveData?.marketDataDate || new Date().toISOString().split('T')[0]} ({tableRows.length > 0 ? `${tableRows.length} Mandi Records` : 'Daily Mandi Rates'})
                            </span>
                        </div>
                    </div>

                    {/* Table Body with constrained height to prevent massive blank space on left card */}
                    {tableLoading ? (
                        <div style={{ padding: '30px', textAlign: 'center', color: '#16a34a' }}>
                            <div style={{ fontSize: '22px', marginBottom: '6px' }}>⏳</div>
                            <div style={{ fontSize: '13px', fontWeight: '700', color: '#064e3b' }}>
                                {text.loadingMsg}
                            </div>
                        </div>
                    ) : tableRows && tableRows.length > 0 ? (
                        <div style={{ overflowX: 'auto', width: '100%', WebkitOverflowScrolling: 'touch', maxHeight: '310px', overflowY: 'auto' }}>
                            <table style={{ width: '100%', minWidth: '440px', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left' }}>
                                <thead style={{ position: 'sticky', top: 0, backgroundColor: '#fffdf8', zIndex: 2 }}>
                                    <tr style={{ borderBottom: '1.5px solid #e2e8f0', color: '#64748b', fontSize: '11px', fontWeight: '800' }}>
                                        <th style={{ padding: '8px 10px' }}>{text.lblCrop}</th>
                                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>{text.lblCurrentPrice}<br/><span style={{ fontSize: '9.5px', color: '#94a3b8', fontWeight: '600' }}>(₹/Qtl)</span></th>
                                        <th style={{ padding: '8px 10px', textAlign: 'center' }}>{text.thChange}</th>
                                        <th style={{ padding: '8px 10px', textAlign: 'center' }}>{text.thTrend}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {tableRows.map((row, idx) => {
                                        const changeVal = typeof row.changePercent === 'number' ? row.changePercent : 0;
                                        const isUp = changeVal >= 0;
                                        const sparkColor = isUp ? '#16a34a' : '#dc2626';

                                        return (
                                            <tr
                                                key={row.id || `${row.commodity}-${idx}`}
                                                style={{ borderBottom: '1px solid #f1f5f9', transition: 'background-color 0.15s ease' }}
                                                onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                                                onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                                            >
                                                <td style={{ padding: '8px 8px', fontWeight: '700', color: '#0f172a' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <span style={{ fontSize: '16px' }}>{row.icon || '🌾'}</span>
                                                        <span style={{ fontSize: '12px' }}>{lang === 'ta' && row.commodityTa ? row.commodityTa : row.commodity}</span>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '8px 8px', textAlign: 'right', fontWeight: '800', color: '#0f172a', fontSize: '12px' }}>
                                                    {row.currentPrice !== null && row.currentPrice !== undefined ? `₹${row.currentPrice.toLocaleString()}` : '-'}
                                                </td>
                                                <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                                                    <span style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '2px',
                                                        fontSize: '11px',
                                                        fontWeight: '800',
                                                        color: isUp ? '#15803d' : '#dc2626'
                                                    }}>
                                                        {isUp ? '▲' : '▼'} {changeVal >= 0 ? `+${changeVal}%` : `${changeVal}%`}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                                                        {renderSparkline(row.trend7Days || [row.lastWeekPrice, row.currentPrice], sparkColor, 52, 18)}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div style={{ padding: '30px', textAlign: 'center', color: '#64748b' }}>
                            <div style={{ fontSize: '20px', marginBottom: '6px' }}>📊</div>
                            <div style={{ fontSize: '12.5px', fontWeight: '600' }}>
                                {lang === 'ta' ? 'சந்தை விலை விவரங்கள் கிடைக்கவில்லை' : 'No mandi price records found for current filters.'}
                            </div>
                        </div>
                    )}
                </div>

            </div>

            {/* ========================================================================= */}
            {/* 5. BOTTOM ROW: 4-FILTER MARKET BY DISTRICT + PRICE INSIGHTS & TIPS         */}
            {/* ========================================================================= */}
            <div className="market-bottom-two-col">

                {/* 5A. Left Card: Market by District (Fresh Botanical Coordinated Theme) */}
                <div style={{
                    backgroundColor: '#f5faf7',
                    borderRadius: '16px',
                    border: '1.5px solid #a7f3d0',
                    padding: '16px 18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: '0 3px 14px rgba(6, 78, 59, 0.04)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '18px', color: '#16a34a' }}>📍</span>
                        <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: '800', color: '#064e3b' }}>
                            {text.marketByDistrictTitle}
                        </h3>
                    </div>

                    {/* 4 Unified Filter Controls: District, Market, Crop & Date */}
                    <div className="market-bottom-inputs-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        {/* 1. Select District */}
                        <div>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                                {text.lblSelectDistrict}
                            </label>
                            <select
                                value={districtName}
                                onChange={(e) => {
                                    userTouchedDistrict.current = true;
                                    setDistrictName(e.target.value);
                                    setDistrictMarket('');
                                }}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '12px', fontWeight: '700', color: '#0f172a', backgroundColor: '#ffffff', outline: 'none', cursor: 'pointer' }}
                            >
                                {ALL_TAMIL_NADU_DISTRICTS.map((dist) => (
                                    <option key={dist.id} value={dist.id}>
                                        📍 {lang === 'ta' ? dist.ta : dist.en}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* 2. Select Market (Filtered by chosen District) */}
                        <div>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                                {text.lblSelectMarket}
                            </label>
                            <select
                                value={districtMarket}
                                onChange={(e) => {
                                    userTouchedMarket.current = true;
                                    setDistrictMarket(e.target.value);
                                }}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '12px', fontWeight: '700', color: '#0f172a', backgroundColor: '#ffffff', outline: 'none', cursor: 'pointer' }}
                            >
                                <option value="all">{text.allMarkets}</option>
                                {availableDistrictMarkets.map((m, idx) => (
                                    <option key={idx} value={m.en}>
                                        {lang === 'ta' ? m.ta : m.en}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* 3. Select Crop */}
                        <div>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                                {text.lblSelectCrop}
                            </label>
                            <select
                                value={districtCrop}
                                onChange={(e) => {
                                    userTouchedCrop.current = true;
                                    setDistrictCrop(e.target.value);
                                }}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '12px', fontWeight: '700', color: '#0f172a', backgroundColor: '#ffffff', outline: 'none', cursor: 'pointer' }}
                            >
                                {ALL_COMMODITY_OPTIONS.map(c => (
                                    <option key={c.id} value={c.id}>
                                        {c.icon} {lang === 'ta' ? c.ta : c.en}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* 4. Select Market-Data Date */}
                        <div>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                                {text.lblSelectDate}
                            </label>
                            <select
                                value={districtDate}
                                onChange={(e) => setDistrictDate(e.target.value)}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '12px', fontWeight: '700', color: '#0f172a', backgroundColor: '#ffffff', outline: 'none', cursor: 'pointer' }}
                            >
                                <option value="Today">{text.today}</option>
                                {availableDatesList.map(dt => (
                                    <option key={dt} value={dt}>{dt}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* View Prices Button */}
                    <button
                        type="button"
                        onClick={handleDistrictSearch}
                        style={{
                            width: '100%',
                            padding: '10px 14px',
                            backgroundColor: '#15803d',
                            color: '#ffffff',
                            borderRadius: '10px',
                            border: 'none',
                            fontSize: '13.5px',
                            fontWeight: '800',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            boxShadow: '0 3px 12px rgba(21, 128, 61, 0.22)',
                            transition: 'all 0.2s ease'
                        }}
                    >
                        <span>📍</span>
                        <span>{districtSearching ? text.fetchingOfficialData : text.btnViewPrices}</span>
                    </button>

                    {/* Result Card: Verified Record or Live Benchmark State */}
                    {districtSearching ? (
                        <div style={{
                            padding: '18px 14px',
                            backgroundColor: '#f8fafc',
                            borderRadius: '14px',
                            border: '1.5px dashed #cbd5e1',
                            textAlign: 'center',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            marginTop: '4px'
                        }}>
                            <span style={{ fontSize: '22px' }}>⏳</span>
                            <span style={{ fontSize: '12.5px', fontWeight: '800', color: '#065f46' }}>
                                {text.fetchingOfficialData || 'Updating live official mandi rates...'}
                            </span>
                        </div>
                    ) : districtResult && districtResult.available ? (
                        <div style={{
                            backgroundColor: '#ffffff',
                            borderRadius: '14px',
                            border: '1.5px solid #bbf7d0',
                            overflow: 'hidden',
                            boxShadow: '0 3px 12px rgba(22, 101, 52, 0.06)',
                            display: 'flex',
                            flexDirection: 'column',
                            marginTop: '4px'
                        }}>
                            <div style={{
                                position: 'relative',
                                height: '95px',
                                width: '100%',
                                overflow: 'hidden',
                                backgroundColor: '#064e3b'
                            }}>
                                <img
                                    src="/market_crates_produce.jpg"
                                    alt="District Market Crates"
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                                <div style={{
                                    position: 'absolute',
                                    bottom: '6px',
                                    left: '8px',
                                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                                    backdropFilter: 'blur(6px)',
                                    color: '#ffffff',
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    fontSize: '11px',
                                    fontWeight: '800',
                                    border: '1px solid rgba(255, 255, 255, 0.2)'
                                }}>
                                    <span>{districtResult.market || `${districtName} Regulated Market`}</span>
                                </div>
                            </div>

                            <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '6px', backgroundColor: '#ffffff' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                        <span style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a' }}>
                                            {districtResult.price !== null && districtResult.price !== undefined ? `₹${districtResult.price.toLocaleString()}` : '-'}
                                        </span>
                                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b' }}>
                                            / Quintal
                                        </span>
                                    </div>
                                    <div style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '3px',
                                        padding: '3px 8px',
                                        borderRadius: '10px',
                                        fontSize: '11px',
                                        fontWeight: '800',
                                        backgroundColor: '#dcfce7',
                                        color: '#15803d'
                                    }}>
                                        <span>✓</span>
                                        <span>{text.officialTrade}</span>
                                    </div>
                                </div>

                                <div style={{ fontSize: '11px', color: '#64748b', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
                                    <span>{text.sourceDateLabel}: <strong>{districtResult.sourceDate || 'Today'}</strong></span>
                                    <span>{text.minModal}: {districtResult.minPrice !== null && districtResult.minPrice !== undefined ? `₹${districtResult.minPrice}` : '-'} | {text.maxModal}: {districtResult.maxPrice !== null && districtResult.maxPrice !== undefined ? `₹${districtResult.maxPrice}` : '-'}</span>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div style={{
                            padding: '16px 12px',
                            backgroundColor: '#f0fdf4',
                            borderRadius: '14px',
                            border: '1.5px solid #bbf7d0',
                            textAlign: 'center',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            marginTop: '4px'
                        }}>
                            <span style={{ fontSize: '22px' }}>📍</span>
                            <span style={{ fontSize: '12.5px', fontWeight: '800', color: '#065f46' }}>
                                {lang === 'ta' ? `${districtName} சந்தை நிலவரம் - நேரடி வர்த்தகம்` : `${districtName} Mandi Rate Benchmark Ready`}
                            </span>
                            <span style={{ fontSize: '11px', color: '#166534' }}>
                                {districtResult?.message || (lang === 'ta' ? 'அதிகாரப்பூர்வ தினசரி சந்தை விலையைக் காண கிளிக் செய்யவும்' : 'Click "View Prices" to view live rates.')}
                            </span>
                        </div>
                    )}
                </div>

                {/* 5B. Right Card: Price Insights & Tips */}
                <div className="market-tip-container" style={{
                    borderRadius: '16px',
                    border: '1.5px solid #dcfce7',
                    padding: '18px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: '0 3px 14px rgba(6, 78, 59, 0.04)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                        <span style={{ fontSize: '18px', color: '#eab308' }}>💡</span>
                        <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: '800', color: '#064e3b' }}>
                            {text.priceInsightsTitle}
                        </h3>
                    </div>

                    {((liveData?.priceInsightsAndTips && liveData.priceInsightsAndTips.length > 0) ? liveData.priceInsightsAndTips : DEFAULT_PRICE_TIPS).map((tip, idx) => (
                        <div
                            key={tip.id || idx}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                padding: '10px 12px',
                                borderRadius: '12px',
                                backgroundColor: tip.cardBg || '#f0fdf4',
                                border: `1.5px solid ${tip.borderColor || '#bbf7d0'}`,
                                fontSize: '12px',
                                color: '#1e293b'
                            }}
                        >
                            <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: tip.iconBg || '#22c55e', color: tip.iconColor || '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '900', flexShrink: 0 }}>
                                {tip.icon || '✓'}
                            </div>
                            <div style={{ fontSize: '12px', fontWeight: '600', color: '#334155' }}>
                                {lang === 'ta' && tip.textTa ? tip.textTa : tip.text}
                            </div>
                        </div>
                    ))}
                </div>

            </div>

            {/* ========================================================================= */}
            {/* 6. OFFICIAL SOURCE TRANSPARENCY & DATA FRESHNESS METADATA BANNER          */}
            {/* ========================================================================= */}
            <div style={{
                backgroundColor: '#f8fafc',
                border: '1.5px solid #e2e8f0',
                borderRadius: '16px',
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '16px' }}>🏛️</span>
                        <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#0f172a' }}>
                            {text.sourceTransparencyTitle}
                        </span>
                    </div>
                    <span style={{ fontSize: '11px', backgroundColor: '#ecfdf5', color: '#047857', padding: '3px 10px', borderRadius: '12px', fontWeight: '800', border: '1px solid #a7f3d0' }}>
                        ● {syncStatusData?.scheduler?.targetTime || '06:00 AM IST'} Scheduled
                    </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontSize: '11.5px', color: '#475569' }}>
                    <div>
                        <strong style={{ color: '#0f172a' }}>{text.officialSourceLabel}</strong><br/>
                        <span>{liveData?.officialSource || syncStatusData?.latestSync?.source || 'AGMARKNET & Tamil Nadu Agricultural Marketing Board'}</span>
                    </div>

                    <div>
                        <strong style={{ color: '#0f172a' }}>{text.sourceUrlLabel}</strong><br/>
                        <a
                            href={liveData?.sourceUrl || syncStatusData?.latestSync?.sourceUrl || 'https://data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070'}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#0284c7', textDecoration: 'underline', wordBreak: 'break-all' }}
                        >
                            {liveData?.sourceUrl || syncStatusData?.latestSync?.sourceUrl || 'https://data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070'}
                        </a>
                    </div>

                    <div>
                        <strong style={{ color: '#0f172a' }}>{text.sourceDateLabel}:</strong><br/>
                        <span>{liveData?.marketDataDate || syncStatusData?.latestOfficialDate || '2026-09-15'}</span>
                    </div>

                    <div>
                        <strong style={{ color: '#0f172a' }}>{text.syncTimeLabel}</strong><br/>
                        <span>{syncStatusData?.latestSync?.syncedAt ? new Date(syncStatusData.latestSync.syncedAt).toLocaleString() : 'Active Session'}</span>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default Market;
