const mongoose = require('mongoose');
const { isValidDateString } = require('../utils/cropStageCatalog');

const isFiniteNonNegative = (val) => typeof val === 'number' && Number.isFinite(val) && val >= 0;
const isFinitePositive = (val) => typeof val === 'number' && Number.isFinite(val) && val > 0;
const isValidNullablePct = (val) =>
  val === null || val === undefined || (typeof val === 'number' && Number.isFinite(val) && val >= 0 && val <= 100);
const isValidNullablePositive = (val) =>
  val === null || val === undefined || (typeof val === 'number' && Number.isFinite(val) && val > 0);

const inspectionSchema = new mongoose.Schema(
  {
    moisturePct: {
      type: Number,
      default: null,
      validate: {
        validator: isValidNullablePct,
        message: 'moisturePct must be between 0 and 100'
      }
    },
    grainQuality: {
      type: String,
      default: '',
      trim: true,
      maxlength: 60
    },
    foreignMatterPct: {
      type: Number,
      default: null,
      validate: {
        validator: isValidNullablePct,
        message: 'foreignMatterPct must be between 0 and 100'
      }
    },
    damagedProducePct: {
      type: Number,
      default: null,
      validate: {
        validator: isValidNullablePct,
        message: 'damagedProducePct must be between 0 and 100'
      }
    },
    inspectedAt: {
      type: Date,
      default: null
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500
    }
  },
  { _id: false }
);

/**
 * Farmer-owned harvest & post-harvest record model.
 * Canonical quantities are stored in kilograms (`harvestedQuantityKg`, `*LossKg`).
 * Step 3 APIs must convert user-entered kg / Quintals / Tonnes to kg and
 * enforce StorageUnit capacity atomically when assigning stored batches.
 */
const harvestRecordSchema = new mongoose.Schema(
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
      default: null
    },
    storageUnitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StorageUnit',
      default: null
    },
    cropName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    variety: {
      type: String,
      default: '',
      trim: true,
      maxlength: 100
    },
    harvestDate: {
      type: String,
      required: true,
      validate: {
        validator: isValidDateString,
        message: 'harvestDate must be a valid YYYY-MM-DD calendar date'
      }
    },
    harvestedArea: {
      type: Number,
      default: null,
      validate: {
        validator: isValidNullablePositive,
        message: 'harvestedArea must be a positive number when provided'
      }
    },
    areaUnit: {
      type: String,
      enum: ['Acres', 'Hectares', 'Cents'],
      default: 'Acres'
    },
    harvestedQuantityKg: {
      type: Number,
      required: true,
      min: [0.1, 'harvestedQuantityKg must be at least 0.1 kg'],
      validate: {
        validator: isFinitePositive,
        message: 'harvestedQuantityKg must be a positive finite number'
      }
    },
    displayUnit: {
      type: String,
      enum: ['kg', 'Quintals', 'Tonnes'],
      default: 'kg'
    },
    harvestingLossKg: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: isFiniteNonNegative,
        message: 'harvestingLossKg must be a non-negative finite number'
      }
    },
    handlingLossKg: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: isFiniteNonNegative,
        message: 'handlingLossKg must be a non-negative finite number'
      }
    },
    storageLossKg: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: isFiniteNonNegative,
        message: 'storageLossKg must be a non-negative finite number'
      }
    },
    batchCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40
    },
    batchStatus: {
      type: String,
      enum: ['Stored', 'Processing', 'Distributed'],
      default: 'Stored'
    },
    qualityGrade: {
      type: String,
      enum: ['A', 'B', 'C', 'Ungraded'],
      default: 'Ungraded'
    },
    inspection: {
      type: inspectionSchema,
      default: () => ({})
    }
  },
  {
    timestamps: true
  }
);

// Schema-level safeguard: total post-harvest losses must never exceed harvestedQuantityKg
harvestRecordSchema.pre('validate', function () {
  const qty = Number(this.harvestedQuantityKg);
  const hLoss = Number(this.harvestingLossKg ?? 0);
  const haLoss = Number(this.handlingLossKg ?? 0);
  const sLoss = Number(this.storageLossKg ?? 0);

  if (Number.isFinite(qty) && Number.isFinite(hLoss) && Number.isFinite(haLoss) && Number.isFinite(sLoss)) {
    const totalLoss = hLoss + haLoss + sLoss;
    if (totalLoss > qty) {
      this.invalidate(
        'harvestingLossKg',
        'Total post-harvest losses (harvesting + handling + storage) cannot exceed harvestedQuantityKg'
      );
    }
  }
});

// Compound unique index: unique batchCode per farmer, while allowing different farmers to reuse the same code
harvestRecordSchema.index({ userId: 1, batchCode: 1 }, { unique: true });
harvestRecordSchema.index({ userId: 1, harvestDate: -1 });
harvestRecordSchema.index({ userId: 1, storageUnitId: 1, batchStatus: 1 });

module.exports = mongoose.model('HarvestRecord', harvestRecordSchema);
