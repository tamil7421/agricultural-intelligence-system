const SecurityEvent = require('../models/SecurityEvent');
const { resolveClientIp } = require('../utils/ipResolver');

/**
 * Sanitizes metadata to ensure NO passwords, tokens, hashes, or secrets are ever recorded.
 */
function sanitizeMetadata(meta) {
    if (!meta || typeof meta !== 'object') return {};
    const sanitized = {};
    const forbiddenPatterns = /password|token|secret|auth|hash|otp|credential|key/i;

    for (const [key, value] of Object.entries(meta)) {
        if (forbiddenPatterns.test(key)) {
            continue; // Strictly omit sensitive fields
        }
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            sanitized[key] = sanitizeMetadata(value);
        } else if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
            sanitized[key] = value;
        }
    }
    return sanitized;
}

/**
 * Records an append-only security event.
 * Non-blocking: will never crash or interrupt client requests if DB write fails.
 */
async function recordSecurityEvent({
    eventType,
    severity = 'Medium',
    actorId = null,
    actorRole = null,
    actorEmail = null,
    targetUserId = null,
    targetEmail = null,
    ipAddress = null,
    req = null,
    status = 'Success',
    reason = '',
    metadata = {}
}) {
    try {
        const clientIp = ipAddress || resolveClientIp(req);
        let userAgent = '';
        if (req && req.headers && req.headers['user-agent']) {
            userAgent = String(req.headers['user-agent']).slice(0, 250);
        }

        const cleanMetadata = sanitizeMetadata(metadata);

        const event = new SecurityEvent({
            eventType,
            severity,
            actorId,
            actorRole,
            actorEmail: actorEmail ? String(actorEmail).trim().toLowerCase() : null,
            targetUserId,
            targetEmail: targetEmail ? String(targetEmail).trim().toLowerCase() : null,
            ipAddress: clientIp,
            userAgent,
            status,
            reason: reason ? String(reason).trim().slice(0, 300) : '',
            metadata: cleanMetadata,
            createdAt: new Date()
        });

        await event.save();
        return event;
    } catch (err) {
        // Safe logging without leaking credentials
        console.warn('[SecurityEventService] Non-blocking warning: Failed to record security event:', err.message);
        return null;
    }
}

module.exports = {
    getClientIp: resolveClientIp,
    recordSecurityEvent,
    sanitizeMetadata
};
