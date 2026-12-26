/**
 * SAFE CLIENT IP RESOLVER
 * 
 * Rules:
 * 1. When reverse proxy trust is enabled, rely strictly on Express's validated `req.ip`.
 *    Express parses the forwarding chain according to configured hops or CIDR subnets.
 *    Do NOT parse raw `X-Forwarded-For` headers directly.
 * 2. When reverse proxy trust is disabled (default), rely exclusively on the direct
 *    network socket remote address (`req.socket.remoteAddress`). Never read forwarding headers.
 * 3. Normalizes IPv4-mapped IPv6 (::ffff:127.0.0.1 -> 127.0.0.1) and localhost (::1 -> 127.0.0.1).
 */

function resolveClientIp(req) {
    if (!req) return '127.0.0.1';

    let ip;

    // Check whether Express 'trust proxy' is actively configured and enabled
    const trustProxySetting = req.app ? req.app.get('trust proxy') : false;
    const isTrustProxyEnabled = trustProxySetting !== false && trustProxySetting !== undefined && trustProxySetting !== null;

    if (isTrustProxyEnabled) {
        // Express has validated the proxy chain according to configured hops or CIDRs
        ip = req.ip || req.socket?.remoteAddress || req.connection?.remoteAddress;
    } else {
        // Proxy trust is disabled: strictly rely on direct socket address, completely ignoring forwarding headers
        ip = req.socket?.remoteAddress || req.connection?.remoteAddress || '127.0.0.1';
    }

    if (!ip) ip = '127.0.0.1';

    // Normalize IPv6 localhost
    if (ip === '::1' || ip === '::ffff:127.0.0.1') {
        return '127.0.0.1';
    }

    // Strip IPv4-mapped IPv6 prefix
    if (typeof ip === 'string' && ip.startsWith('::ffff:')) {
        return ip.replace('::ffff:', '');
    }

    return String(ip);
}

module.exports = {
    resolveClientIp
};
