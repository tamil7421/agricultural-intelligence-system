const { resolveClientIp } = require('../utils/ipResolver');
const { recordSecurityEvent } = require('../services/securityEventService');

/**
 * IN-MEMORY ABUSE DEFENSE & RATE LIMITING SERVICE
 * 
 * Architecture Note:
 * This in-memory implementation operates on a per-process sliding window.
 * In single-instance deployments it provides instant, zero-dependency protection.
 * If scaled horizontally to multiple load-balanced worker processes, this module
 * can be backed by a shared Redis cluster or MongoDB TTL collection.
 */

// Stores general IP request timestamps: Map<ip, Array<timestamp>>
const ipRequestBuckets = new Map();

// Stores failed login tracking: Map<accountKey, { count: number, lastFailure: number, lockUntil: number }>
const failedLoginBuckets = new Map();

// Configuration defaults
const CONFIG = {
    IP_WINDOW_MS: 60 * 1000,          // 1 minute window
    IP_MAX_REQUESTS: 60,              // 60 requests / minute per IP
    TIER1_FAILURES: 5,                // 5 failures -> 60s cooldown
    TIER1_COOLDOWN_MS: 60 * 1000,     // 60 seconds
    TIER2_FAILURES: 10,               // 10 failures -> 15m cooldown
    TIER2_COOLDOWN_MS: 15 * 60 * 1000 // 15 minutes
};

// Periodic garbage collection every 5 minutes to prevent memory leaks
setInterval(() => {
    const now = Date.now();
    for (const [ip, timestamps] of ipRequestBuckets.entries()) {
        const valid = timestamps.filter(t => now - t < CONFIG.IP_WINDOW_MS);
        if (valid.length === 0) {
            ipRequestBuckets.delete(ip);
        } else {
            ipRequestBuckets.set(ip, valid);
        }
    }

    for (const [key, state] of failedLoginBuckets.entries()) {
        if (state.lockUntil && now > state.lockUntil && now - state.lastFailure > CONFIG.TIER2_COOLDOWN_MS) {
            failedLoginBuckets.delete(key);
        }
    }
}, 5 * 60 * 1000).unref();

/**
 * IP-based general request rate limiter middleware using verified resolveClientIp.
 */
function createIpRateLimiter({ maxRequests = CONFIG.IP_MAX_REQUESTS, windowMs = CONFIG.IP_WINDOW_MS, endpointName = 'Endpoint' } = {}) {
    return (req, res, next) => {
        const ip = resolveClientIp(req);
        const now = Date.now();

        let timestamps = ipRequestBuckets.get(ip) || [];
        timestamps = timestamps.filter(t => now - t < windowMs);

        if (timestamps.length >= maxRequests) {
            recordSecurityEvent({
                eventType: 'RATE_LIMIT_EXCEEDED',
                severity: 'Low',
                req,
                status: 'Blocked',
                reason: `Rate limit of ${maxRequests} requests per ${windowMs / 1000}s exceeded on ${endpointName}.`
            }).catch(() => {});

            return res.status(429).json({
                success: false,
                message: `Too many requests from this address. Please wait a moment before trying again.`
            });
        }

        timestamps.push(now);
        ipRequestBuckets.set(ip, timestamps);
        next();
    };
}

/**
 * Generates composite account key: (Client IP + Normalized Email)
 * Uses safe resolveClientIp to prevent arbitrary forwarded header spoofing.
 */
function getAccountKey(req, email) {
    const ip = resolveClientIp(req);
    const normalizedEmail = (email || '').trim().toLowerCase();
    return `${ip}:${normalizedEmail}`;
}

/**
 * Checks whether an (IP + Email) pair is currently in cooldown.
 */
function checkLoginCooldown(req, email) {
    if (!email) return { locked: false };
    const key = getAccountKey(req, email);
    const state = failedLoginBuckets.get(key);
    if (!state) return { locked: false };

    const now = Date.now();
    if (state.lockUntil && now < state.lockUntil) {
        const remainingSeconds = Math.ceil((state.lockUntil - now) / 1000);
        return {
            locked: true,
            remainingSeconds,
            attempts: state.count
        };
    }

    // Cooldown expired
    if (state.lockUntil && now >= state.lockUntil) {
        state.lockUntil = null;
    }

    return { locked: false, attempts: state.count };
}

/**
 * Records a failed login attempt with progressive cooldown backoff.
 */
async function recordLoginFailure(req, email) {
    if (!email) return;
    const key = getAccountKey(req, email);
    const now = Date.now();

    const state = failedLoginBuckets.get(key) || { count: 0, lastFailure: now, lockUntil: null };
    state.count += 1;
    state.lastFailure = now;

    let cooldownApplied = 0;
    if (state.count >= CONFIG.TIER2_FAILURES) {
        state.lockUntil = now + CONFIG.TIER2_COOLDOWN_MS;
        cooldownApplied = CONFIG.TIER2_COOLDOWN_MS / 1000;
    } else if (state.count >= CONFIG.TIER1_FAILURES) {
        state.lockUntil = now + CONFIG.TIER1_COOLDOWN_MS;
        cooldownApplied = CONFIG.TIER1_COOLDOWN_MS / 1000;
    }

    failedLoginBuckets.set(key, state);

    if (cooldownApplied > 0) {
        await recordSecurityEvent({
            eventType: 'LOGIN_LOCKED',
            severity: 'High',
            actorEmail: email,
            req,
            status: 'Blocked',
            reason: `Progressive cooldown triggered: ${cooldownApplied}s lockout after ${state.count} consecutive failures.`,
            metadata: { consecutiveFailures: state.count, cooldownSeconds: cooldownApplied }
        });
    }

    return { attempts: state.count, lockUntil: state.lockUntil, cooldownApplied };
}

/**
 * Clears failed login attempts upon successful authentication.
 */
function clearLoginFailures(req, email) {
    if (!email) return;
    const key = getAccountKey(req, email);
    failedLoginBuckets.delete(key);
}

module.exports = {
    CONFIG,
    createIpRateLimiter,
    checkLoginCooldown,
    recordLoginFailure,
    clearLoginFailures,
    getClientIp: resolveClientIp
};
