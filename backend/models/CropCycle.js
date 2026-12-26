const mongoose = require('mongoose');
const { isValidDateString, STAGE_LABELS } = require('../utils/cropStageCatalog');

const stageWindowSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      enum: Object.keys(STAGE_LABELS)
    },
    labelEn: { type: String, required: true, trim: true },
    labelTa: { type: String, required: true, trim: true },
    startDay: { type: Number, required: true },
    endDay: { type: Number, required: true }
  },
  { _id: false }
);

const cropCycleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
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
    acreage: {
      type: Number,
      required: true,
      min: 0.01
    },
    acreageUnit: {
      type: String,
      enum: ['Acres', 'Hectares', 'Cents'],
      default: 'Acres'
    },
    soilType: {
      type: String,
      default: '',
      trim: true,
      maxlength: 60
    },
    sowingDate: {
      type: String,
      required: true,
      validate: {
        validator: isValidDateString,
        message: 'sowingDate must be a valid YYYY-MM-DD calendar date'
      }
    },
    expectedDurationDays: {
      type: Number,
      required: true,
      min: 1,
      max: 1825
    },
    estimatedHarvestDate: {
      type: String,
      required: true,
      validate: {
        validator: isValidDateString,
        message: 'estimatedHarvestDate must be a valid YYYY-MM-DD calendar date'
      }
    },
    stageTimeline: {
      type: [stageWindowSchema],
      default: []
    },
    observedStage: {
      type: String,
      default: null,
      validate: {
        validator: (v) => v === null || v === '' || Object.keys(STAGE_LABELS).includes(v),
        message: 'observedStage must be a valid growth stage key or null'
      }
    },
    observedStageUpdatedAt: {
      type: Date,
      default: null
    },
    stageSource: {
      type: String,
      enum: ['Estimated', 'FarmerConfirmed'],
      default: 'Estimated'
    },
    status: {
      type: String,
      enum: ['Active', 'Growing', 'Completed', 'Archived'],
      default: 'Active',
      index: true
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000
    }
  },
  {
    timestamps: true,
    collection: 'cropcycles'
  }
);

cropCycleSchema.index({ userId: 1, status: 1, sowingDate: -1 });
cropCycleSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('CropCycle', cropCycleSchema);
