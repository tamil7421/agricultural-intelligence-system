const crypto = require('crypto');
const UserSession = require('../models/UserSession');
const User = require('../models/User');
const { resolveClientIp } = require('../utils/ipResolver');
const { recordSecurityEvent } = require('./securityEventService');

/**
 * Derives a human-readable device label from User-Agent string.
 */
function deriveDeviceLabel(userAgent) {
    if (!userAgent || typeof userAgent !== 'string') return 'Web Browser';
    const ua = userAgent.toLowerCase();

    let browser = 'Browser';
    if (ua.includes('firefox')) browser = 'Firefox';
    else if (ua.includes('chrome') && !ua.includes('edg')) browser = 'Chrome';
    else if (ua.includes('safari') && !ua.includes('chrome')) browser = 'Safari';
    else if (ua.includes('edg')) browser = 'Edge';

    let os = 'Desktop';
    if (ua.includes('android')) os = 'Android';
    else if (ua.includes('iphone') || ua.includes('ipad')) os = 'iOS';
    else if (ua.includes('windows')) os = 'Windows';
    else if (ua.includes('macintosh') || ua.includes('mac os')) os = 'macOS';
    else if (ua.includes('linux')) os = 'Linux';

    return `${browser} on ${os}`;
}

/**
 * Creates a cryptographically random, authenticated session.
 * Supports both object parameter ({ userId, tokenVersion, req, lifespanMs })
 * and positional parameters (userId, tokenVersion, options).
 */
async function createSession(optionsOrUserId, tokenVersionArg = 0, extra = {}) {
    let userId;
    let tokenVersion = 0;
    let req = null;
    let lifespanMs = 10 * 3600 * 1000; // 10 Hours matching JWT expiry

    if (optionsOrUserId && typeof optionsOrUserId === 'object' && optionsOrUserId.userId) {
        userId = optionsOrUserId.userId;
        tokenVersion = optionsOrUserId.tokenVersion !== undefined ? optionsOrUserId.tokenVersion : 0;
        req = optionsOrUserId.req || null;
        lifespanMs = optionsOrUserId.lifespanMs || (10 * 3600 * 1000);
    } else {
        userId = optionsOrUserId;
        tokenVersion = tokenVersionArg !== undefined ? tokenVersionArg : 0;
        req = extra?.req || null;
        lifespanMs = extra?.lifespanMs || (10 * 3600 * 1000);
    }
    // 32 cryptographically secure random bytes = 64 hex characters
    const sessionId = crypto.randomBytes(32).toString('hex');
    const ipAddress = resolveClientIp(req);
    const userAgent = req?.headers ? (req.headers['user-agent'] || '').slice(0, 250) : '';
    const deviceLabel = deriveDeviceLabel(userAgent);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + lifespanMs);

    const session = new UserSession({
        sessionId,
        userId,
        tokenVersion,
        deviceLabel,
        userAgent,
        ipAddress,
        createdAt: now,
        lastSeenAt: now,
        expiresAt,
        revokedAt: null,
        revocationReason: null
    });

    await session.save();

    await recordSecurityEvent({
        eventType: 'SESSION_CREATED',
        severity: 'Low',
        actorId: userId,
        targetUserId: userId,
        req,
        status: 'Success',
        reason: 'New login session established.',
        metadata: { sessionIdPrefix: sessionId.slice(0, 8), deviceLabel }
    });

    return session;
}

/**
 * Validates a session for an incoming authenticated request.
 * Enforces: existence, non-revoked status, unexpired timestamp, and tokenVersion consistency.
 */
async function validateSession({ sessionId, tokenVersion, userId }) {
    if (!sessionId) {
        return { valid: false, reason: 'Session identifier missing in token.' };
    }

    const session = await UserSession.findOne({ sessionId });
    if (!session) {
        return { valid: false, reason: 'Session not found in active registry.' };
    }

    if (session.revokedAt) {
        return { valid: false, reason: `Session was revoked: ${session.revocationReason || 'Revoked'}` };
    }

    if (new Date() > session.expiresAt) {
        return { valid: false, reason: 'Session has expired.' };
    }

    if (session.userId.toString() !== userId.toString()) {
        return { valid: false, reason: 'Session ownership mismatch.' };
    }

    if (tokenVersion !== undefined && session.tokenVersion !== undefined && session.tokenVersion !== tokenVersion) {
        return { valid: false, reason: 'Session token version mismatch.' };
    }

    // Touch lastSeenAt (throttled to once every 2 minutes to reduce write pressure)
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    if (!session.lastSeenAt || session.lastSeenAt < twoMinutesAgo) {
        session.lastSeenAt = new Date();
        session.save().catch(() => {});
    }

    return { valid: true, session };
}

/**
 * Revokes a single specific session owned by the authenticated user.
 */
async function revokeSession({ sessionId, userId, reason = 'User Logged Out', req = null }) {
    const session = await UserSession.findOne({ sessionId });
    if (!session) {
        return { success: false, status: 404, message: 'Session not found.' };
    }

    // Strict ownership verification: Users may only revoke their own sessions
    if (session.userId.toString() !== userId.toString()) {
        return { success: false, status: 403, message: 'Forbidden: Cannot revoke another user session.' };
    }

    if (session.revokedAt) {
        return { success: true, message: 'Session is already revoked.' };
    }

    session.revokedAt = new Date();
    session.revocationReason = reason;
    await session.save();

    await recordSecurityEvent({
        eventType: 'SESSION_REVOKED',
        severity: 'Medium',
        actorId: userId,
        targetUserId: userId,
        req,
        status: 'Success',
        reason,
        metadata: { sessionIdPrefix: sessionId.slice(0, 8) }
    });

    return { success: true, message: 'Session revoked successfully.' };
}

/**
 * Revokes ALL active sessions for a user (e.g. "Logout All Devices", Password Reset, Role Change).
 * Safely increments user tokenVersion so previously issued tokens fail immediately.
 */
async function revokeAllUserSessions({ userId, reason = 'User Logged Out All Devices', req = null }) {
    const now = new Date();

    // 1. Mark all active sessions as revoked
    const updateResult = await UserSession.updateMany(
        { userId, revokedAt: null },
        { $set: { revokedAt: now, revocationReason: reason } }
    );

    // 2. Safely increment tokenVersion on User document
    const user = await User.findById(userId);
    if (user) {
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await user.save();
    }

    await recordSecurityEvent({
        eventType: 'LOGOUT_ALL',
        severity: 'Medium',
        actorId: userId,
        targetUserId: userId,
        req,
        status: 'Success',
        reason,
        metadata: { revokedCount: updateResult.modifiedCount }
    });

    return {
        success: true,
        revokedCount: updateResult.modifiedCount,
        message: 'All active sessions revoked and token version incremented.'
    };
}

/**
 * Returns safe metadata for all active sessions belonging to the user.
 */
async function getUserActiveSessions({ userId, currentSessionId = null }) {
    const sessions = await UserSession.find({
        userId,
        revokedAt: null,
        expiresAt: { $gt: new Date() }
    }).sort({ lastSeenAt: -1 }).lean();

    return sessions.map(s => ({
        sessionId: s.sessionId,
        deviceLabel: s.deviceLabel,
        ipAddress: s.ipAddress,
        createdAt: s.createdAt,
        lastSeenAt: s.lastSeenAt,
        isCurrent: Boolean(currentSessionId && s.sessionId === currentSessionId)
    }));
}

module.exports = {
    deriveDeviceLabel,
    createSession,
    validateSession,
    revokeSession,
    revokeAllUserSessions,
    getUserActiveSessions
};
