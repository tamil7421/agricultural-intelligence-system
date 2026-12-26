require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const Scheme = require('./models/Scheme');

// Connect to the local MongoDB database
const MONGO_URI = 'mongodb://localhost:27017/agricultural_intelligence_db';

const seedDatabase = async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB Connected for Seeding...');

        // Read the JSON file
        const data = fs.readFileSync('./data/schemesData.json', 'utf-8');
        const schemes = JSON.parse(data);

        let inserted = 0;
        let skipped = 0;

        // Loop through and check for duplicates before inserting
        for (const scheme of schemes) {
            const exists = await Scheme.findOne({ schemeNameEn: scheme.schemeNameEn });
            if (exists) {
                skipped++;
                console.log(`Skipped: "${scheme.schemeNameEn}" (Already exists)`);
            } else {
                await Scheme.create(scheme);
                inserted++;
                console.log(`Inserted: "${scheme.schemeNameEn}"`);
            }
        }

        console.log(`\nSeeding Complete! Inserted: ${inserted}, Skipped: ${skipped}`);
        process.exit();
    } catch (error) {
        console.error('Seeding Error:', error);
        process.exit(1);
    }
};

seedDatabase();