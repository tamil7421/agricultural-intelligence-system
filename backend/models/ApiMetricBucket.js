const mongoose = require('mongoose');

const apiMetricBucketSchema = new mongoose.Schema({
    timeBucket: {
        type: Date,
        required: true
    },
    moduleKey: {
        type: String,
        required: true,
        index: true,
        trim: true
    },
    routeTemplate: {
        type: String,
        required: true,
        trim: true
    },
    httpMethod: {
        type: String,
        required: true,
        uppercase: true,
        trim: true
    },
    totalRequests: {
        type: Number,
        default: 0,
        min: 0
    },
    successfulRequests: {
        type: Number,
        default: 0,
        min: 0
    },
    clientErrorCount: {
        type: Number,
        default: 0,
        min: 0
    },
    serverErrorCount: {
        type: Number,
        default: 0,
        min: 0
    },
    totalDurationMs: {
        type: Number,
        default: 0,
        min: 0
    },
    maxDurationMs: {
        type: Number,
        default: 0,
        min: 0
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: false,
    collection: 'apimetricbuckets'
});

// Compound unique index for atomic aggregation upserts
apiMetricBucketSchema.index(
    { timeBucket: 1, moduleKey: 1, routeTemplate: 1, httpMethod: 1 },
    { unique: true }
);

// Secondary query index for time-range filtering
apiMetricBucketSchema.index({ timeBucket: -1, moduleKey: 1 });

// Task 2: 90-day TTL retention index to prevent unbounded storage
// Only applied to apimetricbuckets; does not affect users, activitylogs, or audit logs
apiMetricBucketSchema.index(
    { timeBucket: 1 },
    { expireAfterSeconds: 90 * 24 * 60 * 60 } // 90 days
);

const ApiMetricBucket = mongoose.models.ApiMetricBucket || mongoose.model('ApiMetricBucket', apiMetricBucketSchema);

module.exports = ApiMetricBucket;
