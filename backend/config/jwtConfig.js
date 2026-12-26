/**
 * CENTRALIZED JWT CONFIGURATION & FAIL-CLOSED STARTUP GUARD
 * 
 * Strict Security Rules:
 * 1. Fails closed: Rejects startup if JWT_SECRET is undefined or empty.
 * 2. Blocks known insecure repository fallback secrets in production.
 * 3. Never prints the secret value to console or logs.
 */

const INSECURE_DEFAULT_FALLBACK = 'agricultural_secret_key';

function getJwtSecret() {
    const secret = process.env.JWT_SECRET;

    if (!secret || typeof secret !== 'string' || secret.trim().length === 0) {
        throw new Error('CRITICAL SECURITY ERROR: JWT_SECRET environment variable is missing! The server will not start without a securely configured secret.');
    }

    const trimmedSecret = secret.trim();

    // In production environments, strictly prohibit known insecure fallbacks
    if (process.env.NODE_ENV === 'production') {
        if (trimmedSecret === INSECURE_DEFAULT_FALLBACK) {
            throw new Error('CRITICAL SECURITY ERROR: Insecure default JWT_SECRET detected in production environment! You must configure a unique, high-entropy secret.');
        }
        if (trimmedSecret.length < 32) {
            throw new Error('CRITICAL SECURITY ERROR: JWT_SECRET is too short (< 32 characters) for production use.');
        }
    }

    return trimmedSecret;
}

function verifyStartupSecret() {
    try {
        const secret = getJwtSecret();
        if (secret) {
            console.log('[SecurityConfig] JWT cryptographic configuration verified (Fail-closed guard active).');
        }
        return true;
    } catch (err) {
        console.error('[SecurityConfig] FATAL STARTUP FAILURE:', err.message);
        throw err;
    }
}

module.exports = {
    getJwtSecret,
    verifyStartupSecret,
    INSECURE_DEFAULT_FALLBACK
};

