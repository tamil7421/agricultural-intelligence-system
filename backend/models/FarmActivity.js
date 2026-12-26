const mongoose = require('mongoose');
const { isValidDateString, addDaysToDateString } = require('../utils/cropStageCatalog');

const ACTIVITY_CATEGORIES = [
  'Sowing / Planting',
  'Fertilizer Application',
  'Irrigation',
  'Pest / Disease Control',
  'Field Inspection',
  'Harvest'
];

const farmActivitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    cropCycleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CropCycle',
      default: null,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180
    },
    category: {
      type: String,
      required: true,
      enum: ACTIVITY_CATEGORIES
    },
    scheduledDate: {
      type: String,
      required: true,
      index: true,
      validate: {
        validator: isValidDateString,
        message: 'scheduledDate must be a valid YYYY-MM-DD calendar date'
      }
    },
    endDate: {
      type: String,
      default: null,
      validate: {
        validator: (v) => v === null || v === '' || isValidDateString(v),
        message: 'endDate must be a valid YYYY-MM-DD calendar date or null'
      }
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed', 'Skipped'],
      default: 'Pending',
      index: true
    },
    completedAt: {
      type: Date,
      default: null
    },
    resources: {
      fertilizerKg: { type: Number, default: 0, min: 0 },
      waterLiters: { type: Number, default: 0, min: 0 },
      laborDays: { type: Number, default: 0, min: 0 },
      notes: { type: String, default: '', trim: true, maxlength: 500 }
    },
    reminder: {
      enabled: { type: Boolean, default: true },
      reminderDaysBefore: { type: Number, default: 1, min: 0, max: 30 },
      remindAtDate: {
        type: String,
        default: null,
        validate: {
          validator: (v) => v === null || v === '' || isValidDateString(v),
          message: 'reminder.remindAtDate must be a valid YYYY-MM-DD calendar date or null'
        }
      },
      status: {
        type: String,
        enum: ['Scheduled', 'Acknowledged', 'Dismissed'],
        default: 'Scheduled'
      },
      acknowledgedAt: { type: Date, default: null },
      dismissedAt: { type: Date, default: null }
    },
    source: {
      type: String,
      enum: ['Manual', 'GeminiAI', 'DeterministicFallback', 'CropCyclePlan'],
      default: 'Manual'
    }
  },
  {
    timestamps: true,
    collection: 'farmactivities'
  }
);

farmActivitySchema.pre('validate', function () {
  if (this.endDate === '') this.endDate = null;
  if (this.endDate && this.scheduledDate && this.endDate < this.scheduledDate) {
    this.invalidate('endDate', 'endDate cannot be earlier than scheduledDate');
  }

  if (this.reminder?.enabled && isValidDateString(this.scheduledDate)) {
    const daysBefore = Number(this.reminder.reminderDaysBefore ?? 1);
    if (!this.reminder.remindAtDate) {
      this.reminder.remindAtDate = addDaysToDateString(this.scheduledDate, -daysBefore);
    }
  } else if (this.reminder && !this.reminder.enabled) {
    this.reminder.remindAtDate = null;
  }

  if (this.status === 'Completed' && !this.completedAt) {
    this.completedAt = new Date();
  } else if (this.status !== 'Completed') {
    this.completedAt = null;
  }
});

farmActivitySchema.index({ userId: 1, scheduledDate: 1, status: 1 });
farmActivitySchema.index({ userId: 1, cropCycleId: 1, scheduledDate: 1 });
farmActivitySchema.index({ userId: 1, 'reminder.enabled': 1, 'reminder.remindAtDate': 1, 'reminder.status': 1 });

module.exports = mongoose.model('FarmActivity', farmActivitySchema);
module.exports.ACTIVITY_CATEGORIES = ACTIVITY_CATEGORIES;
