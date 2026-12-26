const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['system', 'alert', 'market', 'weather', 'general'],
    default: 'system'
  },
  target: {
    type: String,
    enum: ['all', 'farmers', 'officers', 'researchers', 'admins'],
    default: 'all'
  },
  senderName: {
    type: String,
    default: 'System Administrator'
  },
  read: {
    type: Boolean,
    default: false
  },
  readBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  dedupKey: {
    type: String,
    trim: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, { timestamps: true });

// Partial unique index to prevent duplicate notifications: applies ONLY when dedupKey is a string
notificationSchema.index(
  { dedupKey: 1 }, 
  { 
    unique: true, 
    partialFilterExpression: { dedupKey: { $type: 'string' } },
    name: 'unique_notification_dedup_key' 
  }
);
notificationSchema.index({ target: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
