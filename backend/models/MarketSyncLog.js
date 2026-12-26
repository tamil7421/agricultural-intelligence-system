const mongoose = require('mongoose');

const marketSyncLogSchema = new mongoose.Schema(
  {
    syncType: {
      type: String,
      enum: ['automatic_daily', 'manual_trigger', 'startup_check'],
      default: 'automatic_daily'
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'PARTIAL', 'FAILED'],
      required: true
    },
    recordsSynced: {
      type: Number,
      default: 0
    },
    recordsInserted: {
      type: Number,
      default: 0
    },
    recordsUpdated: {
      type: Number,
      default: 0
    },
    recordsSkipped: {
      type: Number,
      default: 0
    },
    totalAvailable: {
      type: Number,
      default: 0
    },
    pagesFetched: {
      type: Number,
      default: 0
    },
    isComplete: {
      type: Boolean,
      default: false
    },
    source: {
      type: String,
      required: true,
      default: 'AGMARKNET & Tamil Nadu Department of Agricultural Marketing (Regulated Markets / APMC)'
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: 'https://data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070'
    },
    sourceDate: {
      type: String,
      trim: true
    },
    lastUpdated: {
      type: String,
      trim: true
    },
    isLiveApiSourced: {
      type: Boolean,
      default: false
    },
    errorMessage: {
      type: String,
      trim: true
    },
    syncDurationMs: {
      type: Number,
      default: 0
    },
    syncedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

marketSyncLogSchema.index({ syncedAt: -1 });

module.exports = mongoose.model('MarketSyncLog', marketSyncLogSchema, 'market_sync_logs');
