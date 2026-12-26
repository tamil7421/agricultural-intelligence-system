require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const MarketPrice = require('../models/MarketPrice');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agricultural_intelligence_db';

const seedMarketPrices = async () => {
    try {
        console.log('Connecting to MongoDB at:', MONGO_URI);
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to agricultural_intelligence_db');

        const dataPath = path.join(__dirname, '../data/tamilNaduMarketData.json');
        const raw = fs.readFileSync(dataPath, 'utf8');
        const marketData = JSON.parse(raw);

        const recordsToUpsert = [];

        // 1. Process district markets records
        for (const dist of marketData.districtMarkets) {
            for (const [cropKey, commData] of Object.entries(dist.commodities)) {
                const commMeta = marketData.topCommodities.find(c => c.id === cropKey) || 
                                 marketData.marketPricesTable.find(c => c.id === cropKey) || {};

                recordsToUpsert.push({
                    source: marketData.source,
                    state: marketData.state,
                    stateTa: marketData.stateTa,
                    district: dist.district,
                    districtTa: dist.districtTa,
                    market: dist.market,
                    marketTa: dist.marketTa,
                    commodity: commMeta.commodity || cropKey.charAt(0).toUpperCase() + cropKey.slice(1),
                    commodityTa: commMeta.commodityTa || '',
                    variety: commMeta.variety || 'APMC Standard',
                    minPrice: commData.minPrice || commData.price * 0.95,
                    maxPrice: commData.maxPrice || commData.price * 1.05,
                    modalPrice: commData.price,
                    prevWeekPrice: commMeta.lastWeekPrice || commData.price / (1 + (commData.changePercent / 100)),
                    priceChangePercent: commData.changePercent || 0,
                    unit: '₹ / Quintal',
                    unitTa: '₹ / குவிண்டால்',
                    arrivalQuantity: commData.arrivalQuantity || 'Standard',
                    marketDate: new Date(marketData.sourceDate),
                    sourceDate: marketData.sourceDate,
                    sourceUpdateDate: marketData.lastUpdated,
                    fetchedTimestamp: new Date()
                });
            }
        }

        console.log(`Processing ${recordsToUpsert.length} verified market records with deduplication...`);

        // Deduplication using bulkWrite with upsert
        const bulkOps = recordsToUpsert.map(rec => ({
            updateOne: {
                filter: {
                    commodity: rec.commodity,
                    district: rec.district,
                    market: rec.market,
                    sourceDate: rec.sourceDate
                },
                update: { $set: rec },
                upsert: true
            }
        }));

        const result = await MarketPrice.bulkWrite(bulkOps);
        console.log(`✅ Upsert Results: Matched: ${result.matchedCount}, Modified: ${result.modifiedCount}, Upserted: ${result.upsertedCount}`);

        const count = await MarketPrice.countDocuments();
        console.log(`Total market_prices collection documents in MongoDB: ${count}`);

        const sample = await MarketPrice.findOne().sort({ createdAt: -1 });
        console.log('Sample stored record from MongoDB:\n', {
            id: sample._id,
            commodity: sample.commodity,
            district: sample.district,
            market: sample.market,
            modalPrice: sample.modalPrice,
            unit: sample.unit,
            sourceDate: sample.sourceDate,
            source: sample.source
        });

        await mongoose.connection.close();
        console.log('✅ Database connection closed.');
        process.exit(0);

    } catch (err) {
        console.error('❌ Error seeding market prices:', err);
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
        }
        process.exit(1);
    }
};

seedMarketPrices();
