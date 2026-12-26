const mongoose = require('mongoose');
const SystemAlertRule = require('../models/SystemAlertRule');
const SystemIncident = require('../models/SystemIncident');
const SystemIncidentEvent = require('../models/SystemIncidentEvent');
const ApiMetricBucket = require('../models/ApiMetricBucket');
const Notification = require('../models/Notification');
const { telemetryHealthStatus } = require('../middleware/telemetryCollector');

/**
 * Safely creates an operational notification with idempotent deduplication.
 * Prevents repeat notifications across evaluation cycles or retries.
 */
async function sendDeduplicatedNotification({ title, message, type = 'system', target = 'admins', senderName = 'System Administration', dedupKey }) {
    try {
        if (dedupKey) {
            const existing = await Notification.findOne({ dedupKey });
            if (existing) {
                return { notification: existing, isDuplicate: true };
            }
        }
        const notification = await Notification.create({
            title,
            message,
            type,
            target,
            senderName,
            dedupKey
        });
        return { notification, isDuplicate: false };
    } catch (err) {
        if (err.code === 11000) {
            const existing = await Notification.findOne({ dedupKey });
            return { notification: existing, isDuplicate: true };
        }
        console.warn('[SystemAlertService] Notification delivery warning:', err.message);
        return { notification: null, error: err.message };
    }
}

// In-memory evaluation lock to prevent overlapping runs
let isEvaluating = false;
let evaluationTimer = null;

// Consecutive breach counters in memory per fingerprint
const consecutiveBreachTracker = new Map();

/**
 * Seeds default operational alert rules if not already initialized.
 * Idempotent: Never overwrites administrator-customized rules.
 */
async function initAlertRules() {
    try {
        const defaultRules = [
            {
                ruleKey: 'high-5xx-error-rate',
                name: 'High API 5xx Server Error Rate',
                description: 'Triggers when genuine HTTP 5xx responses exceed 5% with minimum 20 requests in the window.',
                category: 'api_error_rate',
                enabled: true,
                severity: 'Critical',
                threshold: 5, // 5%
                comparisonOperator: '>',
                observationWindowMinutes: 15,
                minimumRequestCount: 20,
                consecutiveBreaches: 2,
                cooldownMinutes: 30,
                updatedBy: 'System Initializer'
            },
            {
                ruleKey: 'elevated-api-latency',
                name: 'Elevated API Response Latency',
                description: 'Triggers when genuine average response latency exceeds 1,000ms with minimum 20 requests.',
                category: 'api_latency',
                enabled: true,
                severity: 'Warning',
                threshold: 1000, // 1000ms
                comparisonOperator: '>',
                observationWindowMinutes: 15,
                minimumRequestCount: 20,
                consecutiveBreaches: 2,
                cooldownMinutes: 30,
                updatedBy: 'System Initializer'
            },
            {
                ruleKey: 'mongodb-connection-loss',
                name: 'Database Disconnection Detection',
                description: 'Immediate critical alert when MongoDB connection is interrupted or lost.',
                category: 'database_connection',
                enabled: true,
                severity: 'Critical',
                threshold: 1, // 1 = Connected (triggers if !== 1)
                comparisonOperator: '!=',
                observationWindowMinutes: 1,
                minimumRequestCount: 0,
                consecutiveBreaches: 1,
                cooldownMinutes: 15,
                updatedBy: 'System Initializer'
            },
            {
                ruleKey: 'telemetry-write-failures',
                name: 'Telemetry Pipeline Write Failures',
                description: 'Triggers when non-blocking telemetry database writes fail repeatedly.',
                category: 'telemetry_health',
                enabled: true,
                severity: 'Warning',
                threshold: 3, // 3 write failures
                comparisonOperator: '>=',
                observationWindowMinutes: 5,
                minimumRequestCount: 0,
                consecutiveBreaches: 1,
                cooldownMinutes: 15,
                updatedBy: 'System Initializer'
            }
        ];

        let createdCount = 0;
        for (const r of defaultRules) {
            const exists = await SystemAlertRule.findOne({ ruleKey: r.ruleKey });
            if (!exists) {
                await SystemAlertRule.create(r);
                createdCount++;
            }
        }

        // Initialize Security Alert Rules
        const { initSecurityAlertRules } = require('./securityAlertCorrelationService');
        const secRes = await initSecurityAlertRules();
        if (secRes?.success) createdCount += (secRes.createdCount || 0);

        return { success: true, createdCount };
    } catch (err) {
        console.error('[SystemAlertService] Error initializing alert rules:', err.message);
        return { success: false, error: err.message };
    }
}

/**
 * Safely updates an existing active incident on recurrence or concurrency recovery.
 * Uses atomic MongoDB operators ($inc, $addToSet, $set) to eliminate lost updates under concurrency.
 */
async function updateExistingActiveIncident(existingDocOrId, { severity, observedValue, thresholdValue, metadata }) {
    const existingId = existingDocOrId._id || existingDocOrId;
    const prevSeverity = existingDocOrId.severity || 'Warning';

    const updateOps = {
        $set: {
            lastSeenAt: new Date(),
            observedValue: observedValue,
            thresholdValue: thresholdValue
        },
        $inc: {
            occurrenceCount: 1,
            consecutiveBreachCount: 1
        }
    };

    if (severity === 'Critical') {
        updateOps.$set.severity = 'Critical';
    }

    if (metadata && typeof metadata === 'object' && Object.keys(metadata).length > 0) {
        if (Array.isArray(metadata.contributingEventIds) && metadata.contributingEventIds.length > 0) {
            const stringIds = metadata.contributingEventIds.map(id => String(id));
            updateOps.$addToSet = {
                'metadata.contributingEventIds': { $each: stringIds }
            };
        }
        for (const [k, v] of Object.entries(metadata)) {
            if (k !== 'contributingEventIds') {
                updateOps.$set[`metadata.${k}`] = v;
            }
        }
    }

    const updated = await SystemIncident.findByIdAndUpdate(existingId, updateOps, { returnDocument: 'after' });

    if (updated && updated.metadata && Array.isArray(updated.metadata.contributingEventIds)) {
        const count = updated.metadata.contributingEventIds.length;
        if (updated.metadata.contributingEventCount !== count) {
            await SystemIncident.updateOne({ _id: updated._id }, { $set: { 'metadata.contributingEventCount': count } });
            updated.metadata.contributingEventCount = count;
        }
    }

    // Record incident event
    if (severity === 'Critical' && prevSeverity !== 'Critical') {
        await SystemIncidentEvent.create({
            incidentId: updated._id,
            eventType: 'SEVERITY_CHANGED',
            previousStatus: updated.status,
            newStatus: updated.status,
            actorName: 'System Watchdog',
            actorRole: 'System',
            message: `Incident severity upgraded from ${prevSeverity} to Critical (Observed: ${observedValue}).`,
            metadata: { previousSeverity: prevSeverity, newSeverity: 'Critical', observedValue }
        });
    } else {
        await SystemIncidentEvent.create({
            incidentId: updated._id,
            eventType: 'UPDATED',
            previousStatus: updated.status,
            newStatus: updated.status,
            actorName: 'System Watchdog',
            actorRole: 'System',
            message: `Incident recurrence observed (#${updated.occurrenceCount}): Current value ${observedValue} (Threshold: ${thresholdValue}).`,
            metadata: { occurrenceCount: updated.occurrenceCount, observedValue }
        });
    }

    return updated;
}

/**
 * Creates or updates an active incident using deterministic fingerprint deduplication.
 * Includes concurrency recovery for duplicate-key E11000 collisions.
 */
async function createOrUpdateIncident({
    ruleKey,
    category,
    severity,
    title,
    description,
    affectedModule = 'system',
    affectedRoute = 'all',
    observedValue = 0,
    thresholdValue = 0,
    metadata = {},
    customFingerprint = null
}) {
    const fingerprint = customFingerprint || `${ruleKey}:${affectedModule}:${affectedRoute}`;

    // Look for existing active incident (Open or Acknowledged)
    const existing = await SystemIncident.findOne({
        fingerprint,
        status: { $in: ['Open', 'Acknowledged'] }
    });

    if (existing) {
        const updated = await updateExistingActiveIncident(existing, {
            severity,
            observedValue,
            thresholdValue,
            metadata
        });
        return { incident: updated, isNew: false };
    }

    // Create brand new incident with concurrency E11000 protection
    try {
        const incidentKey = `INC-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const initialMetadata = { ...(metadata || {}) };
        if (Array.isArray(initialMetadata.contributingEventIds)) {
            const idSet = new Set(initialMetadata.contributingEventIds.map(id => String(id)));
            initialMetadata.contributingEventIds = Array.from(idSet);
            initialMetadata.contributingEventCount = initialMetadata.contributingEventIds.length;
        }

        const newIncident = await SystemIncident.create({
            incidentKey,
            fingerprint,
            ruleKey,
            category,
            severity,
            title,
            description,
            affectedModule,
            affectedRoute,
            observedValue,
            thresholdValue,
            status: 'Open',
            firstSeenAt: new Date(),
            lastSeenAt: new Date(),
            occurrenceCount: 1,
            consecutiveBreachCount: 1,
            metadata: initialMetadata
        });

        // Record append-only creation event
        await SystemIncidentEvent.create({
            incidentId: newIncident._id,
            eventType: 'CREATED',
            previousStatus: null,
            newStatus: 'Open',
            actorName: 'System Watchdog',
            actorRole: 'System',
            message: `Incident opened: ${title} (Observed: ${observedValue}, Threshold: ${thresholdValue}).`,
            metadata: { observedValue, thresholdValue, affectedModule, affectedRoute }
        });

        // Dispatch real administrator notification for topbar bell icon (with deduplication key)
        await sendDeduplicatedNotification({
            title: `[${severity.toUpperCase()} ALERT] ${title}`,
            message: `${description} Affected: ${affectedModule} (Value: ${observedValue}).`,
            type: 'alert',
            target: 'admins',
            senderName: 'Automated Alert Engine',
            dedupKey: `incident:created:${newIncident._id}`
        });

        return { incident: newIncident, isNew: true };
    } catch (createErr) {
        // Safe duplicate-key recovery: Catch ONLY MongoDB duplicate-key errors (E11000)
        const isDuplicateKey = createErr.code === 11000 ||
            (createErr.name === 'MongoServerError' && createErr.code === 11000) ||
            (typeof createErr.message === 'string' && createErr.message.includes('E11000'));

        if (isDuplicateKey) {
            // Concurrent competitor created the active incident first. Fetch and update it.
            const activeCompetitor = await SystemIncident.findOne({
                fingerprint,
                status: { $in: ['Open', 'Acknowledged'] }
            });

            if (activeCompetitor) {
                const updated = await updateExistingActiveIncident(activeCompetitor, {
                    severity,
                    observedValue,
                    thresholdValue,
                    metadata
                });
                return { incident: updated, isNew: false, concurrencyRecovered: true };
            }
        }

        // Re-throw unexpected non-11000 errors without suppressing them
        throw createErr;
    }
}

/**
 * Resolves an active incident when recovery is verified or manual resolution is provided.
 */
async function resolveIncident(incidentId, { actorId = null, actorName = 'System Watchdog', actorRole = 'System', isSystem = true, resolutionNote = '' }) {
    const incident = await SystemIncident.findById(incidentId);
    if (!incident) throw new Error('Incident not found.');

    if (incident.status === 'Resolved') {
        return { incident, alreadyResolved: true };
    }

    const previousStatus = incident.status;
    incident.status = 'Resolved';
    incident.resolvedAt = new Date();
    incident.resolvedBy = {
        id: actorId,
        name: actorName,
        role: actorRole,
        isSystem
    };
    incident.resolutionNote = resolutionNote || (isSystem ? 'Underlying metric condition recovered below configured operational threshold.' : 'Resolved by administrator.');

    await incident.save();

    // Append-only event
    await SystemIncidentEvent.create({
        incidentId: incident._id,
        eventType: 'RESOLVED',
        previousStatus,
        newStatus: 'Resolved',
        actorId,
        actorName,
        actorRole,
        message: `Incident resolved: ${incident.resolutionNote}`,
        metadata: { resolutionNote: incident.resolutionNote, isSystem }
    });

    // Notify administrators of recovery (with deduplication key)
    await sendDeduplicatedNotification({
        title: `[RECOVERED] ${incident.title}`,
        message: `Condition recovered. ${incident.resolutionNote}`,
        type: 'system',
        target: 'admins',
        senderName: 'Automated Alert Engine',
        dedupKey: `incident:resolved:${incident._id}`
    });

    // Reset consecutive breach tracker
    consecutiveBreachTracker.delete(incident.fingerprint);

    return { incident, alreadyResolved: false };
}

/**
 * Acknowledges an active incident by an authenticated administrator.
 */
async function acknowledgeIncident(incidentId, adminUser) {
    const incident = await SystemIncident.findById(incidentId);
    if (!incident) throw new Error('Incident not found.');

    if (incident.status === 'Resolved') {
        throw new Error('Cannot acknowledge an already resolved incident.');
    }

    const previousStatus = incident.status;
    incident.status = 'Acknowledged';
    incident.acknowledgedAt = new Date();
    incident.acknowledgedBy = {
        id: adminUser._id || adminUser.id,
        name: adminUser.name || 'System Administrator',
        role: adminUser.role || 'Admin'
    };

    await incident.save();

    await SystemIncidentEvent.create({
        incidentId: incident._id,
        eventType: 'ACKNOWLEDGED',
        previousStatus,
        newStatus: 'Acknowledged',
        actorId: adminUser._id || adminUser.id,
        actorName: adminUser.name || 'System Administrator',
        actorRole: adminUser.role || 'Admin',
        message: `Incident acknowledged by administrator ${adminUser.name}.`,
        metadata: { acknowledgedBy: adminUser.name }
    });

    return incident;
}

/**
 * Main periodic evaluation loop. Evaluates genuine ApiMetricBucket,
 * Mongoose connection state, and telemetry health.
 */
async function evaluateAlerts() {
    if (isEvaluating) return { skipped: true, reason: 'Evaluation already in progress' };
    isEvaluating = true;

    try {
        // If MongoDB is disconnected, handle gracefully
        const dbState = mongoose.connection.readyState;
        if (dbState !== 1) {
            console.warn('[SystemAlertService] Database disconnected (readyState: ' + dbState + '). Postponing persistent incident evaluation.');
            isEvaluating = false;
            return { skipped: true, reason: 'Database disconnected' };
        }

        const rules = await SystemAlertRule.find({ enabled: true });
        const now = new Date();

        for (const rule of rules) {
            // ==============================================================
            // RULE CATEGORY A: API 5xx ERROR RATE
            // ==============================================================
            if (rule.category === 'api_error_rate') {
                const windowMs = rule.observationWindowMinutes * 60 * 1000;
                const windowStart = new Date(now.getTime() - windowMs);

                const moduleBuckets = await ApiMetricBucket.aggregate([
                    { $match: { timeBucket: { $gte: windowStart } } },
                    {
                        $group: {
                            _id: '$moduleKey',
                            totalRequests: { $sum: '$totalRequests' },
                            serverErrors: { $sum: '$serverErrorCount' },
                            clientErrors: { $sum: '$clientErrorCount' }
                        }
                    }
                ]);

                for (const mb of moduleBuckets) {
                    const modKey = mb._id;
                    const totalReq = mb.totalRequests;
                    const serverErr = mb.serverErrors;
                    const fingerprint = `${rule.ruleKey}:${modKey}:all`;

                    // Enforce minimum request volume to prevent false alarms on low traffic
                    if (totalReq >= rule.minimumRequestCount) {
                        const errorRate = Number(((serverErr / totalReq) * 100).toFixed(2));
                        const isBreach = errorRate > rule.threshold;

                        if (isBreach) {
                            const breaches = (consecutiveBreachTracker.get(fingerprint) || 0) + 1;
                            consecutiveBreachTracker.set(fingerprint, breaches);

                            if (breaches >= rule.consecutiveBreaches) {
                                await createOrUpdateIncident({
                                    ruleKey: rule.ruleKey,
                                    category: 'api_error_rate',
                                    severity: rule.severity,
                                    title: `High 5xx Error Rate on ${modKey} (${errorRate}%)`,
                                    description: `Module ${modKey} experienced ${serverErr} server error(s) out of ${totalReq} requests (${errorRate}%) over the last ${rule.observationWindowMinutes} minutes.`,
                                    affectedModule: modKey,
                                    affectedRoute: 'all',
                                    observedValue: errorRate,
                                    thresholdValue: rule.threshold
                                });
                            }
                        } else {
                            // Under threshold: auto-resolve if an active incident exists
                            consecutiveBreachTracker.delete(fingerprint);
                            const openInc = await SystemIncident.findOne({ fingerprint, status: { $in: ['Open', 'Acknowledged'] } });
                            if (openInc) {
                                await resolveIncident(openInc._id, {
                                    actorName: 'System Watchdog',
                                    actorRole: 'System',
                                    isSystem: true,
                                    resolutionNote: `5xx server error rate on ${modKey} dropped to ${errorRate}%, below threshold of ${rule.threshold}%.`
                                });
                            }
                        }
                    }
                }
            }

            // ==============================================================
            // RULE CATEGORY B: API LATENCY
            // ==============================================================
            else if (rule.category === 'api_latency') {
                const windowMs = rule.observationWindowMinutes * 60 * 1000;
                const windowStart = new Date(now.getTime() - windowMs);

                const moduleBuckets = await ApiMetricBucket.aggregate([
                    { $match: { timeBucket: { $gte: windowStart } } },
                    {
                        $group: {
                            _id: '$moduleKey',
                            totalRequests: { $sum: '$totalRequests' },
                            totalDuration: { $sum: '$totalDurationMs' }
                        }
                    }
                ]);

                for (const mb of moduleBuckets) {
                    const modKey = mb._id;
                    const totalReq = mb.totalRequests;
                    const totalDur = mb.totalDuration;
                    const fingerprint = `${rule.ruleKey}:${modKey}:all`;

                    if (totalReq >= rule.minimumRequestCount) {
                        const avgLatency = Number((totalDur / totalReq).toFixed(2));
                        const isBreach = avgLatency > rule.threshold;

                        if (isBreach) {
                            const breaches = (consecutiveBreachTracker.get(fingerprint) || 0) + 1;
                            consecutiveBreachTracker.set(fingerprint, breaches);

                            if (breaches >= rule.consecutiveBreaches) {
                                await createOrUpdateIncident({
                                    ruleKey: rule.ruleKey,
                                    category: 'api_latency',
                                    severity: rule.severity,
                                    title: `Elevated API Latency on ${modKey} (${avgLatency}ms)`,
                                    description: `Module ${modKey} average response duration reached ${avgLatency}ms (Threshold: ${rule.threshold}ms) over ${totalReq} requests.`,
                                    affectedModule: modKey,
                                    affectedRoute: 'all',
                                    observedValue: avgLatency,
                                    thresholdValue: rule.threshold
                                });
                            }
                        } else {
                            consecutiveBreachTracker.delete(fingerprint);
                            const openInc = await SystemIncident.findOne({ fingerprint, status: { $in: ['Open', 'Acknowledged'] } });
                            if (openInc) {
                                await resolveIncident(openInc._id, {
                                    actorName: 'System Watchdog',
                                    actorRole: 'System',
                                    isSystem: true,
                                    resolutionNote: `Average latency on ${modKey} recovered to ${avgLatency}ms, below threshold of ${rule.threshold}ms.`
                                });
                            }
                        }
                    }
                }
            }

            // ==============================================================
            // RULE CATEGORY C: DATABASE CONNECTION
            // ==============================================================
            else if (rule.category === 'database_connection') {
                const fingerprint = `${rule.ruleKey}:mongodb:connection`;
                if (dbState === 1) {
                    // Connected: If there is an open disconnection incident, resolve it
                    const openInc = await SystemIncident.findOne({ fingerprint, status: { $in: ['Open', 'Acknowledged'] } });
                    if (openInc) {
                        await resolveIncident(openInc._id, {
                            actorName: 'System Watchdog',
                            actorRole: 'System',
                            isSystem: true,
                            resolutionNote: 'MongoDB connection re-established and operational (readyState: 1).'
                        });
                    }
                }
            }

            // ==============================================================
            // RULE CATEGORY D: TELEMETRY WRITE HEALTH
            // ==============================================================
            else if (rule.category === 'telemetry_health') {
                const fingerprint = `${rule.ruleKey}:telemetry:pipeline`;
                const failedWrites = telemetryHealthStatus.failedWritesCount || 0;

                if (failedWrites >= rule.threshold && telemetryHealthStatus.lastError) {
                    await createOrUpdateIncident({
                        ruleKey: rule.ruleKey,
                        category: 'telemetry_health',
                        severity: rule.severity,
                        title: 'Telemetry Pipeline Write Failures',
                        description: `Telemetry write pipeline encountered ${failedWrites} consecutive failure(s). Last error: ${telemetryHealthStatus.lastError}`,
                        affectedModule: 'system-administration',
                        affectedRoute: '/api/admin/telemetry',
                        observedValue: failedWrites,
                        thresholdValue: rule.threshold
                    });
                } else if (failedWrites === 0) {
                    const openInc = await SystemIncident.findOne({ fingerprint, status: { $in: ['Open', 'Acknowledged'] } });
                    if (openInc) {
                        await resolveIncident(openInc._id, {
                            actorName: 'System Watchdog',
                            actorRole: 'System',
                            isSystem: true,
                            resolutionNote: 'Telemetry pipeline operating normally with zero write failures.'
                        });
                    }
                }
            }
        }

        // Evaluate Security Alert Correlation Rules
        const { evaluateSecurityAlerts } = require('./securityAlertCorrelationService');
        await evaluateSecurityAlerts();

        return { success: true, evaluatedAt: new Date() };
    } catch (err) {
        console.error('[SystemAlertService] Alert evaluation error:', err.message);
        return { success: false, error: err.message };
    } finally {
        isEvaluating = false;
    }
}

/**
 * Records an informational notification and audit trail when an administrator
 * changes a system module's operational status.
 * Supports both (req, moduleDoc, oldStatus, newStatus) and ({ moduleKey, moduleName, oldStatus, newStatus, actorName, actorRole }).
 */
async function recordModuleStatusEvent(reqOrOptions, moduleDoc, oldStatus, newStatus) {
    try {
        let req, mod, prevStatus, nextStatus;
        if (moduleDoc !== undefined) {
            req = reqOrOptions;
            mod = moduleDoc;
            prevStatus = oldStatus;
            nextStatus = newStatus;
        } else {
            req = {
                user: {
                    name: reqOrOptions.actorName || 'Administrator',
                    role: reqOrOptions.actorRole || 'Admin'
                }
            };
            mod = {
                name: reqOrOptions.moduleName || reqOrOptions.moduleKey,
                moduleKey: reqOrOptions.moduleKey,
                route: reqOrOptions.route || 'all'
            };
            prevStatus = reqOrOptions.oldStatus;
            nextStatus = reqOrOptions.newStatus;
        }

        const actorName = req?.user?.name || 'Administrator';
        const notifTitle = `Module Status Changed: ${mod.name}`;
        const notifMsg = `Administrator ${actorName} updated status of ${mod.name} (${mod.moduleKey}) from "${prevStatus}" to "${nextStatus}".`;

        // If module is disabled or moved to maintenance, record incident & append-only event
        if (nextStatus === 'Disabled' || nextStatus === 'Maintenance') {
            const { incident } = await createOrUpdateIncident({
                ruleKey: 'MODULE_STATUS_CHANGED',
                category: 'module_status',
                severity: nextStatus === 'Disabled' ? 'Warning' : 'Informational',
                title: `Module Access Changed: ${mod.name}`,
                description: `Module ${mod.name} (${mod.moduleKey}) status changed to ${nextStatus}.`,
                affectedModule: mod.moduleKey,
                affectedRoute: mod.route || 'all',
                observedValue: nextStatus === 'Disabled' ? 1 : 0,
                thresholdValue: 0
            });

            await SystemIncidentEvent.create({
                incidentId: incident._id,
                eventType: 'CREATED',
                previousStatus: prevStatus,
                newStatus: nextStatus,
                actorName,
                actorRole: req?.user?.role || 'Admin',
                message: notifMsg
            });
        }

        await sendDeduplicatedNotification({
            title: notifTitle,
            message: notifMsg,
            type: 'system',
            target: 'admins',
            senderName: 'System Administration',
            dedupKey: `module:status:${mod.moduleKey}:${nextStatus}:${Math.floor(Date.now() / 60000)}`
        });
    } catch (e) {
        console.warn('[SystemAlertService] Module status notification warning:', e.message);
    }
}

/**
 * Starts the periodic evaluation scheduler.
 */
function startAlertScheduler(intervalMs = 60000) {
    if (evaluationTimer) clearInterval(evaluationTimer);
    console.log(`[SystemAlertService] Starting Alert Evaluation Scheduler (${intervalMs / 1000}s interval)...`);
    evaluationTimer = setInterval(() => {
        evaluateAlerts().catch(err => {
            console.error('[SystemAlertService] Scheduled evaluation uncaught error:', err.message);
        });
    }, intervalMs);
}

/**
 * Stops the periodic evaluation scheduler.
 */
function stopAlertScheduler() {
    if (evaluationTimer) {
        clearInterval(evaluationTimer);
        evaluationTimer = null;
        console.log('[SystemAlertService] Alert Evaluation Scheduler stopped.');
    }
}

module.exports = {
    initAlertRules,
    createOrUpdateIncident,
    resolveIncident,
    acknowledgeIncident,
    evaluateAlerts,
    evaluateSecurityAlerts: (...args) => require('./securityAlertCorrelationService').evaluateSecurityAlerts(...args),
    recordModuleStatusEvent,
    startAlertScheduler,
    stopAlertScheduler,
    consecutiveBreachTracker
};
