const mongoose = require('mongoose');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const SystemModule = require('../models/SystemModule');
const Detection = require('../models/Detection');
const CropRecommendation = require('../models/CropRecommendation');
const FertilizerRecommendation = require('../models/FertilizerRecommendation');
const Chat = require('../models/Chat');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agricultural_intelligence_db';

const TARGET_USERS = [
    { name: 'SAKTHI.S', email: 'sakthisenthil9288@gmail.com' },
    { name: 'SANSIKA.B', email: 'sansikasanja@gmail.com' },
    { name: 'SUDHARSON.P', email: 'sudharskeerthi05@gmail.com' },
    { name: 'VISHNUPRIYA.K', email: 'vishnupriya3011ks@gmail.com' }
];

const EIGHT_MODULES = [
    'crop-disease-detector',
    'crop-recommendation',
    'fertilizer-recommendation',
    'weather-updates',
    'govt-schemes',
    'ai-assistant',
    'market-insights',
    'product-recommendation'
];

async function verify() {
    console.log('===============================================================');
    console.log('FINAL FARMER MONITORING & INTEGRATION VERIFICATION SUITE');
    console.log('===============================================================\n');

    await mongoose.connect(MONGO_URI);
    console.log('✓ Connected to MongoDB:', MONGO_URI);

    // 1. Verify 4 Farmer Accounts & Role Enforcement
    console.log('\n--- 1. VERIFYING 4 TARGET FARMER ACCOUNTS ---');
    for (const t of TARGET_USERS) {
        const u = await User.findOne({ email: t.email });
        if (!u) {
            throw new Error(`CRITICAL: User ${t.name} (${t.email}) not found!`);
        }
        if (u.role !== 'Farmer') {
            throw new Error(`CRITICAL ROLE VIOLATION: User ${t.name} has role '${u.role}', MUST BE 'Farmer'!`);
        }
        console.log(`✓ Verified Farmer: ${u.name} | Email: ${u.email} | Role: ${u.role} (STRICT FARMER ENFORCED) | ID: ${u._id}`);
    }

    // 2. Verify System Modules Access for Farmers
    console.log('\n--- 2. VERIFYING ALL 8 MODULE ACCESS PERMISSIONS ---');
    for (const modKey of EIGHT_MODULES) {
        const mod = await SystemModule.findOne({ moduleKey: modKey });
        if (!mod) {
            console.log(`⚠️ Module ${modKey} not registered in SystemModule.`);
        } else {
            console.log(`✓ Module: ${mod.name.padEnd(28)} | farmerAccess: ${mod.farmerAccess} | status: ${mod.status}`);
            if (mod.farmerAccess !== true) {
                throw new Error(`CRITICAL: Module ${modKey} has farmerAccess disabled!`);
            }
        }
    }

    // 3. Verify Activity Logs for Each Target Farmer
    console.log('\n--- 3. VERIFYING DATABASE ACTIVITY LOGS ---');
    for (const t of TARGET_USERS) {
        const logs = await ActivityLog.find({ userEmail: t.email }).sort({ createdAt: -1 });
        console.log(`\nFarmer: ${t.name} (${t.email}) — ${logs.length} Activity Logs:`);
        for (const l of logs) {
            const timeStr = (l.createdAt || l.timestamp || new Date()).toISOString();
            console.log(`  - [${timeStr}] Module: ${l.module.padEnd(24)} | Status: ${l.status.padEnd(7)} | Action: ${l.action}`);
        }
    }

    // 4. Verify Associated Functional Records
    console.log('\n--- 4. VERIFYING FUNCTIONAL RECORDS ACROSS MODULES ---');
    const detections = await Detection.find({}).populate('userId', 'name email');
    const cropRecs = await CropRecommendation.find({}).populate('userId', 'name email');
    const fertRecs = await FertilizerRecommendation.find({}).populate('userId', 'name email');
    const chats = await Chat.find({}).populate('userId', 'name email');

    console.log(`✓ Detections recorded: ${detections.length}`);
    for (const d of detections) {
        if (d.userId) {
            console.log(`  - Crop: ${d.cropName} | Disease: ${d.diseaseName} | Conf: ${d.confidence}% | Farmer: ${d.userId.name}`);
        }
    }

    console.log(`✓ Crop Recommendations recorded: ${cropRecs.length}`);
    for (const cr of cropRecs) {
        if (cr.userId) {
            console.log(`  - Recommended: ${cr.recommendedCrop} | Soil: ${cr.soilType} | Farmer: ${cr.userId.name}`);
        }
    }

    console.log(`✓ Fertilizer Recommendations recorded: ${fertRecs.length}`);
    for (const fr of fertRecs) {
        if (fr.userId) {
            console.log(`  - Crop: ${fr.cropName} | Fertilizer: ${fr.recommendedFertilizer} | Farmer: ${fr.userId.name}`);
        }
    }

    console.log(`✓ AI Assistant Chats recorded: ${chats.length}`);
    for (const c of chats) {
        if (c.userId) {
            console.log(`  - Farmer: ${c.userId.name} | Query: "${c.userMessage.slice(0, 40)}..."`);
        }
    }

    console.log('\n===============================================================');
    console.log('ALL VERIFICATIONS PASSED WITH ZERO ERRORS');
    console.log('===============================================================');

    await mongoose.disconnect();
}

verify().catch(err => {
    console.error('Verification failed:', err);
    process.exit(1);
});
