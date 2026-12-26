const mongoose = require('mongoose');
const SecurityEvent = require('../models/SecurityEvent');
const { sanitizeMetadata } = require('./securityEventService');
const { EVENT_CATEGORIES, SECURITY_EVENT_TYPES, SEVERITY_LEVELS } = require('../constants/securityEvents');

/**
 * Maps an eventType to a human-readable high-level category
 */
function getEventCategory(eventType) {
    if (!eventType) return 'Unclassified';
    for (const [cat, types] of Object.entries(EVENT_CATEGORIES)) {
        if (types.includes(eventType)) {
            switch (cat) {
                case 'AUTHENTICATION': return 'Authentication';
                case 'SESSION_MANAGEMENT': return 'Session Management';
                case 'TOKEN_VALIDATION': return 'Token Validation';
                case 'ACCESS_CONTROL': return 'Access Control';
                case 'ACCOUNT_SECURITY': return 'Account Security';
                case 'ADMIN_GOVERNANCE': return 'Administrator Security';
                case 'RATE_LIMITING': return 'Rate Limiting';
                default: return 'General Security';
            }
        }
    }
    return 'Unclassified';
}

/**
 * Masks an email address for privacy in listing views (e.g. j***e@example.com).
 * Preserves the domain and first/last letter of username where possible.
 */
function maskEmail(email) {
    if (!email || typeof email !== 'string') return null;
    const parts = email.trim().split('@');
    if (parts.length !== 2) return '***';
    const [user, domain] = parts;
    if (user.length <= 2) {
        return `${user[0] || '*'}***@${domain}`;
    }
    return `${user[0]}***${user[user.length - 1]}@${domain}`;
}

/**
 * Safely sanitizes a security event document for administrator API consumption.
 */
function sanitizeEventDocument(doc, { maskEmails = false } = {}) {
    if (!doc) return null;
    const obj = doc.toObject ? doc.toObject() : { ...doc };

    // Clean metadata
    obj.metadata = sanitizeMetadata(obj.metadata);

    // Apply email masking if requested
    if (maskEmails) {
        if (obj.actorEmail) obj.actorEmail = maskEmail(obj.actorEmail);
        if (obj.targetEmail) obj.targetEmail = maskEmail(obj.targetEmail);
    }

    // Attach derived category
    obj.category = getEventCategory(obj.eventType);

    return obj;
}

/**
 * Computes live security summary metrics from actual SecurityEvent records.
 */
async function getSecurityEventSummary() {
    const now = new Date();
    const h24Ago = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const d7Ago = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const d30Ago = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
        total24h,
        total7d,
        total30d,
        failedLogins24h,
        lockouts24h,
        invalidTokens24h,
        sessionRevocations24h,
        accessDenied24h,
        rateLimits24h,
        criticalHigh24h,
        latestEvent
    ] = await Promise.all([
        SecurityEvent.countDocuments({ createdAt: { $gte: h24Ago } }),
        SecurityEvent.countDocuments({ createdAt: { $gte: d7Ago } }),
        SecurityEvent.countDocuments({ createdAt: { $gte: d30Ago } }),
        SecurityEvent.countDocuments({
            createdAt: { $gte: h24Ago },
            eventType: { $in: ['LOGIN_FAILURE', 'LOGIN_FAILED'] }
        }),
        SecurityEvent.countDocuments({
            createdAt: { $gte: h24Ago },
            eventType: 'LOGIN_LOCKED'
        }),
        SecurityEvent.countDocuments({
            createdAt: { $gte: h24Ago },
            eventType: 'TOKEN_INVALID'
        }),
        SecurityEvent.countDocuments({
            createdAt: { $gte: h24Ago },
            eventType: { $in: ['SESSION_REVOKED', 'LOGOUT', 'LOGOUT_ALL', 'ALL_SESSIONS_REVOKED'] }
        }),
        SecurityEvent.countDocuments({
            createdAt: { $gte: h24Ago },
            eventType: 'ACCESS_DENIED'
        }),
        SecurityEvent.countDocuments({
            createdAt: { $gte: h24Ago },
            eventType: 'RATE_LIMIT_EXCEEDED'
        }),
        SecurityEvent.countDocuments({
            createdAt: { $gte: h24Ago },
            severity: { $in: ['High', 'Critical'] }
        }),
        SecurityEvent.findOne().sort({ createdAt: -1 }).select('createdAt eventType severity status')
    ]);

    return {
        total24h,
        total7d,
        total30d,
        failedLogins24h,
        lockouts24h,
        invalidTokens24h,
        sessionRevocations24h,
        accessDenied24h,
        rateLimits24h,
        criticalHigh24h,
        latestEvent: latestEvent ? {
            timestamp: latestEvent.createdAt,
            eventType: latestEvent.eventType,
            severity: latestEvent.severity,
            status: latestEvent.status
        } : null,
        monitoringActive: true,
        generatedAt: now
    };
}

/**
 * Queries paginated, filtered SecurityEvent records with server-side validation.
 */
async function getSecurityEventsList(queryParams = {}) {
    let {
        page = 1,
        limit = 25,
        eventType,
        severity,
        status,
        fromDate,
        toDate,
        ipAddress,
        actorId,
        search
    } = queryParams;

    // Validate page
    const pageNum = parseInt(page, 10);
    if (isNaN(pageNum) || pageNum < 1) {
        throw new Error('Invalid page parameter. Must be an integer >= 1.');
    }

    // Validate limit (cap at 100)
    let limitNum = parseInt(limit, 10);
    if (isNaN(limitNum) || limitNum < 1) {
        throw new Error('Invalid limit parameter. Must be an integer between 1 and 100.');
    }
    if (limitNum > 100) {
        limitNum = 100;
    }

    const filter = {};

    // Validate date range
    if (fromDate || toDate) {
        filter.createdAt = {};
        if (fromDate) {
            const parsedFrom = new Date(fromDate);
            if (isNaN(parsedFrom.getTime())) {
                throw new Error('Invalid fromDate parameter. Expected valid ISO date string.');
            }
            filter.createdAt.$gte = parsedFrom;
        }
        if (toDate) {
            const parsedTo = new Date(toDate);
            if (isNaN(parsedTo.getTime())) {
                throw new Error('Invalid toDate parameter. Expected valid ISO date string.');
            }
            // If only date string is provided (YYYY-MM-DD), set to end of day
            if (typeof toDate === 'string' && toDate.length === 10) {
                parsedTo.setHours(23, 59, 59, 999);
            }
            filter.createdAt.$lte = parsedTo;
        }
        if (filter.createdAt.$gte && filter.createdAt.$lte) {
            if (filter.createdAt.$gte > filter.createdAt.$lte) {
                throw new Error('Invalid date range: fromDate cannot be after toDate.');
            }
        }
    }

    // Filter by eventType
    if (eventType && typeof eventType === 'string' && eventType.trim().length > 0 && eventType !== 'all') {
        filter.eventType = eventType.trim();
    }

    // Filter by severity
    if (severity && typeof severity === 'string' && severity.trim().length > 0 && severity !== 'all') {
        const validSeverities = ['Low', 'Medium', 'High', 'Critical'];
        if (validSeverities.includes(severity.trim())) {
            filter.severity = severity.trim();
        }
    }

    // Filter by status
    if (status && typeof status === 'string' && status.trim().length > 0 && status !== 'all') {
        const validStatuses = ['Success', 'Failure', 'Blocked'];
        if (validStatuses.includes(status.trim())) {
            filter.status = status.trim();
        }
    }

    // Filter by IP Address
    if (ipAddress && typeof ipAddress === 'string' && ipAddress.trim().length > 0) {
        filter.ipAddress = ipAddress.trim();
    }

    // Filter by actorId
    if (actorId && typeof actorId === 'string' && actorId.trim().length > 0) {
        if (!mongoose.Types.ObjectId.isValid(actorId.trim())) {
            throw new Error('Invalid actorId parameter. Must be a 24-character hexadecimal ObjectId.');
        }
        filter.actorId = new mongoose.Types.ObjectId(actorId.trim());
    }

    // Search query in reason or actorEmail (sanitized)
    if (search && typeof search === 'string' && search.trim().length > 0) {
        const cleanSearch = search.trim().replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'); // Escape regex specials
        filter.$or = [
            { reason: { $regex: cleanSearch, $options: 'i' } },
            { actorEmail: { $regex: cleanSearch, $options: 'i' } },
            { targetEmail: { $regex: cleanSearch, $options: 'i' } },
            { ipAddress: { $regex: cleanSearch, $options: 'i' } }
        ];
    }

    const skip = (pageNum - 1) * limitNum;

    const [totalEvents, rawEvents] = await Promise.all([
        SecurityEvent.countDocuments(filter),
        SecurityEvent.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum)
            .lean()
    ]);

    const totalPages = Math.ceil(totalEvents / limitNum) || 1;

    const sanitizedEvents = rawEvents.map(e => sanitizeEventDocument(e, { maskEmails: true }));

    return {
        events: sanitizedEvents,
        pagination: {
            page: pageNum,
            limit: limitNum,
            totalEvents,
            totalPages,
            hasNextPage: pageNum < totalPages,
            hasPrevPage: pageNum > 1
        }
    };
}

/**
 * Retrieves a single SecurityEvent by ID with full details.
 */
async function getSecurityEventById(id) {
    if (!id || !mongoose.Types.ObjectId.isValid(String(id).trim())) {
        throw new Error('Invalid event ID format. Expected 24-character hexadecimal ObjectId.');
    }

    const event = await SecurityEvent.findById(String(id).trim());
    if (!event) {
        return null;
    }

    return sanitizeEventDocument(event, { maskEmails: false });
}

/**
 * Computes time-series and categorical distribution statistics from genuine records.
 */
async function getSecurityEventStats({ timeRange = '24h' } = {}) {
    const now = new Date();
    let windowStart;
    let isHourly = false;

    if (timeRange === '7d') {
        windowStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (timeRange === '30d') {
        windowStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else {
        // Default 24h
        timeRange = '24h';
        windowStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        isHourly = true;
    }

    // 1. Time-series aggregation
    const timeGroupFormat = isHourly ? '%Y-%m-%d %H:00' : '%Y-%m-%d';
    const timeSeriesData = await SecurityEvent.aggregate([
        { $match: { createdAt: { $gte: windowStart } } },
        {
            $group: {
                _id: {
                    $dateToString: { format: timeGroupFormat, date: '$createdAt' }
                },
                total: { $sum: 1 },
                success: { $sum: { $cond: [{ $eq: ['$status', 'Success'] }, 1, 0] } },
                failure: { $sum: { $cond: [{ $eq: ['$status', 'Failure'] }, 1, 0] } },
                blocked: { $sum: { $cond: [{ $eq: ['$status', 'Blocked'] }, 1, 0] } }
            }
        },
        { $sort: { _id: 1 } }
    ]);

    // 2. Category distribution aggregation
    const eventTypeCounts = await SecurityEvent.aggregate([
        { $match: { createdAt: { $gte: windowStart } } },
        {
            $group: {
                _id: '$eventType',
                count: { $sum: 1 }
            }
        },
        { $sort: { count: -1 } }
    ]);

    // Group into high-level categories
    const categoryTotals = {
        'Authentication': 0,
        'Session Management': 0,
        'Token Validation': 0,
        'Access Control': 0,
        'Account Security': 0,
        'Administrator Security': 0,
        'Rate Limiting': 0,
        'Other': 0
    };

    eventTypeCounts.forEach(item => {
        const cat = getEventCategory(item._id);
        if (categoryTotals[cat] !== undefined) {
            categoryTotals[cat] += item.count;
        } else {
            categoryTotals['Other'] += item.count;
        }
    });

    // 3. Severity breakdown
    const severityCounts = await SecurityEvent.aggregate([
        { $match: { createdAt: { $gte: windowStart } } },
        {
            $group: {
                _id: '$severity',
                count: { $sum: 1 }
            }
        }
    ]);

    const severityMap = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    severityCounts.forEach(s => {
        if (severityMap[s._id] !== undefined) {
            severityMap[s._id] = s.count;
        }
    });

    // 4. Status breakdown
    const statusCounts = await SecurityEvent.aggregate([
        { $match: { createdAt: { $gte: windowStart } } },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 }
            }
        }
    ]);

    const statusMap = { Success: 0, Failure: 0, Blocked: 0 };
    statusCounts.forEach(s => {
        if (statusMap[s._id] !== undefined) {
            statusMap[s._id] = s.count;
        }
    });

    return {
        timeRange,
        windowStart,
        timeSeries: timeSeriesData.map(d => ({
            period: d._id,
            total: d.total,
            success: d.success,
            failure: d.failure,
            blocked: d.blocked
        })),
        categories: categoryTotals,
        severities: severityMap,
        statuses: statusMap,
        eventTypeCounts: eventTypeCounts.map(e => ({ eventType: e._id, count: e.count }))
    };
}

module.exports = {
    EVENT_CATEGORIES,
    getEventCategory,
    maskEmail,
    sanitizeEventDocument,
    getSecurityEventSummary,
    getSecurityEventsList,
    getSecurityEventById,
    getSecurityEventStats
};

