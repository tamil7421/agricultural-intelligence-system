const mongoose = require('mongoose');

const cropRecommendationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  soilType: {
    type: String,
    required: true
  },
  season: {
    type: String,
    required: true
  },
  temperature: {
    type: Number,
    required: false
  },
  rainfall: {
    type: Number,
    required: false
  },
  recommendedCrop: {
    type: String,
    required: true
  },
  rankedCrops: {
    type: Array,
    default: []
  },
  autoAnalysis: {
    type: Object,
    default: {}
  },
  suitableConditions: {
    type: String,
    default: "Information not available"
  },
  reasoning: {
    type: String,
    default: "Matched based on general agricultural parameters"
  },
  growingInformation: {
    type: String,
    default: "Consult local agricultural extension for specific growing practices"
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('CropRecommendation', cropRecommendationSchema);