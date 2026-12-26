const mongoose = require('mongoose');

const userSessionSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  tokenVersion: {
    type: Number,
    required: true,
    default: 0
  },
  deviceLabel: {
    type: String,
    default: 'Web Browser',
    trim: true
  },
  userAgent: {
    type: String,
    default: ''
  },
  ipAddress: {
    type: String,
    default: '127.0.0.1'
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  lastSeenAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  revokedAt: {
    type: Date,
    default: null,
    index: true
  },
  revocationReason: {
    type: String,
    default: null,
    trim: true
  }
}, { timestamps: false });

// Compound indexes for high-frequency authorization queries
userSessionSchema.index({ sessionId: 1, revokedAt: 1 });
userSessionSchema.index({ userId: 1, revokedAt: 1, lastSeenAt: -1 });

// Automatic TTL cleanup when session reaches expiresAt
userSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('UserSession', userSessionSchema);
