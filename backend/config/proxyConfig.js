const net = require('net');

/**
 * Validates a single IP address or CIDR subnet notation.
 * Supports IPv4, IPv6, CIDR blocks, and trusted proxy-addr keywords ('loopback', 'linklocal', 'uniquelocal').
 * 
 * @param {string} entry - IP address, CIDR block, or proxy keyword
 * @returns {string} Sanitized and validated entry
 * @throws {Error} If entry is malformed or invalid
 */
function validateIpOrCidr(entry) {
    if (!entry || typeof entry !== 'string') {
        throw new Error('IP or CIDR entry must be a non-empty string.');
    }
    const trimmed = entry.trim();
    if (!trimmed) {
        throw new Error('IP or CIDR entry cannot be empty.');
    }

    if (trimmed.includes('/')) {
        const parts = trimmed.split('/');
        if (parts.length !== 2) {
            throw new Error(`Invalid CIDR subnet format: "${trimmed}". Expected exactly one "/" delimiter.`);
        }
        const [ip, maskStr] = parts;
        const ipType = net.isIP(ip);
        if (ipType === 0) {
            throw new Error(`Invalid base IP address in CIDR: "${ip}".`);
        }
        if (!/^\d+$/.test(maskStr)) {
            throw new Error(`CIDR mask must be an unsigned integer: "${maskStr}".`);
        }
        const mask = Number(maskStr);
        if (ipType === 4 && (mask < 0 || mask > 32)) {
            throw new Error(`IPv4 CIDR subnet mask must be between 0 and 32 (received /${mask}).`);
        }
        if (ipType === 6 && (mask < 0 || mask > 128)) {
            throw new Error(`IPv6 CIDR subnet mask must be between 0 and 128 (received /${mask}).`);
        }
        return trimmed;
    } else {
        const ipType = net.isIP(trimmed);
        if (ipType === 0) {
            const allowedKeywords = ['loopback', 'linklocal', 'uniquelocal'];
            if (!allowedKeywords.includes(trimmed.toLowerCase())) {
                throw new Error(`Invalid IP address or unrecognized subnet keyword: "${trimmed}".`);
            }
            return trimmed.toLowerCase();
        }
        return trimmed;
    }
}

/**
 * Evaluates and strictly validates reverse-proxy trust configuration.
 * 
 * Rules:
 * 1. Default is boolean `false` (fail-closed, direct socket remote address).
 * 2. Does NOT interpret arbitrary strings as truthy.
 * 3. Enforces strict numeric validation for TRUST_PROXY_HOPS (integer >= 1).
 * 4. Enforces strict IP / CIDR validation for TRUST_PROXY_CIDRS.
 * 5. Rejects conflicting configurations (e.g. specifying both hops and CIDRs).
 * 6. Strictly prohibits boolean `true` as a production shortcut.
 * 
 * @param {object} env - Environment variables object (defaults to process.env)
 * @returns {boolean|number|string[]} Validated Express 'trust proxy' setting
 */
function getTrustProxyConfig(env = process.env) {
    const rawHops = env.TRUST_PROXY_HOPS;
    const rawCidrs = env.TRUST_PROXY_CIDRS;
    const rawLegacy = env.TRUST_PROXY;

    const hasHops = rawHops !== undefined && rawHops !== null && String(rawHops).trim().length > 0;
    const hasCidrs = rawCidrs !== undefined && rawCidrs !== null && String(rawCidrs).trim().length > 0;

    // Detect conflicting configuration
    if (hasHops && hasCidrs) {
        throw new Error('Conflicting proxy configuration: Cannot specify both TRUST_PROXY_HOPS and TRUST_PROXY_CIDRS simultaneously.');
    }

    // Inspect legacy TRUST_PROXY variable
    if (rawLegacy !== undefined && rawLegacy !== null && String(rawLegacy).trim().length > 0) {
        const legacyVal = String(rawLegacy).trim().toLowerCase();
        if (legacyVal === 'true') {
            throw new Error('Insecure proxy configuration: Boolean TRUST_PROXY=true is strictly prohibited. Configure TRUST_PROXY_HOPS (e.g. 1) or TRUST_PROXY_CIDRS with explicit subnets.');
        }
        if (legacyVal === 'false') {
            if (hasHops || hasCidrs) {
                throw new Error('Conflicting proxy configuration: TRUST_PROXY=false conflicts with active proxy trust settings.');
            }
            return false;
        }
        throw new Error('Unrecognized TRUST_PROXY value. Use TRUST_PROXY_HOPS (numeric integer >= 1) or TRUST_PROXY_CIDRS (comma-separated IPs/CIDRs).');
    }

    // Process numeric hop count
    if (hasHops) {
        const strHops = String(rawHops).trim();
        if (!/^\d+$/.test(strHops)) {
            throw new Error(`Invalid TRUST_PROXY_HOPS: Must be an integer >= 1 (received: "${strHops}").`);
        }
        const hops = Number(strHops);
        if (hops < 1) {
            throw new Error(`Invalid TRUST_PROXY_HOPS: Must be >= 1 (received: ${hops}).`);
        }
        return hops;
    }

    // Process explicit CIDR ranges
    if (hasCidrs) {
        const entries = String(rawCidrs)
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);
        if (entries.length === 0) {
            throw new Error('TRUST_PROXY_CIDRS is configured but contains no valid IP or CIDR entries.');
        }
        const validated = entries.map(validateIpOrCidr);
        return validated;
    }

    // Default: proxy trust disabled
    return false;
}

/**
 * Validates and logs the active reverse-proxy trust policy at server startup.
 * Throws a fatal error if the configuration is invalid.
 * 
 * @param {object} env - Environment variables object
 * @returns {boolean|number|string[]} The validated setting
 */
function verifyProxyConfig(env = process.env) {
    try {
        const setting = getTrustProxyConfig(env);
        if (setting === false) {
            console.log('[ProxyConfig] Reverse proxy trust is DISABLED (fail-closed, direct socket remote address).');
        } else if (typeof setting === 'number') {
            console.log(`[ProxyConfig] Reverse proxy trust ENABLED: ${setting} numeric proxy hop(s).`);
        } else if (Array.isArray(setting)) {
            console.log(`[ProxyConfig] Reverse proxy trust ENABLED with trusted CIDR subnet(s): [${setting.join(', ')}].`);
        }
        return setting;
    } catch (err) {
        console.error('[ProxyConfig] FATAL PROXY CONFIGURATION ERROR:', err.message);
        throw err;
    }
}

module.exports = {
    validateIpOrCidr,
    getTrustProxyConfig,
    verifyProxyConfig
};

