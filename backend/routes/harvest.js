const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();
const { verifyToken, checkRole } = require('../middleware/authMiddleware');
const HarvestRecord = require('../models/HarvestRecord');
const StorageUnit = require('../models/StorageUnit');
const CropCycle = require('../models/CropCycle');
const MarketPrice = require('../models/MarketPrice');
const User = require('../models/User');
const { isValidDateString } = require('../utils/cropStageCatalog');

// Enforce Farmer authentication and authorization on every harvest endpoint
router.use(verifyToken, checkRole(['Farmer']));

const UNIT_TO_KG = {
  kg: 1,
  Quintals: 100,
  Tonnes: 1000
};

const VALID_GRADES = ['A', 'B', 'C', 'Ungraded'];
const VALID_BATCH_STATUSES = ['Stored', 'Processing', 'Distributed'];
const VALID_STORAGE_TYPES = ['Warehouse', 'Cold Storage', 'Dry Storage', 'Silo', 'Other'];
const VALID_STORAGE_STATUSES = ['Active', 'Full', 'Maintenance', 'Archived'];
const VALID_AREA_UNITS = ['Acres', 'Hectares', 'Cents'];

// In-process per-storage-unit mutex queue for standalone MongoDB deployments
// where multi-document replica-set transactions are unavailable.
const storageLockQueues = new Map();

async function withStorageLock(storageId, fn) {
  if (!storageId) return fn();
  const key = String(storageId);
  const prev = storageLockQueues.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  storageLockQueues.set(key, prev.then(() => current, () => current));
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (storageLockQueues.get(key) === current) {
      storageLockQueues.delete(key);
    }
  }
}

/**
 * Deterministic multi-unit locking: deduplicates and sorts storage IDs
 * lexicographically before acquiring sequential mutexes, preventing deadlocks
 * when reassigning a Stored batch between two storage units concurrently.
 */
async function withStorageLocks(storageIds, fn) {
  const ordered = [...new Set((storageIds || []).filter(Boolean).map(String))].sort();
  if (ordered.length === 0) return fn();
  const acquireAt = (idx) => {
    if (idx >= ordered.length) return fn();
    return withStorageLock(ordered[idx], () => acquireAt(idx + 1));
  };
  return acquireAt(0);
}

function isValidObjectId(id) {
  return Boolean(id && mongoose.Types.ObjectId.isValid(id));
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function toKg(value, unit = 'kg') {
  const num = Number(value);
  if (!Number.isFinite(num)) return NaN;
  const factor = UNIT_TO_KG[unit];
  if (!factor) return NaN;
  return round2(num * factor);
}

function enrichRecord(doc) {
  const obj = doc && typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const harvestedKg = round2(obj.harvestedQuantityKg || 0);
  const harvestingLossKg = round2(obj.harvestingLossKg || 0);
  const handlingLossKg = round2(obj.handlingLossKg || 0);
  const storageLossKg = round2(obj.storageLossKg || 0);
  const totalLossKg = round2(harvestingLossKg + handlingLossKg + storageLossKg);
  const usableQuantityKg = round2(Math.max(0, harvestedKg - totalLossKg));
  const lossPct = harvestedKg > 0 ? round2((totalLossKg / harvestedKg) * 100) : 0;

  return {
    ...obj,
    harvestedQuantityKg: harvestedKg,
    harvestingLossKg,
    handlingLossKg,
    storageLossKg,
    totalLossKg,
    usableQuantityKg,
    lossPct
  };
}

async function getStoredKgForUnit(userId, storageUnitId, excludeRecordId = null) {
  const match = {
    userId: new mongoose.Types.ObjectId(userId),
    storageUnitId: new mongoose.Types.ObjectId(storageUnitId),
    batchStatus: 'Stored'
  };
  if (excludeRecordId && isValidObjectId(excludeRecordId)) {
    match._id = { $ne: new mongoose.Types.ObjectId(excludeRecordId) };
  }
  const rows = await HarvestRecord.find(match).lean();
  return rows.reduce((sum, r) => {
    const qty = Number(r.harvestedQuantityKg || 0);
    const losses = Number(r.harvestingLossKg || 0) + Number(r.handlingLossKg || 0) + Number(r.storageLossKg || 0);
    return sum + Math.max(0, qty - losses);
  }, 0);
}

async function getStoredMapByUnit(userId) {
  const rows = await HarvestRecord.find({
    userId,
    storageUnitId: { $ne: null },
    batchStatus: 'Stored'
  }).lean();

  const map = new Map();
  for (const r of rows) {
    const key = String(r.storageUnitId);
    const qty = Number(r.harvestedQuantityKg || 0);
    const losses = Number(r.harvestingLossKg || 0) + Number(r.handlingLossKg || 0) + Number(r.storageLossKg || 0);
    const usable = Math.max(0, qty - losses);
    const prev = map.get(key) || { storedKg: 0, batchCount: 0 };
    map.set(key, {
      storedKg: round2(prev.storedKg + usable),
      batchCount: prev.batchCount + 1
    });
  }
  return map;
}

async function generateUniqueBatchCode(userId, cropName, harvestDate) {
  const cleanCrop = String(cropName || 'CRP')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 3) || 'CRP';
  const year = String(harvestDate || '').slice(0, 4) || String(new Date().getFullYear());
  const prefix = `HAR-${cleanCrop}-${year}-`;
  const existing = await HarvestRecord.find({ userId, batchCode: { $regex: `^${prefix}` } })
    .select('batchCode')
    .lean();

  let maxSeq = 0;
  for (const row of existing) {
    const suffix = String(row.batchCode || '').slice(prefix.length);
    const num = parseInt(suffix, 10);
    if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

function buildAnalytics(records, storageUnitsWithUsage) {
  const enriched = records.map(enrichRecord);

  let totalHarvestedKg = 0;
  let totalUsableKg = 0;
  let harvestingLossKg = 0;
  let handlingLossKg = 0;
  let storageLossKg = 0;

  const gradeKg = { A: 0, B: 0, C: 0, Ungraded: 0 };
  const batchCounts = { Stored: 0, Processing: 0, Distributed: 0 };
  const monthlyMap = new Map();
  const cropTotals = new Map();

  for (const r of enriched) {
    totalHarvestedKg += r.harvestedQuantityKg;
    totalUsableKg += r.usableQuantityKg;
    harvestingLossKg += r.harvestingLossKg;
    handlingLossKg += r.handlingLossKg;
    storageLossKg += r.storageLossKg;

    const g = VALID_GRADES.includes(r.qualityGrade) ? r.qualityGrade : 'Ungraded';
    gradeKg[g] += r.harvestedQuantityKg;

    if (batchCounts[r.batchStatus] !== undefined) {
      batchCounts[r.batchStatus]++;
    }

    const monthKey = String(r.harvestDate || '').slice(0, 7);
    if (monthKey.length === 7) {
      const m = monthlyMap.get(monthKey) || { month: monthKey, harvestedKg: 0, usableKg: 0, lossKg: 0, recordCount: 0 };
      m.harvestedKg = round2(m.harvestedKg + r.harvestedQuantityKg);
      m.usableKg = round2(m.usableKg + r.usableQuantityKg);
      m.lossKg = round2(m.lossKg + r.totalLossKg);
      m.recordCount += 1;
      monthlyMap.set(monthKey, m);
    }

    const cropKey = r.cropName;
    cropTotals.set(cropKey, round2((cropTotals.get(cropKey) || 0) + r.harvestedQuantityKg));
  }

  totalHarvestedKg = round2(totalHarvestedKg);
  totalUsableKg = round2(totalUsableKg);
  harvestingLossKg = round2(harvestingLossKg);
  handlingLossKg = round2(handlingLossKg);
  storageLossKg = round2(storageLossKg);
  const totalLossKg = round2(harvestingLossKg + handlingLossKg + storageLossKg);
  const totalLossPct = totalHarvestedKg > 0 ? round2((totalLossKg / totalHarvestedKg) * 100) : null;
  const usablePct = totalHarvestedKg > 0 ? round2((totalUsableKg / totalHarvestedKg) * 100) : null;

  const totalGradedKg = round2(gradeKg.A + gradeKg.B + gradeKg.C);
  const gradeDistribution = {
    totalGradedKg,
    gradeA: { kg: round2(gradeKg.A), pct: totalGradedKg > 0 ? round2((gradeKg.A / totalGradedKg) * 100) : null },
    gradeB: { kg: round2(gradeKg.B), pct: totalGradedKg > 0 ? round2((gradeKg.B / totalGradedKg) * 100) : null },
    gradeC: { kg: round2(gradeKg.C), pct: totalGradedKg > 0 ? round2((gradeKg.C / totalGradedKg) * 100) : null },
    ungradedKg: round2(gradeKg.Ungraded)
  };

  const activeStorage = storageUnitsWithUsage.filter((s) => s.status !== 'Archived');
  const totalCapacityKg = round2(activeStorage.reduce((sum, s) => sum + Number(s.capacityKg || 0), 0));
  const totalStoredKg = round2(activeStorage.reduce((sum, s) => sum + Number(s.storedKg || 0), 0));
  const storageUtilizationPct = totalCapacityKg > 0 ? round2((totalStoredKg / totalCapacityKg) * 100) : null;

  const monthlyTrend = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));

  let highestYieldCrop = null;
  for (const [cropName, qtyKg] of cropTotals.entries()) {
    if (!highestYieldCrop || qtyKg > highestYieldCrop.qtyKg) {
      highestYieldCrop = { cropName, qtyKg };
    }
  }

  return {
    kpis: {
      totalHarvestedKg,
      usableProduceKg: totalUsableKg,
      usablePct,
      totalLossKg,
      totalLossPct,
      gradeAPct: gradeDistribution.gradeA.pct,
      gradeBPct: gradeDistribution.gradeB.pct,
      gradeCPct: gradeDistribution.gradeC.pct,
      storageUtilizationPct,
      totalCapacityKg,
      totalStoredKg,
      harvestBatchesCount: enriched.length
    },
    gradeDistribution,
    lossAnalysis: {
      harvestingLossKg,
      harvestingLossPct: totalHarvestedKg > 0 ? round2((harvestingLossKg / totalHarvestedKg) * 100) : null,
      handlingLossKg,
      handlingLossPct: totalHarvestedKg > 0 ? round2((handlingLossKg / totalHarvestedKg) * 100) : null,
      storageLossKg,
      storageLossPct: totalHarvestedKg > 0 ? round2((storageLossKg / totalHarvestedKg) * 100) : null,
      totalLossKg,
      totalLossPct
    },
    batchCounts,
    monthlyTrend,
    insights: {
      highestYieldCrop,
      usableProduceKg: totalUsableKg,
      usablePct,
      totalLossKg,
      totalLossPct,
      storageUtilizationPct
    }
  };
}

// ============================================================================
// 1. OVERVIEW, ANALYTICS & BATCHES
// ============================================================================

router.get('/overview', async (req, res) => {
  try {
    const userId = req.user._id;
    const [records, storageUnits, storedMap] = await Promise.all([
      HarvestRecord.find({ userId }).sort({ harvestDate: -1, createdAt: -1 }).lean(),
      StorageUnit.find({ userId }).sort({ createdAt: -1 }).lean(),
      getStoredMapByUnit(userId)
    ]);

    const storageWithUsage = storageUnits.map((unit) => {
      const stats = storedMap.get(String(unit._id)) || { storedKg: 0, batchCount: 0 };
      const cap = Number(unit.capacityKg || 0);
      return {
        ...unit,
        storedKg: stats.storedKg,
        batchCount: stats.batchCount,
        utilizationPct: cap > 0 ? round2((stats.storedKg / cap) * 100) : 0
      };
    });

    const analytics = buildAnalytics(records, storageWithUsage);
    const enrichedRecords = records.map(enrichRecord);

    const storageStatusCounts = { Active: 0, Full: 0, Maintenance: 0, Archived: 0 };
    for (const u of storageWithUsage) {
      if (storageStatusCounts[u.status] !== undefined) {
        storageStatusCounts[u.status]++;
      }
    }

    let marketBenchmarks = [];
    try {
      const cropNames = [...new Set(records.map((r) => r.cropName).filter(Boolean))];
      if (cropNames.length > 0) {
        const farmerDoc = await User.findById(userId).select('district farmDetails').lean();
        const cropRegexes = cropNames.map((n) => new RegExp(n.split('(')[0].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
        const farmerDistrict = farmerDoc?.district || farmerDoc?.farmDetails?.district || '';
        const districtMatches = farmerDistrict
          ? await MarketPrice.find({ commodity: { $in: cropRegexes }, district: new RegExp(farmerDistrict.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') })
              .sort({ date: -1 })
              .limit(4)
              .select('commodity market district modalPrice minPrice maxPrice date unit')
              .lean()
          : [];
        marketBenchmarks = districtMatches.length > 0
          ? districtMatches
          : await MarketPrice.find({ commodity: { $in: cropRegexes } })
              .sort({ date: -1 })
              .limit(4)
              .select('commodity market district modalPrice minPrice maxPrice date unit')
              .lean();
      }
    } catch {
      marketBenchmarks = [];
    }

    res.json({
      success: true,
      ...analytics,
      storageStatusCounts,
      marketBenchmarks,
      storageUnits: storageWithUsage,
      records: enrichedRecords
    });
  } catch (err) {
    console.error('[HarvestOverviewError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load harvest overview.' });
  }
});

router.get('/analytics', async (req, res) => {
  try {
    const userId = req.user._id;
    const [records, storageUnits, storedMap] = await Promise.all([
      HarvestRecord.find({ userId }).sort({ harvestDate: -1 }).lean(),
      StorageUnit.find({ userId }).lean(),
      getStoredMapByUnit(userId)
    ]);

    const storageWithUsage = storageUnits.map((unit) => {
      const stats = storedMap.get(String(unit._id)) || { storedKg: 0, batchCount: 0 };
      const cap = Number(unit.capacityKg || 0);
      return {
        ...unit,
        storedKg: stats.storedKg,
        batchCount: stats.batchCount,
        utilizationPct: cap > 0 ? round2((stats.storedKg / cap) * 100) : 0
      };
    });

    res.json({
      success: true,
      ...buildAnalytics(records, storageWithUsage)
    });
  } catch (err) {
    console.error('[HarvestAnalyticsError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to compute harvest analytics.' });
  }
});

router.get('/batches', async (req, res) => {
  try {
    const userId = req.user._id;
    const filter = { userId };
    if (req.query.batchStatus && VALID_BATCH_STATUSES.includes(req.query.batchStatus)) {
      filter.batchStatus = req.query.batchStatus;
    }
    const records = await HarvestRecord.find(filter)
      .populate('storageUnitId', 'name storageType')
      .sort({ harvestDate: -1, createdAt: -1 })
      .lean();

    const batches = records.map((r) => {
      const e = enrichRecord(r);
      return {
        _id: e._id,
        batchCode: e.batchCode,
        cropName: e.cropName,
        variety: e.variety,
        harvestDate: e.harvestDate,
        harvestedQuantityKg: e.harvestedQuantityKg,
        usableQuantityKg: e.usableQuantityKg,
        qualityGrade: e.qualityGrade,
        batchStatus: e.batchStatus,
        storageUnit: r.storageUnitId || null
      };
    });

    res.json({ success: true, batches });
  } catch (err) {
    console.error('[HarvestBatchesError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load harvest batches.' });
  }
});

// ============================================================================
// 2. HARVEST RECORDS CRUD
// ============================================================================

router.get('/records', async (req, res) => {
  try {
    const userId = req.user._id;
    const filter = { userId };
    if (req.query.cropName) filter.cropName = String(req.query.cropName).trim();
    if (req.query.qualityGrade && VALID_GRADES.includes(req.query.qualityGrade)) {
      filter.qualityGrade = req.query.qualityGrade;
    }
    if (req.query.batchStatus && VALID_BATCH_STATUSES.includes(req.query.batchStatus)) {
      filter.batchStatus = req.query.batchStatus;
    }
    if (req.query.storageUnitId && isValidObjectId(req.query.storageUnitId)) {
      filter.storageUnitId = req.query.storageUnitId;
    }

    const records = await HarvestRecord.find(filter).sort({ harvestDate: -1, createdAt: -1 }).lean();
    res.json({ success: true, records: records.map(enrichRecord) });
  } catch (err) {
    console.error('[HarvestRecordsListError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load harvest records.' });
  }
});

router.get('/records/:id', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid harvest record ID.' });
    }
    const record = await HarvestRecord.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!record) {
      return res.status(404).json({ success: false, message: 'Harvest record not found.' });
    }
    res.json({ success: true, record: enrichRecord(record) });
  } catch (err) {
    console.error('[HarvestRecordGetError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load harvest record.' });
  }
});

router.post('/records', async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      cropCycleId,
      storageUnitId,
      cropName,
      variety = '',
      harvestDate,
      harvestedArea,
      areaUnit = 'Acres',
      harvestedQuantity,
      harvestedQuantityKg: rawHarvestedKg,
      displayUnit = 'kg',
      harvestingLoss = 0,
      harvestingLossKg: rawHarvestingLossKg,
      handlingLoss = 0,
      handlingLossKg: rawHandlingLossKg,
      storageLoss = 0,
      storageLossKg: rawStorageLossKg,
      batchCode: rawBatchCode,
      batchStatus = 'Stored',
      qualityGrade = 'Ungraded',
      inspection
    } = req.body || {};

    if (!cropName || !String(cropName).trim()) {
      return res.status(400).json({ success: false, message: 'cropName is required.' });
    }
    if (!harvestDate || !isValidDateString(harvestDate)) {
      return res.status(400).json({ success: false, message: 'Valid harvestDate (YYYY-MM-DD) is required.' });
    }
    if (!UNIT_TO_KG[displayUnit]) {
      return res.status(400).json({ success: false, message: 'displayUnit must be kg, Quintals, or Tonnes.' });
    }
    if (!VALID_AREA_UNITS.includes(areaUnit)) {
      return res.status(400).json({ success: false, message: 'Invalid areaUnit.' });
    }
    if (!VALID_BATCH_STATUSES.includes(batchStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid batchStatus.' });
    }
    if (!VALID_GRADES.includes(qualityGrade)) {
      return res.status(400).json({ success: false, message: 'Invalid qualityGrade.' });
    }

    const harvestedQuantityKg = rawHarvestedKg !== undefined
      ? round2(Number(rawHarvestedKg))
      : toKg(harvestedQuantity, displayUnit);

    if (!Number.isFinite(harvestedQuantityKg) || harvestedQuantityKg <= 0) {
      return res.status(400).json({ success: false, message: 'Harvested quantity must be greater than 0.' });
    }

    const harvestingLossKg = rawHarvestingLossKg !== undefined
      ? round2(Number(rawHarvestingLossKg))
      : toKg(harvestingLoss, displayUnit);
    const handlingLossKg = rawHandlingLossKg !== undefined
      ? round2(Number(rawHandlingLossKg))
      : toKg(handlingLoss, displayUnit);
    const storageLossKg = rawStorageLossKg !== undefined
      ? round2(Number(rawStorageLossKg))
      : toKg(storageLoss, displayUnit);

    if (
      !Number.isFinite(harvestingLossKg) || harvestingLossKg < 0 ||
      !Number.isFinite(handlingLossKg) || handlingLossKg < 0 ||
      !Number.isFinite(storageLossKg) || storageLossKg < 0
    ) {
      return res.status(400).json({ success: false, message: 'Loss quantities must be non-negative numbers.' });
    }

    const totalLossKg = round2(harvestingLossKg + handlingLossKg + storageLossKg);
    if (totalLossKg > harvestedQuantityKg) {
      return res.status(400).json({
        success: false,
        message: 'Total post-harvest losses cannot exceed harvested quantity.'
      });
    }
    const usableKg = round2(harvestedQuantityKg - totalLossKg);

    let verifiedCropCycleId = null;
    if (cropCycleId) {
      if (!isValidObjectId(cropCycleId)) {
        return res.status(400).json({ success: false, message: 'Invalid cropCycleId.' });
      }
      const cycle = await CropCycle.findOne({ _id: cropCycleId, userId }).select('_id').lean();
      if (!cycle) {
        return res.status(404).json({ success: false, message: 'Referenced crop cycle not found.' });
      }
      verifiedCropCycleId = cycle._id;
    }

    let verifiedStorageUnitId = null;
    if (storageUnitId) {
      if (!isValidObjectId(storageUnitId)) {
        return res.status(400).json({ success: false, message: 'Invalid storageUnitId.' });
      }
      verifiedStorageUnitId = storageUnitId;
    }

    const batchCode = rawBatchCode && String(rawBatchCode).trim()
      ? String(rawBatchCode).trim().toUpperCase()
      : await generateUniqueBatchCode(userId, cropName, harvestDate);

    const parsedArea = harvestedArea !== undefined && harvestedArea !== null && harvestedArea !== ''
      ? Number(harvestedArea)
      : null;
    if (parsedArea !== null && (!Number.isFinite(parsedArea) || parsedArea <= 0)) {
      return res.status(400).json({ success: false, message: 'harvestedArea must be a positive number.' });
    }

    const result = await withStorageLock(verifiedStorageUnitId, async () => {
      if (verifiedStorageUnitId) {
        const unit = await StorageUnit.findOne({ _id: verifiedStorageUnitId, userId }).lean();
        if (!unit) {
          return { status: 404, body: { success: false, message: 'Referenced storage unit not found.' } };
        }
        if (unit.status !== 'Active') {
          return {
            status: 409,
            body: { success: false, message: `Storage unit "${unit.name}" is ${unit.status} and cannot receive new batches.` }
          };
        }
        if (batchStatus === 'Stored') {
          const currentStoredKg = await getStoredKgForUnit(userId, verifiedStorageUnitId);
          if (currentStoredKg + usableKg > unit.capacityKg) {
            return {
              status: 409,
              body: {
                success: false,
                message: `Storage capacity exceeded for "${unit.name}". Available: ${round2(Math.max(0, unit.capacityKg - currentStoredKg))} kg, Requested: ${usableKg} kg.`
              }
            };
          }
        }
      }

      const record = await HarvestRecord.create({
        userId,
        cropCycleId: verifiedCropCycleId,
        storageUnitId: verifiedStorageUnitId,
        cropName: String(cropName).trim(),
        variety: String(variety || '').trim(),
        harvestDate,
        harvestedArea: parsedArea,
        areaUnit,
        harvestedQuantityKg,
        displayUnit,
        harvestingLossKg,
        handlingLossKg,
        storageLossKg,
        batchCode,
        batchStatus,
        qualityGrade,
        ...(inspection ? { inspection } : {})
      });

      // Post-write capacity guard
      if (verifiedStorageUnitId && batchStatus === 'Stored') {
        const unit = await StorageUnit.findById(verifiedStorageUnitId).lean();
        const postStoredKg = await getStoredKgForUnit(userId, verifiedStorageUnitId);
        if (unit && postStoredKg > unit.capacityKg) {
          await HarvestRecord.deleteOne({ _id: record._id, userId });
          return {
            status: 409,
            body: { success: false, message: `Concurrent capacity limit exceeded for "${unit.name}".` }
          };
        }
      }

      return { status: 201, body: { success: true, record: enrichRecord(record) } };
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ success: false, message: 'Batch code already exists for this farmer.' });
    }
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[HarvestRecordCreateError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to create harvest record.' });
  }
});

router.patch('/records/:id', async (req, res) => {
  try {
    const userId = req.user._id;
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid harvest record ID.' });
    }

    const existing = await HarvestRecord.findOne({ _id: req.params.id, userId });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Harvest record not found.' });
    }

    const body = req.body || {};
    const nextStorageUnitId = body.storageUnitId !== undefined
      ? (body.storageUnitId || null)
      : existing.storageUnitId;

    if (nextStorageUnitId && !isValidObjectId(nextStorageUnitId)) {
      return res.status(400).json({ success: false, message: 'Invalid storageUnitId.' });
    }

    const result = await withStorageLocks([existing.storageUnitId, nextStorageUnitId], async () => {
      const doc = await HarvestRecord.findOne({ _id: req.params.id, userId });
      if (!doc) {
        return { status: 404, body: { success: false, message: 'Harvest record not found.' } };
      }
      const prevStorageId = doc.storageUnitId ? String(doc.storageUnitId) : null;

      const nextUnit = body.displayUnit && UNIT_TO_KG[body.displayUnit] ? body.displayUnit : doc.displayUnit;
      if (body.cropName !== undefined) doc.cropName = String(body.cropName).trim();
      if (body.variety !== undefined) doc.variety = String(body.variety).trim();
      if (body.harvestDate !== undefined) doc.harvestDate = body.harvestDate;
      if (body.harvestedArea !== undefined) doc.harvestedArea = body.harvestedArea === null || body.harvestedArea === '' ? null : Number(body.harvestedArea);
      if (body.areaUnit !== undefined) doc.areaUnit = body.areaUnit;
      if (body.displayUnit !== undefined) doc.displayUnit = nextUnit;

      if (body.harvestedQuantityKg !== undefined) {
        doc.harvestedQuantityKg = round2(Number(body.harvestedQuantityKg));
      } else if (body.harvestedQuantity !== undefined) {
        doc.harvestedQuantityKg = toKg(body.harvestedQuantity, nextUnit);
      }

      if (body.harvestingLossKg !== undefined) doc.harvestingLossKg = round2(Number(body.harvestingLossKg));
      else if (body.harvestingLoss !== undefined) doc.harvestingLossKg = toKg(body.harvestingLoss, nextUnit);

      if (body.handlingLossKg !== undefined) doc.handlingLossKg = round2(Number(body.handlingLossKg));
      else if (body.handlingLoss !== undefined) doc.handlingLossKg = toKg(body.handlingLoss, nextUnit);

      if (body.storageLossKg !== undefined) doc.storageLossKg = round2(Number(body.storageLossKg));
      else if (body.storageLoss !== undefined) doc.storageLossKg = toKg(body.storageLoss, nextUnit);

      if (body.batchStatus !== undefined) doc.batchStatus = body.batchStatus;
      if (body.qualityGrade !== undefined) doc.qualityGrade = body.qualityGrade;
      if (body.cropCycleId !== undefined) {
        if (!body.cropCycleId) {
          doc.cropCycleId = null;
        } else {
          if (!isValidObjectId(body.cropCycleId)) {
            return { status: 400, body: { success: false, message: 'Invalid cropCycleId.' } };
          }
          const cycle = await CropCycle.findOne({ _id: body.cropCycleId, userId }).select('_id').lean();
          if (!cycle) {
            return { status: 404, body: { success: false, message: 'Referenced crop cycle not found.' } };
          }
          doc.cropCycleId = cycle._id;
        }
      }
      if (body.storageUnitId !== undefined) {
        doc.storageUnitId = body.storageUnitId || null;
      }

      const usableKg = round2(
        Math.max(0, Number(doc.harvestedQuantityKg || 0) - (Number(doc.harvestingLossKg || 0) + Number(doc.handlingLossKg || 0) + Number(doc.storageLossKg || 0)))
      );

      if (doc.storageUnitId && doc.batchStatus === 'Stored') {
        if (prevStorageId && prevStorageId !== String(doc.storageUnitId)) {
          const prevUnit = await StorageUnit.findOne({ _id: prevStorageId, userId }).select('_id').lean();
          if (!prevUnit) {
            return { status: 404, body: { success: false, message: 'Previous storage unit not found.' } };
          }
        }
        const unit = await StorageUnit.findOne({ _id: doc.storageUnitId, userId }).lean();
        if (!unit) {
          return { status: 404, body: { success: false, message: 'Referenced storage unit not found.' } };
        }
        if (unit.status !== 'Active') {
          return { status: 409, body: { success: false, message: `Storage unit "${unit.name}" is ${unit.status}.` } };
        }
        const currentStoredKg = await getStoredKgForUnit(userId, doc.storageUnitId, doc._id);
        if (currentStoredKg + usableKg > unit.capacityKg) {
          return {
            status: 409,
            body: {
              success: false,
              message: `Storage capacity exceeded for "${unit.name}". Available: ${round2(Math.max(0, unit.capacityKg - currentStoredKg))} kg, Requested: ${usableKg} kg.`
            }
          };
        }
      }

      await doc.save();
      return { status: 200, body: { success: true, record: enrichRecord(doc) } };
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ success: false, message: 'Batch code already exists for this farmer.' });
    }
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[HarvestRecordUpdateError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to update harvest record.' });
  }
});

router.delete('/records/:id', (req, res) => {
  return res.status(405).json({
    success: false,
    message: 'Permanent deletion of harvest records is disabled to preserve batch, inspection, and analytics history. Use PATCH /api/harvest/records/:id/archive instead.'
  });
});

router.patch('/records/:id/archive', async (req, res) => {
  try {
    const userId = req.user._id;
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid harvest record ID.' });
    }

    const existing = await HarvestRecord.findOne({ _id: req.params.id, userId }).select('storageUnitId').lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Harvest record not found.' });
    }

    const releaseStorage = req.body?.releaseStorage === true;
    const result = await withStorageLock(existing.storageUnitId, async () => {
      const doc = await HarvestRecord.findOne({ _id: req.params.id, userId });
      if (!doc) {
        return { status: 404, body: { success: false, message: 'Harvest record not found.' } };
      }

      if (doc.batchStatus === 'Stored' && doc.storageUnitId && !releaseStorage) {
        return {
          status: 409,
          body: {
            success: false,
            message: 'Cannot archive a harvest batch while it is Stored in a storage unit. Distribute/reassign it first or pass releaseStorage: true after physical removal.'
          }
        };
      }

      if (doc.batchStatus === 'Stored') {
        doc.batchStatus = 'Distributed';
        await doc.save();
      }

      return {
        status: 200,
        body: {
          success: true,
          archived: true,
          message: 'Harvest record archived (marked Distributed); historical yield, inspection, and analytics data preserved.',
          record: enrichRecord(doc)
        }
      };
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[HarvestRecordArchiveError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to archive harvest record.' });
  }
});

// ============================================================================
// 3. QUALITY INSPECTION & GRADING
// ============================================================================

router.get('/records/:id/inspection', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid harvest record ID.' });
    }
    const record = await HarvestRecord.findOne({ _id: req.params.id, userId: req.user._id })
      .select('batchCode cropName qualityGrade inspection')
      .lean();
    if (!record) {
      return res.status(404).json({ success: false, message: 'Harvest record not found.' });
    }
    res.json({
      success: true,
      qualityGrade: record.qualityGrade,
      inspection: record.inspection || {}
    });
  } catch (err) {
    console.error('[HarvestInspectionGetError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load inspection data.' });
  }
});

async function handleInspectionSave(req, res) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid harvest record ID.' });
    }
    const record = await HarvestRecord.findOne({ _id: req.params.id, userId: req.user._id });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Harvest record not found.' });
    }

    const {
      qualityGrade,
      moisturePct = null,
      grainQuality = '',
      foreignMatterPct = null,
      damagedProducePct = null,
      notes = ''
    } = req.body || {};

    if (qualityGrade !== undefined) {
      if (!VALID_GRADES.includes(qualityGrade)) {
        return res.status(400).json({ success: false, message: 'qualityGrade must be A, B, C, or Ungraded.' });
      }
      record.qualityGrade = qualityGrade;
    }

    const parsePct = (val) => (val === null || val === undefined || val === '' ? null : Number(val));
    const mPct = parsePct(moisturePct);
    const fPct = parsePct(foreignMatterPct);
    const dPct = parsePct(damagedProducePct);

    for (const [label, v] of [['moisturePct', mPct], ['foreignMatterPct', fPct], ['damagedProducePct', dPct]]) {
      if (v !== null && (!Number.isFinite(v) || v < 0 || v > 100)) {
        return res.status(400).json({ success: false, message: `${label} must be between 0 and 100.` });
      }
    }

    record.inspection = {
      moisturePct: mPct,
      grainQuality: String(grainQuality || '').trim(),
      foreignMatterPct: fPct,
      damagedProducePct: dPct,
      inspectedAt: new Date(),
      notes: String(notes || '').trim()
    };

    await record.save();
    res.json({ success: true, record: enrichRecord(record) });
  } catch (err) {
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[HarvestInspectionSaveError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to save quality inspection.' });
  }
}

router.post('/records/:id/inspection', handleInspectionSave);
router.patch('/records/:id/inspection', handleInspectionSave);

// ============================================================================
// 4. STORAGE UNITS CRUD & ARCHIVE
// ============================================================================

router.get('/storage', async (req, res) => {
  try {
    const userId = req.user._id;
    const [units, storedMap] = await Promise.all([
      StorageUnit.find({ userId }).sort({ createdAt: -1 }).lean(),
      getStoredMapByUnit(userId)
    ]);

    const storageUnits = units.map((u) => {
      const stats = storedMap.get(String(u._id)) || { storedKg: 0, batchCount: 0 };
      const cap = Number(u.capacityKg || 0);
      return {
        ...u,
        storedKg: stats.storedKg,
        batchCount: stats.batchCount,
        utilizationPct: cap > 0 ? round2((stats.storedKg / cap) * 100) : 0
      };
    });

    res.json({ success: true, storageUnits });
  } catch (err) {
    console.error('[StorageListError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load storage units.' });
  }
});

router.get('/storage/:id', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid storage unit ID.' });
    }
    const unit = await StorageUnit.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!unit) {
      return res.status(404).json({ success: false, message: 'Storage unit not found.' });
    }
    const storedKg = round2(await getStoredKgForUnit(req.user._id, unit._id));
    const batches = await HarvestRecord.find({ userId: req.user._id, storageUnitId: unit._id }).lean();
    res.json({
      success: true,
      storageUnit: {
        ...unit,
        storedKg,
        utilizationPct: unit.capacityKg > 0 ? round2((storedKg / unit.capacityKg) * 100) : 0
      },
      batches: batches.map(enrichRecord)
    });
  } catch (err) {
    console.error('[StorageGetError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load storage unit.' });
  }
});

router.post('/storage', async (req, res) => {
  try {
    const {
      name,
      storageType = 'Warehouse',
      capacityKg,
      location = '',
      notes = '',
      status = 'Active'
    } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Storage unit name is required.' });
    }
    if (!VALID_STORAGE_TYPES.includes(storageType)) {
      return res.status(400).json({ success: false, message: 'Invalid storageType.' });
    }
    if (!VALID_STORAGE_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid storage status.' });
    }
    const cap = Number(capacityKg);
    if (!Number.isFinite(cap) || cap < 1) {
      return res.status(400).json({ success: false, message: 'capacityKg must be at least 1 kg.' });
    }

    const unit = await StorageUnit.create({
      userId: req.user._id,
      name: String(name).trim(),
      storageType,
      capacityKg: round2(cap),
      location: String(location || '').trim(),
      notes: String(notes || '').trim(),
      status
    });

    res.status(201).json({
      success: true,
      storageUnit: { ...unit.toObject(), storedKg: 0, batchCount: 0, utilizationPct: 0 }
    });
  } catch (err) {
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[StorageCreateError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to create storage unit.' });
  }
});

router.patch('/storage/:id', async (req, res) => {
  try {
    const userId = req.user._id;
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid storage unit ID.' });
    }

    const result = await withStorageLock(req.params.id, async () => {
      const unit = await StorageUnit.findOne({ _id: req.params.id, userId });
      if (!unit) {
        return { status: 404, body: { success: false, message: 'Storage unit not found.' } };
      }

      const body = req.body || {};
      const currentStoredKg = round2(await getStoredKgForUnit(userId, unit._id));

      if (body.capacityKg !== undefined) {
        const nextCap = round2(Number(body.capacityKg));
        if (!Number.isFinite(nextCap) || nextCap < 1) {
          return { status: 400, body: { success: false, message: 'capacityKg must be at least 1 kg.' } };
        }
        if (nextCap < currentStoredKg) {
          return {
            status: 409,
            body: {
              success: false,
              message: `Cannot reduce capacity below currently stored produce (${currentStoredKg} kg).`
            }
          };
        }
        unit.capacityKg = nextCap;
      }

      if (body.status !== undefined) {
        if (!VALID_STORAGE_STATUSES.includes(body.status)) {
          return { status: 400, body: { success: false, message: 'Invalid storage status.' } };
        }
        if (body.status === 'Archived' && currentStoredKg > 0) {
          return {
            status: 409,
            body: {
              success: false,
              message: `Cannot archive "${unit.name}" while ${currentStoredKg} kg of stored batches remain assigned. Reassign or distribute batches first.`
            }
          };
        }
        unit.status = body.status;
      }

      if (body.name !== undefined) unit.name = String(body.name).trim();
      if (body.storageType !== undefined) {
        if (!VALID_STORAGE_TYPES.includes(body.storageType)) {
          return { status: 400, body: { success: false, message: 'Invalid storageType.' } };
        }
        unit.storageType = body.storageType;
      }
      if (body.location !== undefined) unit.location = String(body.location).trim();
      if (body.notes !== undefined) unit.notes = String(body.notes).trim();

      await unit.save();
      return {
        status: 200,
        body: {
          success: true,
          storageUnit: {
            ...unit.toObject(),
            storedKg: currentStoredKg,
            utilizationPct: unit.capacityKg > 0 ? round2((currentStoredKg / unit.capacityKg) * 100) : 0
          }
        }
      };
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[StorageUpdateError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to update storage unit.' });
  }
});

router.patch('/storage/:id/archive', async (req, res) => {
  try {
    const userId = req.user._id;
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid storage unit ID.' });
    }

    const result = await withStorageLock(req.params.id, async () => {
      const unit = await StorageUnit.findOne({ _id: req.params.id, userId });
      if (!unit) {
        return { status: 404, body: { success: false, message: 'Storage unit not found.' } };
      }
      const activeStoredCount = await HarvestRecord.countDocuments({
        userId,
        storageUnitId: unit._id,
        batchStatus: 'Stored'
      });
      if (activeStoredCount > 0) {
        return {
          status: 409,
          body: {
            success: false,
            message: `Cannot archive "${unit.name}" while ${activeStoredCount} stored batch(es) remain assigned. Reassign or distribute them first.`
          }
        };
      }
      unit.status = 'Archived';
      await unit.save();
      return { status: 200, body: { success: true, storageUnit: unit } };
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[StorageArchiveError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to archive storage unit.' });
  }
});

module.exports = router;
