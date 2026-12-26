const mongoose = require('mongoose');
const { isValidDateString } = require('../utils/cropStageCatalog');

const isFiniteNonNegative = (val) => typeof val === 'number' && Number.isFinite(val) && val >= 0;
const isFinitePositiveMin1 = (val) => typeof val === 'number' && Number.isFinite(val) && val >= 1;
const isValidNullableDate = (val) => val === null || val === undefined || isValidDateString(val);

/**
 * Farmer-owned compost batch lifecycle model.
 *
 * Note: Do NOT store a client-editable `inputWasteKg` field.
 * Input waste quantity must be calculated dynamically in the Step 3 API layer
 * from Active WasteProcessing records linked to this batch (`processCategory: 'Composting'`).
 */
const compostBatchSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    batchCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40
    },
    batchName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    startDate: {
      type: String,
      required: true,
      validate: {
        validator: isValidDateString,
        message: 'startDate must be a valid YYYY-MM-DD calendar date'
      }
    },
    targetMaturationDays: {
      type: Number,
      default: 14,
      min: [1, 'targetMaturationDays must be at least 1'],
      validate: {
        validator: isFinitePositiveMin1,
        message: 'targetMaturationDays must be a finite number >= 1'
      }
    },
    outputCompostKg: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: isFiniteNonNegative,
        message: 'outputCompostKg must be a non-negative finite number'
      }
    },
    status: {
      type: String,
      enum: ['Composting', 'Maturation', 'Completed', 'Archived'],
      default: 'Composting'
    },
    completedDate: {
      type: String,
      default: null,
      validate: {
        validator: isValidNullableDate,
        message: 'completedDate must be a valid YYYY-MM-DD calendar date or null'
      }
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500
    }
  },
  {
    timestamps: true
  }
);

compostBatchSchema.pre('validate', function () {
  if (this.status === 'Completed' && (!this.completedDate || !isValidDateString(this.completedDate))) {
    this.invalidate('completedDate', 'Completed compost batches must have a valid YYYY-MM-DD completedDate');
  }
});

compostBatchSchema.index({ userId: 1, batchCode: 1 }, { unique: true });
compostBatchSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('CompostBatch', compostBatchSchema);
