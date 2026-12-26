const mongoose = require('mongoose');
const { isValidDateString } = require('../utils/cropStageCatalog');

const isFinitePositive = (val) => typeof val === 'number' && Number.isFinite(val) && val > 0;

const PROCESS_CATEGORIES = [
  'Composting',
  'Recycling',
  'Other Utilization',
  'Disposal'
];

/**
 * Farmer-owned waste processing / utilization / disposal allocation model.
 *
 * Concurrency & Allocation Note:
 * Mongoose validation hooks alone do NOT guarantee concurrency safety.
 * The Step 3 API layer must acquire the per-wasteRecordId process-local lock
 * and verify `allocatedActiveKg + quantityKg <= wasteRecord.generatedQuantityKg`
 * before persisting Active allocations.
 */
const wasteProcessingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    wasteRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WasteRecord',
      required: true
    },
    compostBatchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CompostBatch',
      default: null
    },
    processCategory: {
      type: String,
      required: true,
      enum: PROCESS_CATEGORIES
    },
    method: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    quantityKg: {
      type: Number,
      required: true,
      min: [0.1, 'quantityKg must be at least 0.1 kg'],
      validate: {
        validator: isFinitePositive,
        message: 'quantityKg must be a positive finite number'
      }
    },
    processedDate: {
      type: String,
      required: true,
      validate: {
        validator: isValidDateString,
        message: 'processedDate must be a valid YYYY-MM-DD calendar date'
      }
    },
    status: {
      type: String,
      enum: ['Active', 'Cancelled'],
      default: 'Active'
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

wasteProcessingSchema.pre('validate', function () {
  if (this.processCategory !== 'Composting' && this.compostBatchId) {
    this.invalidate('compostBatchId', 'Only Composting records may reference a compostBatchId');
  }
});

wasteProcessingSchema.index({ userId: 1, wasteRecordId: 1, status: 1 });
wasteProcessingSchema.index({ userId: 1, processCategory: 1, processedDate: -1 });
wasteProcessingSchema.index({ userId: 1, compostBatchId: 1, status: 1 });

module.exports = mongoose.model('WasteProcessing', wasteProcessingSchema);
module.exports.PROCESS_CATEGORIES = PROCESS_CATEGORIES;
