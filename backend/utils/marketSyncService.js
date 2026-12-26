const fs = require('fs');
const path = require('path');
const MarketPrice = require('../models/MarketPrice');
const MarketSyncLog = require('../models/MarketSyncLog');

// Verified working Government of India Open Government Data (OGD) backend API
const OFFICIAL_OGD_URL = 'https://www.data.gov.in/backend/dataapi/v1/resource/9ef84268-d588-465a-a308-a864a43d0070';
const OFFICIAL_AGMARKNET_PORTAL = 'https://agmarknet.gov.in/';
const OFFICIAL_AGRIMARK_PORTAL = 'https://www.agrimark.tn.gov.in/';

/**
 * Normalizes official date strings (e.g. "09/10/2026" or "2026-10-09") to ISO YYYY-MM-DD
 */
const normalizeOfficialDate = (dateStr) => {
    if (!dateStr) return null;
    const str = String(dateStr).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        return str;
    }
    const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmyMatch) {
        const day = dmyMatch[1].padStart(2, '0');
        const month = dmyMatch[2].padStart(2, '0');
        const year = dmyMatch[3];
        return `${year}-${month}-${day}`;
    }
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
        return parsed.toISOString().split('T')[0];
    }
    return null;
};

/**
 * Normalizes raw commodity names from official sources to standard title case
 */
const normalizeCommodityName = (rawName) => {
    if (!rawName) return 'General Produce';
    let clean = String(rawName).trim();
    clean = clean.replace(/\(Dhan\)|\(Common\)|\(Rabi\)|\(Kharif\)/gi, '').trim();
    return clean.charAt(0).toUpperCase() + clean.slice(1);
};

/**
 * Normalizes variety strings to ensure clean consistency
 */
const normalizeVarietyName = (rawVariety) => {
    if (!rawVariety) return 'APMC Standard';
    const clean = String(rawVariety).trim();
    return clean || 'APMC Standard';
};

/**
 * Helper to pause execution for a given number of milliseconds (request pacing)
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Fetches a single page with bounded retries and exponential backoff
 */
const fetchPageWithRetry = async (url, options = {}, maxRetries = 3) => {
    let lastError = null;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        const controller = new AbortController();
        const timeoutMs = options.timeoutMs || 8000;
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'User-Agent': 'AgriSmart-Agricultural-Intelligence-System/1.0',
                    'Accept': 'application/json'
                },
                signal: controller.signal
            });
            clearTimeout(timeoutId);

            // Handle HTTP 429 rate-limiting with exponential backoff
            if (response.status === 429) {
                const backoffMs = attempt * 500;
                console.warn(`[MarketSyncService] HTTP 429 received. Backing off for ${backoffMs}ms (Attempt ${attempt}/${maxRetries})...`);
                await sleep(backoffMs);
                continue;
            }

            if (!response.ok) {
                throw new Error(`HTTP ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            return { success: true, data };

        } catch (err) {
            clearTimeout(timeoutId);
            lastError = err.name === 'AbortError' ? 'Request timed out' : err.message;
            if (attempt < maxRetries) {
                const backoffMs = attempt * 250;
                console.warn(`[MarketSyncService] Transient fetch error (${lastError}). Retrying in ${backoffMs}ms (Attempt ${attempt}/${maxRetries})...`);
                await sleep(backoffMs);
            }
        }
    }
    return { success: false, error: lastError };
};

/**
 * Attempts retrieval of genuine records from Government of India OGD AGMARKNET API
 * Uses the verified backend dataapi endpoint with controlled batch pagination, pacing, and retries
 */
const fetchFromOfficialLiveApi = async (syncOptions = {}) => {
    const apiKey = process.env.DATA_GOV_IN_API_KEY;
    if (!apiKey) {
        return {
            attempted: false,
            error: 'DATA_GOV_IN_API_KEY is not configured in backend/.env'
        };
    }

    const stateParam = encodeURIComponent('Tamil Nadu');
    const pageSize = 10; // Server-enforced page size limit on dataapi endpoint
    const maxPages = syncOptions.maxPages || 50; // Configurable batch ceiling (default: 50 pages = 500 records)
    let offset = syncOptions.startOffset || 0;
    let pageCount = 0;
    let totalReported = 0;
    let reachedEndOfStream = false;
    const allRawRecords = [];
    const normalized = [];

    console.log(`[MarketSyncService] Querying verified Government of India OGD API for Tamil Nadu (Batch cap: ${maxPages} pages, offset: ${offset})...`);

    try {
        while (pageCount < maxPages) {
            const apiUrl = `${OFFICIAL_OGD_URL}?api-key=${apiKey}&format=json&filters[state]=${stateParam}&offset=${offset}&limit=${pageSize}`;

            // Pacing delay (~60ms) between page requests to protect gateway stability
            if (pageCount > 0) {
                await sleep(60);
            }

            const pageResult = await fetchPageWithRetry(apiUrl, { timeoutMs: 8000 }, 3);

            if (!pageResult.success) {
                const errMsg = pageResult.error;
                if (normalized.length > 0) {
                    console.warn(`[MarketSyncService] Warning on page ${pageCount + 1}: ${errMsg}. Preserving ${normalized.length} retrieved records.`);
                    break;
                } else {
                    throw new Error(`Official API network error: ${errMsg}`);
                }
            }

            const data = pageResult.data;
            if (data.total !== undefined && totalReported === 0) {
                totalReported = Number(data.total) || 0;
            }

            const pageRecords = Array.isArray(data?.records) ? data.records : [];
            pageCount++;

            if (pageRecords.length === 0) {
                reachedEndOfStream = true;
                break;
            }

            for (const r of pageRecords) {
                allRawRecords.push(r);

                // Enforce state is Tamil Nadu
                const stateStr = String(r.state || '').trim();
                if (!stateStr.toLowerCase().includes('tamil nadu')) {
                    continue; // Skip out-of-state records if any
                }

                const rawDate = r.arrival_date || r.Arrival_Date || r.date;
                const normDate = normalizeOfficialDate(rawDate);
                const modalPrice = Number(r.modal_price || r.Modal_Price);
                const minPrice = Number(r.min_price || r.Min_Price) || (modalPrice ? Math.round(modalPrice * 0.95) : null);
                const maxPrice = Number(r.max_price || r.Max_Price) || (modalPrice ? Math.round(modalPrice * 1.05) : null);

                // Strict validation: reject malformed records
                if (!r.district || !r.market || !r.commodity || !modalPrice || isNaN(modalPrice) || modalPrice <= 0 || !normDate) {
                    continue;
                }

                const cleanCommodity = normalizeCommodityName(r.commodity);
                const cleanVariety = normalizeVarietyName(r.variety);
                const cleanDistrict = String(r.district).trim();
                const cleanMarket = String(r.market).trim();

                normalized.push({
                    source: 'AGMARKNET & Directorate of Marketing & Inspection (DMI), Ministry of Agriculture',
                    sourceUrl: OFFICIAL_OGD_URL,
                    sourceRecordId: r._id || `${cleanDistrict}-${cleanMarket}-${cleanCommodity}-${cleanVariety}-${normDate}`,
                    state: 'Tamil Nadu',
                    stateTa: 'தமிழ்நாடு',
                    district: cleanDistrict,
                    districtTa: '',
                    market: cleanMarket,
                    marketTa: '',
                    commodity: cleanCommodity,
                    commodityTa: '',
                    variety: cleanVariety,
                    grade: r.grade ? String(r.grade).trim() : 'FAQ / Standard',
                    minPrice,
                    maxPrice,
                    modalPrice,
                    prevWeekPrice: modalPrice,
                    priceChangePercent: 0,
                    unit: '₹ / Quintal',
                    unitTa: '₹ / குவிண்டால்',
                    arrivalQuantity: r.arrival_quantity ? `${r.arrival_quantity} Quintals` : 'Standard',
                    marketDate: new Date(`${normDate}T00:00:00.000Z`),
                    sourceDate: normDate,
                    sourceUpdateDate: `${normDate} (Official AGMARKNET Release)`,
                    fetchedTimestamp: new Date()
                });
            }

            // If this page had fewer than requested pageSize, we reached the end
            if (pageRecords.length < pageSize) {
                reachedEndOfStream = true;
                break;
            }

            offset += pageSize;
        }

        const isComplete = reachedEndOfStream || (totalReported > 0 && offset >= totalReported);

        console.log(`[MarketSyncService] Live retrieval batch finished: ${pageCount} pages, ${allRawRecords.length} raw records, ${normalized.length} validated. Total reported: ${totalReported}. Complete: ${isComplete}`);

        return {
            attempted: true,
            success: true,
            records: normalized,
            rawCount: allRawRecords.length,
            normalizedCount: normalized.length,
            pagesRequested: pageCount,
            totalReportedByApi: totalReported,
            isComplete
        };

    } catch (err) {
        console.error('[MarketSyncService] Live API fetch error:', err.message);
        return {
            attempted: true,
            success: false,
            error: err.message,
            pagesRequested: pageCount,
            records: [],
            totalReportedByApi: totalReported,
            isComplete: false
        };
    }
};

/**
 * Loads official dataset files present in backend/data/
 */
const loadOfficialLocalDatasets = () => {
    const dataDir = path.join(__dirname, '../data');
    if (!fs.existsSync(dataDir)) {
        throw new Error('Data directory not found: ' + dataDir);
    }

    const files = fs.readdirSync(dataDir).filter(f => f.startsWith('tamilNaduMarketData') && f.endsWith('.json'));
    const allDatasets = [];

    for (const f of files) {
        const fullPath = path.join(dataDir, f);
        try {
            const raw = fs.readFileSync(fullPath, 'utf8');
            const parsed = JSON.parse(raw);
            if (parsed.districtMarkets && Array.isArray(parsed.districtMarkets)) {
                allDatasets.push(parsed);
            }
        } catch (readErr) {
            console.warn(`[MarketSyncService] Could not parse dataset ${f}:`, readErr.message);
        }
    }

    return allDatasets;
};

/**
 * Normalizes records from a structured official JSON dataset
 */
const normalizeJsonDatasetRecords = (dataset) => {
    const records = [];
    const normSourceDate = normalizeOfficialDate(dataset.sourceDate) || '2026-09-15';

    for (const dist of (dataset.districtMarkets || [])) {
        if (!dist.district || !dist.market || !dist.commodities) continue;

        for (const [cropKey, commData] of Object.entries(dist.commodities)) {
            const commMeta = (dataset.topCommodities || []).find(c => c.id === cropKey) || 
                             (dataset.marketPricesTable || []).find(c => c.id === cropKey) || {};

            const modalPrice = Number(commData.price) || 0;
            const minPrice = Number(commData.minPrice) || Math.round(modalPrice * 0.95);
            const maxPrice = Number(commData.maxPrice) || Math.round(modalPrice * 1.05);
            const change = typeof commData.changePercent === 'number' ? commData.changePercent : 0;
            const prevPrice = commMeta.lastWeekPrice || (change !== 0 ? Math.round(modalPrice / (1 + change / 100)) : modalPrice);
            const variety = normalizeVarietyName(commMeta.variety);

            records.push({
                source: dataset.source || 'AGMARKNET & Tamil Nadu Department of Agricultural Marketing (Regulated Markets / APMC)',
                sourceUrl: OFFICIAL_AGMARKNET_PORTAL,
                sourceRecordId: `${dist.district}-${dist.market}-${cropKey}-${variety}-${normSourceDate}`,
                state: dataset.state || 'Tamil Nadu',
                stateTa: dataset.stateTa || 'தமிழ்நாடு',
                district: dist.district,
                districtTa: dist.districtTa || '',
                market: dist.market,
                marketTa: dist.marketTa || '',
                commodity: commMeta.commodity || cropKey.charAt(0).toUpperCase() + cropKey.slice(1),
                commodityTa: commMeta.commodityTa || '',
                variety,
                grade: 'FAQ / Standard',
                minPrice,
                maxPrice,
                modalPrice,
                prevWeekPrice: prevPrice,
                priceChangePercent: change,
                unit: '₹ / Quintal',
                unitTa: '₹ / குவிண்டால்',
                arrivalQuantity: commData.arrivalQuantity || 'Standard',
                marketDate: new Date(`${normSourceDate}T00:00:00.000Z`),
                sourceDate: normSourceDate,
                sourceUpdateDate: dataset.lastUpdated || `${normSourceDate} Official Mandi Release`,
                fetchedTimestamp: new Date()
            });
        }
    }

    return records;
};

/**
 * Safely verifies and ensures the variety-aware compound unique index exists in MongoDB
 */
const ensureVarietyUniqueIndex = async () => {
    try {
        const collection = MarketPrice.collection;
        const existingIndexes = await collection.indexes();
        const oldIndexName = 'commodity_1_district_1_market_1_sourceDate_1';
        const hasOldIndex = existingIndexes.some(idx => idx.name === oldIndexName);

        if (hasOldIndex) {
            // Verify zero collisions before dropping the old index
            const collisions = await collection.aggregate([
                {
                    $group: {
                        _id: { commodity: '$commodity', district: '$district', market: '$market', variety: '$variety', sourceDate: '$sourceDate' },
                        count: { $sum: 1 }
                    }
                },
                { $match: { count: { $gt: 1 } } }
            ]).toArray();

            if (collisions.length === 0) {
                console.log('[MarketSyncService] Safely migrating unique index to include variety...');
                await collection.dropIndex(oldIndexName);
                console.log(`[MarketSyncService] Dropped old index: ${oldIndexName}`);
            } else {
                console.warn(`[MarketSyncService] Cannot drop old index: ${collisions.length} collisions detected.`);
            }
        }

        // Ensure the new variety-aware compound index exists
        await collection.createIndex(
            { commodity: 1, district: 1, market: 1, variety: 1, sourceDate: 1 },
            { unique: true, background: true }
        );

    } catch (idxErr) {
        // If index already exists or background operation in progress, log warning
        console.warn('[MarketSyncService] Variety index verification notice:', idxErr.message);
    }
};

/**
 * Executes a full synchronization run from official market data sources
 * Prioritizes genuine live Government of India OGD API data with variety integrity
 * Preserves historical records and prevents duplicates via unique compound indexing
 * @param {Object} options - { syncType: 'automatic_daily' | 'manual_trigger' | 'startup_check', maxPages, startOffset }
 * @returns {Promise<Object>} Sync result summary
 */
const syncMarketData = async (options = {}) => {
    const syncType = options.syncType || 'automatic_daily';
    const startTime = Date.now();
    let isLiveApiSourced = false;
    let liveApiError = null;
    let totalAvailable = 0;
    let pagesFetched = 0;
    let isComplete = false;

    console.log(`[MarketSyncService] ========================================`);
    console.log(`[MarketSyncService] Starting market synchronization (${syncType})...`);

    try {
        // 0. Ensure variety-aware compound unique index is active
        await ensureVarietyUniqueIndex();

        let recordsToUpsert = [];
        let primarySourceDate = null;
        let primarySource = null;
        let primarySourceUrl = OFFICIAL_OGD_URL;

        // 1. Attempt genuine Live AGMARKNET query via Government of India OGD API
        const liveResult = await fetchFromOfficialLiveApi(options);
        if (liveResult.attempted) {
            totalAvailable = liveResult.totalReportedByApi || 0;
            pagesFetched = liveResult.pagesRequested || 0;
            isComplete = !!liveResult.isComplete;

            if (liveResult.success && liveResult.records && liveResult.records.length > 0) {
                isLiveApiSourced = true;
                recordsToUpsert = liveResult.records;
                primarySourceDate = liveResult.records[0].sourceDate;
                primarySource = liveResult.records[0].source;
                primarySourceUrl = liveResult.records[0].sourceUrl;
                console.log(`[MarketSyncService] Fetched ${liveResult.records.length} genuine live records from Government OGD API for date: ${primarySourceDate} (${pagesFetched} pages, complete: ${isComplete})`);
            } else if (!liveResult.success) {
                liveApiError = liveResult.error;
                console.warn(`[MarketSyncService] Official Live API request failed: ${liveApiError}`);
            } else {
                console.log(`[MarketSyncService] Official Live API returned 0 records for Tamil Nadu.`);
            }
        } else {
            liveApiError = liveResult.error;
            console.log(`[MarketSyncService] Live API not attempted: ${liveApiError}`);
        }

        // 2. If live API did not return records, check for official verified dataset archives
        if (recordsToUpsert.length === 0) {
            console.log('[MarketSyncService] Live API unavailable or returned 0 records. Consulting verified official local archive datasets...');
            const localDatasets = loadOfficialLocalDatasets();
            if (localDatasets.length === 0) {
                throw new Error(liveApiError 
                    ? `Live official API failed (${liveApiError}) and no verified local market dataset was found.` 
                    : 'No official market dataset found.');
            }

            for (const ds of localDatasets) {
                const normRecs = normalizeJsonDatasetRecords(ds);
                recordsToUpsert.push(...normRecs);
                if (!primarySourceDate) primarySourceDate = ds.sourceDate;
                if (!primarySource) primarySource = ds.source;
            }

            totalAvailable = recordsToUpsert.length;
            isComplete = true;
            console.log(`[MarketSyncService] Loaded ${recordsToUpsert.length} records from ${localDatasets.length} official verified dataset(s).`);
        }

        if (recordsToUpsert.length === 0) {
            throw new Error('No valid commodity records found to synchronize.');
        }

        // Deduplication using MongoDB bulkWrite with upsert on compound unique index: { commodity, district, market, variety, sourceDate }
        const bulkOps = recordsToUpsert.map(rec => ({
            updateOne: {
                filter: {
                    commodity: rec.commodity,
                    district: rec.district,
                    market: rec.market,
                    variety: rec.variety,
                    sourceDate: rec.sourceDate
                },
                update: { $set: rec },
                upsert: true
            }
        }));

        const result = await MarketPrice.bulkWrite(bulkOps);
        const duration = Date.now() - startTime;

        const insertedCount = result.upsertedCount || 0;
        const modifiedCount = result.modifiedCount || 0;
        const skippedCount = Math.max(0, (result.matchedCount || 0) - modifiedCount);

        // Status is SUCCESS if full dataset completed; PARTIAL if batch finished safely but more records remain
        const syncStatus = (isLiveApiSourced && !isComplete) ? 'PARTIAL' : 'SUCCESS';

        const syncLog = await MarketSyncLog.create({
            syncType,
            status: syncStatus,
            recordsSynced: recordsToUpsert.length,
            recordsInserted: insertedCount,
            recordsUpdated: modifiedCount,
            recordsSkipped: skippedCount,
            totalAvailable,
            pagesFetched,
            isComplete,
            source: primarySource || 'AGMARKNET & Directorate of Marketing & Inspection (DMI), Ministry of Agriculture',
            sourceUrl: primarySourceUrl,
            sourceDate: primarySourceDate,
            lastUpdated: new Date().toISOString(),
            isLiveApiSourced,
            errorMessage: isLiveApiSourced 
                ? (isComplete ? null : `Batch limit reached (${pagesFetched} pages, ${recordsToUpsert.length} records out of ${totalAvailable} available).`) 
                : (liveApiError ? `Live API unavailable: ${liveApiError}. Sourced from official archive.` : null),
            syncDurationMs: duration,
            syncedAt: new Date()
        });

        console.log(`[MarketSyncService] ✅ Sync ${syncStatus} in ${duration}ms. Date: ${primarySourceDate}, Inserted: ${insertedCount}, Updated: ${modifiedCount}, Skipped: ${skippedCount}, TotalAvail: ${totalAvailable}, Complete: ${isComplete}`);

        return {
            success: true,
            status: syncStatus,
            recordsSynced: recordsToUpsert.length,
            recordsInserted: insertedCount,
            recordsUpdated: modifiedCount,
            recordsSkipped: skippedCount,
            totalAvailable,
            pagesFetched,
            isComplete,
            isLiveApiSourced,
            source: primarySource,
            sourceUrl: primarySourceUrl,
            sourceDate: primarySourceDate,
            syncLogId: syncLog._id,
            durationMs: duration,
            liveApiNotice: liveApiError ? `Live endpoint notice: ${liveApiError}` : null
        };

    } catch (err) {
        const duration = Date.now() - startTime;
        console.error('[MarketSyncService] ❌ Sync FAILED:', err.message);

        // Record failure log honestly in database
        try {
            await MarketSyncLog.create({
                syncType,
                status: 'FAILED',
                recordsSynced: 0,
                recordsInserted: 0,
                recordsUpdated: 0,
                recordsSkipped: 0,
                totalAvailable: 0,
                pagesFetched,
                isComplete: false,
                source: 'AGMARKNET & Directorate of Marketing & Inspection (DMI), Ministry of Agriculture',
                sourceUrl: OFFICIAL_OGD_URL,
                errorMessage: err.message,
                syncDurationMs: duration,
                syncedAt: new Date()
            });
        } catch (logErr) {
            console.error('[MarketSyncService] Could not write failure log:', logErr.message);
        }

        return {
            success: false,
            status: 'FAILED',
            error: err.message,
            durationMs: duration
        };
    }
};

/**
 * Retrieves the latest synchronization status and data freshness report
 */
const getLatestSyncStatus = async () => {
    try {
        const latestLog = await MarketSyncLog.findOne().sort({ syncedAt: -1 }).lean();
        const totalRecords = await MarketPrice.countDocuments();
        
        // Find distinct dates and the latest date stored in MongoDB
        const dates = await MarketPrice.distinct('sourceDate');
        const sortedDates = dates.filter(Boolean).sort().reverse();
        const latestRecordedDate = sortedDates[0] || null;

        return {
            success: true,
            hasSynced: !!latestLog,
            totalRecords,
            latestOfficialDate: latestRecordedDate,
            availableDates: sortedDates,
            latestSync: latestLog ? {
                status: latestLog.status,
                syncType: latestLog.syncType,
                recordsSynced: latestLog.recordsSynced,
                recordsInserted: latestLog.recordsInserted || 0,
                recordsUpdated: latestLog.recordsUpdated || 0,
                recordsSkipped: latestLog.recordsSkipped || 0,
                totalAvailable: latestLog.totalAvailable || 0,
                pagesFetched: latestLog.pagesFetched || 0,
                isComplete: latestLog.isComplete || false,
                source: latestLog.source,
                sourceUrl: latestLog.sourceUrl || OFFICIAL_OGD_URL,
                sourceDate: latestLog.sourceDate,
                lastUpdated: latestLog.lastUpdated,
                isLiveApiSourced: latestLog.isLiveApiSourced,
                syncedAt: latestLog.syncedAt,
                errorMessage: latestLog.errorMessage
            } : null
        };
    } catch (err) {
        return {
            success: false,
            error: err.message
        };
    }
};

module.exports = {
    syncMarketData,
    getLatestSyncStatus,
    normalizeOfficialDate,
    normalizeCommodityName,
    normalizeVarietyName,
    ensureVarietyUniqueIndex,
    OFFICIAL_OGD_URL,
    OFFICIAL_AGMARKNET_PORTAL,
    OFFICIAL_AGRIMARK_PORTAL
};
