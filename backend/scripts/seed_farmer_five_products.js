const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const Product = require('../models/Product');

const FIVE_FARMER_PRODUCTS = [
  {
    productName: 'Vermicompost',
    productNameTa: 'மண்புழு உரம் (Vermicompost)',
    brand: 'TNAU Organic Inputs',
    category: 'Organic Products',
    productType: 'Organic Input',
    crop: 'Vegetables, Fruits, Paddy, Sugarcane, Pulses & Plantation Crops',
    purpose: 'Improves soil structure and adds organic nutrients.',
    purposeTa: 'மண் கட்டமைப்பை மேம்படுத்துகிறது மற்றும் இயற்கை ஊட்டச்சத்துக்களை சேர்க்கிறது.',
    description: 'High-grade organic manure produced through earthworm biodegradation of agricultural biomass, rich in humus, humic acids, and microbial enzymes.',
    descriptionTa: 'வேளாண் கழிவுகளை மண்புழுக்கள் மூலம் மக்க வைத்து தயாரிக்கப்படும் உயர்தர இயற்கை உரம்.',
    price: '₹450 / 50kg bag',
    status: 'Active',
    stock: 'In Stock',
    rating: 4.9,
    reviewsCount: '1.1k',
    specifications: 'Organic Carbon 16.0% min, Total Nitrogen (N) 1.2% min, Total Phosphate (P2O5) 0.8% min, Total Potash (K2O) 0.8% min, C:N ratio < 20, Moisture 15-25%.',
    precautions: 'Store under shade in a cool, moist place away from direct sunlight and rain. Do not mix with chemical fungicides.',
    usageInformation: 'Basal application: 2 tonnes/acre for field crops; 500g-1kg per plant for fruit trees and vegetables during sowing or before monsoon.',
    usageInformationTa: 'அடி உரமாக ஏக்கருக்கு 2 டன் இடவும்; பழ மரங்கள் மற்றும் காய்கறிகளுக்கு செடி ஒன்றுக்கு 500 கிராம் முதல் 1 கிலோ வரை இடவும்.',
    supplier: 'TNAU Agricultural Extension Centers & Registered Organic Societies',
    purchaseUrl: 'https://tnau.ac.in/directorate-of-open-and-distance-learning/organic-farming/',
    productUrl: 'https://agritech.tnau.ac.in/org_farm/orgfarm_vermicompost.html',
    isFarmerOnly: true
  },
  {
    productName: 'Neem Oil',
    productNameTa: 'வேப்பெண்ணெய் (Neem Oil)',
    brand: 'E.I.D. Parry (Parry Neem)',
    category: 'Pesticides',
    productType: 'Pesticide',
    crop: 'Cotton, Rice, Chilli, Brinjal, Tomato, Bhendi, Pulses & Horticultural Crops',
    purpose: 'Plant-based pest management.',
    purposeTa: 'தாவர அடிப்படையிலான பூச்சி மேலாண்மை.',
    description: 'Pure cold-pressed botanical insecticide containing natural Azadirachtin, providing multi-mode eco-friendly protection against chewing, piercing, and sucking insect pests.',
    descriptionTa: 'அசாடிராக்டின் நிறைந்த இயற்கை குளிர் அழுத்த வேப்பெண்ணெய் பூச்சிக்கொல்லி.',
    price: '₹360 / 1 Litre',
    status: 'Active',
    stock: 'In Stock',
    rating: 4.8,
    reviewsCount: '1.6k',
    specifications: 'Azadirachtin 0.15% w/w (1500 PPM) EC, Cold-pressed neem seed oil base with organic surfactant emulsifier.',
    precautions: 'Do not spray during peak sun/heat (>35°C) to avoid phytotoxicity. Avoid spraying during bloom when honeybees are actively foraging.',
    usageInformation: 'Foliar application: Mix 3-5 ml per litre of water. Stir thoroughly until a milky emulsion forms. Spray thoroughly covering upper and lower leaf surfaces during early morning or evening.',
    usageInformationTa: 'ஒரு லிட்டர் தண்ணீருக்கு 3 முதல் 5 மி.லி கலந்து இலைகளின் இருபுறமும் நன்கு படும்படி காலை அல்லது மாலை வேளையில் தெளிக்கவும்.',
    supplier: 'Coromandel International & Authorized Agro Chemical Dealers',
    purchaseUrl: 'https://www.coromandel.biz/products/crop-protection/',
    productUrl: 'https://agritech.tnau.ac.in/crop_protection/crop_prot_crop_ipm_neem.html',
    isFarmerOnly: true
  },
  {
    productName: 'NPK 19:19:19',
    productNameTa: 'என்.பி.கே 19:19:19 (NPK 19:19:19)',
    brand: 'IFFCO',
    category: 'Fertilizers',
    productType: 'Fertilizer',
    crop: 'Paddy, Sugarcane, Banana, Tomato, Onion, Cotton, Chilli, Groundnut & Maize',
    purpose: 'Balanced nitrogen, phosphorus and potassium nutrition.',
    purposeTa: 'சமச்சீர் தழை, மணி மற்றும் சாம்பல் சத்து வழங்குகிறது.',
    description: 'Specialty 100% water-soluble balanced complex fertilizer delivering equal parts of Nitrogen (19%), Phosphate (19%), and Potash (19%) for instant foliar and drip uptake.',
    descriptionTa: 'பயிர்களுக்கு உடனடியாக கிடைக்கக்கூடிய 100% நீரில் கரையும் சமச்சீர் உரம்.',
    price: '₹180 / 1kg pack',
    status: 'Active',
    stock: 'In Stock',
    rating: 4.9,
    reviewsCount: '2.4k',
    specifications: 'Total Nitrogen 19.0% min (Nitrate-N 4.0%, Ammoniacal-N 4.5%, Urea-N 10.5%), Water Soluble Phosphate (P2O5) 19.0% min, Water Soluble Potash (K2O) 19.0% min, Moisture 0.5% max.',
    precautions: 'Store in airtight packaging in dry shed. Do not mix with calcium-based fertilizers or copper fungicides.',
    usageInformation: 'Foliar spray: 5-7g per litre of water; Drip fertigation: 2-3 kg per acre every 7-10 days during vegetative to fruit-bearing stages.',
    usageInformationTa: 'இலைவழித் தெளிப்புக்கு லிட்டருக்கு 5-7 கிராம் தண்ணீரில் கரைத்து தெளிக்கவும்; சொட்டு நீர் பாசனத்திற்கு ஏக்கருக்கு 2-3 கிலோ இடவும்.',
    supplier: 'IFFCO Cooperative Mandis & Farmer Service Centers',
    purchaseUrl: 'https://www.iffcobazar.in/en/product/iffco-water-soluble-fertilizer-npk-19-19-19',
    productUrl: 'https://www.iffco.in/en/water-soluble-fertilizers',
    isFarmerOnly: true
  },
  {
    productName: 'Trichoderma viride',
    productNameTa: 'டிரைக்கோடெர்மா விரிடி (Trichoderma viride)',
    brand: 'TNAU Bio-Control Laboratory',
    category: 'Soil Enhancers',
    productType: 'Soil Enhancer',
    crop: 'Groundnut, Pulses, Cotton, Tomato, Chilli, Ginger, Turmeric, Banana & Cardamom',
    purpose: 'Beneficial microbial input for soil and plant health.',
    purposeTa: 'மண் மற்றும் பயிர் ஆரோக்கியத்திற்கான நன்மை பயக்கும் நுண்ணுயிர் உள்ளீடு.',
    description: 'Beneficial antagonistic fungal bio-control and bio-fertilizer agent that colonizes plant rhizosphere, parasitizes root rot pathogens, and decomposes organic matter.',
    descriptionTa: 'வேரழுகல், வாடல் போன்ற மண் சார்ந்த பூஞ்சை நோய்களை கட்டுப்படுத்தும் நன்மை செய்யும் நுண்ணுயிர் பூஞ்சை.',
    price: '₹120 / 1kg pack',
    status: 'Active',
    stock: 'In Stock',
    rating: 4.9,
    reviewsCount: '1.3k',
    specifications: 'T. viride formulation: 1 x 10^8 CFU/g min (carrier-based talc powder), Moisture 8-12%, Non-pathogenic to crops.',
    precautions: 'Keep in cool, dry place. Do not expose to direct heat. Never use concurrently with chemical fungicides within 14 days of application.',
    usageInformation: 'Seed treatment: 4-10g per kg seed; Soil application: Mix 2.5 kg with 250 kg well-cured vermicompost/FYM per acre, incubate under shade for 7 days, then incorporate into root zone.',
    usageInformationTa: 'விதை நேர்த்தி: கிலோ விதைக்கு 4-10 கிராம்; மண் பயன்பாடு: ஏக்கருக்கு 2.5 கிலோவை 250 கிலோ மண்புழு உரத்துடன் கலந்து வேர்ப்பகுதியில் இடவும்.',
    supplier: 'State Dept of Agriculture, Tamil Nadu & Krishi Vigyan Kendras (KVK)',
    purchaseUrl: 'https://agritech.tnau.ac.in/crop_protection/crop_prot_crop%20diseases_biocontrol.html',
    productUrl: 'https://agritech.tnau.ac.in/crop_protection/crop_prot_crop_biocontrol_agents.html',
    isFarmerOnly: true
  },
  {
    productName: 'Seaweed Extract',
    productNameTa: 'கடற்பாசி சாறு (Seaweed Extract)',
    brand: 'IFFCO Sagarika',
    category: 'Growth Promoters',
    productType: 'Growth Promoter',
    crop: 'Rice, Sugarcane, Banana, Mango, Grapes, Citrus, Potato, Onion, Tea & Cotton',
    purpose: 'Plant biostimulant supporting crop growth.',
    purposeTa: 'பயிர் வளர்ச்சியை ஆதரிக்கும் தாவர உயிரி ஊக்கி (பயோஸ்டிமுலண்ட்).`',
    description: 'Organic liquid biostimulant derived from red and brown marine algae (Kappaphycus alvarezii & Sargassum), loaded with natural auxins, cytokinins, betaines, and 28+ chelated trace elements.',
    descriptionTa: 'கடல் பாசியிலிருந்து பெறப்படும் இயற்கை தாவர வளர்ச்சி ஊக்கி, இயற்கை ஹார்மோன்கள் மற்றும் தாதுக்கள் நிறைந்தது.',
    price: '₹280 / 500ml bottle',
    status: 'Active',
    stock: 'In Stock',
    rating: 4.8,
    reviewsCount: '1.8k',
    specifications: 'Soluble Seaweed Solids 28.0% min, Organic Matter 20.0% min, pH 8.0-10.0, Potassium as K2O 5.0% min, natural phyto-hormones.',
    precautions: 'Shake well before use. Compatible with common pesticides and fertilizers. Store in a cool place away from frost.',
    usageInformation: 'Foliar spray: 2.5 ml to 3 ml per litre of water at 3 stages (tillering/vegetative, flower initiation, and grain/fruit filling stages); Drip: 1-1.5 Litre per acre.',
    usageInformationTa: 'இலைவழித் தெளிப்புக்கு ஒரு லிட்டர் தண்ணீருக்கு 2.5 முதல் 3 மி.லி கலந்து பயிரின் முக்கிய வளர்ச்சி கட்டங்களில் தெளிக்கவும்.',
    supplier: 'IFFCO Farmer Service Centers & Cooperative Mandis',
    purchaseUrl: 'https://www.iffcobazar.in/en/product/sagarika-liquid-seaweed-extract',
    productUrl: 'https://www.iffco.in/en/sagarika',
    isFarmerOnly: true
  }
];

async function seed() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agricultural_intelligence_db';
  console.log('Connecting to MongoDB:', mongoUri);
  await mongoose.connect(mongoUri);

  console.log('Connected to MongoDB. Processing 5 Farmer Products...');

  const results = [];
  for (const item of FIVE_FARMER_PRODUCTS) {
    const existing = await Product.findOne({ productName: item.productName });
    if (existing) {
      console.log(`Product already exists: ${item.productName} (ID: ${existing._id})`);
      // Update with verified fields and ensure isFarmerOnly: true
      Object.assign(existing, item);
      await existing.save();
      results.push({ action: 'updated', product: existing });
    } else {
      const created = await Product.create(item);
      console.log(`Created new product: ${item.productName} (ID: ${created._id})`);
      results.push({ action: 'created', product: created });
    }
  }

  const totalFarmer = await Product.countDocuments({ status: { $ne: 'Inactive' } });
  const totalAdmin = await Product.countDocuments({ isFarmerOnly: { $ne: true } });

  console.log('\n--- SEED SUMMARY ---');
  console.log(`Total active products for Farmer Dashboard: ${totalFarmer}`);
  console.log(`Total products for Admin Dashboard (unchanged): ${totalAdmin}`);
  
  await mongoose.disconnect();
  console.log('Done.');
}

seed().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});

