const mongoose = require('mongoose');

const systemIncidentSchema = new mongoose.Schema({
    incidentKey: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },
    fingerprint: {
        type: String,
        required: true,
        trim: true
    },
    ruleKey: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    category: {
        type: String,
        required: true,
        enum: ['api_error_rate', 'api_latency', 'database_connection', 'telemetry_health', 'module_status', 'security'],
        index: true
    },
    severity: {
        type: String,
        required: true,
        enum: ['Critical', 'Warning', 'Informational'],
        default: 'Warning',
        index: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        default: '',
        trim: true
    },
    affectedModule: {
        type: String,
        default: 'system',
        trim: true,
        index: true
    },
    affectedRoute: {
        type: String,
        default: 'all',
        trim: true
    },
    observedValue: {
        type: Number,
        default: 0
    },
    thresholdValue: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        required: true,
        enum: ['Open', 'Acknowledged', 'Resolved'],
        default: 'Open',
        index: true
    },
    firstSeenAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    lastSeenAt: {
        type: Date,
        default: Date.now
    },
    occurrenceCount: {
        type: Number,
        default: 1,
        min: 1
    },
    consecutiveBreachCount: {
        type: Number,
        default: 1,
        min: 1
    },
    acknowledgedAt: {
        type: Date,
        default: null
    },
    acknowledgedBy: {
        id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        name: { type: String, default: null },
        role: { type: String, default: null }
    },
    resolvedAt: {
        type: Date,
        default: null
    },
    resolvedBy: {
        id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        name: { type: String, default: null },
        role: { type: String, default: null },
        isSystem: { type: Boolean, default: false }
    },
    resolutionNote: {
        type: String,
        default: '',
        trim: true
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true,
    collection: 'systemincidents'
});

// Database-level protection against duplicate active incidents
systemIncidentSchema.index(
    { fingerprint: 1 },
    { 
        unique: true, 
        name: 'unique_active_incident_fingerprint',
        partialFilterExpression: { status: { $in: ['Open', 'Acknowledged'] } } 
    }
);

// Compound index for active incidents lookup and query acceleration
systemIncidentSchema.index({ fingerprint: 1, status: 1 });
systemIncidentSchema.index({ status: 1, severity: 1, createdAt: -1 });

const SystemIncident = mongoose.models.SystemIncident || mongoose.model('SystemIncident', systemIncidentSchema);

module.exports = SystemIncident;
