const mongoose = require('mongoose');

const adminAuditLogSchema = new mongoose.Schema({
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  actorName: {
    type: String,
    required: true,
    trim: true,
    default: 'System Administrator'
  },
  actorRole: {
    type: String,
    default: 'Admin',
    index: true
  },
  action: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  targetType: {
    type: String,
    default: 'SystemModule',
    index: true
  },
  targetId: {
    type: String,
    default: null,
    index: true
  },
  targetName: {
    type: String,
    default: '',
    trim: true
  },
  previousValues: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  newValues: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  ipAddress: {
    type: String,
    default: '127.0.0.1'
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, { timestamps: false });

// Compound indexes for searching & timeline ordering
adminAuditLogSchema.index({ createdAt: -1 });
adminAuditLogSchema.index({ action: 1, createdAt: -1 });
adminAuditLogSchema.index({ targetType: 1, targetId: 1 });

module.exports = mongoose.model('AdminAuditLog', adminAuditLogSchema);

