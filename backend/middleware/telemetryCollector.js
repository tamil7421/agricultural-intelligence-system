const ApiMetricBucket = require('../models/ApiMetricBucket');

// In-memory status tracker for system-health monitoring (current process execution)
const telemetryHealthStatus = {
    active: true,
    startTime: new Date(),
    lastSuccessfulWrite: null,
    lastError: null,
    processRecordedRequests: 0,
    failedWritesCount: 0,
    totalRecordedRequests: 0 // Kept for backward compatibility
};

// Route prefix to verified moduleKey mapping
// Explicitly maps both Admin CRUD APIs and Farmer endpoints to genuine system modules
const ROUTE_MODULE_MAP = [
    // 1. Specific Admin Module Management & Settings APIs
    { prefix: '/api/admin/modules', moduleKey: 'system-administration', template: '/api/admin/modules' },
    { prefix: '/api/admin/system-admin', moduleKey: 'system-administration', template: '/api/admin/system-admin' },
    { prefix: '/api/admin/system-audit', moduleKey: 'system-administration', template: '/api/admin/system-audit' },
    { prefix: '/api/admin/users', moduleKey: 'system-administration', template: '/api/admin/users' },
    { prefix: '/api/admin/system-settings', moduleKey: 'system-settings', template: '/api/admin/system-settings' },
    { prefix: '/api/admin/notifications', moduleKey: 'system-settings', template: '/api/admin/notifications' },
    { prefix: '/api/admin/dashboard', moduleKey: 'admin-dashboard', template: '/api/admin/dashboard' },
    { prefix: '/api/admin/metrics', moduleKey: 'admin-dashboard', template: '/api/admin/metrics' },

    // 2. Admin CRUD API Factory Endpoints (Mapped to their genuine domain modules)
    { prefix: '/api/admin/crops', moduleKey: 'crop-recommendation', template: '/api/admin/crops' },
    { prefix: '/api/admin/diseases', moduleKey: 'crop-disease-detector', template: '/api/admin/diseases' },
    { prefix: '/api/admin/fertilizers', moduleKey: 'fertilizer-recommendation', template: '/api/admin/fertilizers' },
    { prefix: '/api/admin/schemes', moduleKey: 'govt-schemes', template: '/api/admin/schemes' },
    { prefix: '/api/admin/products', moduleKey: 'product-recommendation', template: '/api/admin/products' },
    { prefix: '/api/admin/buylinks', moduleKey: 'product-recommendation', template: '/api/admin/buylinks' },
    { prefix: '/api/admin/reports', moduleKey: 'smart-farmer-report', template: '/api/admin/reports' },

    // 3. Farmer Agricultural & Advisory Modules
    { prefix: '/api/weather', moduleKey: 'weather-updates', template: '/api/weather' },
    { prefix: '/api/crop', moduleKey: 'crop-recommendation', template: '/api/crop' },
    { prefix: '/api/advisory', moduleKey: 'crop-recommendation', template: '/api/advisory' },
    { prefix: '/api/fertilizer', moduleKey: 'fertilizer-recommendation', template: '/api/fertilizer' },
    { prefix: '/api/chatbot', moduleKey: 'ai-assistant', template: '/api/chatbot' },
    { prefix: '/api/schemes', moduleKey: 'govt-schemes', template: '/api/schemes' },
    { prefix: '/api/report', moduleKey: 'smart-farmer-report', template: '/api/report' },
    { prefix: '/api/products', moduleKey: 'product-recommendation', template: '/api/products' },
    { prefix: '/api/market', moduleKey: 'market-insights', template: '/api/market' },
    { prefix: '/api/detection', moduleKey: 'crop-disease-detector', template: '/api/detection' },
    { prefix: '/api/calendar', moduleKey: 'crop-calendar', template: '/api/calendar' },
    { prefix: '/api/harvest', moduleKey: 'harvest-management', template: '/api/harvest' },
    { prefix: '/api/waste', moduleKey: 'agricultural-waste', template: '/api/waste' },

    // 4. Platform Services Telemetry (Separate from Agricultural & Admin modules)
    { prefix: '/api/modules', moduleKey: 'platform-catalog', template: '/api/modules' },
    { prefix: '/api/users', moduleKey: 'platform-auth', template: '/api/users' }
];

// Sort prefixes by length descending to guarantee specific routes always take precedence over broader ones
const SORTED_ROUTE_MODULE_MAP = [...ROUTE_MODULE_MAP].sort((a, b) => b.prefix.length - a.prefix.length);

/**
 * Sanitizes a URL path into a generic route template (masking ObjectIds and numbers).
 * Strictly removes all query parameters and credentials.
 */
function sanitizeRouteTemplate(rawPath) {
    if (!rawPath) return '/api/unknown';
    // Strip query parameters
    const pathOnly = rawPath.split('?')[0].split('#')[0];
    
    // Replace MongoDB ObjectIds (24 hex characters) with :id
    return pathOnly
        .replace(/\/[a-f0-9]{24}\b/gi, '/:id')
        .replace(/\/\d+\b/g, '/:id');
}

/**
 * Identifies the moduleKey associated with a given request path.
 * Specific prefixes take precedence. Unknown routes default to 'unmapped'
 * to prevent silent inflation of Admin Dashboard usage.
 */
function resolveModuleKey(sanitizedPath) {
    for (const mapping of SORTED_ROUTE_MODULE_MAP) {
        if (sanitizedPath.startsWith(mapping.prefix)) {
            return {
                moduleKey: mapping.moduleKey,
                template: mapping.template + (sanitizedPath.length > mapping.prefix.length ? sanitizedPath.substring(mapping.prefix.length) : '')
            };
        }
    }
    return {
        moduleKey: 'unmapped',
        template: sanitizedPath
    };
}

/**
 * Computes the 5-minute bucket floor.
 */
function getFiveMinuteBucketFloor(date = new Date()) {
    const BUCKET_SIZE_MS = 5 * 60 * 1000;
    return new Date(Math.floor(date.getTime() / BUCKET_SIZE_MS) * BUCKET_SIZE_MS);
}

/**
 * Telemetry Collector Express Middleware.
 * Collects high-resolution response duration, status codes, and atomic metrics.
 * Non-blocking: never delays normal responses and handles errors gracefully.
 */
const telemetryCollector = (req, res, next) => {
    // Exclude static assets, uploads, and telemetry collection endpoints themselves
    const path = req.originalUrl || req.url || '';
    if (
        path.startsWith('/uploads') ||
        path.startsWith('/api/admin/telemetry') ||
        path.startsWith('/api/admin/system-health') ||
        path === '/favicon.ico'
    ) {
        return next();
    }

    // High-resolution monotonic timer for duration
    const startHrTime = process.hrtime.bigint();

    // Attach hook to response finish event
    res.on('finish', () => {
        try {
            const endHrTime = process.hrtime.bigint();
            const durationMs = Number(endHrTime - startHrTime) / 1e6; // Convert nanoseconds to milliseconds

            // 5-minute aggregation bucket
            const BUCKET_SIZE_MS = 5 * 60 * 1000;
            const now = new Date();
            const timeBucket = new Date(Math.floor(now.getTime() / BUCKET_SIZE_MS) * BUCKET_SIZE_MS);

            const sanitizedPath = sanitizeRouteTemplate(path);
            const { moduleKey, template } = resolveModuleKey(sanitizedPath);
            const httpMethod = (req.method || 'GET').toUpperCase();
            const statusCode = res.statusCode || 200;

            const isSuccess = statusCode >= 200 && statusCode < 400;
            const isClientError = statusCode >= 400 && statusCode < 500;
            const isServerError = statusCode >= 500;

            const update = {
                $inc: {
                    totalRequests: 1,
                    successfulRequests: isSuccess ? 1 : 0,
                    clientErrorCount: isClientError ? 1 : 0,
                    serverErrorCount: isServerError ? 1 : 0,
                    totalDurationMs: Math.round(durationMs * 100) / 100
                },
                $max: {
                    maxDurationMs: Math.round(durationMs * 100) / 100
                },
                $set: {
                    updatedAt: new Date()
                }
            };

            // Atomic asynchronous update in MongoDB
            ApiMetricBucket.findOneAndUpdate(
                { timeBucket, moduleKey, routeTemplate: template, httpMethod },
                update,
                { upsert: true, setDefaultsOnInsert: true }
            )
            .then(() => {
                telemetryHealthStatus.lastSuccessfulWrite = new Date();
                telemetryHealthStatus.processRecordedRequests++;
                telemetryHealthStatus.totalRecordedRequests = telemetryHealthStatus.processRecordedRequests;
                telemetryHealthStatus.lastError = null;
            })
            .catch(err => {
                telemetryHealthStatus.failedWritesCount++;
                telemetryHealthStatus.lastError = err.message;
                // Suppress error so user request is never disrupted
            });
        } catch (innerErr) {
            telemetryHealthStatus.failedWritesCount++;
            telemetryHealthStatus.lastError = innerErr.message;
        }
    });

    next();
};

module.exports = {
    telemetryCollector,
    telemetryHealthStatus,
    sanitizeRouteTemplate,
    resolveModuleKey,
    getFiveMinuteBucketFloor
};
