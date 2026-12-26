const mongoose = require('mongoose');

const systemModuleSchema = new mongoose.Schema({
  moduleKey: {
    type: String,
    required: [true, 'Module key is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^[a-z0-9_-]+$/, 'Module key may only contain lowercase alphanumeric characters, dashes, and underscores']
  },
  name: {
    type: String,
    required: [true, 'Module name is required'],
    trim: true,
    maxlength: [100, 'Module name cannot exceed 100 characters']
  },
  description: {
    type: String,
    default: '',
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  route: {
    type: String,
    required: [true, 'Module route is required'],
    trim: true
  },
  icon: {
    type: String,
    default: '📦',
    trim: true
  },
  category: {
    type: String,
    default: 'General',
    trim: true
  },
  farmerAccess: {
    type: Boolean,
    default: true
  },
  adminAccess: {
    type: Boolean,
    default: true
  },
  status: {
    type: String,
    enum: ['Active', 'Disabled', 'Maintenance', 'Archived', 'Draft'],
    default: 'Draft',
    index: true
  },
  isCore: {
    type: Boolean,
    default: false,
    index: true
  },
  isBuiltIn: {
    type: Boolean,
    default: false
  },
  sortOrder: {
    type: Number,
    default: 0
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, { timestamps: true });

// Compound indexes for fast sorting and category/status filtering
systemModuleSchema.index({ status: 1, sortOrder: 1 });
systemModuleSchema.index({ category: 1 });

module.exports = mongoose.model('SystemModule', systemModuleSchema);

