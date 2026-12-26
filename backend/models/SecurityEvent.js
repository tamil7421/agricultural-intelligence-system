const mongoose = require('mongoose');
const { SECURITY_EVENT_TYPES, SEVERITY_LEVELS, EVENT_STATUS } = require('../constants/securityEvents');

const securityEventSchema = new mongoose.Schema({
  eventType: {
    type: String,
    required: true,
    enum: Object.values(SECURITY_EVENT_TYPES),
    index: true
  },
  severity: {
    type: String,
    enum: Object.values(SEVERITY_LEVELS),
    default: SEVERITY_LEVELS.MEDIUM,
    index: true
  },
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  actorRole: {
    type: String,
    default: null
  },
  actorEmail: {
    type: String,
    default: null
  },
  targetUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  targetEmail: {
    type: String,
    default: null
  },
  ipAddress: {
    type: String,
    default: '127.0.0.1',
    index: true
  },
  userAgent: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: Object.values(EVENT_STATUS),
    default: EVENT_STATUS.SUCCESS,
    index: true
  },
  reason: {
    type: String,
    default: '',
    trim: true
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: false });

// Compound indexes for security filtering and audits
securityEventSchema.index({ eventType: 1, createdAt: -1 });
securityEventSchema.index({ severity: 1, createdAt: -1 });
securityEventSchema.index({ ipAddress: 1, createdAt: -1 });
// 90-Day TTL retention index matching ApiMetricBucket policy
securityEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 });

module.exports = mongoose.model('SecurityEvent', securityEventSchema);
