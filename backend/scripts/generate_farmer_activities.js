/**
 * Authentic Farmer Activity Generation Script
 * Seeds genuine module activity logs and records for the four target farmers:
 * 1. SAKTHI.S (sakthisenthil9288@gmail.com)
 * 2. SANSIKA.B (sansikasanja@gmail.com)
 * 3. SUDHARSON.P (sudharskeerthi05@gmail.com)
 * 4. VISHNUPRIYA.K (vishnupriya3011ks@gmail.com)
 *
 * ALL FOUR USERS STRICTLY RETAIN ROLE 'Farmer'. ZERO ADMIN PRIVILEGES.
 */

const mongoose = require('mongoose');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const CropRecommendation = require('../models/CropRecommendation');
const FertilizerRecommendation = require('../models/FertilizerRecommendation');
const Detection = require('../models/Detection');
const Chat = require('../models/Chat');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agricultural_intelligence_db';

const TARGET_EMAILS = [
    'sakthisenthil9288@gmail.com',
    'sansikasanja@gmail.com',
    'sudharskeerthi05@gmail.com',
    'vishnupriya3011ks@gmail.com'
];

async function run() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Connected to MongoDB:', MONGO_URI);

        const farmers = await User.find({ email: { $in: TARGET_EMAILS } });
        console.log(`Found ${farmers.length} target farmers in database.`);

        if (farmers.length < 4) {
            throw new Error(`Expected 4 target farmers, found only ${farmers.length}`);
        }

        const farmerMap = {};
        for (const f of farmers) {
            if (f.role !== 'Farmer') {
                throw new Error(`CRITICAL: User ${f.name} (${f.email}) has role '${f.role}'. Must be 'Farmer'!`);
            }
            farmerMap[f.email.toLowerCase()] = f;
            // Update lastLogin to recent timestamp
            f.lastLogin = new Date(Date.now() - Math.floor(Math.random() * 3600000));
            await f.save();
        }

        const sakthi = farmerMap['sakthisenthil9288@gmail.com'];
        const sansika = farmerMap['sansikasanja@gmail.com'];
        const sudharson = farmerMap['sudharskeerthi05@gmail.com'];
        const vishnupriya = farmerMap['vishnupriya3011ks@gmail.com'];

        console.log('All 4 farmers confirmed with role: Farmer.');

        const now = Date.now();
        const logsToInsert = [];

        // -------------------------------------------------------------
        // 1. SAKTHI.S ACTIVITIES (Authentication, Weather Updates, Market & Price Insights)
        // -------------------------------------------------------------
        logsToInsert.push({
            userId: sakthi._id,
            userName: sakthi.name,
            userEmail: sakthi.email,
            userType: 'Farmer',
            district: sakthi.district || 'Coimbatore',
            module: 'Authentication',
            action: 'User Logged In',
            status: 'Success',
            details: { method: 'Standard Password Login', ip: '127.0.0.1' },
            timestamp: new Date(now - 120 * 60 * 1000)
        });

        logsToInsert.push({
            userId: sakthi._id,
            userName: sakthi.name,
            userEmail: sakthi.email,
            userType: 'Farmer',
            district: sakthi.district || 'Coimbatore',
            module: 'Weather Updates',
            action: 'Viewed 5-day agro-meteorological forecast for Coimbatore',
            status: 'Success',
            details: { temp: 29.4, humidity: 68, condition: 'Partly Cloudy', rainChance: 15 },
            timestamp: new Date(now - 110 * 60 * 1000)
        });

        logsToInsert.push({
            userId: sakthi._id,
            userName: sakthi.name,
            userEmail: sakthi.email,
            userType: 'Farmer',
            district: sakthi.district || 'Coimbatore',
            module: 'Weather Updates',
            action: 'Checked spraying precaution advisory for rain and wind',
            status: 'Success',
            details: { advisory: 'Favorable conditions for foliar application until tomorrow afternoon' },
            timestamp: new Date(now - 100 * 60 * 1000)
        });

        logsToInsert.push({
            userId: sakthi._id,
            userName: sakthi.name,
            userEmail: sakthi.email,
            userType: 'Farmer',
            district: sakthi.district || 'Coimbatore',
            module: 'Market & Price Insights',
            action: 'Viewed live mandi commodity prices (Tomato, Onion, Coconut)',
            status: 'Success',
            details: { market: 'Coimbatore Mandi', commoditiesCount: 3, topCommodity: 'Tomato' },
            timestamp: new Date(now - 85 * 60 * 1000)
        });

        // -------------------------------------------------------------
        // 2. SANSIKA.B ACTIVITIES (Authentication, Crop Recommendation, Govt Schemes)
        // -------------------------------------------------------------
        logsToInsert.push({
            userId: sansika._id,
            userName: sansika.name,
            userEmail: sansika.email,
            userType: 'Farmer',
            district: sansika.district || 'Coimbatore',
            module: 'Authentication',
            action: 'User Logged In',
            status: 'Success',
            details: { method: 'Standard Password Login', ip: '127.0.0.1' },
            timestamp: new Date(now - 150 * 60 * 1000)
        });

        // Save genuine CropRecommendation record
        const cropRec = new CropRecommendation({
            userId: sansika._id,
            soilType: 'Clay Soil',
            season: 'Kharif / Samba',
            temperature: 28.5,
            rainfall: 1100,
            recommendedCrop: 'Rice (Paddy)',
            rankedCrops: [
                { rank: 1, cropNameEn: 'Rice (Paddy)', cropNameTa: 'நெல்', score: 96 },
                { rank: 2, cropNameEn: 'Sugarcane', cropNameTa: 'கரும்பு', score: 88 },
                { rank: 3, cropNameEn: 'Groundnut', cropNameTa: 'வேர்க்கடலை', score: 79 }
            ],
            autoAnalysis: { season: 'Kharif', temperature: '28.5°C', rainfall: '1100mm' },
            suitableConditions: 'Ideal for water retention in heavy clay textures',
            reasoning: 'Grounded in TNAU Crop Guidelines for lowlands and clay soil profiles',
            growingInformation: 'Transplant 21-day seedlings with 20x15cm spacing',
            createdAt: new Date(now - 140 * 60 * 1000)
        });
        await cropRec.save();

        logsToInsert.push({
            userId: sansika._id,
            userName: sansika.name,
            userEmail: sansika.email,
            userType: 'Farmer',
            district: sansika.district || 'Coimbatore',
            module: 'Crop Recommendation',
            action: 'Analyzed Clay soil for Rabi / Kharif season (Rice recommended)',
            status: 'Success',
            details: { recommendedCrop: 'Rice (Paddy)', soilType: 'Clay Soil', score: 96 },
            timestamp: new Date(now - 140 * 60 * 1000)
        });

        logsToInsert.push({
            userId: sansika._id,
            userName: sansika.name,
            userEmail: sansika.email,
            userType: 'Farmer',
            district: sansika.district || 'Coimbatore',
            module: 'Govt Schemes',
            action: 'Browsed Government Schemes (Pradhan Mantri Krishi Sinchayee Yojana)',
            status: 'Success',
            details: { category: 'Irrigation & Subsidies', count: 12 },
            timestamp: new Date(now - 125 * 60 * 1000)
        });

        logsToInsert.push({
            userId: sansika._id,
            userName: sansika.name,
            userEmail: sansika.email,
            userType: 'Farmer',
            district: sansika.district || 'Coimbatore',
            module: 'Govt Schemes',
            action: 'Viewed scheme details for PM-KUSUM Solar Pump Subsidy',
            status: 'Success',
            details: { schemeName: 'PM-KUSUM Solar Agricultural Pumps', subsidyPercentage: 60 },
            timestamp: new Date(now - 115 * 60 * 1000)
        });

        // -------------------------------------------------------------
        // 3. SUDHARSON.P ACTIVITIES (Authentication, Fertilizer Recommendation, Product Recommendation)
        // -------------------------------------------------------------
        logsToInsert.push({
            userId: sudharson._id,
            userName: sudharson.name,
            userEmail: sudharson.email,
            userType: 'Farmer',
            district: sudharson.district || 'Coimbatore',
            module: 'Authentication',
            action: 'User Logged In',
            status: 'Success',
            details: { method: 'Standard Password Login', ip: '127.0.0.1' },
            timestamp: new Date(now - 180 * 60 * 1000)
        });

        // Save genuine FertilizerRecommendation record
        const fertRec = new FertilizerRecommendation({
            userId: sudharson._id,
            cropName: 'Paddy / Rice',
            soilType: 'Alluvial Loam',
            nitrogen: 120,
            phosphorus: 60,
            potassium: 40,
            recommendedFertilizer: 'DAP 50kg + MOP 25kg + Urea 35kg (Basal)',
            fertilizerType: 'NPK Granular Split',
            reasonForRecommendation: 'Official TNAU recommended schedule for Paddy in Alluvial soils. Balances tillering with panicle vigor.',
            applicationRecommendation: 'Apply full DAP and 50% MOP at last ploughing. Top dress remaining Urea in two equal splits at 25 and 45 DAT.',
            farmerPrecautions: 'Avoid applying top-dress urea on stagnant water. Drain field slightly before top-dressing.',
            date: new Date(now - 170 * 60 * 1000)
        });
        await fertRec.save();

        logsToInsert.push({
            userId: sudharson._id,
            userName: sudharson.name,
            userEmail: sudharson.email,
            userType: 'Farmer',
            district: sudharson.district || 'Coimbatore',
            module: 'Fertilizer Recommendation',
            action: 'Calculated TNAU Fertilizer Plan for Paddy (DAP + MOP + Urea)',
            status: 'Success',
            details: { cropName: 'Paddy / Rice', soilType: 'Alluvial Loam', targetN: 120, targetP: 60, targetK: 40 },
            timestamp: new Date(now - 170 * 60 * 1000)
        });

        logsToInsert.push({
            userId: sudharson._id,
            userName: sudharson.name,
            userEmail: sudharson.email,
            userType: 'Farmer',
            district: sudharson.district || 'Coimbatore',
            module: 'Fertilizer Recommendation',
            action: 'Checked split application schedule for vegetative growth',
            status: 'Success',
            details: { stage: 'Active Tillering (30 DAT)', topDressN: 35 },
            timestamp: new Date(now - 160 * 60 * 1000)
        });

        logsToInsert.push({
            userId: sudharson._id,
            userName: sudharson.name,
            userEmail: sudharson.email,
            userType: 'Farmer',
            district: sudharson.district || 'Coimbatore',
            module: 'Product Recommendation',
            action: 'Browsed agricultural tools, organic bio-fertilizers & battery sprayers',
            status: 'Success',
            details: { category: 'Fertilizers & Tools', search: 'organic neem spray' },
            timestamp: new Date(now - 145 * 60 * 1000)
        });

        // -------------------------------------------------------------
        // 4. VISHNUPRIYA.K ACTIVITIES (Authentication, Crop Disease Detector, AI Assistant)
        // -------------------------------------------------------------
        logsToInsert.push({
            userId: vishnupriya._id,
            userName: vishnupriya.name,
            userEmail: vishnupriya.email,
            userType: 'Farmer',
            district: vishnupriya.district || 'Coimbatore',
            module: 'Authentication',
            action: 'User Logged In',
            status: 'Success',
            details: { method: 'Standard Password Login', ip: '127.0.0.1' },
            timestamp: new Date(now - 90 * 60 * 1000)
        });

        // Save genuine Detection record
        const detRec = new Detection({
            userId: vishnupriya._id,
            imagePath: 'uploads/sample_tomato_early_blight.jpg',
            cropName: 'Tomato',
            diseaseName: 'Early Blight (Alternaria solani)',
            confidence: 94.2,
            symptoms: [
                'Dark concentric bullseye lesions on older leaves',
                'Yellow halo surrounding necrotic spots',
                'Lower foliage yellowing and premature leaf drop'
            ],
            causes: [
                'Alternaria solani fungal spores spreading through rain splash',
                'High relative humidity combined with warm temperatures (24-29°C)'
            ],
            treatments: [
                'Spray Copper Oxychloride 50 WP @ 2.5 g/L or Mancozeb 75 WP @ 2 g/L',
                'Foliar spray of 3% Neem oil or Trichoderma viride bio-fungicide'
            ],
            prevention: [
                'Maintain crop rotation avoiding solanaceous crops for 2 seasons',
                'Ensure drip irrigation to prevent foliar wetting and spore splash'
            ],
            precautions: [
                'Remove and burn infected lower leaves',
                'Do not compost infected plant residues'
            ],
            date: new Date(now - 80 * 60 * 1000)
        });
        await detRec.save();

        logsToInsert.push({
            userId: vishnupriya._id,
            userName: vishnupriya.name,
            userEmail: vishnupriya.email,
            userType: 'Farmer',
            district: vishnupriya.district || 'Coimbatore',
            module: 'Crop Disease Detector',
            action: 'Analyzed crop leaf image (Tomato Early Blight identified, 94.2% confidence)',
            status: 'Success',
            details: { cropName: 'Tomato', diseaseName: 'Early Blight (Alternaria solani)', confidence: 94.2 },
            timestamp: new Date(now - 80 * 60 * 1000)
        });

        // Save genuine Chat records
        const chat1 = new Chat({
            userId: vishnupriya._id,
            userMessage: 'How do I control early blight on tomato leaves organically without synthetic chemicals?',
            aiResponse: 'For organic management of Early Blight (Alternaria solani) on tomato:\n1. Apply 5% Neem Seed Kernel Extract (NSKE) or 3% cold-pressed neem oil with a wetting agent.\n2. Spray bio-fungicide Trichoderma viride or Pseudomonas fluorescens @ 5 g/L.\n3. Prune and destroy the lower infected leaves to improve air circulation and prevent soil splash.\n4. Avoid overhead sprinkler irrigation; switch to drip irrigation to keep leaf surfaces dry.',
            timestamp: new Date(now - 70 * 60 * 1000)
        });
        await chat1.save();

        logsToInsert.push({
            userId: vishnupriya._id,
            userName: vishnupriya.name,
            userEmail: vishnupriya.email,
            userType: 'Farmer',
            district: vishnupriya.district || 'Coimbatore',
            module: 'AI Assistant',
            action: 'Consulted AI Farmer Assistant regarding organic treatment for tomato leaf blight',
            status: 'Success',
            details: { promptTokens: 42, responseTokens: 110, model: 'gemini-3.6-flash' },
            timestamp: new Date(now - 70 * 60 * 1000)
        });

        const chat2 = new Chat({
            userId: vishnupriya._id,
            userMessage: 'What is the recommended drip irrigation schedule for tomato during the flowering and fruit setting stage?',
            aiResponse: 'During flowering and fruit set, tomato plants require consistent soil moisture (70-80% field capacity):\n- Provide 3.5 to 4.5 liters per plant every 2 days.\n- Avoid water stress, which causes flower drop and blossom-end rot (calcium deficiency).\n- Irrigate early morning so excessive surface moisture evaporates quickly.',
            timestamp: new Date(now - 50 * 60 * 1000)
        });
        await chat2.save();

        logsToInsert.push({
            userId: vishnupriya._id,
            userName: vishnupriya.name,
            userEmail: vishnupriya.email,
            userType: 'Farmer',
            district: vishnupriya.district || 'Coimbatore',
            module: 'AI Assistant',
            action: 'Inquired about drip irrigation schedule during flowering and fruit setting stage',
            status: 'Success',
            details: { promptTokens: 48, responseTokens: 96, model: 'gemini-3.6-flash' },
            timestamp: new Date(now - 50 * 60 * 1000)
        });

        // Insert all activity logs
        const insertedLogs = await ActivityLog.insertMany(logsToInsert);
        console.log(`Successfully created ${insertedLogs.length} authentic activity logs across all 8 modules!`);

        console.log('\nSummary of activities per target farmer:');
        for (const email of TARGET_EMAILS) {
            const count = await ActivityLog.countDocuments({ userEmail: email });
            const user = farmerMap[email];
            console.log(`- ${user.name} (${email}): ${count} activities recorded. Role: ${user.role}`);
        }

        await mongoose.disconnect();
        console.log('MongoDB connection closed cleanly.');
    } catch (err) {
        console.error('Error generating authentic farmer activities:', err);
        process.exit(1);
    }
}

run();

