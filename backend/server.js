const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

// Phase 5.2 Task 5: Centralized JWT Secret Fail-Closed Startup Guard
const { verifyStartupSecret } = require('./config/jwtConfig');
verifyStartupSecret();

// Phase 5.3: Centralized HTTP Security Headers & Restrictive CORS Startup Guard
const { getCorsOptions, getHelmetOptions, verifySecurityConfig } = require('./config/securityConfig');
verifySecurityConfig();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');

const app = express();
const PORT = process.env.PORT || 5000;

// Phase 5.3: Remove server identification header
app.disable('x-powered-by');

// Phase 5.3.2: Centralized Reverse Proxy Trust Configuration (default false: rely on direct socket address)
const { getTrustProxyConfig } = require('./config/proxyConfig');
const { getUploadDir } = require('./config/uploadConfig');
const { getMongoConnectionConfig, maskMongoUri } = require('./config/dbConfig');
app.set('trust proxy', getTrustProxyConfig());

const { telemetryCollector } = require('./middleware/telemetryCollector');
const { checkModuleAccess } = require('./middleware/moduleEnforcement');

// Security & Core Middleware
app.use(helmet(getHelmetOptions()));
app.use(cors(getCorsOptions()));
app.use(express.json({ limit: '1mb' }));
// Task 1: Attach non-blocking API telemetry collector
app.use(telemetryCollector);
// Serve uploaded images statically from consistent configurable upload directory
app.use('/uploads', express.static(getUploadDir()));

// Route Imports
const detectionRoutes = require('./detection');   // Phase 5 Routes
const cropRoutes = require('./crop');             // Phase 6 Routes
const fertilizerRoutes = require('./fertilizer'); // Phase 7 Routes
const chatbotRoutes = require('./routes/chatbot'); // Phase 8 Routes
const schemesRoutes = require('./routes/schemes'); // Phase 9 Routes
const weatherRoutes = require('./routes/weather'); // Phase 10 Route
const reportRoutes = require('./routes/report');   // Phase 11 Route
const productsRoutes = require('./routes/products'); // Phase 11 Products Route
const advisoryRoutes = require('./routes/advisory'); // Phase 13 Route
const adminRoutes = require('./routes/adminRoutes'); // PHASE 18: Admin Routes
const authRoutes = require('./routes/auth');       // PHASE 21: Added missing Auth Routes
const marketRoutes = require('./routes/market');   // Market & Price Insights Route
const calendarRoutes = require('./routes/calendar'); // PHASE 4: Crop Calendar & Activity Planner
const harvestRoutes = require('./routes/harvest');   // PHASE 5: Harvest & Post-Harvest Management
const wasteRoutes = require('./routes/waste');       // PHASE 6: Agricultural Waste Management

// Render Health Check Endpoint (lightweight, unauthenticated, no credentials)
app.get('/api/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  return res.status(dbConnected ? 200 : 503).json({
    success: dbConnected,
    status: dbConnected ? 'ok' : 'degraded',
    database: dbConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

// Public/Farmer module catalog status map for frontend runtime guard
app.get('/api/modules/status', async (req, res) => {
  try {
    const SystemModule = require('./models/SystemModule');
    const modules = await SystemModule.find({}, 'moduleKey name route status farmerAccess adminAccess isCore category icon sortOrder').sort({ sortOrder: 1 });
    res.json({ success: true, modules });
  } catch (err) {
    console.error('Error fetching module statuses:', err);
    res.status(500).json({ success: false, message: 'Server error retrieving module statuses.' });
  }
});

// Route Middleware with Runtime Module Access Enforcement
app.use('/api/detection', checkModuleAccess('crop-disease-detector'), detectionRoutes);
app.use('/api/crop', checkModuleAccess('crop-recommendation'), cropRoutes);             
app.use('/api/fertilizer', checkModuleAccess('fertilizer-recommendation'), fertilizerRoutes); // Phase 7 Endpoint
app.use('/api/chatbot', checkModuleAccess('ai-assistant'), chatbotRoutes);       // Phase 8 Endpoint
app.use('/api/schemes', checkModuleAccess('govt-schemes'), schemesRoutes);       // Phase 9 Endpoint
app.use('/api/weather', checkModuleAccess('weather-updates'), weatherRoutes);       // Phase 10 Endpoint
app.use('/api/report', checkModuleAccess('smart-farmer-report'), reportRoutes);         // Phase 11 Endpoint
app.use('/api/products', checkModuleAccess('product-recommendation'), productsRoutes);     // Phase 11 Products Endpoint
app.use('/api/market', checkModuleAccess('market-insights'), marketRoutes);         // Market & Price Insights Endpoint
app.use('/api/advisory', checkModuleAccess('crop-recommendation'), advisoryRoutes);     // Phase 13 Endpoint
app.use('/api/calendar', checkModuleAccess('crop-calendar'), calendarRoutes);       // PHASE 4: Crop Calendar & Activity Planner
app.use('/api/harvest', checkModuleAccess('harvest-management'), harvestRoutes);         // PHASE 5: Harvest & Post-Harvest Management
app.use('/api/waste', checkModuleAccess('agricultural-waste'), wasteRoutes);             // PHASE 6: Agricultural Waste Management
app.use('/api/admin', adminRoutes);           // PHASE 18: Admin Endpoint
app.use('/api/users', authRoutes);            // PHASE 21: Added missing Users Endpoint

// Phase 5.3: 404 Handler for Unmatched Routes (preserves security headers)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint not found: ${req.method} ${req.originalUrl}`
  });
});

// Phase 5.3: Centralized Error Handler (preserves security headers, handles CORS & syntax errors)
app.use((err, req, res, next) => {
  // CORS Rejection
  if (err && err.message && err.message.startsWith('CORS Not Allowed')) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'CORS policy does not allow access from the specified Origin.',
      code: 'CORS_FORBIDDEN'
    });
  }

  // Syntax / Malformed JSON Body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON payload in request body.'
    });
  }

  // Oversized JSON Payload (> 1 MB)
  if (err && (err.type === 'entity.too.large' || err.status === 413)) {
    return res.status(413).json({
      success: false,
      message: 'JSON request payload exceeds the 1 MB limit.'
    });
  }

  const statusCode = err.status || err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  console.error(`[ServerError] ${req.method} ${req.originalUrl} - ${err.message}`);

  res.status(statusCode).json({
    success: false,
    message: isProduction ? 'An unexpected server error occurred.' : err.message,
    ...(isProduction ? {} : { stack: err.stack })
  });
});

// Connect to MongoDB before accepting HTTP requests, then start Server
let httpServer = null;
let isShuttingDown = false;

async function startServer() {
  const mongoConfig = getMongoConnectionConfig();
  try {
    await mongoose.connect(mongoConfig.uri, mongoConfig.options);
    console.log(`MongoDB successfully connected (${mongoConfig.isAtlas ? 'Atlas' : 'Local'} via ${mongoConfig.sourceEnv}: ${maskMongoUri(mongoConfig.uri)})`);
  } catch (err) {
    console.error(`Fatal MongoDB connection error during startup (${mongoConfig.sourceEnv}):`, err.message);
    process.exit(1);
  }

  try {
    const { initSystemModules } = require('./utils/moduleRegistryService');
    const res = await initSystemModules();
    console.log(`SystemModule registry initialized: ${res.totalCount} modules (${res.createdCount} new, ${res.existingCount} existing).`);

    const { initAlertRules, startAlertScheduler } = require('./services/systemAlertService');
    const alertInit = await initAlertRules();
    console.log(`SystemAlertRules initialized: ${alertInit.createdCount} new rules.`);
    startAlertScheduler(60000);
  } catch (registryErr) {
    console.warn('System initialization warning:', registryErr.message);
  }

  httpServer = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);

    // Initialize Automatic Daily Market Price Sync Scheduler (06:00 AM IST)
    try {
      const { initMarketSyncScheduler } = require('./utils/marketSyncScheduler');
      initMarketSyncScheduler();
    } catch (schedulerErr) {
      console.warn('Market Sync Scheduler warning:', schedulerErr.message);
    }
  });

  httpServer.on('error', async (err) => {
    console.error(`HTTP server startup error on port ${PORT}:`, err.message);
    try { await mongoose.disconnect(); } catch {}
    process.exit(1);
  });
}

async function gracefulShutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`\nReceived ${signal}. Shutting down backend gracefully...`);

  const forceTimer = setTimeout(() => {
    console.error('Graceful shutdown timed out after 10s. Forcing exit.');
    process.exit(1);
  }, 10000);
  forceTimer.unref();

  try {
    if (httpServer) {
      await new Promise((resolve, reject) => {
        httpServer.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await mongoose.disconnect();
    clearTimeout(forceTimer);
    console.log('Backend HTTP server closed and Mongoose disconnected.');
    process.exit(0);
  } catch (err) {
    clearTimeout(forceTimer);
    console.error('Error during graceful shutdown:', err.message);
    process.exit(1);
  }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

startServer();
