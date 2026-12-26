const mongoose = require('mongoose');

const systemIncidentEventSchema = new mongoose.Schema({
    incidentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SystemIncident',
        required: true,
        index: true
    },
    eventType: {
        type: String,
        required: true,
        enum: ['CREATED', 'UPDATED', 'SEVERITY_CHANGED', 'ACKNOWLEDGED', 'RESOLVED', 'REOPENED'],
        index: true
    },
    previousStatus: {
        type: String,
        default: null
    },
    newStatus: {
        type: String,
        required: true
    },
    actorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    actorName: {
        type: String,
        required: true,
        default: 'System Watchdog'
    },
    actorRole: {
        type: String,
        default: 'System'
    },
    message: {
        type: String,
        required: true,
        trim: true
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now,
        immutable: true,
        index: true
    }
}, {
    timestamps: false,
    collection: 'systemincidentevents'
});

systemIncidentEventSchema.index({ incidentId: 1, createdAt: 1 });

const SystemIncidentEvent = mongoose.models.SystemIncidentEvent || mongoose.model('SystemIncidentEvent', systemIncidentEventSchema);

module.exports = SystemIncidentEvent;
