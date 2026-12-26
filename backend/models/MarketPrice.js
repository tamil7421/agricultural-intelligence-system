const mongoose = require('mongoose');

const marketPriceSchema = new mongoose.Schema(
  {
    source: {
      type: String,
      required: true,
      trim: true,
      default: 'AGMARKNET & Tamil Nadu Department of Agricultural Marketing (Regulated Markets / APMC)'
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: 'https://data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070'
    },
    sourceRecordId: {
      type: String,
      trim: true
    },
    state: {
      type: String,
      required: true,
      default: 'Tamil Nadu',
      trim: true
    },
    stateTa: {
      type: String,
      default: 'தமிழ்நாடு',
      trim: true
    },
    district: {
      type: String,
      required: true,
      trim: true
    },
    districtTa: {
      type: String,
      trim: true
    },
    market: {
      type: String,
      required: true,
      trim: true
    },
    marketTa: {
      type: String,
      trim: true
    },
    commodity: {
      type: String,
      required: true,
      trim: true
    },
    commodityTa: {
      type: String,
      trim: true
    },
    variety: {
      type: String,
      trim: true,
      default: 'General / APMC Standard'
    },
    grade: {
      type: String,
      trim: true,
      default: 'FAQ / Standard'
    },
    minPrice: {
      type: Number,
      required: true
    },
    maxPrice: {
      type: Number,
      required: true
    },
    modalPrice: {
      type: Number,
      required: true
    },
    prevWeekPrice: {
      type: Number,
      default: 0
    },
    priceChangePercent: {
      type: Number,
      default: 0
    },
    unit: {
      type: String,
      required: true,
      default: '₹ / Quintal',
      trim: true
    },
    unitTa: {
      type: String,
      default: '₹ / குவிண்டால்',
      trim: true
    },
    arrivalQuantity: {
      type: String,
      trim: true
    },
    marketDate: {
      type: Date,
      required: true
    },
    sourceDate: {
      type: String,
      required: true,
      trim: true
    },
    sourceUpdateDate: {
      type: String,
      required: true,
      trim: true
    },
    fetchedTimestamp: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Compound Unique Index for Deduplication across official daily syncs (protecting distinct varieties)
marketPriceSchema.index(
  { commodity: 1, district: 1, market: 1, variety: 1, sourceDate: 1 },
  { unique: true }
);

// Performance Indexes for fast multi-series trend queries and district lookups
marketPriceSchema.index({ commodity: 1, marketDate: -1 });
marketPriceSchema.index({ district: 1, marketDate: -1 });
marketPriceSchema.index({ marketDate: -1 });
marketPriceSchema.index({ sourceDate: -1 });

module.exports = mongoose.model('MarketPrice', marketPriceSchema, 'market_prices');
