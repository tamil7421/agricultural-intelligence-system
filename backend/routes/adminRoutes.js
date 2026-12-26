const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const Detection = require('../models/Detection');
const CropRecommendation = require('../models/CropRecommendation');
const FertilizerRecommendation = require('../models/FertilizerRecommendation');
const MarketSyncLog = require('../models/MarketSyncLog');
const SystemModule = require('../models/SystemModule');
const AdminAuditLog = require('../models/AdminAuditLog');
const SystemAlertRule = require('../models/SystemAlertRule');
const SystemIncident = require('../models/SystemIncident');
const SystemIncidentEvent = require('../models/SystemIncidentEvent');
const SecurityEvent = require('../models/SecurityEvent');
const SystemSetting = require('../models/SystemSetting');
const Chat = require('../models/Chat');
const { logActivity, syncHistoricalActivities } = require('../utils/activityLogger');
const { initSystemModules, logAdminAudit } = require('../utils/moduleRegistryService');
const { acknowledgeIncident, resolveIncident, recordModuleStatusEvent } = require('../services/systemAlertService');
const { changeUserRole, deleteUser } = require('../services/roleGovernanceService');
const { recordSecurityEvent } = require('../services/securityEventService');
const { getJwtSecret } = require('../config/jwtConfig');
const { validateSession } = require('../services/sessionService');

// ==========================================
// DYNAMIC ADMIN MODELS (Reference Catalogs)
// ==========================================
const Crop = mongoose.models.Crop || mongoose.model('Crop', new mongoose.Schema({ 
    name: String, suitableConditions: String, growingInformation: String
}, {timestamps: true}));

const Disease = mongoose.models.Disease || mongoose.model('Disease', new mongoose.Schema({ 
    name: String, symptoms: String, causes: String, treatments: String, prevention: String, precautions: String 
}, {timestamps: true}));

const Fertilizer = mongoose.models.Fertilizer || mongoose.model('Fertilizer', new mongoose.Schema({ 
    name: String, type: String, application: String, precautions: String
}, {timestamps: true}));

const Scheme = mongoose.models.Scheme || mongoose.model('Scheme', new mongoose.Schema({
    schemeName: String, description: String, eligibility: String,
    link: { type: String, match: [/^https?:\/\/.+/, 'Please enter a valid URL'] }
}, {timestamps: true}));

const Product = require('../models/Product');

const BuyLink = mongoose.models.BuyLink || mongoose.model('BuyLink', new mongoose.Schema({
    productName: String, vendor: String,
    url: { type: String, match: [/^https?:\/\/.+/, 'Please enter a valid URL'] }
}, {timestamps: true}));

// PHASE 18 STEP 7: DYNAMIC REPORT MODEL
const Report = mongoose.models.Report || mongoose.model('Report', new mongoose.Schema({}, { strict: false, collection: 'reports', timestamps: true }));

// System Settings helpers (MongoDB-persisted, strict whitelist)
const BOOLEAN_SETTING_FIELDS = [
    'maintenanceMode',
    'autoMarketSync',
    'notificationBroadcast',
    'emailAlertsEnabled',
    'systemAlertsEnabled',
    'reportNotificationsEnabled',
    'autoBackupEnabled',
    'analyticsTrackingEnabled',
    'issueEscalationEnabled'
];

const ENUM_SETTING_VALUES = {
    defaultLanguage: ['en', 'ta', 'en-ta'],
    dateTimeFormat: ['DD MMM YYYY, hh:mm A', 'YYYY-MM-DD HH:mm', 'DD/MM/YYYY hh:mm A'],
    themeMode: ['Light', 'Dark', 'Auto'],
    defaultReportFormat: ['PDF', 'CSV', 'XLSX']
};

const ALLOWED_SETTING_FIELDS = new Set([
    'platformName',
    'dataRetentionDays',
    ...BOOLEAN_SETTING_FIELDS,
    ...Object.keys(ENUM_SETTING_VALUES)
]);

const getOrSeedSystemSettings = async () => {
    let doc = await SystemSetting.findOne({ settingsKey: 'platform_default' }).lean();
    if (!doc) {
        try {
            const created = await SystemSetting.create({ settingsKey: 'platform_default' });
            doc = created.toObject();
        } catch (err) {
            if (err && err.code === 11000) {
                doc = await SystemSetting.findOne({ settingsKey: 'platform_default' }).lean();
            } else {
                throw err;
            }
        }
    }
    return doc;
};

const formatSettingsPayload = (doc) => ({
    platformName: doc.platformName,
    maintenanceMode: Boolean(doc.maintenanceMode),
    autoMarketSync: Boolean(doc.autoMarketSync),
    notificationBroadcast: Boolean(doc.notificationBroadcast),
    dataRetentionDays: Number(doc.dataRetentionDays),
    emailAlertsEnabled: Boolean(doc.emailAlertsEnabled),
    defaultLanguage: doc.defaultLanguage || 'en-ta',
    dateTimeFormat: doc.dateTimeFormat || 'DD MMM YYYY, hh:mm A',
    themeMode: doc.themeMode || 'Light',
    systemAlertsEnabled: doc.systemAlertsEnabled !== undefined ? Boolean(doc.systemAlertsEnabled) : true,
    reportNotificationsEnabled: doc.reportNotificationsEnabled !== undefined ? Boolean(doc.reportNotificationsEnabled) : true,
    autoBackupEnabled: Boolean(doc.autoBackupEnabled),
    defaultReportFormat: doc.defaultReportFormat || 'PDF',
    analyticsTrackingEnabled: doc.analyticsTrackingEnabled !== undefined ? Boolean(doc.analyticsTrackingEnabled) : true,
    issueEscalationEnabled: doc.issueEscalationEnabled !== undefined ? Boolean(doc.issueEscalationEnabled) : true,
    updatedAt: doc.updatedAt || null,
    createdAt: doc.createdAt || null,
    updatedByName: doc.updatedByName || ''
});

// ==========================================
// SECURE MIDDLEWARE
// ==========================================
const protectAdmin = async (req, res, next) => {
    let token;
    const authHeader = req.headers.authorization || req.headers['x-auth-token'];
    if (authHeader) {
        try {
            token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;
            const secret = getJwtSecret();
            const decoded = jwt.verify(token, secret);
            const userPayload = decoded.user || decoded;
            const userId = userPayload.id || userPayload._id;
            const tokenVersion = userPayload.tokenVersion;
            const sessionId = userPayload.sessionId;

            req.user = await User.findById(userId).select('-password');
            
            if (!req.user) {
                return res.status(401).json({ success: false, message: 'Not authorized: Account no longer exists.' });
            }

            // Invalidate token if tokenVersion does not match current user record in MongoDB
            if (tokenVersion === undefined || (req.user.tokenVersion !== undefined && tokenVersion !== req.user.tokenVersion)) {
                await recordSecurityEvent({
                    eventType: 'TOKEN_INVALID',
                    severity: 'Medium',
                    actorId: req.user._id,
                    actorRole: req.user.role,
                    actorEmail: req.user.email,
                    req,
                    status: 'Blocked',
                    reason: 'Revoked or missing token version presented after password change, reset, or logout-all.'
                }).catch(() => {});

                return res.status(401).json({
                    success: false,
                    code: 'SESSION_UPGRADE_REQUIRED',
                    message: 'Session expired or invalidated. Please log in again.'
                });
            }

            // Strict Server-Side Session Validation: Require sessionId on every admin request
            if (!sessionId || typeof sessionId !== 'string' || sessionId.trim().length === 0) {
                await recordSecurityEvent({
                    eventType: 'TOKEN_INVALID',
                    severity: 'Medium',
                    actorId: req.user._id,
                    actorRole: req.user.role,
                    actorEmail: req.user.email,
                    req,
                    status: 'Blocked',
                    reason: 'Legacy admin token without sessionId rejected: Session upgrade required.'
                }).catch(() => {});

                return res.status(401).json({
                    success: false,
                    code: 'SESSION_UPGRADE_REQUIRED',
                    message: 'Session upgrade required. Please log in again.'
                });
            }

            const sessionValidation = await validateSession({
                sessionId: sessionId.trim(),
                tokenVersion,
                userId: req.user._id
            });

            if (!sessionValidation.valid) {
                await recordSecurityEvent({
                    eventType: 'TOKEN_INVALID',
                    severity: 'Medium',
                    actorId: req.user._id,
                    actorRole: req.user.role,
                    req,
                    status: 'Blocked',
                    reason: `Admin session validation failed: ${sessionValidation.reason}`
                }).catch(() => {});
                return res.status(401).json({
                    success: false,
                    code: 'SESSION_UPGRADE_REQUIRED',
                    message: 'Session has been revoked or expired. Please log in again.'
                });
            }

            req.session = sessionValidation.session;

            if (req.user.role === 'Admin') {
                next();
            } else {
                const endpoint = req.originalUrl || (req.baseUrl ? req.baseUrl + req.path : req.path);
                await recordSecurityEvent({
                    eventType: 'ACCESS_DENIED',
                    severity: 'High',
                    actorId: req.user._id,
                    actorRole: req.user.role,
                    actorEmail: req.user.email,
                    targetUserId: req.user._id,
                    req,
                    status: 'Blocked',
                    reason: `Access denied: Admin privileges required on ${endpoint}. Current role: ${req.user.role}.`,
                    metadata: {
                        requiredRole: 'Admin',
                        attemptedRole: req.user.role,
                        endpoint
                    }
                }).catch(() => {});

                res.status(403).json({ success: false, message: 'Access denied: Admin privileges required.' });
            }
        } catch (error) { 
            res.status(401).json({ success: false, message: 'Not authorized, token failed.' }); 
        }
    } else { 
        res.status(401).json({ success: false, message: 'Not authorized, no token provided.' }); 
    }
};

// ==========================================
// 1. ADMIN DASHBOARD ANALYTICS ENDPOINTS
// ==========================================

/**
 * GET /api/admin/dashboard/metrics
 * Returns real counts and trends for the top 5 KPI cards
 */
router.get('/dashboard/metrics', protectAdmin, async (req, res) => {
    try {
        // Ensure historical sync has run once
        await syncHistoricalActivities().catch(() => {});

        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        // 1. Total Farmers
        const totalFarmers = await User.countDocuments({ role: 'Farmer' });

        // 2. Total Users
        const totalUsers = await User.countDocuments({});

        // 3. Active Users Today (distinct users from ActivityLog today)
        const todayActivities = await ActivityLog.find({ createdAt: { $gte: startOfToday } });
        const distinctActiveUsers = new Set();
        todayActivities.forEach(a => {
            if (a.userId) distinctActiveUsers.add(a.userId.toString());
            else if (a.ipAddress) distinctActiveUsers.add(a.ipAddress);
        });
        const activeUsersToday = distinctActiveUsers.size > 0 ? distinctActiveUsers.size : (todayActivities.length > 0 ? todayActivities.length : 1);

        // 4. New Registrations (last 30 days)
        const newRegistrations = await User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

        // 5. Total Crop Queries
        const totalCropQueries = await CropRecommendation.countDocuments({});

        // 6. Disease Reports
        const diseaseReports = await Detection.countDocuments({});

        // Helper to calculate daily sparkline counts for the past 7 days
        const getSparkline = async (Model, dateField = 'createdAt', query = {}) => {
            const counts = [];
            for (let i = 6; i >= 0; i--) {
                const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
                const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1);
                const c = await Model.countDocuments({
                    ...query,
                    [dateField]: { $gte: dayStart, $lt: dayEnd }
                });
                counts.push(c);
            }
            return counts;
        };

        const farmersSparkline = await getSparkline(User, 'createdAt', { role: 'Farmer' });
        const activeSparkline = await getSparkline(ActivityLog, 'createdAt');
        const regSparkline = await getSparkline(User, 'createdAt');
        const cropSparkline = await getSparkline(CropRecommendation, 'createdAt');
        const diseaseSparkline = await getSparkline(Detection, 'date');

        // Growth Percentages (Current 7 days vs Previous 7 days)
        const getGrowth = async (Model, dateField = 'createdAt', query = {}) => {
            const current = await Model.countDocuments({
                ...query,
                [dateField]: { $gte: sevenDaysAgo }
            });
            const prev = await Model.countDocuments({
                ...query,
                [dateField]: { $gte: fourteenDaysAgo, $lt: sevenDaysAgo }
            });
            if (prev === 0) return current > 0 ? '+100%' : '+0.0%';
            const diff = ((current - prev) / prev) * 100;
            return (diff >= 0 ? '+' : '') + diff.toFixed(1) + '%';
        };

        const farmersGrowth = await getGrowth(User, 'createdAt', { role: 'Farmer' });
        const activeGrowth = await getGrowth(ActivityLog, 'createdAt');
        const regGrowth = await getGrowth(User, 'createdAt');
        const cropGrowth = await getGrowth(CropRecommendation, 'createdAt');
        const diseaseGrowth = await getGrowth(Detection, 'date');

        res.json({
            success: true,
            data: {
                totalFarmers,
                totalUsers,
                activeUsersToday,
                newRegistrations,
                totalCropQueries,
                diseaseReports,
                trends: {
                    farmers: { growth: farmersGrowth, sparkline: farmersSparkline },
                    activeUsers: { growth: activeGrowth, sparkline: activeSparkline },
                    newRegistrations: { growth: regGrowth, sparkline: regSparkline },
                    cropQueries: { growth: cropGrowth, sparkline: cropSparkline },
                    diseaseReports: { growth: diseaseGrowth, sparkline: diseaseSparkline }
                }
            }
        });
    } catch (err) {
        console.error('Metrics Error:', err);
        res.status(500).json({ success: false, message: 'Server error computing dashboard metrics' });
    }
});

/**
 * GET /api/admin/dashboard/user-access-overview
 * Aggregates daily New Users, Active Users, and Cumulative Total Users
 */
router.get('/dashboard/user-access-overview', protectAdmin, async (req, res) => {
    try {
        const range = req.query.range || '30d';
        let numDays = 30;
        if (range === '7d') numDays = 7;
        else if (range === '90d') numDays = 90;
        else if (range === '1y') numDays = 365;

        const now = new Date();
        const dailyData = [];

        for (let i = numDays - 1; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
            const nextD = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1);
            
            const dateStr = d.toISOString().split('T')[0];
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const label = `${monthNames[d.getMonth()]} ${d.getDate() < 10 ? '0' : ''}${d.getDate()}`;

            const newUsersCount = await User.countDocuments({
                createdAt: { $gte: d, $lt: nextD }
            });

            const activeActs = await ActivityLog.find({
                createdAt: { $gte: d, $lt: nextD }
            });
            const distinctActive = new Set();
            activeActs.forEach(a => {
                if (a.userId) distinctActive.add(a.userId.toString());
                else if (a.ipAddress) distinctActive.add(a.ipAddress);
            });
            const activeUsersCount = distinctActive.size > 0 ? distinctActive.size : activeActs.length;

            const totalUsersCumulative = await User.countDocuments({
                createdAt: { $lt: nextD }
            });

            dailyData.push({
                date: dateStr,
                label,
                newUsers: newUsersCount,
                activeUsers: activeUsersCount,
                totalUsers: totalUsersCumulative
            });
        }

        res.json({
            success: true,
            range,
            data: dailyData
        });
    } catch (err) {
        console.error('Access Overview Error:', err);
        res.status(500).json({ success: false, message: 'Server error computing access overview' });
    }
});

/**
 * GET /api/admin/dashboard/user-type-distribution
 * Returns user breakdown by category (Farmers, Agriculture Officers, Researchers, Others)
 */
router.get('/dashboard/user-type-distribution', protectAdmin, async (req, res) => {
    try {
        const totalUsers = await User.countDocuments({});
        const farmers = await User.countDocuments({ role: 'Farmer' });
        const officers = await User.countDocuments({ role: 'Agriculture Officer' });
        const researchers = await User.countDocuments({ role: 'Researcher' });
        const others = totalUsers - (farmers + officers + researchers);

        const safePct = (count) => totalUsers > 0 ? ((count / totalUsers) * 100).toFixed(1) : '0.0';

        res.json({
            success: true,
            data: {
                totalUsers,
                distribution: [
                    {
                        type: 'Farmers',
                        count: farmers,
                        percentage: parseFloat(safePct(farmers)),
                        color: '#10b981' // Green
                    },
                    {
                        type: 'Agriculture Officers',
                        count: officers,
                        percentage: parseFloat(safePct(officers)),
                        color: '#3b82f6' // Blue
                    },
                    {
                        type: 'Researchers',
                        count: researchers,
                        percentage: parseFloat(safePct(researchers)),
                        color: '#f59e0b' // Yellow/Orange
                    },
                    {
                        type: 'Others',
                        count: others > 0 ? others : 0,
                        percentage: parseFloat(safePct(others > 0 ? others : 0)),
                        color: '#8b5cf6' // Purple
                    }
                ]
            }
        });
    } catch (err) {
        console.error('Distribution Error:', err);
        res.status(500).json({ success: false, message: 'Server error computing user type distribution' });
    }
});

/**
 * GET /api/admin/dashboard/access-by-district
 * Returns real activity and user counts by Tamil Nadu districts
 */
router.get('/dashboard/access-by-district', protectAdmin, async (req, res) => {
    try {
        const primaryDistricts = ['Coimbatore', 'Erode', 'Tiruppur', 'Salem', 'Madurai', 'Thanjavur'];
        
        const districtCounts = {};
        for (const dist of primaryDistricts) {
            districtCounts[dist] = await ActivityLog.countDocuments({ district: dist });
        }

        const totalActivities = await ActivityLog.countDocuments({});
        const primarySum = Object.values(districtCounts).reduce((a, b) => a + b, 0);
        const othersCount = Math.max(0, totalActivities - primarySum);

        const list = primaryDistricts.map(name => ({
            district: name,
            count: districtCounts[name] || 0,
            percentage: totalActivities > 0 ? (((districtCounts[name] || 0) / totalActivities) * 100).toFixed(1) : '0.0'
        }));

        list.push({
            district: 'Others',
            count: othersCount,
            percentage: totalActivities > 0 ? ((othersCount / totalActivities) * 100).toFixed(1) : '0.0'
        });

        res.json({
            success: true,
            state: 'Tamil Nadu',
            totalActivities,
            data: list
        });
    } catch (err) {
        console.error('Access by District Error:', err);
        res.status(500).json({ success: false, message: 'Server error computing district access' });
    }
});

/**
 * GET /api/admin/dashboard/recent-access
 * Returns recent activity records with pagination, searching, and filtering
 */
router.get('/dashboard/recent-access', protectAdmin, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const filter = {};
        if (req.query.module && req.query.module !== 'all') {
            filter.module = req.query.module;
        }
        if (req.query.district && req.query.district !== 'all') {
            filter.district = req.query.district;
        }
        if (req.query.search) {
            const regex = new RegExp(req.query.search, 'i');
            filter.$or = [
                { userName: regex },
                { district: regex },
                { module: regex },
                { action: regex }
            ];
        }

        const total = await ActivityLog.countDocuments(filter);
        const records = await ActivityLog.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.json({
            success: true,
            total,
            page,
            totalPages: Math.ceil(total / limit),
            data: records
        });
    } catch (err) {
        console.error('Recent Access Error:', err);
        res.status(500).json({ success: false, message: 'Server error fetching recent access records' });
    }
});

/**
 * GET /api/admin/dashboard/top-modules
 * Aggregates access count and percentage share per module
 */
router.get('/dashboard/top-modules', protectAdmin, async (req, res) => {
    try {
        const modules = [
            { name: 'Market & Price Insights', icon: '🌐', color: '#0d9488' }, // Teal
            { name: 'Crop Disease Detector', icon: '🌿', color: '#3b82f6' }, // Blue
            { name: 'Crop Recommendation', icon: '🌱', color: '#f97316' }, // Orange
            { name: 'Fertilizer Recommendation', icon: '🧪', color: '#a855f7' }, // Purple
            { name: 'Weather Updates', icon: '☀️', color: '#0ea5e9' }, // Sky
            { name: 'Govt Schemes', icon: '🏛️', color: '#ec4899' }, // Pink
            { name: 'AI Assistant', icon: '🤖', color: '#6366f1' }, // Indigo
            { name: 'Product Recommendation', icon: '🛒', color: '#14b8a6' },
            { name: 'Smart Report', icon: '📋', color: '#64748b' }
        ];

        const totalActivities = await ActivityLog.countDocuments({});

        const results = [];
        for (const m of modules) {
            const count = await ActivityLog.countDocuments({ module: m.name });
            const percentage = totalActivities > 0 ? ((count / totalActivities) * 100).toFixed(1) : '0.0';
            results.push({
                name: m.name,
                icon: m.icon,
                color: m.color,
                count,
                percentage: parseFloat(percentage)
            });
        }

        // Sort descending by count
        results.sort((a, b) => b.count - a.count);

        res.json({
            success: true,
            totalActivities,
            data: results
        });
    } catch (err) {
        console.error('Top Modules Error:', err);
        res.status(500).json({ success: false, message: 'Server error computing top modules' });
    }
});

/**
 * GET /api/admin/dashboard/module-usage-trends?range=7d|30d|90d
 * Aggregates real API request counts from ApiMetricBucket by date and moduleKey.
 * Preserves unsupported/unmapped moduleKeys so no recorded usage data is lost.
 */
router.get('/dashboard/module-usage-trends', protectAdmin, async (req, res) => {
    try {
        const ApiMetricBucket = require('../models/ApiMetricBucket');
        const allowedRanges = { '7d': 7, '30d': 30, '90d': 90 };
        const range = req.query.range ? String(req.query.range).trim() : '30d';

        if (!Object.prototype.hasOwnProperty.call(allowedRanges, range)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid range parameter. Supported values: 7d, 30d, 90d.'
            });
        }

        const numDays = allowedRanges[range];
        const now = new Date();
        const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (numDays - 1)));

        const [aggregated, registeredModules] = await Promise.all([
            ApiMetricBucket.aggregate([
                { $match: { timeBucket: { $gte: startDate } } },
                {
                    $group: {
                        _id: {
                            date: { $dateToString: { format: '%Y-%m-%d', date: '$timeBucket' } },
                            moduleKey: '$moduleKey'
                        },
                        usage: { $sum: '$totalRequests' }
                    }
                },
                { $sort: { '_id.date': 1 } }
            ]),
            SystemModule.find({}, 'moduleKey name icon category').lean()
        ]);

        if (!aggregated || aggregated.length === 0) {
            return res.json({
                success: true,
                hasData: false,
                range,
                days: numDays,
                dates: [],
                modules: [],
                overallTotal: 0,
                message: 'No module usage records found for the selected range.'
            });
        }

        const dateKeys = [];
        const dates = [];
        for (let i = 0; i < numDays; i++) {
            const d = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
            const isoDate = d.toISOString().slice(0, 10);
            dateKeys.push(isoDate);
            dates.push({
                date: isoDate,
                label: d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', timeZone: 'UTC' })
            });
        }

        const moduleMetaMap = new Map();
        for (const mod of registeredModules) {
            moduleMetaMap.set(mod.moduleKey, {
                name: mod.name,
                icon: mod.icon || '📦',
                category: mod.category || 'General'
            });
        }

        const usageByModule = new Map();
        let overallTotal = 0;

        for (const row of aggregated) {
            const modKey = row._id?.moduleKey || 'unmapped';
            const dateStr = row._id?.date;
            const count = Number(row.usage) || 0;
            if (!dateStr || count <= 0) continue;

            if (!usageByModule.has(modKey)) {
                usageByModule.set(modKey, {
                    dailyMap: new Map(),
                    totalUsage: 0
                });
            }
            const entry = usageByModule.get(modKey);
            entry.dailyMap.set(dateStr, (entry.dailyMap.get(dateStr) || 0) + count);
            entry.totalUsage += count;
            overallTotal += count;
        }

        const modules = Array.from(usageByModule.entries())
            .map(([moduleKey, entry]) => {
                const meta = moduleMetaMap.get(moduleKey);
                const fallbackName = moduleKey === 'unmapped'
                    ? 'Unmapped Routes'
                    : moduleKey.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                return {
                    moduleKey,
                    name: meta ? meta.name : fallbackName,
                    icon: meta ? meta.icon : '📊',
                    category: meta ? meta.category : 'Platform / Unmapped',
                    isRegistered: Boolean(meta),
                    totalUsage: entry.totalUsage,
                    dailyUsage: dateKeys.map(dk => entry.dailyMap.get(dk) || 0)
                };
            })
            .sort((a, b) => b.totalUsage - a.totalUsage);

        res.json({
            success: true,
            hasData: overallTotal > 0,
            range,
            days: numDays,
            dates,
            modules,
            overallTotal
        });
    } catch (err) {
        console.error('Module Usage Trends Error:', err);
        res.status(500).json({ success: false, message: 'Server error computing module usage trends' });
    }
});

/**
 * GET /api/admin/analytics/overview?range=7d|30d|90d
 * Unified Agricultural Analytics overview aggregating ApiMetricBucket, SystemModule,
 * User, ActivityLog, SystemIncident, and genuine agricultural domain collections.
 */
router.get('/analytics/overview', protectAdmin, async (req, res) => {
    try {
        const ApiMetricBucket = require('../models/ApiMetricBucket');
        const MarketPrice = require('../models/MarketPrice');
        const { telemetryHealthStatus } = require('../middleware/telemetryCollector');

        const allowedRanges = { '7d': 7, '30d': 30, '90d': 90 };
        const range = req.query.range ? String(req.query.range).trim() : '30d';

        if (!Object.prototype.hasOwnProperty.call(allowedRanges, range)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid range parameter. Supported values: 7d, 30d, 90d.'
            });
        }

        const numDays = allowedRanges[range];
        const now = new Date();
        const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (numDays - 1)));
        const prevStartDate = new Date(startDate.getTime() - numDays * 24 * 60 * 60 * 1000);
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        const EXCLUDED_PLATFORM_KEYS = new Set(['platform-auth', 'platform-catalog', 'unmapped']);

        const [
            currentBuckets,
            priorAgg,
            registeredModules,
            totalUsers,
            farmers,
            recentFarmerLogs,
            openIncidents,
            cropRecommendations,
            fertilizerRecommendations,
            diseaseDetections,
            marketPriceRecords
        ] = await Promise.all([
            ApiMetricBucket.aggregate([
                { $match: { timeBucket: { $gte: startDate } } },
                {
                    $group: {
                        _id: {
                            date: { $dateToString: { format: '%Y-%m-%d', date: '$timeBucket' } },
                            moduleKey: '$moduleKey'
                        },
                        totalRequests: { $sum: '$totalRequests' },
                        successfulRequests: { $sum: '$successfulRequests' },
                        clientErrors: { $sum: '$clientErrorCount' },
                        serverErrors: { $sum: '$serverErrorCount' },
                        totalDurationMs: { $sum: '$totalDurationMs' }
                    }
                },
                { $sort: { '_id.date': 1 } }
            ]),
            ApiMetricBucket.aggregate([
                { $match: { timeBucket: { $gte: prevStartDate, $lt: startDate } } },
                {
                    $group: {
                        _id: null,
                        totalRequests: { $sum: '$totalRequests' },
                        successfulRequests: { $sum: '$successfulRequests' },
                        totalDurationMs: { $sum: '$totalDurationMs' }
                    }
                }
            ]),
            SystemModule.find({}, 'moduleKey name icon category status farmerAccess adminAccess isCore sortOrder')
                .sort({ sortOrder: 1, createdAt: 1 })
                .lean(),
            User.countDocuments({}),
            User.find({ role: 'Farmer' }, '_id createdAt').lean(),
            ActivityLog.aggregate([
                { $match: { createdAt: { $gte: thirtyDaysAgo }, userId: { $ne: null } } },
                { $group: { _id: '$userId', lastActivityAt: { $max: '$createdAt' } } }
            ]),
            SystemIncident.find({ status: { $in: ['Open', 'Acknowledged'] } }, 'severity status').lean(),
            CropRecommendation.countDocuments({}),
            FertilizerRecommendation.countDocuments({}),
            Detection.countDocuments({}),
            MarketPrice.countDocuments({})
        ]);

        const dateKeys = [];
        const dailyTrendMap = new Map();
        for (let i = 0; i < numDays; i++) {
            const d = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
            const isoDate = d.toISOString().slice(0, 10);
            dateKeys.push(isoDate);
            dailyTrendMap.set(isoDate, {
                date: isoDate,
                label: d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', timeZone: 'UTC' }),
                totalRequests: 0,
                successfulRequests: 0,
                failedRequests: 0
            });
        }

        const registeredKeySet = new Set(registeredModules.map(m => m.moduleKey));
        const moduleAggMap = new Map();
        for (const mod of registeredModules) {
            moduleAggMap.set(mod.moduleKey, {
                totalRequests: 0,
                successfulRequests: 0,
                errorCount: 0,
                totalDurationMs: 0,
                dailyMap: new Map()
            });
        }

        let totalRegisteredRequests = 0;
        let totalRegisteredSuccess = 0;
        let totalRegisteredDurationMs = 0;

        for (const row of currentBuckets) {
            const modKey = row._id?.moduleKey || 'unmapped';
            const dateStr = row._id?.date;
            if (!dateStr) continue;

            const reqCount = Number(row.totalRequests) || 0;
            const succCount = Number(row.successfulRequests) || 0;
            const errCount = (Number(row.clientErrors) || 0) + (Number(row.serverErrors) || 0);
            const durMs = Number(row.totalDurationMs) || 0;

            // Exclude platform-auth, platform-catalog, and unmapped from module & Farmer analytics
            if (EXCLUDED_PLATFORM_KEYS.has(modKey) || !registeredKeySet.has(modKey)) {
                continue;
            }

            totalRegisteredRequests += reqCount;
            totalRegisteredSuccess += succCount;
            totalRegisteredDurationMs += durMs;

            const modEntry = moduleAggMap.get(modKey);
            if (modEntry) {
                modEntry.totalRequests += reqCount;
                modEntry.successfulRequests += succCount;
                modEntry.errorCount += errCount;
                modEntry.totalDurationMs += durMs;
                modEntry.dailyMap.set(dateStr, (modEntry.dailyMap.get(dateStr) || 0) + reqCount);
            }

            const dayEntry = dailyTrendMap.get(dateStr);
            if (dayEntry) {
                dayEntry.totalRequests += reqCount;
                dayEntry.successfulRequests += succCount;
                dayEntry.failedRequests += errCount;
            }
        }

        const moduleAnalytics = registeredModules.map(mod => {
            const agg = moduleAggMap.get(mod.moduleKey);
            const totalRequests = agg ? agg.totalRequests : 0;
            const successfulRequests = agg ? agg.successfulRequests : 0;
            const errorCount = agg ? agg.errorCount : 0;
            const totalDurationMs = agg ? agg.totalDurationMs : 0;

            return {
                moduleKey: mod.moduleKey,
                moduleName: mod.name,
                icon: mod.icon || '📦',
                category: mod.category || 'General',
                status: mod.status,
                farmerAccess: Boolean(mod.farmerAccess),
                isCore: Boolean(mod.isCore),
                totalRequests,
                successfulRequests,
                errorCount,
                usagePercentage: totalRegisteredRequests > 0
                    ? Number(((totalRequests / totalRegisteredRequests) * 100).toFixed(1))
                    : 0,
                successRate: totalRequests > 0
                    ? Number(((successfulRequests / totalRequests) * 100).toFixed(1))
                    : null,
                averageResponseTime: totalRequests > 0
                    ? Number((totalDurationMs / totalRequests).toFixed(1))
                    : null,
                dailyUsageTrend: dateKeys.map(dk => (agg ? agg.dailyMap.get(dk) || 0 : 0))
            };
        }).sort((a, b) => b.totalRequests - a.totalRequests);

        // Usage Distribution (registered modules with usage > 0, top 5 + Others)
        const nonZeroModules = moduleAnalytics.filter(m => m.totalRequests > 0);
        const topDistribution = nonZeroModules.slice(0, 5).map(m => ({
            moduleKey: m.moduleKey,
            name: m.moduleName,
            requests: m.totalRequests,
            percentage: m.usagePercentage
        }));
        if (nonZeroModules.length > 5) {
            const othersReq = nonZeroModules.slice(5).reduce((sum, m) => sum + m.totalRequests, 0);
            topDistribution.push({
                moduleKey: 'others',
                name: 'Others',
                requests: othersReq,
                percentage: totalRegisteredRequests > 0
                    ? Number(((othersReq / totalRegisteredRequests) * 100).toFixed(1))
                    : 0
            });
        }

        // Performance Overview (do NOT classify 0-request modules as 100%)
        let above95 = 0;
        let between90And95 = 0;
        let below90 = 0;
        let noDataCount = 0;
        for (const m of moduleAnalytics) {
            if (m.totalRequests === 0 || m.successRate === null) {
                noDataCount += 1;
            } else if (m.successRate > 95) {
                above95 += 1;
            } else if (m.successRate >= 90) {
                between90And95 += 1;
            } else {
                below90 += 1;
            }
        }

        const averagePerformance = totalRegisteredRequests > 0
            ? Number(((totalRegisteredSuccess / totalRegisteredRequests) * 100).toFixed(1))
            : null;
        const averageResponseTimeMs = totalRegisteredRequests > 0
            ? Number((totalRegisteredDurationMs / totalRegisteredRequests).toFixed(1))
            : null;

        // Prior period comparison (only when genuine prior telemetry exists)
        const priorRow = priorAgg && priorAgg[0];
        const hasPriorData = Boolean(priorRow && priorRow.totalRequests > 0);
        let comparison = {
            hasPriorData: false,
            usageChangePercent: null,
            successRateDiff: null,
            responseTimeDiffMs: null
        };
        if (hasPriorData) {
            const prevReq = Number(priorRow.totalRequests) || 0;
            const prevSuccRate = prevReq > 0 ? (priorRow.successfulRequests / prevReq) * 100 : null;
            const prevAvgMs = prevReq > 0 ? (priorRow.totalDurationMs / prevReq) : null;
            comparison = {
                hasPriorData: true,
                usageChangePercent: prevReq > 0
                    ? Number((((totalRegisteredRequests - prevReq) / prevReq) * 100).toFixed(1))
                    : null,
                successRateDiff: (averagePerformance !== null && prevSuccRate !== null)
                    ? Number((averagePerformance - prevSuccRate).toFixed(1))
                    : null,
                responseTimeDiffMs: (averageResponseTimeMs !== null && prevAvgMs !== null)
                    ? Number((averageResponseTimeMs - prevAvgMs).toFixed(1))
                    : null
            };
        }

        // User Engagement (preserving 30-day Farmer activity definition)
        const farmerActivityMap = new Map();
        for (const row of recentFarmerLogs) {
            farmerActivityMap.set(String(row._id), row.lastActivityAt);
        }
        let activeFarmers30d = 0;
        let inactiveFarmers30d = 0;
        let newRegistrations30d = 0;
        for (const f of farmers) {
            if (f.createdAt && new Date(f.createdAt) >= thirtyDaysAgo) {
                newRegistrations30d += 1;
            }
            const lastSeen = farmerActivityMap.get(String(f._id)) || f.createdAt;
            if (lastSeen && new Date(lastSeen) >= thirtyDaysAgo) {
                activeFarmers30d += 1;
            } else {
                inactiveFarmers30d += 1;
            }
        }

        // Genuine System Status from DB connection, telemetry health, and open incidents
        const dbConnected = mongoose.connection.readyState === 1;
        const criticalOpenIncidents = openIncidents.filter(i => i.severity === 'Critical').length;
        const systemStatusLabel = !dbConnected
            ? 'Disconnected'
            : (!telemetryHealthStatus.active || criticalOpenIncidents > 0)
                ? 'Degraded'
                : 'Operational';

        return res.json({
            success: true,
            hasData: totalRegisteredRequests > 0,
            range,
            days: numDays,
            dateRange: {
                startDate: startDate.toISOString(),
                endDate: now.toISOString()
            },
            kpiSummary: {
                totalUsers,
                totalModules: registeredModules.length,
                activeModules: registeredModules.filter(m => m.status === 'Active').length,
                totalUsage: totalRegisteredRequests,
                averagePerformance,
                averageResponseTimeMs,
                systemStatus: {
                    status: systemStatusLabel,
                    dbConnected,
                    telemetryActive: Boolean(telemetryHealthStatus.active),
                    openIncidents: openIncidents.length,
                    criticalOpenIncidents
                },
                comparison
            },
            moduleAnalytics,
            usageTrend: Array.from(dailyTrendMap.values()),
            usageDistribution: {
                totalRegisteredRequests,
                items: topDistribution
            },
            performanceOverview: {
                overallSuccessRate: averagePerformance,
                above95,
                between90And95,
                below90,
                noDataCount
            },
            userEngagement: {
                totalFarmers: farmers.length,
                activeFarmers30d,
                inactiveFarmers30d,
                newRegistrations30d
            },
            agriculturalDomain: {
                cropRecommendations,
                fertilizerRecommendations,
                diseaseDetections,
                marketPriceRecords
            }
        });
    } catch (err) {
        console.error('Analytics Overview Error:', err);
        return res.status(500).json({ success: false, message: 'Server error computing agricultural analytics overview.' });
    }
});

/**
 * GET /api/admin/dashboard/user-management-stats
 * Returns statistics for bottom user management cards
 */
router.get('/dashboard/user-management-stats', protectAdmin, async (req, res) => {
    try {
        const farmers = await User.countDocuments({ role: 'Farmer' });
        const officers = await User.countDocuments({ role: 'Agriculture Officer' });
        const researchers = await User.countDocuments({ role: 'Researcher' });
        const total = await User.countDocuments({});
        const others = total - (farmers + officers + researchers);

        res.json({
            success: true,
            data: {
                farmers: { count: farmers, label: 'Registered Farmers' },
                officers: { count: officers, label: 'Agriculture Officers' },
                researchers: { count: researchers, label: 'Researchers' },
                others: { count: others > 0 ? others : 0, label: 'Other Users' },
                totalUsers: total
            }
        });
    } catch (err) {
        console.error('User Management Stats Error:', err);
        res.status(500).json({ success: false, message: 'Server error computing user management statistics' });
    }
});

// ==========================================
// 2. USER MANAGEMENT (CRUD & ROLES)
// ==========================================
const SAFE_USER_PROJECTION = '-password -resetPasswordToken -resetPasswordExpire -tokenVersion';

function sanitizeUser(userDoc) {
    if (!userDoc) return null;
    const obj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
    delete obj.password;
    delete obj.resetPasswordToken;
    delete obj.resetPasswordExpire;
    delete obj.tokenVersion;
    return obj;
}

router.get('/users', protectAdmin, async (req, res) => {
    try {
        const filter = {};
        if (req.query.role && req.query.role !== 'all') {
            filter.role = req.query.role;
        }
        if (req.query.district && req.query.district !== 'all') {
            const distRegex = new RegExp(`^${String(req.query.district).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
            filter.$and = filter.$and || [];
            filter.$and.push({
                $or: [{ district: distRegex }, { 'farmDetails.district': distRegex }]
            });
        }
        if (req.query.search) {
            const regex = new RegExp(String(req.query.search).trim(), 'i');
            filter.$and = filter.$and || [];
            filter.$and.push({
                $or: [
                    { name: regex },
                    { email: regex },
                    { district: regex },
                    { mobile: regex },
                    { farmerId: regex }
                ]
            });
        }

        const sortKey = req.query.sort || 'newest';
        const sortMap = {
            newest: { createdAt: -1 },
            oldest: { createdAt: 1 },
            name_asc: { name: 1 },
            name_desc: { name: -1 }
        };
        const sortSpec = sortMap[sortKey] || { createdAt: -1 };

        let users = await User.find(filter).select(SAFE_USER_PROJECTION).sort(sortSpec).lean();

        if (req.query.status && (req.query.status === 'Active' || req.query.status === 'Inactive')) {
            const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            const recentUserIds = await ActivityLog.distinct('userId', {
                userId: { $ne: null },
                createdAt: { $gte: thirtyDaysAgo }
            });
            const activeSet = new Set(recentUserIds.map(id => String(id)));
            users = users.filter(u => {
                const isAct = activeSet.has(String(u._id)) || (u.createdAt && new Date(u.createdAt) >= thirtyDaysAgo);
                return req.query.status === 'Active' ? isAct : !isAct;
            });
        }

        const total = users.length;
        const hasPaging = req.query.page !== undefined || req.query.limit !== undefined;
        const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limitNum = hasPaging ? Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20)) : total || 1;
        const pagedUsers = hasPaging ? users.slice((pageNum - 1) * limitNum, pageNum * limitNum) : users;

        res.json({
            success: true,
            data: pagedUsers.map(sanitizeUser),
            pagination: {
                total,
                page: pageNum,
                limit: limitNum,
                totalPages: Math.max(1, Math.ceil(total / limitNum))
            }
        });
    } catch (error) { 
        res.status(500).json({ success: false, message: 'Server error fetching users.' }); 
    }
});

router.post('/users', protectAdmin, async (req, res) => {
    try {
        const { name, email, password, role, district, mobile } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
        }
        const existing = await User.findOne({ email: email.trim().toLowerCase() });
        if (existing) {
            return res.status(400).json({ success: false, message: 'A user with this email already exists.' });
        }

        const newUser = new User({
            name: String(name).trim(),
            email: email.trim().toLowerCase(),
            password,
            role: role || 'Farmer',
            district: district || 'Coimbatore',
            mobile: mobile || ''
        });
        await newUser.save();

        await AdminAuditLog.create({
            actorId: req.user?._id || null,
            actorName: req.user?.name || 'System Administrator',
            actorRole: req.user?.role || 'Admin',
            action: 'USER_CREATED',
            targetType: 'User',
            targetId: String(newUser._id),
            targetName: newUser.name,
            previousValues: null,
            newValues: { role: newUser.role, email: newUser.email, district: newUser.district },
            ipAddress: req.ip || '127.0.0.1',
            createdAt: new Date()
        });

        await logActivity(req, {
            module: 'User Management',
            action: `Admin created new ${newUser.role} user: ${newUser.name}`,
            status: 'Success'
        });

        res.status(201).json({ success: true, data: sanitizeUser(newUser), message: 'User created successfully.' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message || 'Server error creating user.' });
    }
});

router.put('/users/:id', protectAdmin, async (req, res) => {
    try {
        const { name, role, district, mobile, village } = req.body;
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

        // Mass Assignment Protection & Unified Role Governance:
        // If a role change is attempted via general update, it MUST pass through role governance!
        if (role && role !== user.role) {
            const roleGov = await changeUserRole({
                actor: req.user,
                req,
                targetUserId: user._id,
                newRole: role
            });

            if (!roleGov.success) {
                return res.status(roleGov.status || 400).json({
                    success: false,
                    message: roleGov.message
                });
            }
        }

        const prevProfile = {
            name: user.name,
            district: user.district,
            mobile: user.mobile,
            village: user.village
        };

        // Whitelisted profile fields only (prevents overwriting password, tokenVersion, farmerId, etc.)
        if (name) user.name = String(name).trim();
        if (district) user.district = String(district).trim();
        if (mobile !== undefined) user.mobile = String(mobile).trim();
        if (village !== undefined) user.village = String(village).trim();

        await user.save();

        await AdminAuditLog.create({
            actorId: req.user?._id || null,
            actorName: req.user?.name || 'System Administrator',
            actorRole: req.user?.role || 'Admin',
            action: 'USER_PROFILE_UPDATED',
            targetType: 'User',
            targetId: String(user._id),
            targetName: user.name,
            previousValues: prevProfile,
            newValues: {
                name: user.name,
                district: user.district,
                mobile: user.mobile,
                village: user.village
            },
            ipAddress: req.ip || '127.0.0.1',
            createdAt: new Date()
        });

        await logActivity(req, {
            module: 'User Management',
            action: `Admin updated user details: ${user.name}`,
            status: 'Success'
        });

        res.json({ success: true, data: sanitizeUser(user), message: 'User updated successfully.' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message || 'Server error updating user.' });
    }
});

router.put('/users/:id/role', protectAdmin, async (req, res) => {
    try {
        const result = await changeUserRole({
            actor: req.user,
            req,
            targetUserId: req.params.id,
            newRole: req.body.role
        });

        if (!result.success) {
            return res.status(result.status || 400).json({
                success: false,
                message: result.message
            });
        }

        res.json({ success: true, message: result.message });
    } catch (error) { 
        res.status(500).json({ success: false, message: 'Server error updating role.' }); 
    }
});

router.delete('/users/:id', protectAdmin, async (req, res) => {
    try {
        const result = await deleteUser({
            actor: req.user,
            req,
            targetUserId: req.params.id
        });

        if (!result.success) {
            return res.status(result.status || 400).json({
                success: false,
                message: result.message
            });
        }

        res.json({ success: true, message: result.message });
    } catch (error) { 
        res.status(500).json({ success: false, message: 'Server error deleting user.' }); 
    }
});

// ==========================================
// 3. NOTIFICATIONS SYSTEM (PHASE 4.2 UPDATED)
// ==========================================

/**
 * GET /api/admin/notifications
 * Returns paginated notifications targeting administrators or all users.
 * Calculates unread counts specific to the currently authenticated administrator.
 */
router.get('/notifications', protectAdmin, async (req, res) => {
    try {
        const adminId = req.user._id || req.user.id;
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
        const skip = (page - 1) * limit;

        const baseFilter = { target: { $in: ['admins', 'all'] } };

        const [totalCount, unreadCount, rawNotifications] = await Promise.all([
            Notification.countDocuments(baseFilter),
            Notification.countDocuments({
                ...baseFilter,
                readBy: { $ne: adminId }
            }),
            Notification.find(baseFilter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean()
        ]);

        const formattedNotifications = rawNotifications.map(n => ({
            ...n,
            isRead: Array.isArray(n.readBy) && n.readBy.some(id => id.toString() === adminId.toString())
        }));

        res.json({
            success: true,
            unreadCount,
            totalCount,
            page,
            limit,
            totalPages: Math.ceil(totalCount / limit) || 1,
            data: formattedNotifications
        });
    } catch (error) {
        console.error('Fetch Admin Notifications Error:', error);
        res.status(500).json({ success: false, message: 'Server error fetching notifications.' });
    }
});

/**
 * PATCH /api/admin/notifications/:id/read
 * Marks a single notification as read specifically for the authenticated administrator.
 */
router.patch('/notifications/:id/read', protectAdmin, async (req, res) => {
    try {
        const adminId = req.user._id || req.user.id;
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid notification ID format.' });
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                target: { $in: ['admins', 'all'] }
            },
            {
                $addToSet: { readBy: adminId }
            },
            { new: true }
        ).lean();

        if (!notification) {
            return res.status(404).json({ success: false, message: 'Notification not found or access denied.' });
        }

        const unreadCount = await Notification.countDocuments({
            target: { $in: ['admins', 'all'] },
            readBy: { $ne: adminId }
        });

        res.json({
            success: true,
            message: 'Notification marked as read.',
            data: {
                ...notification,
                isRead: true
            },
            unreadCount
        });
    } catch (error) {
        console.error('Mark Notification Read Error:', error);
        res.status(500).json({ success: false, message: 'Server error updating notification read state.' });
    }
});

/**
 * PATCH /api/admin/notifications/mark-all-read
 * Marks all eligible admin notifications as read for the authenticated administrator.
 */
router.patch('/notifications/mark-all-read', protectAdmin, async (req, res) => {
    try {
        const adminId = req.user._id || req.user.id;
        const baseFilter = {
            target: { $in: ['admins', 'all'] },
            readBy: { $ne: adminId }
        };

        const updateResult = await Notification.updateMany(
            baseFilter,
            {
                $addToSet: { readBy: adminId }
            }
        );

        res.json({
            success: true,
            message: 'All notifications marked as read.',
            modifiedCount: updateResult.modifiedCount,
            unreadCount: 0
        });
    } catch (error) {
        console.error('Mark All Notifications Read Error:', error);
        res.status(500).json({ success: false, message: 'Server error marking all notifications as read.' });
    }
});

router.post('/notifications', protectAdmin, async (req, res) => {
    try {
        const { title, message, type, target } = req.body;
        if (!title || !message) {
            return res.status(400).json({ success: false, message: 'Title and message are required.' });
        }

        const newNotification = new Notification({
            title,
            message,
            type: type || 'system',
            target: target || 'all',
            senderName: req.user?.name || 'System Administrator'
        });
        await newNotification.save();

        await logActivity(req, {
            module: 'Settings',
            action: `Broadcasted Notification: "${title}" to target "${target || 'all'}"`,
            status: 'Success'
        });

        res.status(201).json({ success: true, data: newNotification, message: 'Notification sent successfully.' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message || 'Server error sending notification.' });
    }
});

// ==========================================
// 4. SYSTEM SETTINGS
// ==========================================
router.get('/system-settings', protectAdmin, async (req, res) => {
    try {
        const [settingsDoc, latestSync] = await Promise.all([
            getOrSeedSystemSettings(),
            MarketSyncLog.findOne({}, 'syncedAt createdAt status recordsSynced').sort({ createdAt: -1 }).lean()
        ]);

        const lastSyncTime = latestSync ? (latestSync.syncedAt || latestSync.createdAt) : null;

        res.json({
            success: true,
            data: {
                ...formatSettingsPayload(settingsDoc),
                lastMarketSyncTime: lastSyncTime,
                lastBackupDate: null,
                backupSchedulerConfigured: false,
                dbStatus: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
                activeNodeVersion: process.version,
                uptimeSeconds: Math.round(process.uptime())
            }
        });
    } catch (error) {
        console.error('GET /system-settings error:', error);
        res.status(500).json({ success: false, message: 'Server error fetching settings.' });
    }
});

router.put('/system-settings', protectAdmin, async (req, res) => {
    try {
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).json({ success: false, message: 'Request body must be a JSON object.' });
        }

        const incomingKeys = Object.keys(req.body);
        if (incomingKeys.length === 0) {
            return res.status(400).json({ success: false, message: 'At least one setting field must be provided.' });
        }

        const unknownKeys = incomingKeys.filter(k => !ALLOWED_SETTING_FIELDS.has(k));
        if (unknownKeys.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Unknown or unsupported setting field(s): ${unknownKeys.join(', ')}`
            });
        }

        const validatedUpdates = {};

        if (Object.prototype.hasOwnProperty.call(req.body, 'platformName')) {
            if (typeof req.body.platformName !== 'string') {
                return res.status(400).json({ success: false, message: 'platformName must be a string.' });
            }
            const trimmed = req.body.platformName.trim();
            if (trimmed.length < 1 || trimmed.length > 120) {
                return res.status(400).json({ success: false, message: 'platformName must be between 1 and 120 characters.' });
            }
            validatedUpdates.platformName = trimmed;
        }

        if (Object.prototype.hasOwnProperty.call(req.body, 'dataRetentionDays')) {
            const num = req.body.dataRetentionDays;
            if (typeof num !== 'number' || !Number.isInteger(num) || num < 30 || num > 3650) {
                return res.status(400).json({ success: false, message: 'dataRetentionDays must be an integer between 30 and 3650.' });
            }
            validatedUpdates.dataRetentionDays = num;
        }

        for (const field of BOOLEAN_SETTING_FIELDS) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                if (typeof req.body[field] !== 'boolean') {
                    return res.status(400).json({ success: false, message: `${field} must be a boolean.` });
                }
                validatedUpdates[field] = req.body[field];
            }
        }

        for (const [field, allowed] of Object.entries(ENUM_SETTING_VALUES)) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                if (typeof req.body[field] !== 'string' || !allowed.includes(req.body[field])) {
                    return res.status(400).json({
                        success: false,
                        message: `${field} must be one of: ${allowed.join(', ')}`
                    });
                }
                validatedUpdates[field] = req.body[field];
            }
        }

        const existingDoc = await getOrSeedSystemSettings();
        const previousValues = {};
        const newValues = {};
        for (const [k, v] of Object.entries(validatedUpdates)) {
            if (existingDoc[k] !== v) {
                previousValues[k] = existingDoc[k];
                newValues[k] = v;
            }
        }

        const updatedDoc = await SystemSetting.findOneAndUpdate(
            { settingsKey: 'platform_default' },
            {
                $set: {
                    ...validatedUpdates,
                    updatedBy: req.user._id,
                    updatedByName: req.user.name || 'System Administrator'
                }
            },
            { new: true, lean: true }
        );

        if (Object.keys(newValues).length > 0) {
            await logAdminAudit(req, {
                action: 'Updated System Settings',
                targetType: 'SystemSetting',
                targetId: String(updatedDoc._id),
                targetName: 'Platform Settings',
                previousValues,
                newValues
            });
        }

        return res.json({
            success: true,
            data: formatSettingsPayload(updatedDoc),
            changedFields: Object.keys(newValues),
            message: 'System settings updated successfully.'
        });
    } catch (error) {
        console.error('PUT /system-settings error:', error);
        return res.status(500).json({ success: false, message: 'Server error updating settings.' });
    }
});

/**
 * GET /api/admin/system-settings/overview?range=7d|30d|90d
 * Unified overview for the System Settings Dashboard using persisted settings and real MongoDB data.
 */
router.get('/system-settings/overview', protectAdmin, async (req, res) => {
    try {
        const ApiMetricBucket = require('../models/ApiMetricBucket');
        const UserSession = require('../models/UserSession');

        const allowedRanges = { '7d': 7, '30d': 30, '90d': 90 };
        const range = req.query.range ? String(req.query.range).trim() : '30d';
        if (!Object.prototype.hasOwnProperty.call(allowedRanges, range)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid range parameter. Supported values: 7d, 30d, 90d.'
            });
        }

        const numDays = allowedRanges[range];
        const now = new Date();
        const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (numDays - 1)));

        const TEST_AUDIT_OBJECT_IDS = [
            '6ae62772377a6fc97c865a29', '6ae62772377a6fc97c865a2a', '6ae62772377a6fc97c865a2b',
            '6ae62772377a6fc97c865a2c', '6ae62772377a6fc97c865a2d', '6ae62772377a6fc97c865a2e',
            '6ae627c1377a6fc97c865a30', '6ae627c1377a6fc97c865a31', '6ae627c1377a6fc97c865a32',
            '6ae627c1377a6fc97c865a33', '6ae627c1377a6fc97c865a34', '6ae627c1377a6fc97c865a35'
        ].map(id => new mongoose.Types.ObjectId(id));

        const [
            settingsDoc,
            userRolesAgg,
            modulesList,
            telemetryAgg,
            securitySeverityAgg,
            incidentsAgg,
            totalNotifications,
            notificationsInRange,
            totalSessionsCount,
            activeSessionsCount,
            settingsAudits,
            recentAdminAudits,
            latestSync
        ] = await Promise.all([
            getOrSeedSystemSettings(),
            User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
            SystemModule.find({}, 'status').lean(),
            ApiMetricBucket.aggregate([
                { $match: { timeBucket: { $gte: startDate } } },
                {
                    $group: {
                        _id: null,
                        totalRequests: { $sum: '$totalRequests' },
                        successfulRequests: { $sum: '$successfulRequests' },
                        totalDurationMs: { $sum: '$totalDurationMs' }
                    }
                }
            ]),
            SecurityEvent.aggregate([
                { $match: { createdAt: { $gte: startDate } } },
                { $group: { _id: '$severity', count: { $sum: 1 } } }
            ]),
            SystemIncident.aggregate([
                { $group: { _id: { status: '$status', severity: '$severity' }, count: { $sum: 1 } } }
            ]),
            Notification.countDocuments({}),
            Notification.countDocuments({ createdAt: { $gte: startDate } }),
            UserSession.countDocuments({}),
            UserSession.countDocuments({ revokedAt: null, expiresAt: { $gt: now } }),
            AdminAuditLog.find(
                { targetType: 'SystemSetting', createdAt: { $gte: startDate } },
                '_id actorName actorRole action targetType targetName previousValues newValues createdAt'
            )
                .sort({ createdAt: -1 })
                .limit(10)
                .lean(),
            AdminAuditLog.find(
                { _id: { $nin: TEST_AUDIT_OBJECT_IDS }, createdAt: { $gte: startDate } },
                '_id actorName actorRole action targetType targetName createdAt'
            )
                .sort({ createdAt: -1 })
                .limit(8)
                .lean(),
            MarketSyncLog.findOne({}, 'syncType status recordsSynced source syncedAt createdAt syncDurationMs')
                .sort({ createdAt: -1 })
                .lean()
        ]);

        let farmers = 0;
        let admins = 0;
        let otherRoles = 0;
        const roleBreakdown = [];
        for (const r of userRolesAgg) {
            const roleName = r._id || 'Unknown';
            const count = Number(r.count) || 0;
            roleBreakdown.push({ role: roleName, count });
            if (roleName === 'Farmer') farmers += count;
            else if (roleName === 'Admin') admins += count;
            else otherRoles += count;
        }
        const totalUsers = farmers + admins + otherRoles;

        const moduleStatusDistribution = { Active: 0, Disabled: 0, Maintenance: 0, Draft: 0, Archived: 0 };
        for (const m of modulesList) {
            if (Object.prototype.hasOwnProperty.call(moduleStatusDistribution, m.status)) {
                moduleStatusDistribution[m.status] += 1;
            }
        }
        const totalModules = modulesList.length;
        const activeModules = moduleStatusDistribution.Active;

        const telRow = telemetryAgg && telemetryAgg[0];
        const telTotal = telRow ? Number(telRow.totalRequests) || 0 : 0;
        const apiSuccessRate = telTotal > 0 ? Number(((telRow.successfulRequests / telTotal) * 100).toFixed(1)) : null;
        const avgLatencyMs = telTotal > 0 ? Number((telRow.totalDurationMs / telTotal).toFixed(1)) : null;

        const uptimeSeconds = Math.floor(process.uptime());
        const d = Math.floor(uptimeSeconds / 86400);
        const h = Math.floor((uptimeSeconds % 86400) / 3600);
        const m = Math.floor((uptimeSeconds % 3600) / 60);
        const s = uptimeSeconds % 60;
        const uptimeFormatted = `${d > 0 ? `${d}d ` : ''}${h}h ${m}m ${s}s`;

        const mem = process.memoryUsage();
        const dbConnected = mongoose.connection.readyState === 1;
        const dbStateMap = { 0: 'Disconnected', 1: 'Connected', 2: 'Connecting', 3: 'Disconnecting' };

        const securitySeverityDistribution = {};
        let securityEventsInRange = 0;
        for (const row of securitySeverityAgg) {
            const key = row._id || 'Unknown';
            const c = Number(row.count) || 0;
            securitySeverityDistribution[key] = c;
            securityEventsInRange += c;
        }

        let openIncidents = 0;
        let acknowledgedIncidents = 0;
        let resolvedIncidents = 0;
        let criticalOpenIncidents = 0;
        for (const row of incidentsAgg) {
            const st = row._id?.status;
            const sev = row._id?.severity;
            const c = Number(row.count) || 0;
            if (st === 'Open') openIncidents += c;
            else if (st === 'Acknowledged') acknowledgedIncidents += c;
            else if (st === 'Resolved') resolvedIncidents += c;
            if ((st === 'Open' || st === 'Acknowledged') && sev === 'Critical') {
                criticalOpenIncidents += c;
            }
        }

        return res.json({
            success: true,
            range,
            days: numDays,
            dateRange: {
                startDate: startDate.toISOString(),
                endDate: now.toISOString()
            },
            generatedAt: now.toISOString(),
            settings: formatSettingsPayload(settingsDoc),
            platformOverview: {
                activeModules,
                totalModules,
                inactiveModules: totalModules - activeModules,
                moduleStatusDistribution,
                totalUsers,
                apiSuccessRate,
                avgLatencyMs,
                telemetryRequestsInRange: telTotal,
                processUptimeSeconds: uptimeSeconds,
                processUptimeFormatted: uptimeFormatted,
                systemStatus: !dbConnected ? 'Degraded' : criticalOpenIncidents > 0 ? 'Attention' : 'Healthy'
            },
            adminAccess: {
                totalUsers,
                farmers,
                admins,
                otherRoles,
                roleBreakdown,
                distinctDbRoles: roleBreakdown.map(r => r.role),
                capabilityMatrix: [
                    {
                        role: 'Admin',
                        configuredInDb: true,
                        userCount: admins,
                        capabilities: {
                            dashboard: true,
                            modules: true,
                            control: true,
                            users: true,
                            analytics: true,
                            issues: true,
                            reports: true,
                            system: true
                        }
                    },
                    {
                        role: 'Farmer',
                        configuredInDb: true,
                        userCount: farmers,
                        capabilities: {
                            dashboard: false,
                            modules: false,
                            control: false,
                            users: false,
                            analytics: false,
                            issues: false,
                            reports: false,
                            system: false
                        }
                    }
                ]
            },
            securityAndIncidents: {
                securityEventsInRange,
                severityDistribution: securitySeverityDistribution,
                openIncidents,
                acknowledgedIncidents,
                criticalOpenIncidents,
                resolvedIncidents
            },
            notificationsSummary: {
                totalNotifications,
                notificationsInRange
            },
            sessionsSummary: {
                total: totalSessionsCount,
                active: activeSessionsCount,
                inactiveOrExpired: Math.max(0, totalSessionsCount - activeSessionsCount)
            },
            recentSettingsActivities: settingsAudits,
            recentAdminActivities: recentAdminAudits,
            maintenanceStatus: {
                dbConnected,
                mongoStatus: dbStateMap[mongoose.connection.readyState] || 'Unknown',
                heapUsedMb: Math.round((mem.heapUsed / 1024 / 1024) * 10) / 10,
                heapTotalMb: Math.round((mem.heapTotal / 1024 / 1024) * 10) / 10,
                rssMb: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
                backupSchedulerConfigured: false,
                cacheClearSupported: false,
                serviceRestartSupported: false,
                systemUpdateSupported: false,
                marketSync: latestSync
                    ? {
                        available: true,
                        syncType: latestSync.syncType,
                        status: latestSync.status,
                        recordsSynced: latestSync.recordsSynced,
                        source: latestSync.source,
                        syncedAt: latestSync.syncedAt || latestSync.createdAt,
                        syncDurationMs: latestSync.syncDurationMs ?? null
                    }
                    : { available: false, status: null, syncedAt: null }
            },
            metricScopes: {
                configurationSnapshot: ['settings', 'adminAccess', 'platformOverview.activeModules', 'platformOverview.totalUsers'],
                rangeFiltered: ['apiSuccessRate', 'avgLatencyMs', 'telemetryRequestsInRange', 'securityEventsInRange', 'notificationsInRange', 'recentSettingsActivities', 'recentAdminActivities'],
                currentSnapshot: ['openIncidents', 'acknowledgedIncidents', 'sessionsSummary', 'maintenanceStatus.marketSync'],
                runtimeMetrics: ['processUptimeSeconds', 'dbConnected', 'heapUsedMb', 'rssMb'],
                unsupportedOperations: ['automatedBackup', 'cacheClear', 'serviceRestart', 'systemUpdate', 'historicalSlaUptimePercent']
            }
        });
    } catch (error) {
        console.error('GET /system-settings/overview error:', error);
        return res.status(500).json({ success: false, message: 'Server error computing system settings overview.' });
    }
});

// ==========================================
// 5. AGRICULTURAL DATA CRUD API FACTORY (Phase 18 Preserved)
// ==========================================
const createCrudApi = (route, Model) => {
    router.get(`/${route}`, protectAdmin, async (req, res) => {
        try { 
            const query = route === 'products' ? { isFarmerOnly: { $ne: true } } : {};
            res.json({ success: true, data: await Model.find(query).sort({_id: -1}) }); 
        } 
        catch (err) { res.status(500).json({ success: false }); }
    });
    router.post(`/${route}`, protectAdmin, async (req, res) => {
        try { 
            const doc = new Model(req.body);
            await doc.save();
            res.json({ success: true, data: doc }); 
        } catch (err) { res.status(400).json({ success: false, message: err.message }); }
    });
    router.put(`/${route}/:id`, protectAdmin, async (req, res) => {
        try { res.json({ success: true, data: await Model.findByIdAndUpdate(req.params.id, req.body, {new: true, runValidators: true}) }); } 
        catch (err) { res.status(400).json({ success: false, message: err.message }); }
    });
    router.delete(`/${route}/:id`, protectAdmin, async (req, res) => {
        try { await Model.findByIdAndDelete(req.params.id); res.json({ success: true }); } 
        catch (err) { res.status(500).json({ success: false }); }
    });
};

createCrudApi('crops', Crop);
createCrudApi('diseases', Disease);
createCrudApi('fertilizers', Fertilizer);
createCrudApi('schemes', Scheme);
createCrudApi('products', Product);
createCrudApi('buylinks', BuyLink);
createCrudApi('reports', Report); // Admin Report Viewer

/**
 * GET /api/admin/products-analytics
 * Real-time analytics aggregation for Product Recommendation Management
 */
router.get('/products-analytics', protectAdmin, async (req, res) => {
    try {
        const adminFilter = { isFarmerOnly: { $ne: true } };
        const totalProducts = await Product.countDocuments(adminFilter);
        const activeProducts = await Product.countDocuments({ ...adminFilter, status: { $ne: 'Inactive' } });
        const inactiveProducts = await Product.countDocuments({ ...adminFilter, status: 'Inactive' });

        const totalFertRecs = await FertilizerRecommendation.countDocuments();
        const totalCropRecs = await CropRecommendation.countDocuments();
        const totalRecommendations = totalFertRecs + totalCropRecs;

        // Categories
        const categories = await Product.distinct('category', adminFilter);
        const productCategories = await Product.aggregate([
            { $match: adminFilter },
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);

        // Most recommended fertilizers from real DB
        const mostRecommended = await FertilizerRecommendation.aggregate([
            { $group: { _id: '$recommendedFertilizer', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 6 }
        ]);

        // Popular recommendations grouped by crop
        const popularByCrop = await FertilizerRecommendation.aggregate([
            { $group: { _id: '$cropName', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 6 }
        ]);

        // Recent recommendation audit trail (last 10)
        const recentRecommendations = await FertilizerRecommendation.find()
            .sort({ _id: -1 })
            .limit(10)
            .lean();

        res.json({
            success: true,
            analytics: {
                totalProducts,
                activeProducts,
                inactiveProducts,
                totalRecommendations,
                categoriesCount: categories.length,
                categories,
                productCategories,
                mostRecommended,
                popularByCrop,
                recentRecommendations
            }
        });
    } catch (err) {
        console.error('Error in /api/admin/products-analytics:', err);
        res.status(500).json({ success: false, message: 'Failed to compute product recommendation analytics' });
    }
});

// ==========================================
// 6. SYSTEM MODULE REGISTRY & AUDIT LOG APIs
// ==========================================

/**
 * GET /api/admin/modules
 * Lists all registered application modules with filtering, search, and status counts.
 */
router.get('/modules', protectAdmin, async (req, res) => {
    try {
        // Ensure initial core modules are seeded idempotently if collection is empty
        const count = await SystemModule.countDocuments({});
        if (count === 0) {
            await initSystemModules();
        }

        const filter = {};
        if (req.query.status && req.query.status !== 'all') {
            filter.status = req.query.status;
        }
        if (req.query.category && req.query.category !== 'all') {
            filter.category = req.query.category;
        }
        if (req.query.search) {
            const regex = new RegExp(req.query.search, 'i');
            filter.$or = [
                { name: regex },
                { moduleKey: regex },
                { description: regex },
                { route: regex },
                { category: regex }
            ];
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const skip = (page - 1) * limit;

        const total = await SystemModule.countDocuments(filter);
        const modules = await SystemModule.find(filter)
            .sort({ sortOrder: 1, createdAt: 1 })
            .skip(skip)
            .limit(limit);

        // Overall module status summary
        const allModules = await SystemModule.find({}, { status: 1 });
        const summary = {
            total: allModules.length,
            active: allModules.filter(m => m.status === 'Active').length,
            disabled: allModules.filter(m => m.status === 'Disabled').length,
            maintenance: allModules.filter(m => m.status === 'Maintenance').length,
            draft: allModules.filter(m => m.status === 'Draft').length,
            archived: allModules.filter(m => m.status === 'Archived').length
        };

        res.json({
            success: true,
            total,
            page,
            totalPages: Math.ceil(total / limit) || 1,
            summary,
            data: modules
        });
    } catch (err) {
        console.error('Fetch Modules Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving system modules.' });
    }
});

/**
 * POST /api/admin/modules
 * Registers new module metadata. Newly registered modules default to 'Draft'.
 */
router.post('/modules', protectAdmin, async (req, res) => {
    try {
        const { name, moduleKey, description, route, icon, category, farmerAccess, adminAccess, sortOrder } = req.body;

        if (!name || !moduleKey || !route) {
            return res.status(400).json({ success: false, message: 'Name, moduleKey, and route are required.' });
        }

        const normalizedKey = moduleKey.trim().toLowerCase();
        if (!/^[a-z0-9_-]+$/.test(normalizedKey)) {
            return res.status(400).json({ success: false, message: 'moduleKey must contain only lowercase letters, numbers, dashes, or underscores.' });
        }

        const existing = await SystemModule.findOne({ moduleKey: normalizedKey });
        if (existing) {
            return res.status(400).json({ success: false, message: `Module with key "${normalizedKey}" already exists.` });
        }

        const newModule = new SystemModule({
            name: name.trim(),
            moduleKey: normalizedKey,
            description: description ? description.trim() : '',
            route: route.trim(),
            icon: icon ? icon.trim() : '📦',
            category: category ? category.trim() : 'General',
            farmerAccess: typeof farmerAccess === 'boolean' ? farmerAccess : false,
            adminAccess: typeof adminAccess === 'boolean' ? adminAccess : true,
            status: 'Draft', // Strict mandate: New modules start as Draft until verified
            isCore: false,
            isBuiltIn: false,
            sortOrder: typeof sortOrder === 'number' ? sortOrder : 99,
            createdBy: req.user?._id || null,
            updatedBy: req.user?._id || null
        });

        await newModule.save();

        await logAdminAudit(req, {
            action: 'MODULE_REGISTERED',
            targetType: 'SystemModule',
            targetId: newModule._id,
            targetName: newModule.name,
            newValues: newModule.toObject()
        });

        res.status(201).json({
            success: true,
            data: newModule,
            message: 'Module registered successfully as Draft.'
        });
    } catch (err) {
        console.error('Register Module Error:', err);
        res.status(500).json({ success: false, message: err.message || 'Server error registering module.' });
    }
});

/**
 * PATCH /api/admin/modules/bulk-status
 * Bulk-updates operational status for selected modules (activate, freeze, archive, restore).
 * Enforces ObjectId validation, action validation, and isCore self-lockout protection per module.
 */
router.patch('/modules/bulk-status', protectAdmin, async (req, res) => {
    try {
        const { moduleIds, action } = req.body || {};
        const ACTION_MAP = {
            activate: { status: 'Active', auditAction: 'MODULE_STATUS_CHANGED' },
            freeze: { status: 'Disabled', auditAction: 'MODULE_STATUS_CHANGED' },
            archive: { status: 'Archived', auditAction: 'MODULE_ARCHIVED' },
            restore: { status: 'Active', auditAction: 'MODULE_RESTORED' }
        };

        const normalizedAction = typeof action === 'string' ? action.trim().toLowerCase() : '';
        if (!Object.prototype.hasOwnProperty.call(ACTION_MAP, normalizedAction)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid bulk action. Supported actions: activate, freeze, archive, restore.'
            });
        }

        if (!Array.isArray(moduleIds) || moduleIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'moduleIds must be a non-empty array of module IDs.'
            });
        }

        if (moduleIds.length > 50) {
            return res.status(400).json({
                success: false,
                message: 'Bulk action limit exceeded. Maximum 50 modules per request.'
            });
        }

        const uniqueIds = Array.from(new Set(moduleIds.map(id => String(id || '').trim()).filter(Boolean)));
        if (uniqueIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'moduleIds must contain at least one valid module ID.'
            });
        }

        const { status: targetStatus, auditAction } = ACTION_MAP[normalizedAction];
        const results = [];
        let succeeded = 0;
        let failed = 0;
        let hasSecurityBlock = false;

        for (const id of uniqueIds) {
            if (!mongoose.Types.ObjectId.isValid(id)) {
                failed += 1;
                results.push({
                    moduleId: id,
                    success: false,
                    message: 'Invalid module ID format.'
                });
                continue;
            }

            const mod = await SystemModule.findById(id);
            if (!mod) {
                failed += 1;
                results.push({
                    moduleId: id,
                    success: false,
                    message: 'System module not found.'
                });
                continue;
            }

            if (mod.isCore && (targetStatus === 'Disabled' || targetStatus === 'Archived')) {
                failed += 1;
                hasSecurityBlock = true;
                results.push({
                    moduleId: id,
                    moduleKey: mod.moduleKey,
                    name: mod.name,
                    success: false,
                    status: mod.status,
                    message: 'CRITICAL SECURITY: Protected core administrative modules cannot be frozen or archived.'
                });
                continue;
            }

            if (normalizedAction === 'restore' && mod.status !== 'Archived') {
                failed += 1;
                results.push({
                    moduleId: id,
                    moduleKey: mod.moduleKey,
                    name: mod.name,
                    success: false,
                    status: mod.status,
                    message: `Module "${mod.name}" is not archived (current status: ${mod.status}).`
                });
                continue;
            }

            const previousStatus = mod.status;
            if (previousStatus === targetStatus) {
                succeeded += 1;
                results.push({
                    moduleId: id,
                    moduleKey: mod.moduleKey,
                    name: mod.name,
                    success: true,
                    previousStatus,
                    status: mod.status,
                    message: `Module "${mod.name}" is already ${targetStatus}.`
                });
                continue;
            }

            mod.status = targetStatus;
            mod.updatedBy = req.user?._id || null;
            await mod.save();

            await logAdminAudit(req, {
                action: auditAction,
                targetType: 'SystemModule',
                targetId: mod._id,
                targetName: mod.name,
                previousValues: { status: previousStatus },
                newValues: { status: targetStatus, bulkAction: normalizedAction }
            });

            recordModuleStatusEvent(req, mod, previousStatus, targetStatus).catch(() => {});

            succeeded += 1;
            results.push({
                moduleId: id,
                moduleKey: mod.moduleKey,
                name: mod.name,
                success: true,
                previousStatus,
                status: targetStatus,
                message: `Module "${mod.name}" updated to ${targetStatus}.`
            });
        }

        const allSucceeded = failed === 0;
        const partialSuccess = succeeded > 0 && failed > 0;
        const statusCode = allSucceeded ? 200 : (partialSuccess ? 207 : (hasSecurityBlock ? 403 : 400));

        return res.status(statusCode).json({
            success: allSucceeded,
            partialSuccess,
            action: normalizedAction,
            targetStatus,
            summary: {
                requested: uniqueIds.length,
                succeeded,
                failed
            },
            results,
            message: allSucceeded
                ? `Successfully applied "${normalizedAction}" to ${succeeded} module(s).`
                : `Bulk "${normalizedAction}" completed with ${succeeded} succeeded and ${failed} failed.`
        });
    } catch (err) {
        console.error('Bulk Module Status Error:', err);
        return res.status(500).json({ success: false, message: err.message || 'Server error executing bulk module status update.' });
    }
});

/**
 * PUT /api/admin/modules/:id
 * Updates approved metadata fields (name, description, icon, category, sortOrder, route).
 * Prevents modifying moduleKey, isCore, and isBuiltIn.
 */
router.put('/modules/:id', protectAdmin, async (req, res) => {
    try {
        const module = await SystemModule.findById(req.params.id);
        if (!module) {
            return res.status(404).json({ success: false, message: 'System module not found.' });
        }

        const previousValues = {
            name: module.name,
            description: module.description,
            icon: module.icon,
            category: module.category,
            route: module.route,
            sortOrder: module.sortOrder
        };

        const { name, description, icon, category, route, sortOrder } = req.body;

        if (name) module.name = name.trim();
        if (description !== undefined) module.description = description.trim();
        if (icon) module.icon = icon.trim();
        if (category) module.category = category.trim();
        if (sortOrder !== undefined && typeof sortOrder === 'number') module.sortOrder = sortOrder;
        
        // Only allow route change for non-core modules
        if (route && !module.isCore) {
            module.route = route.trim();
        }

        module.updatedBy = req.user?._id || null;
        await module.save();

        await logAdminAudit(req, {
            action: 'MODULE_METADATA_UPDATED',
            targetType: 'SystemModule',
            targetId: module._id,
            targetName: module.name,
            previousValues,
            newValues: {
                name: module.name,
                description: module.description,
                icon: module.icon,
                category: module.category,
                route: module.route,
                sortOrder: module.sortOrder
            }
        });

        res.json({
            success: true,
            data: module,
            message: 'Module configuration updated successfully.'
        });
    } catch (err) {
        console.error('Update Module Error:', err);
        res.status(500).json({ success: false, message: err.message || 'Server error updating module.' });
    }
});

/**
 * PATCH /api/admin/modules/:id/status
 * Updates module operational status (Active, Disabled, Maintenance, Archived, Draft).
 * Enforces self-lockout prevention on core administrative modules.
 */
router.patch('/modules/:id/status', protectAdmin, async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ['Active', 'Disabled', 'Maintenance', 'Archived', 'Draft'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
        }

        const module = await SystemModule.findById(req.params.id);
        if (!module) {
            return res.status(404).json({ success: false, message: 'System module not found.' });
        }

        // Self-Lockout Prevention: Protected core modules cannot be disabled or archived
        if (module.isCore && (status === 'Disabled' || status === 'Archived')) {
            return res.status(403).json({
                success: false,
                message: 'CRITICAL SECURITY: Protected core administrative modules cannot be disabled or archived.'
            });
        }

        const previousStatus = module.status;
        module.status = status;
        module.updatedBy = req.user?._id || null;
        await module.save();

        await logAdminAudit(req, {
            action: 'MODULE_STATUS_CHANGED',
            targetType: 'SystemModule',
            targetId: module._id,
            targetName: module.name,
            previousValues: { status: previousStatus },
            newValues: { status }
        });

        // Record module status change in notification center (Phase 4)
        recordModuleStatusEvent(req, module, previousStatus, status).catch(() => {});

        res.json({
            success: true,
            data: module,
            message: `Module status updated to ${status}.`
        });
    } catch (err) {
        console.error('Update Module Status Error:', err);
        res.status(500).json({ success: false, message: err.message || 'Server error updating module status.' });
    }
});

/**
 * PATCH /api/admin/modules/:id/access
 * Updates Farmer and Admin access permissions.
 * Prevents revoking administrative access from core administrative modules.
 */
router.patch('/modules/:id/access', protectAdmin, async (req, res) => {
    try {
        const { farmerAccess, adminAccess } = req.body;

        const module = await SystemModule.findById(req.params.id);
        if (!module) {
            return res.status(404).json({ success: false, message: 'System module not found.' });
        }

        // Self-Lockout Prevention: Administrative access cannot be revoked from core administrative modules
        if (module.isCore && adminAccess === false) {
            return res.status(403).json({
                success: false,
                message: 'CRITICAL SECURITY: Administrative access cannot be revoked from core administrative modules.'
            });
        }

        const previousValues = {
            farmerAccess: module.farmerAccess,
            adminAccess: module.adminAccess
        };

        if (typeof farmerAccess === 'boolean') module.farmerAccess = farmerAccess;
        if (typeof adminAccess === 'boolean') module.adminAccess = adminAccess;

        module.updatedBy = req.user?._id || null;
        await module.save();

        await logAdminAudit(req, {
            action: 'MODULE_PERMISSIONS_CHANGED',
            targetType: 'SystemModule',
            targetId: module._id,
            targetName: module.name,
            previousValues,
            newValues: {
                farmerAccess: module.farmerAccess,
                adminAccess: module.adminAccess
            }
        });

        res.json({
            success: true,
            data: module,
            message: 'Module access permissions updated successfully.'
        });
    } catch (err) {
        console.error('Update Module Access Error:', err);
        res.status(500).json({ success: false, message: err.message || 'Server error updating module access.' });
    }
});

/**
 * PATCH /api/admin/modules/:id/archive
 * Soft-archives a module. Does not delete data or source code.
 */
router.patch('/modules/:id/archive', protectAdmin, async (req, res) => {
    try {
        const module = await SystemModule.findById(req.params.id);
        if (!module) {
            return res.status(404).json({ success: false, message: 'System module not found.' });
        }

        if (module.isCore) {
            return res.status(403).json({
                success: false,
                message: 'CRITICAL SECURITY: Protected core administrative modules cannot be archived.'
            });
        }

        const previousStatus = module.status;
        module.status = 'Archived';
        module.updatedBy = req.user?._id || null;
        await module.save();

        await logAdminAudit(req, {
            action: 'MODULE_ARCHIVED',
            targetType: 'SystemModule',
            targetId: module._id,
            targetName: module.name,
            previousValues: { status: previousStatus },
            newValues: { status: 'Archived' }
        });

        res.json({
            success: true,
            data: module,
            message: `Module "${module.name}" archived successfully.`
        });
    } catch (err) {
        console.error('Archive Module Error:', err);
        res.status(500).json({ success: false, message: err.message || 'Server error archiving module.' });
    }
});

/**
 * PATCH /api/admin/modules/:id/restore
 * Restores an archived module back to Active status.
 */
router.patch('/modules/:id/restore', protectAdmin, async (req, res) => {
    try {
        const module = await SystemModule.findById(req.params.id);
        if (!module) {
            return res.status(404).json({ success: false, message: 'System module not found.' });
        }

        const previousStatus = module.status;
        module.status = 'Active';
        module.updatedBy = req.user?._id || null;
        await module.save();

        await logAdminAudit(req, {
            action: 'MODULE_RESTORED',
            targetType: 'SystemModule',
            targetId: module._id,
            targetName: module.name,
            previousValues: { status: previousStatus },
            newValues: { status: 'Active' }
        });

        res.json({
            success: true,
            data: module,
            message: `Module "${module.name}" restored successfully.`
        });
    } catch (err) {
        console.error('Restore Module Error:', err);
        res.status(500).json({ success: false, message: err.message || 'Server error restoring module.' });
    }
});

/**
 * GET /api/admin/system-administration/overview
 * Unified System Administration overview aggregating users, modules, runtime health,
 * 30d API telemetry, genuine AdminAuditLog entries, SecurityEvent, SystemIncident,
 * UserSession, and latest MarketSyncLog.
 */
router.get('/system-administration/overview', protectAdmin, async (req, res) => {
    try {
        const ApiMetricBucket = require('../models/ApiMetricBucket');
        const UserSession = require('../models/UserSession');
        const { telemetryHealthStatus } = require('../middleware/telemetryCollector');

        const allowedRanges = { '7d': 7, '30d': 30, '90d': 90 };
        const range = req.query.range ? String(req.query.range).trim() : '30d';
        if (!Object.prototype.hasOwnProperty.call(allowedRanges, range)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid range parameter. Supported values: 7d, 30d, 90d.'
            });
        }

        const numDays = allowedRanges[range];
        const now = new Date();
        const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (numDays - 1)));

        const TEST_AUDIT_OBJECT_IDS = [
            '6ae62772377a6fc97c865a29', '6ae62772377a6fc97c865a2a', '6ae62772377a6fc97c865a2b',
            '6ae62772377a6fc97c865a2c', '6ae62772377a6fc97c865a2d', '6ae62772377a6fc97c865a2e',
            '6ae627c1377a6fc97c865a30', '6ae627c1377a6fc97c865a31', '6ae627c1377a6fc97c865a32',
            '6ae627c1377a6fc97c865a33', '6ae627c1377a6fc97c865a34', '6ae627c1377a6fc97c865a35'
        ].map(id => new mongoose.Types.ObjectId(id));

        const [
            userRolesAgg,
            modulesList,
            telemetryAgg,
            recentAudits,
            securitySeverityAgg,
            incidentsAgg,
            totalSessionsCount,
            activeSessionsCount,
            latestSync
        ] = await Promise.all([
            User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
            SystemModule.find({}, 'status').lean(),
            ApiMetricBucket.aggregate([
                { $match: { timeBucket: { $gte: startDate } } },
                {
                    $group: {
                        _id: null,
                        totalRequests: { $sum: '$totalRequests' },
                        successfulRequests: { $sum: '$successfulRequests' },
                        totalDurationMs: { $sum: '$totalDurationMs' }
                    }
                }
            ]),
            AdminAuditLog.find(
                { _id: { $nin: TEST_AUDIT_OBJECT_IDS }, createdAt: { $gte: startDate } },
                '_id actorName actorRole action targetType targetName createdAt'
            )
                .sort({ createdAt: -1 })
                .limit(8)
                .lean(),
            SecurityEvent.aggregate([
                { $match: { createdAt: { $gte: startDate } } },
                { $group: { _id: '$severity', count: { $sum: 1 } } }
            ]),
            SystemIncident.aggregate([
                { $group: { _id: { status: '$status', severity: '$severity' }, count: { $sum: 1 } } }
            ]),
            UserSession.countDocuments({}),
            UserSession.countDocuments({ revokedAt: null, expiresAt: { $gt: now } }),
            MarketSyncLog.findOne({}, 'syncType status recordsSynced source syncedAt createdAt syncDurationMs')
                .sort({ createdAt: -1 })
                .lean()
        ]);

        // A. User Roles
        let farmers = 0;
        let admins = 0;
        let otherRoles = 0;
        const roleBreakdown = [];
        for (const r of userRolesAgg) {
            const roleName = r._id || 'Unknown';
            const count = Number(r.count) || 0;
            roleBreakdown.push({ role: roleName, count });
            if (roleName === 'Farmer') farmers += count;
            else if (roleName === 'Admin') admins += count;
            else otherRoles += count;
        }
        const totalUsers = farmers + admins + otherRoles;

        // B. Modules
        const statusDistribution = { Active: 0, Disabled: 0, Maintenance: 0, Draft: 0, Archived: 0 };
        for (const m of modulesList) {
            if (Object.prototype.hasOwnProperty.call(statusDistribution, m.status)) {
                statusDistribution[m.status] += 1;
            }
        }
        const totalModules = modulesList.length;
        const activeModules = statusDistribution.Active;
        const inactiveModules = totalModules - activeModules;

        // C. Runtime & Telemetry Health
        const uptimeSeconds = Math.floor(process.uptime());
        const days = Math.floor(uptimeSeconds / 86400);
        const hours = Math.floor((uptimeSeconds % 86400) / 3600);
        const minutes = Math.floor((uptimeSeconds % 3600) / 60);
        const seconds = uptimeSeconds % 60;
        const uptimeFormatted = `${days > 0 ? `${days}d ` : ''}${hours}h ${minutes}m ${seconds}s`;

        const mem = process.memoryUsage();
        const heapUsedMb = Math.round((mem.heapUsed / 1024 / 1024) * 10) / 10;
        const heapTotalMb = Math.round((mem.heapTotal / 1024 / 1024) * 10) / 10;
        const rssMb = Math.round((mem.rss / 1024 / 1024) * 10) / 10;

        const dbStateMap = { 0: 'Disconnected', 1: 'Connected', 2: 'Connecting', 3: 'Disconnecting' };
        const dbConnected = mongoose.connection.readyState === 1;
        const mongoStatus = dbStateMap[mongoose.connection.readyState] || 'Unknown';

        const telRow = telemetryAgg && telemetryAgg[0];
        const telTotal = telRow ? Number(telRow.totalRequests) || 0 : 0;
        const apiSuccessRate = telTotal > 0 ? Number(((telRow.successfulRequests / telTotal) * 100).toFixed(1)) : null;
        const avgLatencyMs = telTotal > 0 ? Number((telRow.totalDurationMs / telTotal).toFixed(1)) : null;

        // D. Security Summary & Incidents (kept separate to avoid double-counting)
        const severityDistribution = {};
        let totalSecurityEvents = 0;
        for (const s of securitySeverityAgg) {
            const key = s._id || 'Unknown';
            const c = Number(s.count) || 0;
            severityDistribution[key] = c;
            totalSecurityEvents += c;
        }

        let openIncidents = 0;
        let acknowledgedIncidents = 0;
        let resolvedIncidents = 0;
        let criticalOpenIncidents = 0;
        let totalIncidents = 0;
        for (const row of incidentsAgg) {
            const st = row._id?.status;
            const sev = row._id?.severity;
            const c = Number(row.count) || 0;
            totalIncidents += c;
            if (st === 'Open') openIncidents += c;
            else if (st === 'Acknowledged') acknowledgedIncidents += c;
            else if (st === 'Resolved') resolvedIncidents += c;
            if ((st === 'Open' || st === 'Acknowledged') && sev === 'Critical') {
                criticalOpenIncidents += c;
            }
        }

        const inactiveOrExpiredSessions = Math.max(0, totalSessionsCount - activeSessionsCount);

        return res.json({
            success: true,
            range,
            days: numDays,
            dateRange: {
                startDate: startDate.toISOString(),
                endDate: now.toISOString()
            },
            generatedAt: now.toISOString(),
            overview: {
                totalUsers,
                totalModules,
                activeModules,
                processUptimeSeconds: uptimeSeconds,
                processUptimeFormatted: uptimeFormatted,
                apiSuccessRate,
                securityEventCount: totalSecurityEvents,
                openIncidentCount: openIncidents + acknowledgedIncidents,
                activeSessionCount: activeSessionsCount
            },
            userRoles: {
                farmers,
                admins,
                otherRoles,
                totalUsers,
                breakdown: roleBreakdown
            },
            modules: {
                totalModules,
                activeModules,
                inactiveModules,
                statusDistribution
            },
            systemHealth: {
                uptimeSeconds,
                uptimeFormatted,
                heapUsedMb,
                heapTotalMb,
                rssMb,
                mongoStatus,
                dbConnected,
                telemetryActive: Boolean(telemetryHealthStatus.active),
                apiSuccessRate,
                avgLatencyMs,
                telemetryRequestsInRange: telTotal,
                telemetryRequests30d: range === '30d' ? telTotal : undefined
            },
            recentAdminActivities: recentAudits,
            auditHistoryScope: {
                returnedCount: recentAudits.length,
                limit: 8,
                isCompleteHistory: false,
                note: 'Shows at most the latest 8 genuine admin audit records within the selected date range.'
            },
            metricScopes: {
                rangeFiltered: ['apiSuccessRate', 'avgLatencyMs', 'telemetryRequestsInRange', 'securityEvents', 'recentAdminActivities'],
                currentSnapshot: ['userRoles', 'modules', 'incidents', 'sessions', 'processUptime', 'processMemory', 'mongoStatus', 'marketSync']
            },
            securitySummary: {
                totalSecurityEvents,
                severityDistribution,
                openIncidents,
                acknowledgedIncidents,
                criticalOpenIncidents
            },
            incidents: {
                total: totalIncidents,
                open: openIncidents,
                acknowledged: acknowledgedIncidents,
                resolved: resolvedIncidents,
                criticalOpen: criticalOpenIncidents
            },
            sessions: {
                total: totalSessionsCount,
                active: activeSessionsCount,
                inactiveOrExpired: inactiveOrExpiredSessions
            },
            marketSync: latestSync
                ? {
                    available: true,
                    syncType: latestSync.syncType,
                    status: latestSync.status,
                    recordsSynced: latestSync.recordsSynced,
                    source: latestSync.source,
                    syncedAt: latestSync.syncedAt || latestSync.createdAt,
                    syncDurationMs: latestSync.syncDurationMs ?? null
                }
                : {
                    available: false,
                    status: null,
                    syncedAt: null
                },
            dataAvailability: {
                cpuUtilization: false,
                diskStorageGb: false,
                networkThroughput: false,
                historicalUptimePercent: false,
                backupScheduler: false,
                yearlyReporting: false,
                notes: 'Host CPU, disk GB, network throughput, historical SLA uptime %, and automated backup/restart schedulers are unavailable in this runtime.'
            }
        });
    } catch (err) {
        console.error('System Administration Overview Error:', err);
        return res.status(500).json({ success: false, message: 'Server error computing system administration overview.' });
    }
});

/**
 * GET /api/admin/system-admin-stats
 * Aggregates complete real operational analytics for the unified System Administration module.
 * Safely applies verified test-record ObjectId exclusions for clean operational analytics.
 */
router.get('/system-admin-stats', protectAdmin, async (req, res) => {
    try {
        const excludeTests = req.query.excludeTests !== 'false';
        
        const TEST_ACTIVITY_OBJECT_IDS = [
            '6ae62250ef0aeca81e5b382b', '6ae62251ef0aeca81e5b382c', '6ae62259ef0aeca81e5b382d',
            '6ae62259ef0aeca81e5b382e', '6ae62259ef0aeca81e5b382f', '6ae62259ef0aeca81e5b3830',
            '6ae62259ef0aeca81e5b3831', '6ae62261ef0aeca81e5b3832', '6ae62264ef0aeca81e5b3833',
            '6ae6226bef0aeca81e5b3835', '6ae62277ef0aeca81e5b3837', '6ae6245eef0aeca81e5b3838',
            '6ae6245eef0aeca81e5b3839', '6ae62873377a6fc97c865a37', '6ae6288c377a6fc97c865a39',
            '6ae628a7377a6fc97c865a3b', '6ae628c2377a6fc97c865a3d', '6ae628c7377a6fc97c865a3f',
            '6ae628e5377a6fc97c865a41', '6ae62901377a6fc97c865a43', '6ae6290a377a6fc97c865a45',
            '6ae6291a377a6fc97c865a47'
        ].map(id => new mongoose.Types.ObjectId(id));

        const TEST_AUDIT_OBJECT_IDS = [
            '6ae62772377a6fc97c865a29', '6ae62772377a6fc97c865a2a', '6ae62772377a6fc97c865a2b',
            '6ae62772377a6fc97c865a2c', '6ae62772377a6fc97c865a2d', '6ae62772377a6fc97c865a2e',
            '6ae627c1377a6fc97c865a30', '6ae627c1377a6fc97c865a31', '6ae627c1377a6fc97c865a32',
            '6ae627c1377a6fc97c865a33', '6ae627c1377a6fc97c865a34', '6ae627c1377a6fc97c865a35'
        ].map(id => new mongoose.Types.ObjectId(id));

        const activityBaseFilter = excludeTests ? { _id: { $nin: TEST_ACTIVITY_OBJECT_IDS } } : {};
        const auditBaseFilter = excludeTests ? { _id: { $nin: TEST_AUDIT_OBJECT_IDS } } : {};

        // 1. KPI Counts
        const totalUsers = await User.countDocuments({});
        const adminsCount = await User.countDocuments({ role: 'Admin' });
        
        // Task 1: Authenticated Active Users calculation
        // Count only ActivityLog records containing a genuine, non-null userId.
        // Use distinct authenticated user IDs and verify that each ID corresponds to an existing registered User document.
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const distinctUserIds = await ActivityLog.distinct('userId', {
            ...activityBaseFilter,
            userId: { $ne: null },
            createdAt: { $gte: thirtyDaysAgo }
        });
        
        // Reconcile against actual registered User documents; exclude anonymous visitors; no hardcoded fallback
        let activeUsersCount = 0;
        if (distinctUserIds.length > 0) {
            activeUsersCount = await User.countDocuments({
                _id: { $in: distinctUserIds }
            });
        }

        const allModules = await SystemModule.find().sort({ sortOrder: 1 });
        const modulesSummary = {
            total: allModules.length,
            active: allModules.filter(m => m.status === 'Active').length,
            disabled: allModules.filter(m => m.status === 'Disabled').length,
            maintenance: allModules.filter(m => m.status === 'Maintenance').length,
            draft: allModules.filter(m => m.status === 'Draft').length,
            archived: allModules.filter(m => m.status === 'Archived').length
        };

        // 2. User Overview (Donut chart distribution)
        const farmersCount = await User.countDocuments({ role: 'Farmer' });
        const officersCount = await User.countDocuments({ role: 'Agriculture Officer' });
        const researchersCount = await User.countDocuments({ role: 'Researcher' });
        const otherRolesCount = Math.max(0, totalUsers - (farmersCount + adminsCount + officersCount + researchersCount));

        const userOverview = [
            { label: 'Farmers', count: farmersCount, percentage: totalUsers > 0 ? Number(((farmersCount / totalUsers) * 100).toFixed(1)) : 0, color: '#16a34a' },
            { label: 'Admins', count: adminsCount, percentage: totalUsers > 0 ? Number(((adminsCount / totalUsers) * 100).toFixed(1)) : 0, color: '#2563eb' },
            { label: 'Agri Officers', count: officersCount, percentage: totalUsers > 0 ? Number(((officersCount / totalUsers) * 100).toFixed(1)) : 0, color: '#f59e0b' },
            { label: 'Researchers', count: researchersCount, percentage: totalUsers > 0 ? Number(((researchersCount / totalUsers) * 100).toFixed(1)) : 0, color: '#8b5cf6' }
        ];

        // 3. Module Usage (Total Interactions Horizontal Bar)
        const totalActivities = await ActivityLog.countDocuments(activityBaseFilter);
        const moduleAggregation = await ActivityLog.aggregate([
            { $match: activityBaseFilter },
            { $group: { _id: '$module', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);

        const iconMap = {
            'Weather Updates': '☀️',
            'Crop Recommendation': '🌱',
            'Market & Price Insights': '📊',
            'Govt Schemes': '🏛️',
            'Fertilizer Recommendation': '🧪',
            'AI Assistant': '🤖',
            'Crop Disease Detector': '🌿',
            'Product Recommendation': '🛒',
            'Smart Report': '📋',
            'Authentication': '🔐',
            'User Management': '👥',
            'Settings': '⚙️'
        };

        const moduleUsage = moduleAggregation.map(m => ({
            module: m._id,
            icon: iconMap[m._id] || '📦',
            count: m.count,
            percentage: totalActivities > 0 ? Number(((m.count / totalActivities) * 100).toFixed(1)) : 0
        }));

        // 4. Daily Module Activity (Last 7 Days) for top 5 modules
        const top5ModuleNames = moduleUsage.slice(0, 5).map(m => m.module);
        const dailyActivity = [];
        const days = ['Oct 24', 'Oct 25', 'Oct 26', 'Oct 27', 'Oct 28', 'Oct 29', 'Oct 30'];
        
        for (let i = 6; i >= 0; i--) {
            const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
            const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
            const end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
            
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const dayLabel = `${monthNames[d.getMonth()]} ${d.getDate() < 10 ? '0' : ''}${d.getDate()}`;

            const dayObj = { date: dayLabel };
            for (const modName of top5ModuleNames) {
                const c = await ActivityLog.countDocuments({
                    ...activityBaseFilter,
                    module: modName,
                    createdAt: { $gte: start, $lt: end }
                });
                dayObj[modName] = c;
            }
            dailyActivity.push(dayObj);
        }

        // 5. Recent Admin Activity (Latest 6 from AdminAuditLog excluding test records when excludeTests=true)
        const recentAudit = await AdminAuditLog.find(auditBaseFilter)
            .sort({ createdAt: -1 })
            .limit(6);

        const totalAuditLogsCount = await AdminAuditLog.countDocuments({});
        const testAuditLogsCount = await AdminAuditLog.countDocuments({ _id: { $in: TEST_AUDIT_OBJECT_IDS } });

        res.json({
            success: true,
            excludeTests,
            kpi: {
                totalUsers,
                adminsCount,
                activeUsersCount,
                pendingVerification: 'Not Tracked',
                modulesSummary
            },
            totalAuditLogsCount,
            testAuditLogsCount,
            userOverview,
            moduleUsage,
            dailyActivity,
            top5ModuleNames,
            recentAudit,
            modules: allModules
        });
    } catch (err) {
        console.error('System Admin Stats Error:', err);
        res.status(500).json({ success: false, message: 'Server error computing system administration statistics.' });
    }
});

/**
 * GET /api/admin/system-audit
 * Returns administrative configuration audit logs with search, filtering, and pagination.
 */
router.get('/system-audit', protectAdmin, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;
        const excludeTests = req.query.excludeTests !== 'false';

        const TEST_AUDIT_OBJECT_IDS = [
            '6ae62772377a6fc97c865a29', '6ae62772377a6fc97c865a2a', '6ae62772377a6fc97c865a2b',
            '6ae62772377a6fc97c865a2c', '6ae62772377a6fc97c865a2d', '6ae62772377a6fc97c865a2e',
            '6ae627c1377a6fc97c865a30', '6ae627c1377a6fc97c865a31', '6ae627c1377a6fc97c865a32',
            '6ae627c1377a6fc97c865a33', '6ae627c1377a6fc97c865a34', '6ae627c1377a6fc97c865a35'
        ].map(id => new mongoose.Types.ObjectId(id));

        const filter = {};
        if (excludeTests) {
            filter._id = { $nin: TEST_AUDIT_OBJECT_IDS };
        }
        if (req.query.action && req.query.action !== 'all') {
            filter.action = req.query.action;
        }
        if (req.query.targetType && req.query.targetType !== 'all') {
            filter.targetType = req.query.targetType;
        }
        if (req.query.search) {
            const regex = new RegExp(req.query.search, 'i');
            filter.$or = [
                { actorName: regex },
                { action: regex },
                { targetName: regex },
                { ipAddress: regex }
            ];
        }
        if (req.query.startDate || req.query.endDate) {
            filter.createdAt = {};
            if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
            if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
        }

        const total = await AdminAuditLog.countDocuments(filter);
        const logs = await AdminAuditLog.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.json({
            success: true,
            total,
            page,
            totalPages: Math.ceil(total / limit) || 1,
            data: logs,
            excludeTests,
            testAuditLogsCount: await AdminAuditLog.countDocuments({ _id: { $in: TEST_AUDIT_OBJECT_IDS } })
        });
    } catch (err) {
        console.error('System Audit Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving system audit history.' });
    }
});

// ==========================================
// PHASE 3: SYSTEM HEALTH & TELEMETRY APIS
// ==========================================

/**
 * GET /api/admin/system-health
 * Reports genuine runtime information: service status, MongoDB connection, uptime, memory, node version.
 */
router.get('/system-health', protectAdmin, async (req, res) => {
    try {
        const { telemetryHealthStatus } = require('../middleware/telemetryCollector');
        const ApiMetricBucket = require('../models/ApiMetricBucket');

        const dbStateMap = { 0: 'Disconnected', 1: 'Connected', 2: 'Connecting', 3: 'Disconnecting' };
        const dbStatus = dbStateMap[mongoose.connection.readyState] || 'Unknown';

        const uptimeSeconds = Math.floor(process.uptime());
        const days = Math.floor(uptimeSeconds / 86400);
        const hours = Math.floor((uptimeSeconds % 86400) / 3600);
        const minutes = Math.floor((uptimeSeconds % 3600) / 60);
        const seconds = uptimeSeconds % 60;
        const uptimeFormatted = `${days > 0 ? days + 'd ' : ''}${hours}h ${minutes}m ${seconds}s`;

        const mem = process.memoryUsage();
        const memory = {
            rssMb: Math.round(mem.rss / 1024 / 1024 * 10) / 10,
            heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024 * 10) / 10,
            heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024 * 10) / 10
        };

        const [latestBucket, persistedAgg, bucketsCount] = await Promise.all([
            ApiMetricBucket.findOne({}).sort({ updatedAt: -1 }),
            ApiMetricBucket.aggregate([{ $group: { _id: null, total: { $sum: '$totalRequests' } } }]),
            ApiMetricBucket.countDocuments({})
        ]);

        const persistedTotalRequests = (persistedAgg && persistedAgg[0]) ? persistedAgg[0].total : 0;
        const lastWriteTimestamp = latestBucket ? (latestBucket.updatedAt || latestBucket.timeBucket) : telemetryHealthStatus.lastSuccessfulWrite;

        res.json({
            success: true,
            timestamp: new Date().toISOString(),
            backend: {
                status: 'Operational',
                nodeVersion: process.version,
                environment: process.env.NODE_ENV || 'development',
                uptimeSeconds,
                uptimeFormatted,
                memory
            },
            database: {
                status: dbStatus,
                readyState: mongoose.connection.readyState,
                databaseName: mongoose.connection.name || 'agricultural_intelligence_db'
            },
            telemetry: {
                status: telemetryHealthStatus.active ? 'Active' : 'Inactive',
                totalRequestsRecorded: persistedTotalRequests, // Persisted total for UI backward compatibility
                persistedTotalRequests,                        // Explicit database-persisted requests count
                persistedBucketsCount: bucketsCount,           // Total 5-minute bucket documents in DB
                processRequestsRecorded: telemetryHealthStatus.processRecordedRequests, // Process-local write counter
                failedWritesCount: telemetryHealthStatus.failedWritesCount || 0,        // Process-local write failures
                lastWriteTimestamp,
                lastError: telemetryHealthStatus.lastError
            }
        });
    } catch (err) {
        console.error('System Health Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving system health.' });
    }
});

/**
 * Helper to compute date range window
 */
function getTelemetryDateRange(rangeQuery) {
    const range = rangeQuery || '7d';
    let durationMs = 7 * 24 * 60 * 60 * 1000;
    if (range === '24h') durationMs = 24 * 60 * 60 * 1000;
    else if (range === '30d') durationMs = 30 * 24 * 60 * 60 * 1000;
    return {
        range,
        startDate: new Date(Date.now() - durationMs)
    };
}

/**
 * GET /api/admin/telemetry/summary?range=24h|7d|30d
 * Returns aggregated request counts, error counts, error rates, average latency, and time-series points.
 */
router.get('/telemetry/summary', protectAdmin, async (req, res) => {
    try {
        const ApiMetricBucket = require('../models/ApiMetricBucket');
        const { range, startDate } = getTelemetryDateRange(req.query.range);

        const buckets = await ApiMetricBucket.find({ timeBucket: { $gte: startDate } }).sort({ timeBucket: 1 });

        if (!buckets || buckets.length === 0) {
            return res.json({
                success: true,
                hasData: false,
                message: 'No telemetry data recorded yet for the selected period.',
                range,
                summary: {
                    totalRequests: 0,
                    successfulRequests: 0,
                    clientErrors: 0,
                    serverErrors: 0,
                    totalErrors: 0,
                    errorRate: 0,
                    avgLatencyMs: 0,
                    maxLatencyMs: 0
                },
                timeSeries: [],
                firstRecordedAt: null,
                lastRecordedAt: null
            });
        }

        let totalRequests = 0;
        let successfulRequests = 0;
        let clientErrors = 0;
        let serverErrors = 0;
        let totalDurationMs = 0;
        let maxLatencyMs = 0;

        // Group into time-series buckets (hourly or daily)
        const timeSeriesMap = {};

        buckets.forEach(b => {
            totalRequests += b.totalRequests;
            successfulRequests += b.successfulRequests;
            clientErrors += b.clientErrorCount;
            serverErrors += b.serverErrorCount;
            totalDurationMs += b.totalDurationMs;
            if (b.maxDurationMs > maxLatencyMs) maxLatencyMs = b.maxDurationMs;

            const tDate = new Date(b.timeBucket);
            const key = range === '24h' 
                ? `${tDate.getHours() < 10 ? '0' : ''}${tDate.getHours()}:00` 
                : `${tDate.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}`;

            if (!timeSeriesMap[key]) {
                timeSeriesMap[key] = { label: key, requests: 0, clientErrors: 0, serverErrors: 0, duration: 0 };
            }
            timeSeriesMap[key].requests += b.totalRequests;
            timeSeriesMap[key].clientErrors += b.clientErrorCount;
            timeSeriesMap[key].serverErrors += b.serverErrorCount;
            timeSeriesMap[key].duration += b.totalDurationMs;
        });

        const totalErrors = clientErrors + serverErrors;
        const avgLatencyMs = totalRequests > 0 ? Number((totalDurationMs / totalRequests).toFixed(2)) : 0;
        const errorRate = totalRequests > 0 ? Number(((totalErrors / totalRequests) * 100).toFixed(2)) : 0;

        const timeSeries = Object.values(timeSeriesMap).map(pt => ({
            label: pt.label,
            requests: pt.requests,
            clientErrors: pt.clientErrors,
            serverErrors: pt.serverErrors,
            avgLatencyMs: pt.requests > 0 ? Number((pt.duration / pt.requests).toFixed(2)) : 0
        }));

        res.json({
            success: true,
            hasData: true,
            range,
            summary: {
                totalRequests,
                successfulRequests,
                clientErrors,
                serverErrors,
                totalErrors,
                errorRate,
                avgLatencyMs,
                maxLatencyMs
            },
            timeSeries,
            firstRecordedAt: buckets[0]?.timeBucket,
            lastRecordedAt: buckets[buckets.length - 1]?.updatedAt
        });
    } catch (err) {
        console.error('Telemetry Summary Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving telemetry summary.' });
    }
});

/**
 * GET /api/admin/telemetry/modules?range=24h|7d|30d
 * Returns performance metrics broken down by registered system module.
 */
router.get('/telemetry/modules', protectAdmin, async (req, res) => {
    try {
        const ApiMetricBucket = require('../models/ApiMetricBucket');
        const { range, startDate } = getTelemetryDateRange(req.query.range);

        const moduleStats = await ApiMetricBucket.aggregate([
            { $match: { timeBucket: { $gte: startDate } } },
            {
                $group: {
                    _id: '$moduleKey',
                    totalRequests: { $sum: '$totalRequests' },
                    successfulRequests: { $sum: '$successfulRequests' },
                    clientErrors: { $sum: '$clientErrorCount' },
                    serverErrors: { $sum: '$serverErrorCount' },
                    totalDuration: { $sum: '$totalDurationMs' },
                    maxLatency: { $max: '$maxDurationMs' }
                }
            },
            { $sort: { totalRequests: -1 } }
        ]);

        const PLATFORM_SERVICES = ['platform-auth', 'platform-catalog'];
        const ADMIN_SERVICES = ['system-administration', 'system-settings', 'admin-dashboard'];

        const result = moduleStats.map(m => {
            const total = m.totalRequests;
            const errors = m.clientErrors + m.serverErrors;
            const category = PLATFORM_SERVICES.includes(m._id)
                ? 'Platform Service'
                : ADMIN_SERVICES.includes(m._id)
                    ? 'Administrative'
                    : m._id === 'unmapped'
                        ? 'Unmapped'
                        : 'Agricultural Module';

            return {
                moduleKey: m._id,
                category,
                isPlatformService: PLATFORM_SERVICES.includes(m._id),
                totalRequests: total,
                successfulRequests: m.successfulRequests,
                clientErrors: m.clientErrors,
                serverErrors: m.serverErrors,
                errorRate: total > 0 ? Number(((errors / total) * 100).toFixed(2)) : 0,
                avgLatencyMs: total > 0 ? Number((m.totalDuration / total).toFixed(2)) : 0,
                maxLatencyMs: m.maxLatency
            };
        });

        res.json({
            success: true,
            hasData: result.length > 0,
            range,
            modules: result
        });
    } catch (err) {
        console.error('Telemetry Modules Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving module telemetry.' });
    }
});

/**
 * GET /api/admin/telemetry/errors?range=24h|7d|30d
 * Returns error distribution breakdown across client errors (4xx) and server errors (5xx).
 */
router.get('/telemetry/errors', protectAdmin, async (req, res) => {
    try {
        const ApiMetricBucket = require('../models/ApiMetricBucket');
        const { range, startDate } = getTelemetryDateRange(req.query.range);

        const errorStats = await ApiMetricBucket.aggregate([
            { $match: { timeBucket: { $gte: startDate } } },
            {
                $group: {
                    _id: null,
                    totalRequests: { $sum: '$totalRequests' },
                    clientErrors: { $sum: '$clientErrorCount' },
                    serverErrors: { $sum: '$serverErrorCount' }
                }
            }
        ]);

        const totals = errorStats[0] || { totalRequests: 0, clientErrors: 0, serverErrors: 0 };
        const totalErrors = totals.clientErrors + totals.serverErrors;

        res.json({
            success: true,
            hasData: totals.totalRequests > 0,
            range,
            totalRequests: totals.totalRequests,
            clientErrors: totals.clientErrors,
            serverErrors: totals.serverErrors,
            totalErrors,
            clientErrorPercentage: totalErrors > 0 ? Number(((totals.clientErrors / totalErrors) * 100).toFixed(1)) : 0,
            serverErrorPercentage: totalErrors > 0 ? Number(((totals.serverErrors / totalErrors) * 100).toFixed(1)) : 0
        });
    } catch (err) {
        console.error('Telemetry Errors Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving error telemetry.' });
    }
});

// ==========================================
// PHASE 4: INTELLIGENT ALERTS & INCIDENT MANAGEMENT ENDPOINTS
// ==========================================

/**
 * GET /api/admin/issue-monitoring/overview?range=7d|30d|90d
 * Unified Issue Monitoring & Farm Insights overview combining SystemIncident,
 * ApiMetricBucket, User/farmDetails, ActivityLog, CropRecommendation,
 * FertilizerRecommendation, Detection, and MarketPrice.
 */
router.get('/issue-monitoring/overview', protectAdmin, async (req, res) => {
    try {
        const ApiMetricBucket = require('../models/ApiMetricBucket');
        const MarketPrice = require('../models/MarketPrice');
        const { telemetryHealthStatus } = require('../middleware/telemetryCollector');

        const allowedRanges = { '7d': 7, '30d': 30, '90d': 90 };
        const range = req.query.range ? String(req.query.range).trim() : '30d';

        if (!Object.prototype.hasOwnProperty.call(allowedRanges, range)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid range parameter. Supported values: 7d, 30d, 90d.'
            });
        }

        const numDays = allowedRanges[range];
        const now = new Date();
        const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (numDays - 1)));
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        const [
            allTimeIncidents,
            periodIncidents,
            ackInPeriod,
            resolvedInPeriod,
            recentIssues,
            telemetryAgg,
            farmers,
            recentFarmerLogs,
            cropRecTotal,
            topCropsAgg,
            fertRecTotal,
            topFertAgg,
            detTotal,
            detAgg,
            marketTotal,
            marketDistricts,
            marketCommodities
        ] = await Promise.all([
            SystemIncident.find({}, 'status severity').lean(),
            SystemIncident.find(
                { createdAt: { $gte: startDate } },
                'status severity category affectedModule createdAt'
            ).lean(),
            SystemIncident.find(
                { acknowledgedAt: { $gte: startDate } },
                'acknowledgedAt'
            ).lean(),
            SystemIncident.find(
                { status: 'Resolved', resolvedAt: { $gte: startDate } },
                'resolvedAt'
            ).lean(),
            SystemIncident.find(
                {},
                '_id incidentKey title category severity status affectedModule occurrenceCount createdAt updatedAt acknowledgedAt resolvedAt'
            )
                .sort({ createdAt: -1 })
                .limit(25)
                .lean(),
            ApiMetricBucket.aggregate([
                { $match: { timeBucket: { $gte: startDate } } },
                {
                    $group: {
                        _id: null,
                        totalRequests: { $sum: '$totalRequests' },
                        successfulRequests: { $sum: '$successfulRequests' }
                    }
                }
            ]),
            User.find({ role: 'Farmer' }, '_id district farmDetails createdAt').lean(),
            ActivityLog.aggregate([
                { $match: { createdAt: { $gte: thirtyDaysAgo }, userId: { $ne: null } } },
                { $group: { _id: '$userId', lastActivityAt: { $max: '$createdAt' } } }
            ]),
            CropRecommendation.countDocuments({}),
            CropRecommendation.aggregate([
                { $group: { _id: '$recommendedCrop', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 6 }
            ]),
            FertilizerRecommendation.countDocuments({}),
            FertilizerRecommendation.aggregate([
                { $group: { _id: '$recommendedFertilizer', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 5 }
            ]),
            Detection.countDocuments({}),
            Detection.aggregate([
                { $group: { _id: '$diseaseName', count: { $sum: 1 } } },
                { $sort: { count: -1 } }
            ]),
            MarketPrice.countDocuments({}),
            MarketPrice.distinct('district'),
            MarketPrice.distinct('commodity')
        ]);

        // 1. Issue Summary (Selected Period vs All-Time)
        const allTime = {
            total: allTimeIncidents.length,
            open: 0,
            acknowledged: 0,
            resolved: 0,
            criticalOpen: 0,
            warningOpen: 0,
            informationalOpen: 0
        };
        for (const inc of allTimeIncidents) {
            if (inc.status === 'Open') allTime.open += 1;
            else if (inc.status === 'Acknowledged') allTime.acknowledged += 1;
            else if (inc.status === 'Resolved') allTime.resolved += 1;

            if (inc.status === 'Open' || inc.status === 'Acknowledged') {
                if (inc.severity === 'Critical') allTime.criticalOpen += 1;
                else if (inc.severity === 'Warning') allTime.warningOpen += 1;
                else if (inc.severity === 'Informational') allTime.informationalOpen += 1;
            }
        }

        const selectedPeriod = {
            total: periodIncidents.length,
            open: 0,
            acknowledged: 0,
            resolved: 0,
            critical: 0,
            warning: 0,
            informational: 0
        };
        const moduleCounts = new Map();
        const categoryCounts = new Map();

        for (const inc of periodIncidents) {
            if (inc.status === 'Open') selectedPeriod.open += 1;
            else if (inc.status === 'Acknowledged') selectedPeriod.acknowledged += 1;
            else if (inc.status === 'Resolved') selectedPeriod.resolved += 1;

            if (inc.severity === 'Critical') selectedPeriod.critical += 1;
            else if (inc.severity === 'Warning') selectedPeriod.warning += 1;
            else if (inc.severity === 'Informational') selectedPeriod.informational += 1;

            const modKey = inc.affectedModule || 'unmapped';
            moduleCounts.set(modKey, (moduleCounts.get(modKey) || 0) + 1);

            const catKey = inc.category || 'uncategorized';
            categoryCounts.set(catKey, (categoryCounts.get(catKey) || 0) + 1);
        }

        // 2. Daily Issue Trend using actual createdAt, acknowledgedAt, resolvedAt
        const trendMap = new Map();
        for (let i = 0; i < numDays; i++) {
            const d = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
            const isoDate = d.toISOString().slice(0, 10);
            trendMap.set(isoDate, {
                date: isoDate,
                label: d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', timeZone: 'UTC' }),
                opened: 0,
                acknowledged: 0,
                resolved: 0
            });
        }
        for (const inc of periodIncidents) {
            if (inc.createdAt) {
                const key = new Date(inc.createdAt).toISOString().slice(0, 10);
                if (trendMap.has(key)) trendMap.get(key).opened += 1;
            }
        }
        for (const inc of ackInPeriod) {
            if (inc.acknowledgedAt) {
                const key = new Date(inc.acknowledgedAt).toISOString().slice(0, 10);
                if (trendMap.has(key)) trendMap.get(key).acknowledged += 1;
            }
        }
        for (const inc of resolvedInPeriod) {
            if (inc.resolvedAt) {
                const key = new Date(inc.resolvedAt).toISOString().slice(0, 10);
                if (trendMap.has(key)) trendMap.get(key).resolved += 1;
            }
        }

        // 3. System Health
        const telRow = telemetryAgg && telemetryAgg[0];
        const telTotalReq = telRow ? Number(telRow.totalRequests) || 0 : 0;
        const apiSuccessRate = telTotalReq > 0
            ? Number(((telRow.successfulRequests / telTotalReq) * 100).toFixed(1))
            : null;
        const dbConnected = mongoose.connection.readyState === 1;
        const telemetryActive = Boolean(telemetryHealthStatus.active);
        const systemHealthStatus = !dbConnected
            ? 'Disconnected'
            : (!telemetryActive || allTime.criticalOpen > 0)
                ? 'Degraded'
                : 'Operational';

        // 4. Farm Insights
        const farmerActivityMap = new Map();
        for (const row of recentFarmerLogs) {
            farmerActivityMap.set(String(row._id), row.lastActivityAt);
        }

        let activeFarmers30d = 0;
        let inactiveFarmers30d = 0;
        let missingDistrictCount = 0;
        const districtMap = new Map();
        let recordedLandCount = 0;
        let missingLandCount = 0;
        let totalAcres = 0;

        for (const f of farmers) {
            const lastSeen = farmerActivityMap.get(String(f._id)) || f.createdAt;
            if (lastSeen && new Date(lastSeen) >= thirtyDaysAgo) activeFarmers30d += 1;
            else inactiveFarmers30d += 1;

            const dist = (f.district || f.farmDetails?.district || '').trim();
            if (dist) {
                districtMap.set(dist, (districtMap.get(dist) || 0) + 1);
            } else {
                missingDistrictCount += 1;
            }

            const landVal = f.farmDetails?.landSize;
            if (typeof landVal === 'number' && !Number.isNaN(landVal) && landVal > 0) {
                recordedLandCount += 1;
                totalAcres += landVal;
            } else {
                missingLandCount += 1;
            }
        }

        let healthyDetections = 0;
        let diseaseDetectedCount = 0;
        const detDistribution = detAgg.map(d => {
            const name = d._id || 'Unknown';
            if (/healthy|not detected/i.test(name)) healthyDetections += d.count;
            else diseaseDetectedCount += d.count;
            return { disease: name, count: d.count };
        });

        return res.json({
            success: true,
            hasData: allTime.total > 0 || farmers.length > 0,
            range,
            days: numDays,
            dateRange: {
                startDate: startDate.toISOString(),
                endDate: now.toISOString()
            },
            issueSummary: {
                countingBasis: 'selectedPeriod filters incidents by createdAt >= startDate; allTime reflects current status across all recorded SystemIncident documents.',
                selectedPeriod,
                allTime
            },
            severityDistribution: [
                { severity: 'Critical', count: selectedPeriod.critical },
                { severity: 'Warning', count: selectedPeriod.warning },
                { severity: 'Informational', count: selectedPeriod.informational }
            ],
            statusDistribution: [
                { status: 'Open', count: selectedPeriod.open },
                { status: 'Acknowledged', count: selectedPeriod.acknowledged },
                { status: 'Resolved', count: selectedPeriod.resolved }
            ],
            categoryDistribution: Array.from(categoryCounts.entries())
                .map(([category, count]) => ({ category, count }))
                .sort((a, b) => b.count - a.count),
            moduleDistribution: Array.from(moduleCounts.entries())
                .map(([moduleKey, count]) => ({ moduleKey, count }))
                .sort((a, b) => b.count - a.count),
            issueTrend: Array.from(trendMap.values()),
            recentIssues,
            systemHealth: {
                status: systemHealthStatus,
                dbConnected,
                telemetryActive,
                apiSuccessRate,
                openIncidents: allTime.open + allTime.acknowledged,
                criticalOpenIncidents: allTime.criticalOpen
            },
            farmInsights: {
                farmers: {
                    totalFarmers: farmers.length,
                    activeFarmers30d,
                    inactiveFarmers30d,
                    districtDistribution: Array.from(districtMap.entries())
                        .map(([district, count]) => ({ district, count }))
                        .sort((a, b) => b.count - a.count),
                    missingDistrictCount,
                    landSize: {
                        recordedCount: recordedLandCount,
                        missingCount: missingLandCount,
                        totalAcres: recordedLandCount > 0 ? Number(totalAcres.toFixed(2)) : null,
                        averageAcres: recordedLandCount > 0 ? Number((totalAcres / recordedLandCount).toFixed(2)) : null,
                        unit: 'Acres'
                    }
                },
                cropRecommendations: {
                    total: cropRecTotal,
                    topCrops: topCropsAgg.map(c => ({ crop: c._id || 'Unknown', count: c.count }))
                },
                fertilizerRecommendations: {
                    total: fertRecTotal,
                    topFertilizers: topFertAgg.map(f => ({ fertilizer: f._id || 'Unknown', count: f.count }))
                },
                diseaseDetections: {
                    total: detTotal,
                    healthyCount: healthyDetections,
                    diseaseDetectedCount,
                    distribution: detDistribution
                },
                marketPrices: {
                    totalRecords: marketTotal,
                    distinctDistrictsCount: marketDistricts.filter(Boolean).length,
                    distinctCommoditiesCount: marketCommodities.filter(Boolean).length
                }
            }
        });
    } catch (err) {
        console.error('Issue Monitoring Overview Error:', err);
        return res.status(500).json({ success: false, message: 'Server error computing issue monitoring overview.' });
    }
});

/**
 * GET /api/admin/reports-insights/overview?range=7d|30d|90d
 * Unified Agricultural Reports & Insights overview aggregating reports, activitylogs,
 * apimetricbuckets, users, systemmodules, and agricultural domain collections.
 */
router.get('/reports-insights/overview', protectAdmin, async (req, res) => {
    try {
        const ApiMetricBucket = require('../models/ApiMetricBucket');
        const MarketPrice = require('../models/MarketPrice');

        const allowedRanges = { '7d': 7, '30d': 30, '90d': 90 };
        const range = req.query.range ? String(req.query.range).trim() : '30d';

        if (!Object.prototype.hasOwnProperty.call(allowedRanges, range)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid range parameter. Supported values: 7d, 30d, 90d.'
            });
        }

        const numDays = allowedRanges[range];
        const now = new Date();
        const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (numDays - 1)));
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        const [
            registeredModules,
            usersList,
            recentFarmerLogs30d,
            activityInPeriodAgg,
            apiInPeriodAgg,
            savedReportsTotal,
            savedReportsPeriodList,
            savedReportsTrendAgg,
            cropRecTotal,
            cropRecPeriodTotal,
            cropRecTrendAgg,
            fertRecTotal,
            fertRecPeriodTotal,
            fertRecTrendAgg,
            detTotal,
            detPeriodTotal,
            detTrendAgg,
            chatTotal,
            chatPeriodTotal,
            chatTrendAgg,
            marketTotal
        ] = await Promise.all([
            SystemModule.find({}, 'moduleKey name icon category status farmerAccess isCore sortOrder').sort({ sortOrder: 1 }).lean(),
            User.find({}, '_id role district createdAt').lean(),
            ActivityLog.aggregate([
                { $match: { createdAt: { $gte: thirtyDaysAgo }, userId: { $ne: null } } },
                { $group: { _id: '$userId', lastActivityAt: { $max: '$createdAt' } } }
            ]),
            ActivityLog.aggregate([
                { $match: { createdAt: { $gte: startDate } } },
                {
                    $group: {
                        _id: {
                            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                            module: '$module'
                        },
                        count: { $sum: 1 },
                        withUserCount: { $sum: { $cond: [{ $ne: ['$userId', null] }, 1, 0] } },
                        userIds: { $addToSet: '$userId' }
                    }
                }
            ]),
            ApiMetricBucket.aggregate([
                { $match: { timeBucket: { $gte: startDate } } },
                {
                    $group: {
                        _id: {
                            date: { $dateToString: { format: '%Y-%m-%d', date: '$timeBucket' } },
                            moduleKey: '$moduleKey'
                        },
                        totalRequests: { $sum: '$totalRequests' },
                        successfulRequests: { $sum: '$successfulRequests' }
                    }
                }
            ]),
            Report.countDocuments({}),
            Report.find({}, '_id cropName createdAt updatedAt').sort({ createdAt: -1 }).limit(20).lean(),
            Report.aggregate([
                { $match: { createdAt: { $gte: startDate } } },
                { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }
            ]),
            CropRecommendation.countDocuments({}),
            CropRecommendation.countDocuments({ createdAt: { $gte: startDate } }),
            CropRecommendation.aggregate([
                { $match: { createdAt: { $gte: startDate } } },
                { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }
            ]),
            FertilizerRecommendation.countDocuments({}),
            FertilizerRecommendation.countDocuments({ date: { $gte: startDate } }),
            FertilizerRecommendation.aggregate([
                { $match: { date: { $gte: startDate } } },
                { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, count: { $sum: 1 } } }
            ]),
            Detection.countDocuments({}),
            Detection.countDocuments({ date: { $gte: startDate } }),
            Detection.aggregate([
                { $match: { date: { $gte: startDate } } },
                { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, count: { $sum: 1 } } }
            ]),
            Chat.countDocuments({}),
            Chat.countDocuments({ timestamp: { $gte: startDate } }),
            Chat.aggregate([
                { $match: { timestamp: { $gte: startDate } } },
                { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } }, count: { $sum: 1 } } }
            ]),
            MarketPrice.countDocuments({})
        ]);

        // Date keys for UTC trend
        const dateKeys = [];
        const trendMap = new Map();
        for (let i = 0; i < numDays; i++) {
            const d = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
            const iso = d.toISOString().slice(0, 10);
            dateKeys.push(iso);
            trendMap.set(iso, {
                date: iso,
                label: d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', timeZone: 'UTC' }),
                savedReports: 0,
                cropRecommendations: 0,
                fertilizerRecommendations: 0,
                diseaseDetections: 0,
                userActivities: 0,
                aiChats: 0,
                apiRequests: 0
            });
        }

        const fillTrend = (agg, field) => {
            for (const row of agg) {
                if (row._id && trendMap.has(row._id)) {
                    trendMap.get(row._id)[field] += Number(row.count) || 0;
                }
            }
        };
        fillTrend(savedReportsTrendAgg, 'savedReports');
        fillTrend(cropRecTrendAgg, 'cropRecommendations');
        fillTrend(fertRecTrendAgg, 'fertilizerRecommendations');
        fillTrend(detTrendAgg, 'diseaseDetections');
        fillTrend(chatTrendAgg, 'aiChats');

        // Map SystemModule names/keys for joining ActivityLog & ApiMetricBucket
        const moduleByKey = new Map();
        const moduleByLowerName = new Map();
        for (const m of registeredModules) {
            moduleByKey.set(m.moduleKey, m);
            moduleByLowerName.set((m.name || '').toLowerCase(), m);
        }
        // Known ActivityLog module label aliases to registered moduleKey
        const ACTIVITY_MODULE_ALIASES = {
            'govt schemes': 'govt-schemes',
            'crop calendar': 'crop-calendar',
            'harvest & post-harvest': 'harvest-management',
            'agricultural waste': 'agricultural-waste',
            'smart report': 'smart-farmer-report'
        };

        const moduleSummaryMap = new Map();
        const ensureSummaryEntry = (key, name, icon, category, isRegistered) => {
            if (!moduleSummaryMap.has(key)) {
                moduleSummaryMap.set(key, {
                    moduleKey: key,
                    moduleName: name,
                    icon: icon || '📦',
                    category: category || 'Unmapped',
                    isRegistered,
                    distinctUserIds: new Set(),
                    activityCount: 0,
                    apiRequestCount: 0,
                    apiSuccessCount: 0,
                    dailyMap: new Map()
                });
            }
            return moduleSummaryMap.get(key);
        };

        for (const m of registeredModules) {
            ensureSummaryEntry(m.moduleKey, m.name, m.icon, m.category, true);
        }

        let totalPeriodActivities = 0;
        let userWiseActivityReports = 0;
        const distinctPeriodUsers = new Set();

        for (const row of activityInPeriodAgg) {
            const dateStr = row._id?.date;
            const rawModName = (row._id?.module || 'Unmapped').trim();
            const count = Number(row.count) || 0;
            const withUser = Number(row.withUserCount) || 0;

            totalPeriodActivities += count;
            userWiseActivityReports += withUser;
            if (dateStr && trendMap.has(dateStr)) {
                trendMap.get(dateStr).userActivities += count;
            }

            const lower = rawModName.toLowerCase();
            const aliasKey = ACTIVITY_MODULE_ALIASES[lower];
            const matchedMod = (aliasKey ? moduleByKey.get(aliasKey) : null) || moduleByLowerName.get(lower);

            const entry = matchedMod
                ? ensureSummaryEntry(matchedMod.moduleKey, matchedMod.name, matchedMod.icon, matchedMod.category, true)
                : ensureSummaryEntry(`unmapped:${lower}`, rawModName, '📌', 'Unmapped / Platform Activity', false);

            entry.activityCount += count;
            if (dateStr) {
                entry.dailyMap.set(dateStr, (entry.dailyMap.get(dateStr) || 0) + count);
            }
            if (Array.isArray(row.userIds)) {
                for (const uid of row.userIds) {
                    if (uid) {
                        const s = String(uid);
                        entry.distinctUserIds.add(s);
                        distinctPeriodUsers.add(s);
                    }
                }
            }
        }

        let totalPeriodApiRequests = 0;
        for (const row of apiInPeriodAgg) {
            const dateStr = row._id?.date;
            const modKey = row._id?.moduleKey || 'unmapped';
            const reqCount = Number(row.totalRequests) || 0;
            const succCount = Number(row.successfulRequests) || 0;

            totalPeriodApiRequests += reqCount;
            if (dateStr && trendMap.has(dateStr)) {
                trendMap.get(dateStr).apiRequests += reqCount;
            }

            const matchedMod = moduleByKey.get(modKey);
            const entry = matchedMod
                ? ensureSummaryEntry(matchedMod.moduleKey, matchedMod.name, matchedMod.icon, matchedMod.category, true)
                : ensureSummaryEntry(modKey, modKey, '📊', 'Platform / Unmapped Telemetry', false);

            entry.apiRequestCount += reqCount;
            entry.apiSuccessCount += succCount;
        }

        const moduleSummary = Array.from(moduleSummaryMap.values()).map(e => ({
            moduleKey: e.moduleKey,
            moduleName: e.moduleName,
            icon: e.icon,
            category: e.category,
            isRegistered: e.isRegistered,
            distinctActiveUsers: e.distinctUserIds.size,
            activityCount: e.activityCount,
            apiRequestCount: e.apiRequestCount,
            apiSuccessRate: e.apiRequestCount > 0
                ? Number(((e.apiSuccessCount / e.apiRequestCount) * 100).toFixed(1))
                : null,
            usagePercentage: totalPeriodActivities > 0
                ? Number(((e.activityCount / totalPeriodActivities) * 100).toFixed(1))
                : 0,
            usageDenominator: 'totalPeriodActivities',
            dailyTrend: dateKeys.map(dk => e.dailyMap.get(dk) || 0)
        })).sort((a, b) => (b.activityCount - a.activityCount) || (b.apiRequestCount - a.apiRequestCount));

        const topModules = moduleSummary.slice(0, 5);

        // User-wise Engagement
        const roleCounts = {};
        const farmers = [];
        let missingDistrictFarmers = 0;
        for (const u of usersList) {
            const r = u.role || 'Unknown';
            roleCounts[r] = (roleCounts[r] || 0) + 1;
            if (r === 'Farmer') {
                farmers.push(u);
                if (!u.district || !String(u.district).trim()) {
                    missingDistrictFarmers += 1;
                }
            }
        }

        const farmerActMap = new Map();
        for (const row of recentFarmerLogs30d) {
            farmerActMap.set(String(row._id), row.lastActivityAt);
        }
        let activeFarmers30d = 0;
        let inactiveFarmers30d = 0;
        let newFarmers30d = 0;
        for (const f of farmers) {
            if (f.createdAt && new Date(f.createdAt) >= thirtyDaysAgo) newFarmers30d += 1;
            const lastSeen = farmerActMap.get(String(f._id)) || f.createdAt;
            if (lastSeen && new Date(lastSeen) >= thirtyDaysAgo) activeFarmers30d += 1;
            else inactiveFarmers30d += 1;
        }

        const savedReportsInPeriod = savedReportsPeriodList.filter(r => r.createdAt && new Date(r.createdAt) >= startDate).length;

        return res.json({
            success: true,
            hasData: totalPeriodActivities > 0 || totalPeriodApiRequests > 0 || savedReportsTotal > 0,
            range,
            days: numDays,
            dateRange: {
                startDate: startDate.toISOString(),
                endDate: now.toISOString()
            },
            overview: {
                countingBasis: 'savedReports counts strictly documents in the reports collection; userWiseActivityReports and moduleWiseActivityReports come from ActivityLog in the selected UTC range; API requests come from ApiMetricBucket.',
                totalUsers: usersList.length,
                totalModules: registeredModules.length,
                activeModules: registeredModules.filter(m => m.status === 'Active').length,
                savedReports: savedReportsTotal,
                savedReportsInPeriod,
                userWiseActivityReports,
                distinctActiveUsersInPeriod: distinctPeriodUsers.size,
                moduleWiseActivityReports: totalPeriodActivities,
                totalPeriodApiRequests,
                selectedReportPeriod: `Last ${numDays} Days`
            },
            moduleSummary,
            userEngagement: {
                totalUsersByRole: roleCounts,
                totalFarmers: farmers.length,
                activeFarmers30d,
                inactiveFarmers30d,
                newFarmers30d,
                missingDistrictFarmers,
                totalActivitiesInPeriod: totalPeriodActivities,
                engagementDistribution: [
                    { label: 'Active Farmers (30d)', count: activeFarmers30d },
                    { label: 'Inactive Farmers (30d)', count: inactiveFarmers30d }
                ]
            },
            reportTrend: Array.from(trendMap.values()),
            topModules,
            domainDistribution: {
                cropRecommendations: { total: cropRecTotal, inPeriod: cropRecPeriodTotal },
                fertilizerRecommendations: { total: fertRecTotal, inPeriod: fertRecPeriodTotal },
                diseaseDetections: { total: detTotal, inPeriod: detPeriodTotal },
                marketPriceRecords: { total: marketTotal },
                aiChats: { total: chatTotal, inPeriod: chatPeriodTotal },
                savedReports: { total: savedReportsTotal, inPeriod: savedReportsInPeriod }
            },
            savedReports: savedReportsPeriodList,
            dataAvailability: {
                yearlySupported: false,
                historicalSpanStart: '2026-08-27',
                savedReportsCount: savedReportsTotal,
                userLevelAdvisoryAttribution: false,
                notes: 'CropRecommendation, FertilizerRecommendation, Detection, and Chat records do not store userId; user-wise attribution is derived strictly from ActivityLog.'
            }
        });
    } catch (err) {
        console.error('Reports & Insights Overview Error:', err);
        return res.status(500).json({ success: false, message: 'Server error computing agricultural reports overview.' });
    }
});

/**
 * GET /api/admin/alert-summary
 * Returns overview statistics of active and resolved incidents.
 */
router.get('/alert-summary', protectAdmin, async (req, res) => {
    try {
        const [openCount, ackCount, resolvedCount, criticalCount, warningCount, totalCount, latestActive] = await Promise.all([
            SystemIncident.countDocuments({ status: 'Open' }),
            SystemIncident.countDocuments({ status: 'Acknowledged' }),
            SystemIncident.countDocuments({ status: 'Resolved' }),
            SystemIncident.countDocuments({ status: { $in: ['Open', 'Acknowledged'] }, severity: 'Critical' }),
            SystemIncident.countDocuments({ status: { $in: ['Open', 'Acknowledged'] }, severity: 'Warning' }),
            SystemIncident.countDocuments({}),
            SystemIncident.findOne({ status: { $in: ['Open', 'Acknowledged'] } }).sort({ severity: 1, createdAt: -1 })
        ]);

        res.json({
            success: true,
            summary: {
                open: openCount,
                acknowledged: ackCount,
                resolved: resolvedCount,
                critical: criticalCount,
                warning: warningCount,
                total: totalCount,
                activeTotal: openCount + ackCount,
                openIncidents: openCount,
                acknowledgedIncidents: ackCount,
                resolvedIncidents: resolvedCount,
                criticalIncidents: criticalCount,
                warningIncidents: warningCount,
                totalIncidents: totalCount,
                activeIncidents: openCount + ackCount
            },
            latestActiveIncident: latestActive || null
        });
    } catch (err) {
        console.error('Alert Summary Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving alert summary.' });
    }
});

/**
 * GET /api/admin/incidents
 * Returns filtered, paginated list of operational incidents (newest first).
 */
router.get('/incidents', protectAdmin, async (req, res) => {
    try {
        const { status, severity, category, module: affectedModule, page = 1, limit = 20, search } = req.query;
        const query = {};

        if (status && status !== 'all') {
            query.status = status;
        }
        if (severity && severity !== 'all') {
            query.severity = severity;
        }
        if (category && category !== 'all') {
            query.category = category;
        }
        if (affectedModule && affectedModule !== 'all') {
            query.affectedModule = affectedModule;
        }
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { affectedModule: { $regex: search, $options: 'i' } },
                { incidentKey: { $regex: search, $options: 'i' } }
            ];
        }

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        const [total, incidents] = await Promise.all([
            SystemIncident.countDocuments(query),
            SystemIncident.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum)
        ]);

        res.json({
            success: true,
            total,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(total / limitNum) || 1,
            data: incidents
        });
    } catch (err) {
        console.error('Get Incidents Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving incidents.' });
    }
});

/**
 * GET /api/admin/incidents/:id
 * Returns single incident details.
 */
router.get('/incidents/:id', protectAdmin, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid incident ID format.' });
        }
        const incident = await SystemIncident.findById(req.params.id);
        if (!incident) {
            return res.status(404).json({ success: false, message: 'Incident not found.' });
        }
        res.json({ success: true, data: incident });
    } catch (err) {
        console.error('Get Incident By ID Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving incident.' });
    }
});

/**
 * GET /api/admin/incidents/:id/contributing-events
 * Returns the genuine SecurityEvent records that triggered this security incident.
 */
router.get('/incidents/:id/contributing-events', protectAdmin, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid incident ID format.' });
        }
        const incident = await SystemIncident.findById(req.params.id);
        if (!incident) {
            return res.status(404).json({ success: false, message: 'Incident not found.' });
        }
        const eventIds = incident.metadata?.contributingEventIds || [];
        if (!Array.isArray(eventIds) || eventIds.length === 0) {
            return res.json({ success: true, count: 0, data: [] });
        }
        const rawEvents = await SecurityEvent.find({ _id: { $in: eventIds } })
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();
        const { sanitizeEventDocument } = require('../services/securityMonitoringService');
        const sanitized = rawEvents.map(e => sanitizeEventDocument(e, { maskEmails: true }));
        res.json({
            success: true,
            incidentId: incident._id,
            incidentKey: incident.incidentKey,
            count: sanitized.length,
            data: sanitized
        });
    } catch (err) {
        console.error('Get Contributing Events Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving contributing security events.' });
    }
});

/**
 * POST /api/admin/incidents/:id/acknowledge
 * Acknowledges an active incident by an authenticated administrator.
 */
router.post('/incidents/:id/acknowledge', protectAdmin, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid incident ID format.' });
        }
        const incident = await acknowledgeIncident(req.params.id, req.user);

        await logAdminAudit(req, {
            action: 'ACKNOWLEDGE_INCIDENT',
            targetType: 'SystemIncident',
            targetId: incident._id,
            targetName: incident.title,
            newValues: { status: 'Acknowledged', acknowledgedBy: req.user.name }
        });

        res.json({ success: true, data: incident, message: 'Incident acknowledged successfully.' });
    } catch (err) {
        console.error('Acknowledge Incident Error:', err);
        res.status(400).json({ success: false, message: err.message || 'Error acknowledging incident.' });
    }
});

/**
 * POST /api/admin/incidents/:id/resolve
 * Resolves an active incident with required resolution note.
 */
router.post('/incidents/:id/resolve', protectAdmin, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid incident ID format.' });
        }
        const { resolutionNote } = req.body;
        if (!resolutionNote || typeof resolutionNote !== 'string' || resolutionNote.trim().length === 0) {
            return res.status(400).json({ success: false, message: 'A valid resolution note is required to resolve an incident.' });
        }

        const result = await resolveIncident(req.params.id, {
            actorId: req.user._id || req.user.id,
            actorName: req.user.name || 'System Administrator',
            actorRole: req.user.role || 'Admin',
            isSystem: false,
            resolutionNote: resolutionNote.trim()
        });

        await logAdminAudit(req, {
            action: 'RESOLVE_INCIDENT',
            targetType: 'SystemIncident',
            targetId: result.incident._id,
            targetName: result.incident.title,
            newValues: { status: 'Resolved', resolutionNote: resolutionNote.trim(), resolvedBy: req.user.name }
        });

        res.json({ success: true, data: result.incident, message: 'Incident marked as resolved.' });
    } catch (err) {
        console.error('Resolve Incident Error:', err);
        res.status(400).json({ success: false, message: err.message || 'Error resolving incident.' });
    }
});

/**
 * GET /api/admin/incidents/:id/events
 * Returns append-only lifecycle event trail for this incident.
 */
router.get('/incidents/:id/events', protectAdmin, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid incident ID format.' });
        }
        const events = await SystemIncidentEvent.find({ incidentId: req.params.id }).sort({ createdAt: 1 });
        res.json({ success: true, data: events });
    } catch (err) {
        console.error('Get Incident Events Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving incident events.' });
    }
});

/**
 * GET /api/admin/alert-rules
 * Returns configured alert rules.
 */
router.get('/alert-rules', protectAdmin, async (req, res) => {
    try {
        const rules = await SystemAlertRule.find({}).sort({ category: 1, createdAt: 1 });
        res.json({ success: true, data: rules });
    } catch (err) {
        console.error('Get Alert Rules Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving alert rules.' });
    }
});

/**
 * PUT /api/admin/alert-rules/:id
 * Updates an alert rule configuration with validation and audit logging.
 */
router.put('/alert-rules/:id', protectAdmin, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid rule ID format.' });
        }
        const rule = await SystemAlertRule.findById(req.params.id);
        if (!rule) {
            return res.status(404).json({ success: false, message: 'Alert rule not found.' });
        }

        const previousValues = {
            threshold: rule.threshold,
            enabled: rule.enabled,
            severity: rule.severity,
            observationWindowMinutes: rule.observationWindowMinutes,
            minimumRequestCount: rule.minimumRequestCount,
            consecutiveBreaches: rule.consecutiveBreaches
        };

        const { threshold, enabled, severity, observationWindowMinutes, minimumRequestCount, consecutiveBreaches, cooldownMinutes } = req.body;

        if (threshold !== undefined) {
            if (typeof threshold !== 'number' || isNaN(threshold) || threshold < 0) {
                return res.status(400).json({ success: false, message: 'Threshold must be a non-negative number.' });
            }
            rule.threshold = threshold;
        }

        if (enabled !== undefined) {
            rule.enabled = Boolean(enabled);
        }

        if (severity !== undefined) {
            const validSeverities = ['Critical', 'Warning', 'Informational'];
            if (!validSeverities.includes(severity)) {
                return res.status(400).json({ success: false, message: `Severity must be one of: ${validSeverities.join(', ')}` });
            }
            rule.severity = severity;
        }

        if (observationWindowMinutes !== undefined) {
            if (typeof observationWindowMinutes !== 'number' || observationWindowMinutes < 1) {
                return res.status(400).json({ success: false, message: 'Observation window must be at least 1 minute.' });
            }
            rule.observationWindowMinutes = observationWindowMinutes;
        }

        if (minimumRequestCount !== undefined) {
            if (typeof minimumRequestCount !== 'number' || minimumRequestCount < 0) {
                return res.status(400).json({ success: false, message: 'Minimum request count must be at least 0.' });
            }
            rule.minimumRequestCount = minimumRequestCount;
        }

        if (consecutiveBreaches !== undefined) {
            if (typeof consecutiveBreaches !== 'number' || consecutiveBreaches < 1) {
                return res.status(400).json({ success: false, message: 'Consecutive breaches must be at least 1.' });
            }
            rule.consecutiveBreaches = consecutiveBreaches;
        }

        if (cooldownMinutes !== undefined) {
            if (typeof cooldownMinutes !== 'number' || cooldownMinutes < 1) {
                return res.status(400).json({ success: false, message: 'Cooldown minutes must be at least 1.' });
            }
            rule.cooldownMinutes = cooldownMinutes;
        }

        rule.updatedBy = req.user?.name || 'Admin';
        await rule.save();

        await logAdminAudit(req, {
            action: 'UPDATE_ALERT_RULE',
            targetType: 'SystemAlertRule',
            targetId: rule._id,
            targetName: rule.name,
            previousValues,
            newValues: {
                threshold: rule.threshold,
                enabled: rule.enabled,
                severity: rule.severity,
                observationWindowMinutes: rule.observationWindowMinutes,
                minimumRequestCount: rule.minimumRequestCount,
                consecutiveBreaches: rule.consecutiveBreaches
            }
        });

        res.json({ success: true, data: rule, message: 'Alert rule updated successfully.' });
    } catch (err) {
        console.error('Update Alert Rule Error:', err);
        res.status(500).json({ success: false, message: err.message || 'Server error updating alert rule.' });
    }
});

// ==========================================
// PHASE 5.4: SECURITY EVENT MONITORING & ADMINISTRATION APIS
// ==========================================
const {
    getSecurityEventSummary,
    getSecurityEventsList,
    getSecurityEventById,
    getSecurityEventStats
} = require('../services/securityMonitoringService');

/**
 * GET /api/admin/security-events/summary
 * Live aggregated security event metrics (last 24h, 7d, 30d, failed logins, etc.)
 */
router.get('/security-events/summary', protectAdmin, async (req, res) => {
    try {
        const summary = await getSecurityEventSummary();
        res.json({ success: true, data: summary });
    } catch (err) {
        console.error('[AdminRoutes] Security Event Summary Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving security summary.' });
    }
});

/**
 * GET /api/admin/security-events/stats
 * Time-series trend and categorical distributions
 */
router.get('/security-events/stats', protectAdmin, async (req, res) => {
    try {
        const timeRange = req.query.timeRange || '24h';
        const validRanges = ['24h', '7d', '30d'];
        if (!validRanges.includes(timeRange)) {
            return res.status(400).json({ success: false, message: 'Invalid timeRange. Allowed values: 24h, 7d, 30d.' });
        }
        const stats = await getSecurityEventStats({ timeRange });
        res.json({ success: true, data: stats });
    } catch (err) {
        console.error('[AdminRoutes] Security Event Stats Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving security statistics.' });
    }
});

/**
 * GET /api/admin/security-events
 * Filterable, paginated security events listing with masked email privacy
 */
router.get('/security-events', protectAdmin, async (req, res) => {
    try {
        const result = await getSecurityEventsList(req.query);
        res.json({
            success: true,
            data: result.events,
            pagination: result.pagination
        });
    } catch (err) {
        const isClientError = err.message && (
            err.message.includes('Invalid') ||
            err.message.includes('parameter') ||
            err.message.includes('range')
        );
        if (isClientError) {
            return res.status(400).json({ success: false, message: err.message });
        }
        console.error('[AdminRoutes] Security Events Listing Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving security events list.' });
    }
});

/**
 * GET /api/admin/security-events/:id
 * Retrieve single event detail for authorized administrators
 */
router.get('/security-events/:id', protectAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const event = await getSecurityEventById(id);
        if (!event) {
            return res.status(404).json({ success: false, message: 'Security event not found.' });
        }
        res.json({ success: true, data: event });
    } catch (err) {
        if (err.message && err.message.includes('Invalid event ID format')) {
            return res.status(400).json({ success: false, message: err.message });
        }
        console.error('[AdminRoutes] Security Event Detail Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving security event details.' });
    }
});

/**
 * GET /api/admin/farmers/monitoring
 * Comprehensive Farmer Activity Monitoring for System Administration
 */
router.get('/farmers/monitoring', protectAdmin, async (req, res) => {
    try {
        const { farmerId, module: selectedModule, status, search, fromDate, toDate, limit = 50, page = 1 } = req.query;

        // 1. Fetch all registered farmers from MongoDB
        const farmers = await User.find({ role: 'Farmer' }).sort({ createdAt: -1 }).lean();

        // The four target farmers designated in project requirements
        const TARGET_EMAILS = [
            'sakthisenthil9288@gmail.com',
            'sansikasanja@gmail.com',
            'sudharskeerthi05@gmail.com',
            'vishnupriya3011ks@gmail.com'
        ];

        // Compute real, genuine metrics for each farmer
        const farmerMetrics = await Promise.all(farmers.map(async (farmer) => {
            const fId = farmer._id;
            const fEmail = farmer.email;

            const actFilter = {
                $or: [
                    { userId: fId },
                    { userEmail: fEmail }
                ]
            };

            const totalActivities = await ActivityLog.countDocuments(actFilter);
            const distinctModules = await ActivityLog.distinct('module', actFilter);
            
            const lastActDoc = await ActivityLog.findOne(actFilter).sort({ createdAt: -1 }).lean();
            const lastLoginDoc = await ActivityLog.findOne({
                ...actFilter,
                $or: [
                    { action: /logged in/i },
                    { module: 'Authentication' }
                ]
            }).sort({ createdAt: -1 }).lean();

            // Distinct module counts
            const detectionsCount = await Detection.countDocuments({ userId: fId });
            const cropRecsCount = await CropRecommendation.countDocuments({ userId: fId });
            const fertRecsCount = await FertilizerRecommendation.countDocuments({ userId: fId });
            const chatsCount = await Chat.countDocuments({ userId: fId });

            const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            const lastSeenDate = lastActDoc?.createdAt || lastLoginDoc?.createdAt || farmer.createdAt;
            const isActive = lastSeenDate && new Date(lastSeenDate) >= thirtyDaysAgo;

            return {
                _id: fId,
                farmerId: farmer.farmerId || '',
                name: farmer.name,
                email: farmer.email,
                role: farmer.role || 'Farmer',
                district: farmer.district || farmer.farmDetails?.district || '',
                village: farmer.village || farmer.farmDetails?.village || '',
                mobile: farmer.mobile || '',
                farmDetails: {
                    mainCrops: Array.isArray(farmer.farmDetails?.mainCrops) ? farmer.farmDetails.mainCrops : []
                },
                createdAt: farmer.createdAt,
                updatedAt: farmer.updatedAt || null,
                lastLogin: lastLoginDoc ? lastLoginDoc.createdAt : null,
                lastActivity: lastActDoc ? lastActDoc.createdAt : null,
                totalActivities,
                modulesAccessed: distinctModules,
                accountStatus: isActive ? 'Active' : 'Inactive',
                isTargetFarmer: TARGET_EMAILS.includes((farmer.email || '').toLowerCase()),
                records: {
                    detections: detectionsCount,
                    cropRecommendations: cropRecsCount,
                    fertilizerRecommendations: fertRecsCount,
                    chats: chatsCount
                }
            };
        }));

        // Prioritize target farmers first
        farmerMetrics.sort((a, b) => {
            if (a.isTargetFarmer && !b.isTargetFarmer) return -1;
            if (!a.isTargetFarmer && b.isTargetFarmer) return 1;
            return new Date(b.createdAt) - new Date(a.createdAt);
        });

        // 2. Compute authentic usage statistics across all 8 modules
        const EIGHT_MODULES = [
            { key: 'crop-disease-detector', name: 'Crop Disease Detector', icon: '🌿' },
            { key: 'crop-recommendation', name: 'Crop Recommendation', icon: '🌱' },
            { key: 'fertilizer-recommendation', name: 'Fertilizer Recommendation', icon: '🧪' },
            { key: 'weather-updates', name: 'Weather Updates', icon: '☀️' },
            { key: 'govt-schemes', name: 'Govt Schemes', icon: '🏛️' },
            { key: 'ai-assistant', name: 'AI Assistant', icon: '🤖' },
            { key: 'market-insights', name: 'Market & Price Insights', icon: '📊' },
            { key: 'product-recommendation', name: 'Product Recommendation', icon: '🛒' }
        ];

        const moduleAnalytics = await Promise.all(EIGHT_MODULES.map(async (mod) => {
            const total = await ActivityLog.countDocuments({ module: mod.name });
            const success = await ActivityLog.countDocuments({ module: mod.name, status: 'Success' });
            const failed = await ActivityLog.countDocuments({ module: mod.name, status: { $ne: 'Success' } });
            const uniqueFarmers = (await ActivityLog.distinct('userId', { module: mod.name, userId: { $ne: null } })).length;

            return {
                key: mod.key,
                name: mod.name,
                icon: mod.icon,
                total,
                success,
                failed,
                uniqueFarmers
            };
        }));

        // 3. Filtered Activity Log Stream
        const filter = {};
        if (farmerId && farmerId !== 'all') {
            if (mongoose.Types.ObjectId.isValid(farmerId)) {
                filter.$or = [
                    { userId: new mongoose.Types.ObjectId(farmerId) },
                    { userEmail: farmerId }
                ];
            } else {
                filter.userEmail = farmerId;
            }
        }
        if (selectedModule && selectedModule !== 'all') {
            filter.module = selectedModule;
        }
        if (status && status !== 'all') {
            filter.status = status;
        }
        if (fromDate || toDate) {
            filter.createdAt = {};
            if (fromDate) filter.createdAt.$gte = new Date(fromDate);
            if (toDate) filter.createdAt.$lte = new Date(new Date(toDate).setHours(23, 59, 59, 999));
        }
        if (search && search.trim()) {
            const s = search.trim();
            filter.$or = [
                { userName: new RegExp(s, 'i') },
                { userEmail: new RegExp(s, 'i') },
                { action: new RegExp(s, 'i') }
            ];
        }

        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 50;
        const skipNum = (pageNum - 1) * limitNum;

        const totalLogs = await ActivityLog.countDocuments(filter);
        const recentActivities = await ActivityLog.find(filter)
            .sort({ createdAt: -1 })
            .skip(skipNum)
            .limit(limitNum)
            .lean();

        const UserSession = require('../models/UserSession');
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const [totalUsersCount, activeSessionsCount] = await Promise.all([
            User.countDocuments({}),
            UserSession.countDocuments({ revokedAt: null, expiresAt: { $gt: new Date() } })
        ]);
        const districtDistribution = {};
        for (const fm of farmerMetrics) {
            const dKey = fm.district || 'Unspecified';
            districtDistribution[dKey] = (districtDistribution[dKey] || 0) + 1;
        }
        const farmerSummary = {
            totalFarmers: farmerMetrics.length,
            newRegistrations30d: farmerMetrics.filter(f => f.createdAt && new Date(f.createdAt) >= thirtyDaysAgo).length,
            activeFarmers30d: farmerMetrics.filter(f => f.accountStatus === 'Active').length,
            inactiveFarmers30d: farmerMetrics.filter(f => f.accountStatus === 'Inactive').length,
            totalUsers: totalUsersCount,
            activeSessionsCount,
            districtDistribution
        };

        res.json({
            success: true,
            timestamp: new Date(),
            farmerSummary,
            farmers: farmerMetrics,
            targetFarmers: farmerMetrics.filter(f => f.isTargetFarmer),
            moduleAnalytics,
            recentActivities,
            pagination: {
                totalLogs,
                page: pageNum,
                limit: limitNum,
                totalPages: Math.ceil(totalLogs / limitNum) || 1
            }
        });

    } catch (err) {
        console.error('[AdminRoutes] Farmer Monitoring Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving farmer activity monitoring data.' });
    }
});

/**
 * GET /api/admin/farmers/:farmerId/analysis
 * Deep Individual Farmer Analysis for System Administration
 */
router.get('/farmers/:farmerId/analysis', protectAdmin, async (req, res) => {
    try {
        const { farmerId } = req.params;
        let farmer = null;

        if (mongoose.Types.ObjectId.isValid(farmerId)) {
            farmer = await User.findById(farmerId).select(SAFE_USER_PROJECTION).lean();
        }
        if (!farmer) {
            farmer = await User.findOne({ email: farmerId }).select(SAFE_USER_PROJECTION).lean();
        }
        if (!farmer) {
            return res.status(404).json({ success: false, message: 'Farmer account not found in database.' });
        }

        const fId = farmer._id;
        const fEmail = farmer.email;

        const actFilter = {
            $or: [
                { userId: fId },
                { userEmail: fEmail }
            ]
        };

        // 1. Module-by-module breakdown counts
        const modAggregation = await ActivityLog.aggregate([
            { $match: actFilter },
            { $group: { _id: '$module', count: { $sum: 1 }, lastUsed: { $max: '$createdAt' } } }
        ]);
        const moduleBreakdown = {};
        modAggregation.forEach(m => {
            moduleBreakdown[m._id] = { count: m.count, lastUsed: m.lastUsed };
        });

        // 2. Specific Entity Records
        const detections = await Detection.find({ userId: fId }).sort({ createdAt: -1 }).limit(10).lean();
        const cropRecs = await CropRecommendation.find({ userId: fId }).sort({ createdAt: -1 }).limit(10).lean();
        const fertRecs = await FertilizerRecommendation.find({ userId: fId }).sort({ createdAt: -1 }).limit(10).lean();
        const chats = await Chat.find({ userId: fId }).sort({ timestamp: -1 }).limit(10).lean();

        // 3. Chronological Activity Log stream
        const activities = await ActivityLog.find(actFilter).sort({ createdAt: -1 }).limit(50).lean();

        res.json({
            success: true,
            farmer,
            moduleBreakdown,
            activities,
            detections,
            cropRecommendations: cropRecs,
            fertilizerRecommendations: fertRecs,
            chats,
            summary: {
                totalActivities: activities.length,
                totalDetections: detections.length,
                totalCropRecs: cropRecs.length,
                totalFertRecs: fertRecs.length,
                totalChats: chats.length
            }
        });

    } catch (err) {
        console.error('[AdminRoutes] Farmer Analysis Error:', err);
        res.status(500).json({ success: false, message: 'Server error retrieving individual farmer analysis.' });
    }
});

module.exports = router;