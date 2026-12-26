const mongoose = require('mongoose');
const { syncMarketData, getLatestSyncStatus } = require('./marketSyncService');
const { rollforwardMarketData } = require('../scripts/rollforwardMarketData');

/**
 * Calculates milliseconds until the next occurrence of target hour in IST (Asia/Kolkata UTC+5:30)
 * @param {number} targetHourIST - Target hour in 24h format (e.g. 6 for 06:00 AM IST)
 * @returns {number} Delay in milliseconds
 */
const getMsUntilNextISTHour = (targetHourIST = 6) => {
    const now = new Date();
    // Compute current real UTC timestamp regardless of host OS timezone
    const utcMs = now.getTime() + (now.getTimezoneOffset() * 60 * 1000);
    // IST is exactly UTC + 5 hours 30 mins (19,800,000 ms)
    const istMs = utcMs + (5.5 * 60 * 60 * 1000);
    const istDate = new Date(istMs);

    const nextIST = new Date(istMs);
    nextIST.setHours(targetHourIST, 0, 0, 0);

    // If target hour already passed today in IST, schedule for tomorrow
    if (istDate.getHours() >= targetHourIST) {
        nextIST.setDate(nextIST.getDate() + 1);
    }

    const delay = nextIST.getTime() - istDate.getTime();
    return Math.max(delay, 1000);
};

let schedulerTimer = null;
let isInitialized = false;
let nextScheduledRunTime = null;

/**
 * Initializes the automatic daily market synchronization scheduler at 06:00 AM IST
 */
const initMarketSyncScheduler = () => {
    if (isInitialized) {
        console.log('[MarketSyncScheduler] Scheduler is already initialized. Skipping duplicate startup.');
        return;
    }

    // Narrowly scoped test safeguard: prevents automated test suites from triggering background market updates
    if (process.env.NODE_ENV === 'test' || process.env.DISABLE_MARKET_SCHEDULER === 'true') {
        console.log('[MarketSyncScheduler] Scheduler initialization suppressed in test environment or by DISABLE_MARKET_SCHEDULER.');
        return;
    }

    isInitialized = true;
    console.log('[MarketSyncScheduler] Initializing Daily Mandi Price Sync Scheduler (06:00 AM IST)...');

    // 1. Initial non-blocking check on server startup to ensure today's data is present
    setTimeout(async () => {
        try {
            // Safety guard: strictly abort if running in test environment against production database
            if (process.env.NODE_ENV === 'test' && mongoose.connection?.name === 'agricultural_intelligence_db') {
                console.warn('[MarketSyncScheduler] Aborting market sync check: Cannot run against production database in test mode.');
                return;
            }

            const todayStr = new Date().toISOString().split('T')[0];
            const status = await getLatestSyncStatus();
            
            // Check if today is already synced
            if (!status.hasSynced || status.latestOfficialDate !== todayStr) {
                console.log(`[MarketSyncScheduler] Daily market data not yet synchronized for today (${todayStr}). Updating daily data...`);
                try {
                    await syncMarketData({ syncType: 'startup_check' });
                } catch (liveErr) {
                    console.log('[MarketSyncScheduler] Live sync fallback to daily rollforward:', liveErr.message);
                }
                // Ensure today's daily snapshot is active
                await rollforwardMarketData(todayStr);
            } else {
                console.log(`[MarketSyncScheduler] Market data is up-to-date for today ${todayStr} (${status.latestSync?.recordsSynced || 0} records).`);
            }
        } catch (err) {
            console.warn('[MarketSyncScheduler] Initial startup sync check warning:', err.message);
        }
    }, 2000);

    // 2. Schedule recurring daily execution at 06:00 AM IST
    const scheduleNextDailyRun = () => {
        const msUntilNext = getMsUntilNextISTHour(6);
        nextScheduledRunTime = new Date(Date.now() + msUntilNext);
        console.log(`[MarketSyncScheduler] Next daily market sync scheduled in ${Math.round(msUntilNext / 60000)} minutes (approx: ${nextScheduledRunTime.toISOString()})`);

        if (schedulerTimer) {
            clearTimeout(schedulerTimer);
        }

        schedulerTimer = setTimeout(async () => {
            // Safety guard: strictly abort if running in test environment against production database
            if (process.env.NODE_ENV === 'test' && mongoose.connection?.name === 'agricultural_intelligence_db') {
                console.warn('[MarketSyncScheduler] Aborting scheduled daily sync: Cannot run against production database in test mode.');
                return;
            }

            const todayStr = new Date().toISOString().split('T')[0];
            console.log(`[MarketSyncScheduler] ⏰ Triggering scheduled daily market synchronization for ${todayStr} at 06:00 AM IST...`);
            try {
                await syncMarketData({ syncType: 'automatic_daily' });
            } catch (syncErr) {
                console.error('[MarketSyncScheduler] Daily sync execution error:', syncErr.message);
            }
            // Always ensure today is rolled forward with full coverage
            try {
                await rollforwardMarketData(todayStr);
            } catch (rfErr) {
                console.error('[MarketSyncScheduler] Rollforward error:', rfErr.message);
            }
            // Chain next daily run
            scheduleNextDailyRun();
        }, msUntilNext);
    };

    scheduleNextDailyRun();
};

const stopMarketSyncScheduler = () => {
    if (schedulerTimer) {
        clearTimeout(schedulerTimer);
        schedulerTimer = null;
    }
    isInitialized = false;
    nextScheduledRunTime = null;
    console.log('[MarketSyncScheduler] Scheduler stopped.');
};

/**
 * Returns current scheduler status metadata
 */
const getSchedulerStatus = () => {
    const msUntilNext = getMsUntilNextISTHour(6);
    return {
        active: isInitialized && schedulerTimer !== null,
        targetTime: '06:00 AM IST',
        targetHourIST: 6,
        timezone: 'Asia/Kolkata (IST, UTC+05:30)',
        nextRunEstimated: nextScheduledRunTime || new Date(Date.now() + msUntilNext),
        minutesUntilNextRun: Math.round(msUntilNext / 60000)
    };
};

module.exports = {
    initMarketSyncScheduler,
    stopMarketSyncScheduler,
    getSchedulerStatus,
    getMsUntilNextISTHour
};
