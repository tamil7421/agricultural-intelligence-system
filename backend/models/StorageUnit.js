const mongoose = require('mongoose');

const isFinitePositive = (val) => typeof val === 'number' && Number.isFinite(val) && val > 0;

/**
 * Farmer-owned storage facility model.
 *
 * Note: Do NOT store an independently editable `storedKg` field here.
 * Stored quantities and utilization must be computed dynamically from
 * HarvestRecord documents in the Step 3 API layer, which must also
 * enforce storage capacity atomically to prevent concurrent over-allocation.
 *
 * Historical data protection: Use `status: 'Archived'` rather than cascading
 * deletes so historical HarvestRecord references remain intact.
 */
const storageUnitSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    storageType: {
      type: String,
      enum: ['Warehouse', 'Cold Storage', 'Dry Storage', 'Silo', 'Other'],
      default: 'Warehouse'
    },
    capacityKg: {
      type: Number,
      required: true,
      min: [1, 'capacityKg must be at least 1 kg'],
      validate: {
        validator: isFinitePositive,
        message: 'capacityKg must be a positive finite number'
      }
    },
    location: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500
    },
    status: {
      type: String,
      enum: ['Active', 'Full', 'Maintenance', 'Archived'],
      default: 'Active'
    }
  },
  {
    timestamps: true
  }
);

storageUnitSchema.index({ userId: 1, status: 1 });
storageUnitSchema.index({ userId: 1, name: 1 });

module.exports = mongoose.model('StorageUnit', storageUnitSchema);
