const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  userName: {
    type: String,
    required: true,
    default: 'Anonymous Farmer'
  },
  userEmail: {
    type: String,
    default: '',
    index: true
  },
  userType: {
    type: String,
    enum: ['Farmer', 'Agriculture Officer', 'Researcher', 'Admin', 'Other'],
    default: 'Farmer',
    index: true
  },
  district: {
    type: String,
    default: 'Coimbatore',
    index: true
  },
  module: {
    type: String,
    required: true,
    enum: [
      'Market & Price Insights',
      'Crop Disease Detector',
      'Crop Recommendation',
      'Fertilizer Recommendation',
      'Weather Updates',
      'Govt Schemes',
      'AI Assistant',
      'Product Recommendation',
      'Smart Report',
      'User Management',
      'Settings',
      'Authentication'
    ],
    index: true
  },
  action: {
    type: String,
    required: true
  },
  device: {
    type: String,
    enum: ['Mobile', 'Web'],
    default: 'Mobile'
  },
  status: {
    type: String,
    enum: ['Success', 'Failed'],
    default: 'Success'
  },
  ipAddress: {
    type: String,
    default: '127.0.0.1'
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, { timestamps: true });

// Compound indexes for analytics queries
activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ module: 1, createdAt: -1 });
activityLogSchema.index({ district: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
