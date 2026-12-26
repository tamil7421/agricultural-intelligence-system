const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['Farmer', 'Admin', 'Agriculture Officer', 'Researcher', 'Other'],
    default: 'Farmer'
  },
  mobile: {
    type: String,
    default: ''
  },
  farmerId: {
    type: String,
    default: ''
  },
  district: {
    type: String,
    default: ''
  },
  taluk: {
    type: String,
    default: ''
  },
  village: {
    type: String,
    default: ''
  },
  state: {
    type: String,
    default: 'Tamil Nadu'
  },
  preferredLanguage: {
    type: String,
    enum: ['en', 'ta'],
    default: 'en'
  },
  profileImage: {
    type: String,
    default: ''
  },
  farmDetails: {
    farmLocation: { type: String, default: '' },
    district: { type: String, default: '' },
    village: { type: String, default: '' },
    landSize: { type: Number, default: null },
    landUnit: { type: String, enum: ['Acres', 'Hectares', 'Cents', ''], default: 'Acres' },
    mainCrops: { type: [String], default: [] },
    soilType: { type: String, default: '' },
    irrigationType: { type: String, default: '' },
    farmingMethod: { type: String, default: '' }
  },
  preferences: {
    language: { type: String, enum: ['en', 'ta'], default: 'en' },
    temperatureUnit: { type: String, enum: ['Celsius', 'Fahrenheit'], default: 'Celsius' },
    notifications: {
      marketAlerts: { type: Boolean, default: false },
      weatherAlerts: { type: Boolean, default: true },
      schemeAlerts: { type: Boolean, default: true },
      systemNotifications: { type: Boolean, default: true }
    },
    report: {
      includeWeather: { type: Boolean, default: true },
      includeMarketPrices: { type: Boolean, default: true },
      defaultFormat: { type: String, enum: ['PDF', 'Excel'], default: 'PDF' }
    }
  },
  resetPasswordToken: {
    type: String,
    default: null
  },
  resetPasswordExpire: {
    type: Date,
    default: null
  },
  tokenVersion: {
    type: Number,
    default: 0
  },
  failedLoginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date,
    default: null
  }
}, { timestamps: true });

// Hash password securely before saving (Updated for modern Mongoose)
UserSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

module.exports = mongoose.model('User', UserSchema);
