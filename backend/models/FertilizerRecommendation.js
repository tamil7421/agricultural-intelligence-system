const mongoose = require('mongoose');

const fertilizerRecommendationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  cropName: {
    type: String,
    required: true
  },
  soilType: {
    type: String,
    required: true
  },
  nitrogen: {
    type: Number,
    required: true
  },
  phosphorus: {
    type: Number,
    required: true
  },
  potassium: {
    type: Number,
    required: true
  },
  recommendedFertilizer: {
    type: String,
    required: true
  },
  fertilizerType: {
    type: String,
    required: true
  },
  reasonForRecommendation: {
    type: String,
    required: true
  },
  applicationRecommendation: {
    type: String,
    required: true
  },
  farmerPrecautions: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('FertilizerRecommendation', fertilizerRecommendationSchema);