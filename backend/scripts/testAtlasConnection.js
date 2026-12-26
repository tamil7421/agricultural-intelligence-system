const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const { DEFAULT_DB_NAME, maskMongoUri } = require('../config/dbConfig');

/**
 * Safe read-only MongoDB Atlas connection verification script.
 * Does not modify schemas, collections, or documents, and never prints credentials.
 */
async function runAtlasConnectionTest() {
  const atlasUri = process.env.MONGODB_URI && String(process.env.MONGODB_URI).trim();
  if (!atlasUri) {
    console.log('[AtlasTest] MONGODB_URI is not configured in backend/.env. Local MONGO_URI remains untouched.');
    process.exit(0);
  }

  console.log(`[AtlasTest] Testing read-only connection to ${maskMongoUri(atlasUri)} (expected db: ${DEFAULT_DB_NAME})...`);

  try {
    await mongoose.connect(atlasUri, {
      dbName: DEFAULT_DB_NAME,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      socketTimeoutMS: 10000
    });

    const db = mongoose.connection.db;
    const pingRes = await db.admin().ping();
    const collections = await db.listCollections().toArray();

    console.log(`[AtlasTest] Connected successfully! db=${db.databaseName}, ping=${pingRes?.ok === 1 ? 'OK' : 'UNKNOWN'}, collections=${collections.length}`);
  } catch (err) {
    console.error(`[AtlasTest] Connection failed (${err.name || 'Error'}): ${err.message}`);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect().catch(() => {});
    }
  }
}

runAtlasConnectionTest();
