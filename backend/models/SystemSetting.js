const mongoose = require('mongoose');

const systemSettingSchema = new mongoose.Schema({
    settingsKey: {
        type: String,
        default: 'platform_default',
        unique: true,
        immutable: true
    },
    // Preserved backward-compatible platform settings
    platformName: {
        type: String,
        trim: true,
        minlength: 1,
        maxlength: 120,
        default: 'Web-Based Agricultural Intelligence System'
    },
    maintenanceMode: {
        type: Boolean,
        default: false
    },
    autoMarketSync: {
        type: Boolean,
        default: true
    },
    notificationBroadcast: {
        type: Boolean,
        default: true
    },
    dataRetentionDays: {
        type: Number,
        min: 30,
        max: 3650,
        default: 365
    },
    emailAlertsEnabled: {
        type: Boolean,
        default: true
    },

    // Reference-aligned preferences & operational controls
    defaultLanguage: {
        type: String,
        enum: ['en', 'ta', 'en-ta'],
        default: 'en-ta'
    },
    dateTimeFormat: {
        type: String,
        enum: ['DD MMM YYYY, hh:mm A', 'YYYY-MM-DD HH:mm', 'DD/MM/YYYY hh:mm A'],
        default: 'DD MMM YYYY, hh:mm A'
    },
    themeMode: {
        type: String,
        enum: ['Light', 'Dark', 'Auto'],
        default: 'Light'
    },
    systemAlertsEnabled: {
        type: Boolean,
        default: true
    },
    reportNotificationsEnabled: {
        type: Boolean,
        default: true
    },
    autoBackupEnabled: {
        type: Boolean,
        default: false
    },
    defaultReportFormat: {
        type: String,
        enum: ['PDF', 'CSV', 'XLSX'],
        default: 'PDF'
    },
    analyticsTrackingEnabled: {
        type: Boolean,
        default: true
    },
    issueEscalationEnabled: {
        type: Boolean,
        default: true
    },

    // Last editor metadata (non-sensitive)
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    updatedByName: {
        type: String,
        trim: true,
        default: ''
    }
}, {
    timestamps: true,
    collection: 'systemsettings'
});

module.exports = mongoose.models.SystemSetting || mongoose.model('SystemSetting', systemSettingSchema);
