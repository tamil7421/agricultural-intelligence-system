const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

const FOUR_FARMERS = [
  {
    name: 'SAKTHI.S',
    email: 'sakthisenthil9288@gmail.com',
    role: 'Farmer',
    password: 'Farmer@Pass2026',
    district: 'Salem',
    taluk: 'Attur',
    village: 'Valapady',
    mobile: '9876543210'
  },
  {
    name: 'SANSIKA.B',
    email: 'sansikasanja@gmail.com',
    role: 'Farmer',
    password: 'Farmer@Pass2026',
    district: 'Coimbatore',
    taluk: 'Pollachi',
    village: 'Anaimalai',
    mobile: '9876543211'
  },
  {
    name: 'SUDHARSON.P',
    email: 'sudharskeerthi05@gmail.com',
    role: 'Farmer',
    password: 'Farmer@Pass2026',
    district: 'Erode',
    taluk: 'Bhavani',
    village: 'Perundurai',
    mobile: '9876543212'
  },
  {
    name: 'VISHNUPRIYA.K',
    email: 'vishnupriya3011ks@gmail.com',
    role: 'Farmer',
    password: 'Farmer@Pass2026',
    district: 'Madurai',
    taluk: 'Melur',
    village: 'Alanganallur',
    mobile: '9876543213'
  }
];

async function provisionFarmers() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agricultural_intelligence_db');
  console.log('Connected to MongoDB');

  const createdFarmers = [];

  for (const farmerData of FOUR_FARMERS) {
    const normalizedEmail = farmerData.email.trim().toLowerCase();
    let existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      console.log(`[EXISTING] Farmer ${existing.name} (${existing.email}) already present with role: ${existing.role}`);
      if (existing.role !== 'Farmer') {
        console.warn(`⚠️ Warning: ${existing.name} has non-Farmer role: ${existing.role}!`);
      }
      createdFarmers.push(existing);
    } else {
      const newFarmer = new User({
        name: farmerData.name,
        email: normalizedEmail,
        password: farmerData.password,
        role: 'Farmer', // STRICT: Farmer role only
        district: farmerData.district,
        taluk: farmerData.taluk,
        village: farmerData.village,
        mobile: farmerData.mobile,
        state: 'Tamil Nadu',
        preferredLanguage: 'en',
        farmDetails: {
          district: farmerData.district,
          village: farmerData.village,
          farmLocation: `${farmerData.village}, ${farmerData.district}`,
          landSize: 3.5,
          cropsGrown: ['Paddy', 'Tomato']
        }
      });
      await newFarmer.save();
      console.log(`[PROVISIONED] Successfully created Farmer account: ${newFarmer.name} (${newFarmer.email}) ID: ${newFarmer._id}`);
      createdFarmers.push(newFarmer);
    }
  }

  // Verification Audit
  console.log('\n--- VERIFICATION AUDIT ---');
  for (const f of createdFarmers) {
    const verified = await User.findById(f._id).select('name email role district createdAt');
    console.log(`✔ Verified: ${verified.name} | Email: ${verified.email} | Role: ${verified.role} | ID: ${verified._id}`);
    if (verified.role !== 'Farmer') {
      throw new Error(`CRITICAL: ${verified.name} does NOT have Farmer role!`);
    }
  }

  console.log('\nAll 4 Farmer accounts verified in database with Farmer role only.');
  await mongoose.disconnect();
}

provisionFarmers().catch(err => {
  console.error('Provisioning failed:', err);
  process.exit(1);
});

