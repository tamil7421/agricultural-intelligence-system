const mongoose = require('mongoose');

const detectionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  imagePath: {
    type: String,
    required: true
  },
  cropName: {
    type: String,
    required: true
  },
  diseaseName: {
    type: String,
    required: true
  },
  confidence: {
    type: Number,
    required: true
  },
  symptoms: {
    type: [String],
    default: []
  },
  causes: {
    type: [String],
    default: []
  },
  treatments: {
    type: [String],
    default: []
  },
  prevention: {
    type: [String],
    default: []
  },
  precautions: {
    type: [String],
    default: []
  },
  date: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Detection', detectionSchema);