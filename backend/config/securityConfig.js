/**
 * CENTRALIZED HTTP SECURITY HEADERS & RESTRICTIVE CORS CONFIGURATION
 * 
 * Strict Security Principles:
 * 1. Fails closed in production if CORS_ORIGINS is missing, empty, or contains invalid origins.
 * 2. Restricts CORS origins to an explicit, strictly validated environment-based allowlist.
 * 3. Never reflects arbitrary incoming Origin headers.
 * 4. Permits non-browser server-to-server / CLI requests without Origin headers (origin-less).
 *    Note: Origin-less requests are NOT authenticated; they are subject to strict auth middleware.
 * 5. Restricts HTTP methods to: GET, POST, PUT, PATCH, DELETE, OPTIONS.
 * 6. Explicitly allows required headers: Content-Type, Authorization, x-auth-token.
 * 7. Configures Helmet with X-Content-Type-Options: nosniff, frameguard: deny,
 *    Referrer-Policy: strict-origin-when-cross-origin, COOP: same-origin-allow-popups,
 *    CORP: cross-origin (for static uploads), disabled COEP (for Google popup compatibility).
 * 8. Disables HSTS in development (HTTP localhost); enables conservative HSTS in production HTTPS:
 *    maxAge: 15552000 (180 days), includeSubDomains: false, preload: false.
 * 9. Strips X-Powered-By header.
 */

const { verifyProxyConfig } = require('./proxyConfig');

const DEFAULT_DEV_ORIGINS = ['http://localhost:5174', 'http://localhost:5173'];

/**
 * Validates a single CORS origin string against strict security standards.
 * 
 * Rejects:
 * - Wildcards (*)
 * - Invalid URL formats
 * - Origins with path components (/api, /)
 * - Origins with query strings or fragments (?query, #hash)
 * - Embedded username/password credentials
 * - Non-numeric or out-of-range ports
 * - Non-HTTP(S) protocols (ftp:, javascript:, data:)
 * - Unverified localhost origins in production
 * - HTTP (non-HTTPS) origins in production
 * 
 * @param {string} origin - Raw origin string
 * @param {boolean} isProduction - Whether running in production mode
 * @returns {string} Normalized origin (e.g. "https://example.com:8443")
 * @throws {Error} If origin violates any security rule
 */
function validateOrigin(origin, isProduction = (process.env.NODE_ENV === 'production')) {
    if (!origin || typeof origin !== 'string') {
        throw new Error('CORS origin must be a non-empty string.');
    }
    const trimmed = origin.trim();
    if (!trimmed) {
        throw new Error('CORS origin cannot be empty.');
    }
    if (trimmed === '*' || trimmed.includes('*')) {
        throw new Error('CRITICAL SECURITY ERROR: Wildcard "*" CORS origin is strictly prohibited in production!');
    }

    let parsed;
    try {
        parsed = new URL(trimmed);
    } catch (e) {
        throw new Error(`Invalid URL format for CORS origin: "${trimmed}".`);
    }

    // Protocol validation
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error(`Invalid protocol for CORS origin: "${parsed.protocol}". Only "http:" and "https:" are allowed.`);
    }

    // Prohibit embedded credentials
    if (parsed.username || parsed.password) {
        throw new Error('CORS origin cannot contain embedded username or password credentials.');
    }

    // Prohibit query strings or URL fragments
    if (parsed.search || parsed.hash) {
        throw new Error('CORS origin cannot contain query strings or URL fragments.');
    }

    // Prohibit path components (e.g. https://example.com/api)
    if (parsed.pathname !== '/' && parsed.pathname !== '') {
        throw new Error(`CORS origin cannot contain path components: "${parsed.pathname}".`);
    }
    const withoutProtocol = trimmed.replace(/^https?:\/\//i, '');
    const slashIdx = withoutProtocol.indexOf('/');
    if (slashIdx !== -1) {
        const pathPart = withoutProtocol.slice(slashIdx);
        if (pathPart !== '/' && pathPart !== '') {
            throw new Error(`CORS origin cannot contain path components: "${pathPart}".`);
        }
    }

    // Port validation
    if (parsed.port) {
        const portNum = Number(parsed.port);
        if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
            throw new Error(`Invalid port number in CORS origin: "${parsed.port}". Must be an integer between 1 and 65535.`);
        }
    }

    // Production-specific security checks
    if (isProduction) {
        const hostname = parsed.hostname.toLowerCase();
        const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname.startsWith('127.');
        if (isLocalhost) {
            throw new Error(`Unverified localhost origin "${trimmed}" is strictly prohibited in production.`);
        }
        if (parsed.protocol === 'http:') {
            throw new Error(`HTTP origin "${trimmed}" is prohibited in production; HTTPS is strictly required for public production domains.`);
        }
    }

    // Return normalized origin without trailing slashes
    return parsed.origin.toLowerCase();
}

function normalizeOrigin(origin) {
    if (!origin || typeof origin !== 'string') return '';
    return origin.trim().toLowerCase().replace(/\/+$/, '');
}

/**
 * Parses and validates configured CORS origins from the environment.
 * In production: strictly enforces explicit, validated origins. Fails closed if missing/empty.
 * In development: defaults to verified Vite development origins.
 * 
 * @param {object} env - Environment variables object (defaults to process.env)
 * @returns {string[]} Array of validated origin strings
 */
function getCorsOrigins(env = process.env) {
    const rawOrigins = env.CORS_ORIGINS;
    const isProduction = env.NODE_ENV === 'production';

    if (rawOrigins && typeof rawOrigins === 'string' && rawOrigins.trim().length > 0) {
        const rawList = rawOrigins.split(',').map(s => s.trim()).filter(Boolean);
        if (rawList.length === 0) {
            throw new Error('CRITICAL SECURITY ERROR: CORS_ORIGINS is configured but contains no valid entries.');
        }

        // Validate each configured origin
        const validatedOrigins = rawList.map(o => validateOrigin(o, isProduction));
        return validatedOrigins;
    }

    if (isProduction) {
        throw new Error('CRITICAL SECURITY ERROR: CORS_ORIGINS environment variable is missing for production! Refusing to start in production without an explicit verified origin allowlist.');
    }

    // Default development allowlist
    return DEFAULT_DEV_ORIGINS.map(o => validateOrigin(o, false));
}

function getCorsOptions(env = process.env) {
    return {
        origin: function (origin, callback) {
            // Allow requests with no origin (like mobile apps, curl, server-to-server, or test harnesses)
            // NOTE: Origin-less requests are NOT authenticated; they are subject to auth middleware
            if (!origin) {
                return callback(null, true);
            }

            const allowedOrigins = getCorsOrigins(env);
            const normalized = normalizeOrigin(origin);

            if (allowedOrigins.includes(normalized)) {
                return callback(null, true);
            }

            // Reject disallowed origins without reflecting them
            return callback(new Error(`CORS Not Allowed: Origin '${origin}' is not authorized.`));
        },
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token'],
        exposedHeaders: ['Content-Range', 'X-Content-Range'],
        credentials: false, // Application exclusively uses localStorage Bearer tokens
        maxAge: 86400 // 24 hours preflight cache
    };
}

function getHelmetOptions(env = process.env) {
    const isProduction = env.NODE_ENV === 'production';

    return {
        // 1. MIME sniffing protection: X-Content-Type-Options: nosniff
        xContentTypeOptions: true,

        // 2. Clickjacking protection: X-Frame-Options: DENY
        frameguard: { action: 'deny' },

        // 3. Referrer Policy: strict-origin-when-cross-origin
        referrerPolicy: { policy: 'strict-origin-when-cross-origin' },

        // 4. HSTS: Enabled only in confirmed production HTTPS, disabled in development
        // Conservative policy: 180 days, no subdomains, no preload registration
        hsts: isProduction ? {
            maxAge: 15552000, // 180 days
            includeSubDomains: false, // Subdomain HTTPS not verified; conservative default
            preload: false // Do not submit to HSTS preload list without explicit operator approval
        } : false,

        // 5. Cross-Origin Opener Policy: allow Google Identity Services authentication popups
        crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },

        // 6. Cross-Origin Resource Policy: cross-origin so frontend can render static /uploads images
        crossOriginResourcePolicy: { policy: 'cross-origin' },

        // 7. Cross-Origin Embedder Policy: disabled to preserve Google OAuth and external resources
        crossOriginEmbedderPolicy: false,

        // 8. DNS Prefetch Control: off
        dnsPrefetchControl: { allow: false },

        // 9. Hide X-Powered-By
        hidePoweredBy: true,

        // 10. Content Security Policy for API responses
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", "data:", "blob:", "https:"],
                connectSrc: ["'self'", "https://accounts.google.com"],
                frameAncestors: ["'none'"],
                objectSrc: ["'none'"]
            }
        }
    };
}

function verifySecurityConfig(env = process.env) {
    try {
        const origins = getCorsOrigins(env);
        const isProd = env.NODE_ENV === 'production';
        console.log(`[SecurityConfig] HTTP Security & CORS allowlist initialized: [${origins.join(', ')}] (NODE_ENV: ${isProd ? 'production' : 'development'})`);
        
        // Also verify reverse proxy configuration
        verifyProxyConfig(env);

        return true;
    } catch (err) {
        console.error('[SecurityConfig] FATAL SECURITY CONFIGURATION FAILURE:', err.message);
        throw err;
    }
}

module.exports = {
    validateOrigin,
    getCorsOrigins,
    getCorsOptions,
    getHelmetOptions,
    verifySecurityConfig,
    DEFAULT_DEV_ORIGINS,
    normalizeOrigin
};
