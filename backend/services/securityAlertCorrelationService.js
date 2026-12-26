const mongoose = require('mongoose');
const SecurityEvent = require('../models/SecurityEvent');
const SystemAlertRule = require('../models/SystemAlertRule');
const SystemIncident = require('../models/SystemIncident');
const { SECURITY_EVENT_TYPES, SEVERITY_LEVELS } = require('../constants/securityEvents');

function getCreateOrUpdateIncident() {
    return require('./systemAlertService').createOrUpdateIncident;
}

/**
 * DEFAULT CONSERVATIVE SECURITY CORRELATION RULES
 */
const DEFAULT_SECURITY_RULES = [
    {
        ruleKey: 'sec-repeated-login-failures',
        name: 'Repeated Failed Login Attempts',
        description: 'Triggers when 5 or more failed login attempts are detected for an account or IP within 15 minutes.',
        category: 'security',
        enabled: true,
        severity: 'Warning',
        threshold: 5,
        comparisonOperator: '>=',
        observationWindowMinutes: 15,
        minimumRequestCount: 5,
        consecutiveBreaches: 1,
        cooldownMinutes: 30,
        updatedBy: 'System Initializer'
    },
    {
        ruleKey: 'sec-account-lockout',
        name: 'Account Lockout Activity Detected',
        description: 'Triggers when an account enters progressive cooldown lockout.',
        category: 'security',
        enabled: true,
        severity: 'Warning',
        threshold: 1,
        comparisonOperator: '>=',
        observationWindowMinutes: 15,
        minimumRequestCount: 1,
        consecutiveBreaches: 1,
        cooldownMinutes: 30,
        updatedBy: 'System Initializer'
    },
    {
        ruleKey: 'sec-repeated-access-denied',
        name: 'Repeated Unauthorized Access Denials',
        description: 'Triggers when 3 or more access denied events occur on an administrative or privileged endpoint within 15 minutes.',
        category: 'security',
        enabled: true,
        severity: 'Warning',
        threshold: 3,
        comparisonOperator: '>=',
        observationWindowMinutes: 15,
        minimumRequestCount: 3,
        consecutiveBreaches: 1,
        cooldownMinutes: 30,
        updatedBy: 'System Initializer'
    },
    {
        ruleKey: 'sec-rate-limit-spikes',
        name: 'Excessive Rate Limit Breaches',
        description: 'Triggers when 5 or more rate-limiting blocks are recorded from an address within 15 minutes.',
        category: 'security',
        enabled: true,
        severity: 'Warning',
        threshold: 5,
        comparisonOperator: '>=',
        observationWindowMinutes: 15,
        minimumRequestCount: 5,
        consecutiveBreaches: 1,
        cooldownMinutes: 30,
        updatedBy: 'System Initializer'
    },
    {
        ruleKey: 'sec-blocked-admin-ops',
        name: 'Blocked Privileged Administrative Operations',
        description: 'Triggers when critical administrative actions (e.g. attempting to demote or delete final administrator) are safely blocked by governance safeguards. Escalates to Critical on repeated attempts.',
        category: 'security',
        enabled: true,
        severity: 'Warning',
        threshold: 1,
        comparisonOperator: '>=',
        observationWindowMinutes: 30,
        minimumRequestCount: 1,
        consecutiveBreaches: 1,
        cooldownMinutes: 60,
        metadata: {
            criticalEscalationThreshold: 3
        },
        updatedBy: 'System Initializer'
    },
    {
        ruleKey: 'sec-password-security-failures',
        name: 'Repeated Password Security Failures',
        description: 'Triggers when 3 or more password reset token failures or password change rejections occur within 15 minutes.',
        category: 'security',
        enabled: true,
        severity: 'Warning',
        threshold: 3,
        comparisonOperator: '>=',
        observationWindowMinutes: 15,
        minimumRequestCount: 3,
        consecutiveBreaches: 1,
        cooldownMinutes: 30,
        updatedBy: 'System Initializer'
    }
];

/**
 * Idempotently initializes default security alert rules.
 */
async function initSecurityAlertRules() {
    try {
        let createdCount = 0;
        for (const rule of DEFAULT_SECURITY_RULES) {
            const existing = await SystemAlertRule.findOne({ ruleKey: rule.ruleKey });
            if (!existing) {
                await SystemAlertRule.create(rule);
                createdCount++;
            }
        }
        return { success: true, createdCount };
    } catch (err) {
        console.error('[SecurityAlertCorrelationService] Error initializing rules:', err.message);
        return { success: false, error: err.message };
    }
}

// In-memory evaluation lock
let isEvaluatingSecurity = false;

/**
 * Evaluates active security rules against genuine SecurityEvent records.
 */
async function evaluateSecurityAlerts() {
    if (isEvaluatingSecurity) {
        return { skipped: true, reason: 'Security alert evaluation already running.' };
    }
    isEvaluatingSecurity = true;

    try {
        if (mongoose.connection.readyState !== 1) {
            return { skipped: true, reason: 'Database not connected.' };
        }

        const createOrUpdateIncident = getCreateOrUpdateIncident();
        const now = new Date();
        const activeRules = await SystemAlertRule.find({ category: 'security', enabled: true });
        
        let incidentsCreated = 0;
        let incidentsUpdated = 0;

        for (const rule of activeRules) {
            const windowMs = (rule.observationWindowMinutes || 15) * 60 * 1000;
            const windowStart = new Date(now.getTime() - windowMs);

            // =================================================================
            // SCENARIO A: REPEATED AUTHENTICATION FAILURES
            // =================================================================
            if (rule.ruleKey === 'sec-repeated-login-failures') {
                const events = await SecurityEvent.find({
                    eventType: { $in: [SECURITY_EVENT_TYPES.LOGIN_FAILURE, 'LOGIN_FAILED'] },
                    createdAt: { $gte: windowStart }
                }).sort({ createdAt: -1 }).lean();

                const accountGroups = new Map();
                const ipGroups = new Map();

                events.forEach(evt => {
                    const email = (evt.actorEmail || evt.targetEmail || '').trim().toLowerCase();
                    if (email) {
                        const list = accountGroups.get(email) || [];
                        list.push(evt);
                        accountGroups.set(email, list);
                    } else if (evt.ipAddress) {
                        const list = ipGroups.get(evt.ipAddress) || [];
                        list.push(evt);
                        ipGroups.set(evt.ipAddress, list);
                    }
                });

                // Evaluate account groups
                for (const [email, evts] of accountGroups.entries()) {
                    if (evts.length >= rule.threshold) {
                        const contributingEventIds = evts.map(e => e._id);
                        const isHigh = evts.length >= 10;
                        const res = await createOrUpdateIncident({
                            ruleKey: rule.ruleKey,
                            category: 'security',
                            severity: isHigh ? 'Critical' : rule.severity,
                            title: `Repeated Failed Login Attempts on ${email} (${evts.length} attempts)`,
                            description: `Detected ${evts.length} consecutive or repeated failed login attempts for account ${email} within ${rule.observationWindowMinutes}m (Threshold: ${rule.threshold}).`,
                            affectedModule: 'auth',
                            affectedRoute: '/api/auth/login',
                            observedValue: evts.length,
                            thresholdValue: rule.threshold,
                            customFingerprint: `${rule.ruleKey}:account:${email}`,
                            metadata: {
                                contributingEventIds,
                                contributingEventCount: contributingEventIds.length,
                                targetIdentity: email,
                                targetAccount: email,
                                eventCount: evts.length,
                                correlationWindowMinutes: rule.observationWindowMinutes,
                                correlationType: 'AUTHENTICATION_FAILURE'
                            }
                        });
                        if (res.isNew) incidentsCreated++;
                        else incidentsUpdated++;
                    }
                }

                // Evaluate IP groups for unauthenticated bursts
                for (const [ip, evts] of ipGroups.entries()) {
                    if (evts.length >= rule.threshold) {
                        const contributingEventIds = evts.map(e => e._id);
                        const res = await createOrUpdateIncident({
                            ruleKey: rule.ruleKey,
                            category: 'security',
                            severity: rule.severity,
                            title: `Repeated Failed Login Attempts from IP ${ip} (${evts.length} attempts)`,
                            description: `Detected ${evts.length} failed login attempts from client IP ${ip} with no associated account within ${rule.observationWindowMinutes}m.`,
                            affectedModule: 'auth',
                            affectedRoute: '/api/auth/login',
                            observedValue: evts.length,
                            thresholdValue: rule.threshold,
                            customFingerprint: `${rule.ruleKey}:ip:${ip}`,
                            metadata: {
                                contributingEventIds,
                                contributingEventCount: contributingEventIds.length,
                                targetIdentity: ip,
                                clientIp: ip,
                                eventCount: evts.length,
                                correlationWindowMinutes: rule.observationWindowMinutes,
                                correlationType: 'AUTHENTICATION_FAILURE_IP'
                            }
                        });
                        if (res.isNew) incidentsCreated++;
                        else incidentsUpdated++;
                    }
                }
            }

            // =================================================================
            // SCENARIO B: ACCOUNT LOCKOUT ACTIVITY
            // =================================================================
            else if (rule.ruleKey === 'sec-account-lockout') {
                const events = await SecurityEvent.find({
                    eventType: SECURITY_EVENT_TYPES.LOGIN_LOCKED,
                    createdAt: { $gte: windowStart }
                }).sort({ createdAt: -1 }).lean();

                const lockoutGroups = new Map();
                events.forEach(evt => {
                    const key = (evt.actorEmail || evt.ipAddress || 'unknown').trim().toLowerCase();
                    const list = lockoutGroups.get(key) || [];
                    list.push(evt);
                    lockoutGroups.set(key, list);
                });

                for (const [target, evts] of lockoutGroups.entries()) {
                    if (evts.length >= rule.threshold) {
                        const contributingEventIds = evts.map(e => e._id);
                        const res = await createOrUpdateIncident({
                            ruleKey: rule.ruleKey,
                            category: 'security',
                            severity: rule.severity,
                            title: `Account Progressive Cooldown Lockout for ${target}`,
                            description: `Progressive cooldown lockout active after exceeding login failure thresholds for ${target}.`,
                            affectedModule: 'auth',
                            affectedRoute: '/api/auth/login',
                            observedValue: evts.length,
                            thresholdValue: rule.threshold,
                            customFingerprint: `${rule.ruleKey}:${target}`,
                            metadata: {
                                contributingEventIds,
                                contributingEventCount: contributingEventIds.length,
                                targetIdentity: target,
                                targetIdentifier: target,
                                lockoutCount: evts.length,
                                correlationWindowMinutes: rule.observationWindowMinutes,
                                correlationType: 'ACCOUNT_LOCKOUT'
                            }
                        });
                        if (res.isNew) incidentsCreated++;
                        else incidentsUpdated++;
                    }
                }
            }

            // =================================================================
            // SCENARIO C: REPEATED ACCESS DENIED ACTIVITY
            // =================================================================
            else if (rule.ruleKey === 'sec-repeated-access-denied') {
                const events = await SecurityEvent.find({
                    eventType: SECURITY_EVENT_TYPES.ACCESS_DENIED,
                    createdAt: { $gte: windowStart }
                }).sort({ createdAt: -1 }).lean();

                const denialGroups = new Map();
                events.forEach(evt => {
                    const actor = evt.actorEmail || evt.actorRole || evt.ipAddress || 'anonymous';
                    const endpoint = evt.metadata?.endpoint || 'all';
                    const key = `${actor}:${endpoint}`;
                    const list = denialGroups.get(key) || [];
                    list.push(evt);
                    denialGroups.set(key, list);
                });

                for (const [groupKey, evts] of denialGroups.entries()) {
                    if (evts.length >= rule.threshold) {
                        const [actor, endpoint] = groupKey.split(':');
                        const contributingEventIds = evts.map(e => e._id);
                        const res = await createOrUpdateIncident({
                            ruleKey: rule.ruleKey,
                            category: 'security',
                            severity: rule.severity,
                            title: `Repeated Unauthorized Access Denials (${actor})`,
                            description: `Observed ${evts.length} unauthorized access denials for ${actor} on ${endpoint} within ${rule.observationWindowMinutes}m (Threshold: ${rule.threshold}).`,
                            affectedModule: 'admin-governance',
                            affectedRoute: endpoint,
                            observedValue: evts.length,
                            thresholdValue: rule.threshold,
                            customFingerprint: `${rule.ruleKey}:${groupKey}`,
                            metadata: {
                                contributingEventIds,
                                contributingEventCount: contributingEventIds.length,
                                targetIdentity: actor,
                                actor,
                                endpoint,
                                denialCount: evts.length,
                                correlationWindowMinutes: rule.observationWindowMinutes,
                                correlationType: 'ACCESS_DENIED'
                            }
                        });
                        if (res.isNew) incidentsCreated++;
                        else incidentsUpdated++;
                    }
                }
            }

            // =================================================================
            // SCENARIO D: EXCESSIVE RATE LIMITING
            // =================================================================
            else if (rule.ruleKey === 'sec-rate-limit-spikes') {
                const events = await SecurityEvent.find({
                    eventType: SECURITY_EVENT_TYPES.RATE_LIMIT_EXCEEDED,
                    createdAt: { $gte: windowStart }
                }).sort({ createdAt: -1 }).lean();

                const ipGroups = new Map();
                events.forEach(evt => {
                    const ip = evt.ipAddress || 'unknown';
                    const list = ipGroups.get(ip) || [];
                    list.push(evt);
                    ipGroups.set(ip, list);
                });

                for (const [ip, evts] of ipGroups.entries()) {
                    if (evts.length >= rule.threshold) {
                        const contributingEventIds = evts.map(e => e._id);
                        const res = await createOrUpdateIncident({
                            ruleKey: rule.ruleKey,
                            category: 'security',
                            severity: rule.severity,
                            title: `Excessive Rate Limiting on IP ${ip} (${evts.length} events)`,
                            description: `Client IP ${ip} exceeded API rate thresholds ${evts.length} times within ${rule.observationWindowMinutes}m (Threshold: ${rule.threshold}).`,
                            affectedModule: 'traffic-limiter',
                            affectedRoute: 'all',
                            observedValue: evts.length,
                            thresholdValue: rule.threshold,
                            customFingerprint: `${rule.ruleKey}:${ip}`,
                            metadata: {
                                contributingEventIds,
                                contributingEventCount: contributingEventIds.length,
                                targetIdentity: ip,
                                clientIp: ip,
                                breachCount: evts.length,
                                correlationWindowMinutes: rule.observationWindowMinutes,
                                correlationType: 'RATE_LIMIT'
                            }
                        });
                        if (res.isNew) incidentsCreated++;
                        else incidentsUpdated++;
                    }
                }
            }

            // =================================================================
            // SCENARIO E: BLOCKED PRIVILEGED ADMINISTRATIVE OPERATIONS
            // =================================================================
            else if (rule.ruleKey === 'sec-blocked-admin-ops') {
                const events = await SecurityEvent.find({
                    eventType: {
                        $in: [
                            SECURITY_EVENT_TYPES.ROLE_CHANGE_BLOCKED,
                            SECURITY_EVENT_TYPES.USER_DELETION_BLOCKED
                        ]
                    },
                    createdAt: { $gte: windowStart }
                }).sort({ createdAt: -1 }).lean();

                // Group by reliable actor identifier; fallback to client IP; handle missing safely
                const actorGroups = new Map();
                events.forEach(evt => {
                    let actorKey = 'unidentified-actor';
                    if (evt.actorEmail && String(evt.actorEmail).trim().length > 0) {
                        actorKey = String(evt.actorEmail).trim().toLowerCase();
                    } else if (evt.actorId && String(evt.actorId).trim().length > 0) {
                        actorKey = String(evt.actorId).trim();
                    } else if (evt.ipAddress && String(evt.ipAddress).trim().length > 0 && evt.ipAddress !== 'unknown') {
                        actorKey = String(evt.ipAddress).trim();
                    }
                    const list = actorGroups.get(actorKey) || [];
                    list.push(evt);
                    actorGroups.set(actorKey, list);
                });

                // Repeated-action escalation threshold (default: 3)
                const criticalThreshold = (rule.metadata && rule.metadata.criticalEscalationThreshold) ?
                    Number(rule.metadata.criticalEscalationThreshold) : 3;

                for (const [actorKey, evts] of actorGroups.entries()) {
                    if (evts.length >= rule.threshold) {
                        const contributingEventIds = evts.map(e => e._id);
                        const isEscalated = evts.length >= criticalThreshold;
                        const assignedSeverity = isEscalated ? 'Critical' : (rule.severity || 'Warning');
                        const escalationReason = isEscalated ?
                            `Repeated privileged operation blocks reached critical threshold (>= ${criticalThreshold} attempts in ${rule.observationWindowMinutes}m).` :
                            null;

                        const res = await createOrUpdateIncident({
                            ruleKey: rule.ruleKey,
                            category: 'security',
                            severity: assignedSeverity,
                            title: `Blocked Administrative Operation Safeguard (${actorKey})`,
                            description: isEscalated ?
                                `Observed ${evts.length} repeated blocked administrative actions for actor ${actorKey} within ${rule.observationWindowMinutes}m. Escalated to Critical due to repeated safeguard triggers.` :
                                `Observed ${evts.length} blocked administrative action for actor ${actorKey}. System role-governance safeguards successfully prevented unauthorized change.`,
                            affectedModule: 'role-governance',
                            affectedRoute: '/api/admin/users',
                            observedValue: evts.length,
                            thresholdValue: rule.threshold,
                            customFingerprint: `${rule.ruleKey}:actor:${actorKey}`,
                            metadata: {
                                contributingEventIds,
                                contributingEventCount: contributingEventIds.length,
                                targetIdentity: actorKey,
                                actorKey,
                                isEscalated,
                                escalationReason,
                                eventTypes: [...new Set(evts.map(e => e.eventType))],
                                blockedCount: evts.length,
                                correlationWindowMinutes: rule.observationWindowMinutes,
                                correlationType: 'PRIVILEGE_GOVERNANCE_BLOCKED'
                            }
                        });
                        if (res.isNew) incidentsCreated++;
                        else incidentsUpdated++;
                    }
                }
            }

            // =================================================================
            // SCENARIO F: REPEATED PASSWORD SECURITY FAILURES
            // =================================================================
            else if (rule.ruleKey === 'sec-password-security-failures') {
                const events = await SecurityEvent.find({
                    eventType: {
                        $in: [
                            SECURITY_EVENT_TYPES.PASSWORD_RESET_FAILED,
                            SECURITY_EVENT_TYPES.PASSWORD_CHANGE_FAILED
                        ]
                    },
                    createdAt: { $gte: windowStart }
                }).sort({ createdAt: -1 }).lean();

                const pwdGroups = new Map();
                events.forEach(evt => {
                    const target = (evt.actorEmail || evt.targetEmail || evt.ipAddress || 'unknown').trim().toLowerCase();
                    const list = pwdGroups.get(target) || [];
                    list.push(evt);
                    pwdGroups.set(target, list);
                });

                for (const [target, evts] of pwdGroups.entries()) {
                    if (evts.length >= rule.threshold) {
                        const contributingEventIds = evts.map(e => e._id);
                        const res = await createOrUpdateIncident({
                            ruleKey: rule.ruleKey,
                            category: 'security',
                            severity: rule.severity,
                            title: `Repeated Password Security Failures for ${target}`,
                            description: `Observed ${evts.length} password reset or verification failures for ${target} within ${rule.observationWindowMinutes}m (Threshold: ${rule.threshold}).`,
                            affectedModule: 'account-security',
                            affectedRoute: '/api/auth',
                            observedValue: evts.length,
                            thresholdValue: rule.threshold,
                            customFingerprint: `${rule.ruleKey}:${target}`,
                            metadata: {
                                contributingEventIds,
                                contributingEventCount: contributingEventIds.length,
                                targetIdentity: target,
                                targetIdentifier: target,
                                failureCount: evts.length,
                                correlationWindowMinutes: rule.observationWindowMinutes,
                                correlationType: 'PASSWORD_SECURITY_FAILURE'
                            }
                        });
                        if (res.isNew) incidentsCreated++;
                        else incidentsUpdated++;
                    }
                }
            }
        }

        return {
            success: true,
            evaluatedRules: activeRules.length,
            breachedIncidents: incidentsCreated + incidentsUpdated,
            incidentsCreated,
            incidentsUpdated,
            evaluatedAt: now
        };
    } catch (err) {
        console.error('[SecurityAlertCorrelationService] Evaluation error:', err.message);
        return { success: false, error: err.message };
    } finally {
        isEvaluatingSecurity = false;
    }
}

module.exports = {
    DEFAULT_SECURITY_RULES,
    initSecurityAlertRules,
    evaluateSecurityAlerts
};
