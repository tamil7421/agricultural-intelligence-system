const mongoose = require('mongoose');

const schemeSchema = new mongoose.Schema(
  {
    schemeNameEn: {
      type: String,
      required: true,
      trim: true
    },
    schemeNameTa: {
      type: String,
      required: true,
      trim: true
    },
    governmentLevel: {
      type: String,
      required: true,
      enum: ['Tamil Nadu', 'Central Government']
    },
    category: {
      type: String,
      required: true,
      enum: [
        'Subsidy',
        'Crop Insurance',
        'Equipment',
        'Crop Support',
        'Farmer Welfare',
        'Other'
      ]
    },
    descriptionEn: {
      type: String,
      required: true,
      trim: true
    },
    descriptionTa: {
      type: String,
      required: true,
      trim: true
    },
    eligibilityEn: {
      type: String,
      required: true,
      trim: true
    },
    eligibilityTa: {
      type: String,
      required: true,
      trim: true
    },
    benefitsEn: {
      type: String,
      required: true,
      trim: true
    },
    benefitsTa: {
      type: String,
      required: true,
      trim: true
    },
    documentsEn: {
      type: [String], // UPDATED to Array of Strings
      default: ['Not specified in the verified source']
    },
    documentsTa: {
      type: [String], // UPDATED to Array of Strings
      default: ['சரிபார்க்கப்பட்ட ஆதாரத்தில் குறிப்பிடப்படவில்லை']
    },
    applicationInfoEn: {
      type: String,
      default: 'Not specified in the verified source',
      trim: true
    },
    applicationInfoTa: {
      type: String,
      default: 'சரிபார்க்கப்பட்ட ஆதாரத்தில் குறிப்பிடப்படவில்லை',
      trim: true
    },
    officialUrl: {
      type: String,
      required: true,
      trim: true
    },
    sourceUrl: {
      type: String,
      required: true,
      trim: true
    },
    verificationDate: {
      type: String,
      required: true,
      trim: true
    },
    currentStatus: {
      type: String,
      required: true,
      enum: ['VERIFIED CURRENT', 'REQUIRES FURTHER VERIFICATION']
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Scheme', schemeSchema, 'schemes');