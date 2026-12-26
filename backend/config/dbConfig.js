const DEFAULT_DB_NAME = 'agricultural_intelligence_db';
const DEFAULT_LOCAL_URI = `mongodb://127.0.0.1:27017/${DEFAULT_DB_NAME}`;

/**
 * Masks credentials in MongoDB connection strings before any logging.
 */
function maskMongoUri(uri) {
  if (!uri || typeof uri !== 'string') return '[unset]';
  return uri.replace(/(mongodb(?:\+srv)?:\/\/)([^@/]+@)/i, '$1***:***@');
}

/**
 * Resolves MongoDB connection configuration safely.
 * - Default USE_ATLAS_DB=false: uses local MONGO_URI (or DEFAULT_LOCAL_URI) even if MONGODB_URI is present.
 * - USE_ATLAS_DB=true: requires MONGODB_URI for MongoDB Atlas.
 */
function getMongoConnectionConfig(env = process.env) {
  const useAtlas = String(env.USE_ATLAS_DB || 'false').trim().toLowerCase() === 'true';
  const atlasUri = env.MONGODB_URI && String(env.MONGODB_URI).trim();
  const localUri = env.MONGO_URI && String(env.MONGO_URI).trim();

  if (useAtlas) {
    if (!atlasUri) {
      throw new Error('CRITICAL DATABASE CONFIGURATION ERROR: USE_ATLAS_DB=true requires MONGODB_URI to be configured.');
    }
    return {
      uri: atlasUri,
      sourceEnv: 'MONGODB_URI',
      isAtlas: true,
      useAtlas: true,
      dbName: DEFAULT_DB_NAME,
      options: {
        dbName: DEFAULT_DB_NAME,
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 45000
      }
    };
  }

  const uri = localUri || DEFAULT_LOCAL_URI;
  const sourceEnv = localUri ? 'MONGO_URI' : 'DEFAULT_LOCAL';

  return {
    uri,
    sourceEnv,
    isAtlas: false,
    useAtlas: false,
    dbName: DEFAULT_DB_NAME,
    options: {
      dbName: DEFAULT_DB_NAME,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000
    }
  };
}

module.exports = {
  DEFAULT_DB_NAME,
  DEFAULT_LOCAL_URI,
  maskMongoUri,
  getMongoConnectionConfig
};
