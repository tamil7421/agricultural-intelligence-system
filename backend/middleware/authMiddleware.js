const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret } = require('../config/jwtConfig');
const { validateSession } = require('../services/sessionService');
const { recordSecurityEvent } = require('../services/securityEventService');

/**
 * UNIFIED AUTHENTICATION VALIDATION MIDDLEWARE
 * 
 * Verifies on every authenticated request:
 * 1. Cryptographic JWT signature and expiration using centralized getJwtSecret().
 * 2. User existence in MongoDB (rejects deleted accounts).
 * 3. Token version consistency (rejects invalidated tokens after password reset or logout-all).
 * 4. Server-side session status if a sessionId is present (rejects revoked sessions).
 * 5. Binds the actual real-time MongoDB user document (without password) to req.user.
 */
const verifyToken = async (req, res, next) => {
  let token = req.header('x-auth-token');

  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'No token, authorization denied' });
  }

  try {
    const secret = getJwtSecret();
    const decoded = jwt.verify(token, secret);
    const userPayload = decoded.user || decoded;
    const userId = userPayload.id || userPayload._id;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Invalid token payload: User ID missing.' });
    }

    // 1. Strict Database Verification: User must still exist in MongoDB
    const user = await User.findById(userId).select('-password');
    if (!user) {
      recordSecurityEvent({
        eventType: 'TOKEN_INVALID',
        severity: 'Medium',
        req,
        status: 'Blocked',
        reason: 'Token presented for deleted or non-existent account.'
      }).catch(() => {});
      return res.status(401).json({ success: false, message: 'Not authorized: Account no longer exists.' });
    }

    // 2. Strict Token Version Check: Invalidate old tokens after password reset or logout-all
    if (userPayload.tokenVersion === undefined || (user.tokenVersion !== undefined && userPayload.tokenVersion !== user.tokenVersion)) {
      recordSecurityEvent({
        eventType: 'TOKEN_INVALID',
        severity: 'Medium',
        actorId: user._id,
        actorRole: user.role,
        req,
        status: 'Blocked',
        reason: 'Revoked or missing token version presented after password change, reset, or logout-all.'
      }).catch(() => {});
      return res.status(401).json({
        success: false,
        code: 'SESSION_UPGRADE_REQUIRED',
        message: 'Session has been invalidated. Please log in again.'
      });
    }

    // 3. Strict Server-Side Session Validation: Require sessionId on every authenticated request
    if (!userPayload.sessionId || typeof userPayload.sessionId !== 'string' || userPayload.sessionId.trim().length === 0) {
      recordSecurityEvent({
        eventType: 'TOKEN_INVALID',
        severity: 'Medium',
        actorId: user._id,
        actorRole: user.role,
        req,
        status: 'Blocked',
        reason: 'Legacy token without sessionId rejected: Session upgrade required.'
      }).catch(() => {});
      return res.status(401).json({
        success: false,
        code: 'SESSION_UPGRADE_REQUIRED',
        message: 'Session upgrade required. Please log in again.'
      });
    }

    const sessionValidation = await validateSession({
      sessionId: userPayload.sessionId.trim(),
      tokenVersion: userPayload.tokenVersion,
      userId: user._id
    });

    if (!sessionValidation.valid) {
      recordSecurityEvent({
        eventType: 'TOKEN_INVALID',
        severity: 'Medium',
        actorId: user._id,
        actorRole: user.role,
        req,
        status: 'Blocked',
        reason: `Session validation failed: ${sessionValidation.reason}`
      }).catch(() => {});
      return res.status(401).json({
        success: false,
        code: 'SESSION_UPGRADE_REQUIRED',
        message: 'Session has been revoked or expired. Please log in again.'
      });
    }

    req.session = sessionValidation.session;

    // 4. Bind real-time validated MongoDB user document to req.user
    req.user = user;
    next();
  } catch (err) {
    recordSecurityEvent({
      eventType: 'TOKEN_INVALID',
      severity: 'Low',
      req,
      status: 'Failure',
      reason: err.message || 'Token verification failed'
    }).catch(() => {});

    res.status(401).json({ success: false, message: 'Token is not valid' });
  }
};

/**
 * Evaluates role authorization using the real-time MongoDB user role
 * (prevents trusting stale role claims encoded in the client JWT).
 */
const checkRole = (roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const attemptedRole = req.user?.role || 'Unauthenticated';
      const actorId = req.user?._id || null;
      const actorEmail = req.user?.email || null;
      const endpoint = req.originalUrl || (req.baseUrl ? req.baseUrl + req.path : req.path);

      recordSecurityEvent({
        eventType: 'ACCESS_DENIED',
        severity: 'High',
        actorId,
        actorRole: attemptedRole,
        actorEmail,
        targetUserId: actorId,
        req,
        status: 'Blocked',
        reason: `Access denied: Insufficient role. Required [${roles.join(', ')}], current role '${attemptedRole}' on ${endpoint}.`,
        metadata: {
          requiredRoles: roles,
          attemptedRole,
          endpoint
        }
      }).catch(() => {});

      return res.status(403).json({ success: false, message: 'Access denied: You do not have the correct role' });
    }
    next();
  };
};

module.exports = { verifyToken, checkRole };
