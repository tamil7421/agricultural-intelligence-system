const mongoose = require('mongoose');

const systemAlertRuleSchema = new mongoose.Schema({
    ruleKey: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        default: '',
        trim: true
    },
    category: {
        type: String,
        required: true,
        enum: ['api_error_rate', 'api_latency', 'database_connection', 'telemetry_health', 'security'],
        index: true
    },
    enabled: {
        type: Boolean,
        default: true,
        index: true
    },
    severity: {
        type: String,
        required: true,
        enum: ['Critical', 'Warning', 'Informational'],
        default: 'Warning',
        index: true
    },
    threshold: {
        type: Number,
        required: true
    },
    comparisonOperator: {
        type: String,
        required: true,
        enum: ['>', '>=', '<', '<=', '==', '!='],
        default: '>'
    },
    observationWindowMinutes: {
        type: Number,
        default: 15,
        min: 1
    },
    minimumRequestCount: {
        type: Number,
        default: 20,
        min: 0
    },
    consecutiveBreaches: {
        type: Number,
        default: 2,
        min: 1
    },
    cooldownMinutes: {
        type: Number,
        default: 30,
        min: 1
    },
    updatedBy: {
        type: String,
        default: 'System Initializer',
        trim: true
    }
}, {
    timestamps: true,
    collection: 'systemalertrules'
});

const SystemAlertRule = mongoose.models.SystemAlertRule || mongoose.model('SystemAlertRule', systemAlertRuleSchema);

module.exports = SystemAlertRule;
