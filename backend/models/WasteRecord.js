const mongoose = require('mongoose');
const { isValidDateString } = require('../utils/cropStageCatalog');

const isFinitePositive = (val) => typeof val === 'number' && Number.isFinite(val) && val > 0;
const isFiniteNonNegative = (val) => typeof val === 'number' && Number.isFinite(val) && val >= 0;
const isValidNullablePositive = (val) =>
  val === null || val === undefined || (typeof val === 'number' && Number.isFinite(val) && val > 0);

const WASTE_CATEGORIES = [
  'Crop Residue',
  'Organic Waste',
  'Processing Waste',
  'Animal Waste',
  'Other Waste'
];

const WASTE_STATUSES = [
  'Registered',
  'Categorized',
  'In Processing',
  'Utilized',
  'Disposed',
  'Archived'
];

const wasteIssueSchema = new mongoose.Schema(
  {
    issueCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40
    },
    reportedQtyKg: {
      type: Number,
      required: true,
      validate: {
        validator: isFinitePositive,
        message: 'reportedQtyKg must be a positive finite number'
      }
    },
    correctedQtyKg: {
      type: Number,
      default: null,
      validate: {
        validator: isValidNullablePositive,
        message: 'correctedQtyKg must be a positive finite number when provided'
      }
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300
    },
    status: {
      type: String,
      enum: ['Under Review', 'Corrected', 'Dismissed'],
      default: 'Under Review'
    },
    reportedAt: {
      type: Date,
      default: Date.now
    },
    resolvedAt: {
      type: Date,
      default: null
    },
    resolvedNote: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300
    }
  },
  { _id: false }
);

const wasteAuditSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    previousQtyKg: {
      type: Number,
      required: true,
      validate: {
        validator: isFiniteNonNegative,
        message: 'previousQtyKg must be a non-negative finite number'
      }
    },
    newQtyKg: {
      type: Number,
      required: true,
      validate: {
        validator: isFiniteNonNegative,
        message: 'newQtyKg must be a non-negative finite number'
      }
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300
    },
    changedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

/**
 * Farmer-owned agricultural waste registration model.
 * Canonical quantity is stored in kilograms (`generatedQuantityKg`).
 * Embedded `issues` and append-only `auditHistory` preserve correction history.
 */
const wasteRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    wasteCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40
    },
    itemName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    category: {
      type: String,
      required: true,
      enum: WASTE_CATEGORIES
    },
    sourceCrop: {
      type: String,
      default: '',
      trim: true,
      maxlength: 100
    },
    cropCycleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CropCycle',
      default: null
    },
    harvestRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HarvestRecord',
      default: null
    },
    recordedDate: {
      type: String,
      required: true,
      validate: {
        validator: isValidDateString,
        message: 'recordedDate must be a valid YYYY-MM-DD calendar date'
      }
    },
    generatedQuantityKg: {
      type: Number,
      required: true,
      min: [0.1, 'generatedQuantityKg must be at least 0.1 kg'],
      validate: {
        validator: isFinitePositive,
        message: 'generatedQuantityKg must be a positive finite number'
      }
    },
    displayUnit: {
      type: String,
      enum: ['kg', 'Quintals', 'Tonnes'],
      default: 'kg'
    },
    status: {
      type: String,
      enum: WASTE_STATUSES,
      default: 'Registered'
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500
    },
    isArchived: {
      type: Boolean,
      default: false
    },
    archivedAt: {
      type: Date,
      default: null
    },
    issues: {
      type: [wasteIssueSchema],
      default: []
    },
    auditHistory: {
      type: [wasteAuditSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

wasteRecordSchema.index({ userId: 1, wasteCode: 1 }, { unique: true });
wasteRecordSchema.index({ userId: 1, recordedDate: -1 });
wasteRecordSchema.index({ userId: 1, category: 1, status: 1 });

module.exports = mongoose.model('WasteRecord', wasteRecordSchema);
module.exports.WASTE_CATEGORIES = WASTE_CATEGORIES;
module.exports.WASTE_STATUSES = WASTE_STATUSES;
