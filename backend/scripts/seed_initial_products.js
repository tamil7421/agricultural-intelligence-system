const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const Product = require('../models/Product');

async function seedProductsIfEmpty() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agricultural_intelligence_db');
    const count = await Product.countDocuments();
    console.log(`Current products count in MongoDB: ${count}`);
    
    if (count === 0) {
      const dataPath = path.join(__dirname, '../data/productsData.json');
      const raw = fs.readFileSync(dataPath, 'utf-8');
      const baseProducts = JSON.parse(raw);

      const enriched = [
        {
          ...baseProducts[0],
          brand: 'IFFCO',
          category: 'Fertilizers',
          price: '₹266 / 45kg bag',
          stock: 'In Stock',
          status: 'Active',
          rating: 4.8,
          reviewsCount: '1.4k',
          specifications: 'Total Nitrogen (N) 46.0% min, Moisture 1.0% max, Biuret 1.5% max by weight.',
          precautions: 'Store in dry area. Apply close to roots, water soil immediately after application. Avoid direct leaf contact.',
          supplier: 'IFFCO (Indian Farmers Fertiliser Cooperative Limited)'
        },
        {
          ...baseProducts[1],
          brand: 'IFFCO',
          category: 'Fertilizers',
          price: '₹1,350 / 50kg bag',
          stock: 'In Stock',
          status: 'Active',
          rating: 4.7,
          reviewsCount: '980',
          specifications: 'Ammoniacal Nitrogen 18.0% min, Water Soluble P2O5 46.0% min, Moisture 2.5% max.',
          precautions: 'Best used as basal dressing during sowing. Avoid placing directly in contact with germinating seeds.',
          supplier: 'IFFCO Cooperative Central Mandi Network'
        },
        {
          ...baseProducts[2],
          brand: 'IPL (Indian Potash Ltd)',
          category: 'Fertilizers',
          price: '₹1,700 / 50kg bag',
          stock: 'In Stock',
          status: 'Active',
          rating: 4.6,
          reviewsCount: '750',
          specifications: 'Water Soluble Potassium (K2O) 60.0% min, Moisture 0.5% max, Sodium as NaCl 3.5% max.',
          precautions: 'Do not over-apply on chloride-sensitive crops. Integrate evenly into topsoil.',
          supplier: 'IPL Agro Commercial Network'
        },
        {
          ...baseProducts[3],
          brand: 'Tata Rallis (Blitox 50 WP)',
          category: 'Pesticides',
          price: '₹450 / 500g pack',
          stock: 'In Stock',
          status: 'Active',
          rating: 4.9,
          reviewsCount: '1.8k',
          specifications: 'Copper Oxychloride 50% WP broad-spectrum contact fungicide and bactericide.',
          precautions: 'Use protective gear, gloves, and mask while spraying. Do not spray during peak midday heat or heavy wind.',
          supplier: 'Rallis India Limited (A Tata Enterprise)'
        },
        {
          ...baseProducts[4],
          brand: 'Katyayani Organics',
          category: 'Organic Products',
          price: '₹399 / 1 Litre',
          stock: 'In Stock',
          status: 'Active',
          rating: 4.8,
          reviewsCount: '2.1k',
          specifications: 'Cold-pressed Pure Neem Oil 3000 PPM Azadirachtin, 100% water-soluble organic emulsified formulation.',
          precautions: 'Spray early morning or late evening. Safe for beneficial earthworms and pollinators when used as directed.',
          supplier: 'Katyayani Organics India'
        }
      ];

      await Product.insertMany(enriched);
      console.log(`Successfully seeded ${enriched.length} genuine agricultural products into MongoDB!`);
    } else {
      console.log('Products collection already populated. No seeding needed.');
    }
  } catch (err) {
    console.error('Seeding error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

seedProductsIfEmpty();

