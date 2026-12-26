const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();
const { verifyToken, checkRole } = require('../middleware/authMiddleware');
const WasteRecord = require('../models/WasteRecord');
const { WASTE_CATEGORIES, WASTE_STATUSES } = require('../models/WasteRecord');
const WasteProcessing = require('../models/WasteProcessing');
const { PROCESS_CATEGORIES } = require('../models/WasteProcessing');
const CompostBatch = require('../models/CompostBatch');
const CropCycle = require('../models/CropCycle');
const HarvestRecord = require('../models/HarvestRecord');
const { isValidDateString } = require('../utils/cropStageCatalog');

// Enforce Farmer authentication and authorization on every waste endpoint
router.use(verifyToken, checkRole(['Farmer']));

const UNIT_TO_KG = {
  kg: 1,
  Quintals: 100,
  Tonnes: 1000
};

const COMPOST_STATUSES = ['Composting', 'Maturation', 'Completed', 'Archived'];

// Process-local asynchronous mutex keyed by WasteRecord ID.
// Note: This mechanism protects concurrency within a single Node.js process only.
// Multi-process cluster deployments require MongoDB replica-set transactions or a distributed lock.
const wasteLockQueues = new Map();

async function withWasteLock(wasteRecordId, fn) {
  if (!wasteRecordId) return fn();
  const key = String(wasteRecordId);
  const prev = wasteLockQueues.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  wasteLockQueues.set(key, prev.then(() => current, () => current));
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (wasteLockQueues.get(key) === current) {
      wasteLockQueues.delete(key);
    }
  }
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

async function getAllocatedActiveKg(userId, wasteRecordId) {
  const rows = await WasteProcessing.find({
    userId,
    wasteRecordId,
    status: 'Active'
  }).select('quantityKg processCategory').lean();

  let allocatedKg = 0;
  let disposedKg = 0;
  for (const r of rows) {
    const q = Number(r.quantityKg || 0);
    allocatedKg += q;
    if (r.processCategory === 'Disposal') disposedKg += q;
  }
  return {
    allocatedKg: round2(allocatedKg),
    disposedKg: round2(disposedKg),
    activeCount: rows.length
  };
}

async function getAllocatedMapByWaste(userId) {
  const rows = await WasteProcessing.find({ userId, status: 'Active' }).lean();
  const map = new Map();
  for (const r of rows) {
    const key = String(r.wasteRecordId);
    const prev = map.get(key) || { allocatedKg: 0, disposedKg: 0, activeCount: 0 };
    const q = Number(r.quantityKg || 0);
    map.set(key, {
      allocatedKg: round2(prev.allocatedKg + q),
      disposedKg: round2(prev.disposedKg + (r.processCategory === 'Disposal' ? q : 0)),
      activeCount: prev.activeCount + 1
    });
  }
  return map;
}

async function generateUniqueWasteCode(userId, recordedDate) {
  const year = String(recordedDate || '').slice(0, 4) || String(new Date().getFullYear());
  const prefix = `WST-${year}-`;
  const existing = await WasteRecord.find({ userId, wasteCode: { $regex: `^${prefix}` } })
    .select('wasteCode')
    .lean();
  let maxSeq = 0;
  for (const row of existing) {
    const num = parseInt(String(row.wasteCode || '').slice(prefix.length), 10);
    if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

async function generateUniqueCompostCode(userId, startDate) {
  const year = String(startDate || '').slice(0, 4) || String(new Date().getFullYear());
  const prefix = `CMP-${year}-`;
  const existing = await CompostBatch.find({ userId, batchCode: { $regex: `^${prefix}` } })
    .select('batchCode')
    .lean();
  let maxSeq = 0;
  for (const row of existing) {
    const num = parseInt(String(row.batchCode || '').slice(prefix.length), 10);
    if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

function enrichWasteRecord(doc, allocInfo = { allocatedKg: 0, activeCount: 0 }) {
  const obj = doc && typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const generatedQuantityKg = round2(obj.generatedQuantityKg || 0);
  const allocatedKg = round2(allocInfo.allocatedKg || 0);
  const availableQuantityKg = round2(Math.max(0, generatedQuantityKg - allocatedKg));
  return {
    ...obj,
    generatedQuantityKg,
    allocatedQuantityKg: allocatedKg,
    availableQuantityKg,
    activeProcessingCount: allocInfo.activeCount || 0
  };
}

// ============================================================================
// 1. OVERVIEW & ANALYTICS
// ============================================================================

router.get('/overview', async (req, res) => {
  try {
    const userId = req.user._id;
    const [records, processingList, compostList, allocMap] = await Promise.all([
      WasteRecord.find({ userId }).sort({ recordedDate: -1, createdAt: -1 }).lean(),
      WasteProcessing.find({ userId }).sort({ processedDate: -1, createdAt: -1 }).lean(),
      CompostBatch.find({ userId }).sort({ startDate: -1, createdAt: -1 }).lean(),
      getAllocatedMapByWaste(userId)
    ]);

    const activeRecords = records.filter((r) => !r.isArchived && r.status !== 'Archived');
    const enrichedRecords = records.map((r) => enrichWasteRecord(r, allocMap.get(String(r._id))));

    let totalWasteGeneratedKg = 0;
    const categoryTotals = {};
    for (const c of WASTE_CATEGORIES) categoryTotals[c] = 0;
    const wasteStatusCounts = {};
    for (const s of WASTE_STATUSES) wasteStatusCounts[s] = 0;

    const monthlyMap = new Map();
    const itemTotals = new Map();
    const pendingIssues = [];
    const correctedIssues = [];
    const dismissedIssues = [];

    for (const r of records) {
      if (wasteStatusCounts[r.status] !== undefined) wasteStatusCounts[r.status]++;
      if (Array.isArray(r.issues)) {
        for (const iss of r.issues) {
          const item = { ...iss, wasteRecordId: r._id, wasteCode: r.wasteCode, itemName: r.itemName };
          if (iss.status === 'Under Review') pendingIssues.push(item);
          else if (iss.status === 'Corrected') correctedIssues.push(item);
          else if (iss.status === 'Dismissed') dismissedIssues.push(item);
        }
      }
    }

    for (const r of activeRecords) {
      const qty = round2(r.generatedQuantityKg || 0);
      totalWasteGeneratedKg += qty;
      if (categoryTotals[r.category] !== undefined) {
        categoryTotals[r.category] = round2(categoryTotals[r.category] + qty);
      }
      const mKey = String(r.recordedDate || '').slice(0, 7);
      if (mKey.length === 7) {
        const m = monthlyMap.get(mKey) || { month: mKey, generatedKg: 0, utilizedKg: 0, disposedKg: 0, utilizationRatePct: null };
        m.generatedKg = round2(m.generatedKg + qty);
        monthlyMap.set(mKey, m);
      }
      itemTotals.set(r.itemName, round2((itemTotals.get(r.itemName) || 0) + qty));
    }

    totalWasteGeneratedKg = round2(totalWasteGeneratedKg);

    let totalWasteRecycledKg = 0;
    let totalCompostInputKg = 0;
    let totalOtherUtilizationKg = 0;
    let totalDisposedKg = 0;
    const methodTotals = new Map();
    const compostInputMap = new Map();

    const activeRecordIdSet = new Set(activeRecords.map((r) => String(r._id)));
    for (const p of processingList) {
      if (p.status !== 'Active') continue;
      if (!activeRecordIdSet.has(String(p.wasteRecordId))) continue;
      const q = round2(p.quantityKg || 0);
      if (p.processCategory === 'Recycling') totalWasteRecycledKg += q;
      else if (p.processCategory === 'Composting') {
        totalCompostInputKg += q;
        if (p.compostBatchId) {
          const bKey = String(p.compostBatchId);
          compostInputMap.set(bKey, round2((compostInputMap.get(bKey) || 0) + q));
        }
      } else if (p.processCategory === 'Other Utilization') totalOtherUtilizationKg += q;
      else if (p.processCategory === 'Disposal') totalDisposedKg += q;

      const mKey = String(p.processedDate || '').slice(0, 7);
      if (mKey.length === 7) {
        const m = monthlyMap.get(mKey) || { month: mKey, generatedKg: 0, utilizedKg: 0, disposedKg: 0, utilizationRatePct: null };
        if (p.processCategory === 'Disposal') m.disposedKg = round2(m.disposedKg + q);
        else m.utilizedKg = round2(m.utilizedKg + q);
        monthlyMap.set(mKey, m);
      }

      const methodKey = `${p.processCategory}::${p.method}`;
      const prevM = methodTotals.get(methodKey) || { processCategory: p.processCategory, method: p.method, quantityKg: 0 };
      prevM.quantityKg = round2(prevM.quantityKg + q);
      methodTotals.set(methodKey, prevM);
    }

    totalWasteRecycledKg = round2(totalWasteRecycledKg);
    totalCompostInputKg = round2(totalCompostInputKg);
    totalOtherUtilizationKg = round2(totalOtherUtilizationKg);
    totalDisposedKg = round2(totalDisposedKg);

    const compostBatches = compostList.map((b) => {
      const inputWasteKg = round2(compostInputMap.get(String(b._id)) || 0);
      const outputCompostKg = round2(b.outputCompostKg || 0);
      const conversionRatePct = inputWasteKg > 0 ? round2((outputCompostKg / inputWasteKg) * 100) : null;
      return {
        ...b,
        inputWasteKg,
        outputCompostKg,
        conversionRatePct
      };
    });

    const totalCompostProducedKg = round2(
      compostBatches
        .filter((b) => b.status !== 'Archived')
        .reduce((sum, b) => sum + Number(b.outputCompostKg || 0), 0)
    );

    const totalUtilizedInputKg = round2(totalWasteRecycledKg + totalCompostInputKg + totalOtherUtilizationKg);
    const wasteUtilizationRatePct = totalWasteGeneratedKg > 0
      ? round2((totalUtilizedInputKg / totalWasteGeneratedKg) * 100)
      : null;

    const categoryDistribution = WASTE_CATEGORIES.map((cat) => ({
      category: cat,
      quantityKg: categoryTotals[cat],
      pct: totalWasteGeneratedKg > 0 ? round2((categoryTotals[cat] / totalWasteGeneratedKg) * 100) : null
    }));

    const processingDistribution = {
      compostingInputKg: totalCompostInputKg,
      compostingPct: totalWasteGeneratedKg > 0 ? round2((totalCompostInputKg / totalWasteGeneratedKg) * 100) : null,
      recyclingKg: totalWasteRecycledKg,
      recyclingPct: totalWasteGeneratedKg > 0 ? round2((totalWasteRecycledKg / totalWasteGeneratedKg) * 100) : null,
      otherUtilizationKg: totalOtherUtilizationKg,
      otherUtilizationPct: totalWasteGeneratedKg > 0 ? round2((totalOtherUtilizationKg / totalWasteGeneratedKg) * 100) : null,
      disposalKg: totalDisposedKg,
      disposalPct: totalWasteGeneratedKg > 0 ? round2((totalDisposedKg / totalWasteGeneratedKg) * 100) : null,
      methods: Array.from(methodTotals.values())
    };

    const monthlyTrend = Array.from(monthlyMap.values())
      .map((m) => ({
        ...m,
        utilizationRatePct: m.generatedKg > 0 ? round2((m.utilizedKg / m.generatedKg) * 100) : null
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    let mostGeneratedWaste = null;
    for (const [itemName, qtyKg] of itemTotals.entries()) {
      if (!mostGeneratedWaste || qtyKg > mostGeneratedWaste.qtyKg) {
        mostGeneratedWaste = {
          itemName,
          qtyKg,
          pct: totalWasteGeneratedKg > 0 ? round2((qtyKg / totalWasteGeneratedKg) * 100) : null
        };
      }
    }

    const pathwayEntries = [
      { pathway: 'Recycling', qtyKg: totalWasteRecycledKg },
      { pathway: 'Composting', qtyKg: totalCompostInputKg },
      { pathway: 'Other Utilization', qtyKg: totalOtherUtilizationKg }
    ].sort((a, b) => b.qtyKg - a.qtyKg);
    const highestUtilizationPathway = pathwayEntries[0] && pathwayEntries[0].qtyKg > 0
      ? {
          pathway: pathwayEntries[0].pathway,
          qtyKg: pathwayEntries[0].qtyKg,
          pct: totalWasteGeneratedKg > 0 ? round2((pathwayEntries[0].qtyKg / totalWasteGeneratedKg) * 100) : null
        }
      : null;

    res.json({
      success: true,
      kpis: {
        totalWasteGeneratedKg,
        totalWasteRecycledKg,
        recycledPct: totalWasteGeneratedKg > 0 ? round2((totalWasteRecycledKg / totalWasteGeneratedKg) * 100) : null,
        totalCompostProducedKg,
        totalCompostInputKg,
        totalOtherUtilizationKg,
        totalDisposedKg,
        disposedPct: totalWasteGeneratedKg > 0 ? round2((totalDisposedKg / totalWasteGeneratedKg) * 100) : null,
        wasteUtilizationRatePct
      },
      categoryDistribution,
      processingDistribution,
      wasteStatusCounts,
      records: enrichedRecords,
      processingRecords: processingList,
      compostBatches,
      monthlyTrend,
      issues: {
        pending: pendingIssues,
        corrected: correctedIssues,
        dismissed: dismissedIssues
      },
      insights: {
        mostGeneratedWaste,
        highestUtilizationPathway,
        totalCompostProducedKg,
        wasteUtilizationRatePct
      }
    });
  } catch (err) {
    console.error('[WasteOverviewError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load agricultural waste overview.' });
  }
});

// ============================================================================
// 2. WASTE RECORDS CRUD & SAFE ARCHIVAL
// ============================================================================

router.get('/records', async (req, res) => {
  try {
    const userId = req.user._id;
    const filter = { userId };
    if (req.query.category && WASTE_CATEGORIES.includes(req.query.category)) {
      filter.category = req.query.category;
    }
    if (req.query.status && WASTE_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const [records, allocMap] = await Promise.all([
      WasteRecord.find(filter).sort({ recordedDate: -1, createdAt: -1 }).lean(),
      getAllocatedMapByWaste(userId)
    ]);

    res.json({
      success: true,
      records: records.map((r) => enrichWasteRecord(r, allocMap.get(String(r._id))))
    });
  } catch (err) {
    console.error('[WasteRecordsListError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load waste records.' });
  }
});

router.get('/records/:id', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid waste record ID.' });
    }
    const record = await WasteRecord.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!record) {
      return res.status(404).json({ success: false, message: 'Waste record not found.' });
    }
    const alloc = await getAllocatedActiveKg(req.user._id, record._id);
    const processing = await WasteProcessing.find({ userId: req.user._id, wasteRecordId: record._id })
      .sort({ processedDate: -1, createdAt: -1 })
      .lean();
    res.json({ success: true, record: enrichWasteRecord(record, alloc), processing });
  } catch (err) {
    console.error('[WasteRecordGetError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load waste record.' });
  }
});

router.post('/records', async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      wasteCode: rawCode,
      itemName,
      category,
      sourceCrop = '',
      cropCycleId,
      harvestRecordId,
      recordedDate,
      generatedQuantity,
      generatedQuantityKg: rawKg,
      displayUnit = 'kg',
      notes = ''
    } = req.body || {};

    if (!itemName || !String(itemName).trim()) {
      return res.status(400).json({ success: false, message: 'itemName is required.' });
    }
    if (!WASTE_CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, message: 'Invalid waste category.' });
    }
    if (!recordedDate || !isValidDateString(recordedDate)) {
      return res.status(400).json({ success: false, message: 'Valid recordedDate (YYYY-MM-DD) is required.' });
    }
    if (!UNIT_TO_KG[displayUnit]) {
      return res.status(400).json({ success: false, message: 'displayUnit must be kg, Quintals, or Tonnes.' });
    }

    const generatedQuantityKg = rawKg !== undefined
      ? round2(Number(rawKg))
      : toKg(generatedQuantity, displayUnit);
    if (!Number.isFinite(generatedQuantityKg) || generatedQuantityKg <= 0) {
      return res.status(400).json({ success: false, message: 'Generated waste quantity must be greater than 0.' });
    }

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

    let verifiedHarvestId = null;
    if (harvestRecordId) {
      if (!isValidObjectId(harvestRecordId)) {
        return res.status(400).json({ success: false, message: 'Invalid harvestRecordId.' });
      }
      const harvest = await HarvestRecord.findOne({ _id: harvestRecordId, userId }).select('_id').lean();
      if (!harvest) {
        return res.status(404).json({ success: false, message: 'Referenced harvest record not found.' });
      }
      verifiedHarvestId = harvest._id;
    }

    const wasteCode = rawCode && String(rawCode).trim()
      ? String(rawCode).trim().toUpperCase()
      : await generateUniqueWasteCode(userId, recordedDate);

    const record = await WasteRecord.create({
      userId,
      wasteCode,
      itemName: String(itemName).trim(),
      category,
      sourceCrop: String(sourceCrop || '').trim(),
      cropCycleId: verifiedCropCycleId,
      harvestRecordId: verifiedHarvestId,
      recordedDate,
      generatedQuantityKg,
      displayUnit,
      status: 'Registered',
      notes: String(notes || '').trim(),
      auditHistory: [
        {
          action: 'Waste Registered',
          previousQtyKg: 0,
          newQtyKg: generatedQuantityKg,
          reason: 'Initial waste registration'
        }
      ]
    });

    res.status(201).json({
      success: true,
      record: enrichWasteRecord(record, { allocatedKg: 0, activeCount: 0 })
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ success: false, message: 'Waste code already exists for this farmer.' });
    }
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[WasteRecordCreateError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to register waste record.' });
  }
});

router.patch('/records/:id', async (req, res) => {
  try {
    const userId = req.user._id;
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid waste record ID.' });
    }

    const result = await withWasteLock(req.params.id, async () => {
      const doc = await WasteRecord.findOne({ _id: req.params.id, userId });
      if (!doc) {
        return { status: 404, body: { success: false, message: 'Waste record not found.' } };
      }
      if (doc.isArchived || doc.status === 'Archived') {
        return { status: 409, body: { success: false, message: 'Archived waste records cannot be edited.' } };
      }

      const body = req.body || {};
      if (body.itemName !== undefined) doc.itemName = String(body.itemName).trim();
      if (body.category !== undefined) {
        if (!WASTE_CATEGORIES.includes(body.category)) {
          return { status: 400, body: { success: false, message: 'Invalid waste category.' } };
        }
        doc.category = body.category;
      }
      if (body.sourceCrop !== undefined) doc.sourceCrop = String(body.sourceCrop || '').trim();
      if (body.recordedDate !== undefined) doc.recordedDate = body.recordedDate;
      if (body.notes !== undefined) doc.notes = String(body.notes || '').trim();
      if (body.status !== undefined) {
        if (!WASTE_STATUSES.includes(body.status) || body.status === 'Archived') {
          return { status: 400, body: { success: false, message: 'Invalid status update. Use /archive endpoint to archive.' } };
        }
        doc.status = body.status;
      }

      if (body.cropCycleId !== undefined) {
        if (!body.cropCycleId) doc.cropCycleId = null;
        else {
          if (!isValidObjectId(body.cropCycleId)) {
            return { status: 400, body: { success: false, message: 'Invalid cropCycleId.' } };
          }
          const c = await CropCycle.findOne({ _id: body.cropCycleId, userId }).select('_id').lean();
          if (!c) return { status: 404, body: { success: false, message: 'Referenced crop cycle not found.' } };
          doc.cropCycleId = c._id;
        }
      }

      if (body.harvestRecordId !== undefined) {
        if (!body.harvestRecordId) doc.harvestRecordId = null;
        else {
          if (!isValidObjectId(body.harvestRecordId)) {
            return { status: 400, body: { success: false, message: 'Invalid harvestRecordId.' } };
          }
          const h = await HarvestRecord.findOne({ _id: body.harvestRecordId, userId }).select('_id').lean();
          if (!h) return { status: 404, body: { success: false, message: 'Referenced harvest record not found.' } };
          doc.harvestRecordId = h._id;
        }
      }

      const alloc = await getAllocatedActiveKg(userId, doc._id);
      if (body.generatedQuantity !== undefined || body.generatedQuantityKg !== undefined) {
        const nextUnit = body.displayUnit && UNIT_TO_KG[body.displayUnit] ? body.displayUnit : doc.displayUnit;
        const nextKg = body.generatedQuantityKg !== undefined
          ? round2(Number(body.generatedQuantityKg))
          : toKg(body.generatedQuantity, nextUnit);
        if (!Number.isFinite(nextKg) || nextKg <= 0) {
          return { status: 400, body: { success: false, message: 'Quantity must be positive.' } };
        }
        if (nextKg < alloc.allocatedKg) {
          return {
            status: 409,
            body: { success: false, message: `Cannot reduce waste quantity below active allocated quantity (${alloc.allocatedKg} kg).` }
          };
        }
        if (nextKg !== doc.generatedQuantityKg) {
          if (!body.reason || !String(body.reason).trim()) {
            return { status: 400, body: { success: false, message: 'A reason is required when modifying generated quantity.' } };
          }
          doc.auditHistory.push({
            action: 'Quantity Updated',
            previousQtyKg: doc.generatedQuantityKg,
            newQtyKg: nextKg,
            reason: String(body.reason).trim()
          });
          doc.generatedQuantityKg = nextKg;
          doc.displayUnit = nextUnit;
        }
      }

      await doc.save();
      return { status: 200, body: { success: true, record: enrichWasteRecord(doc, alloc) } };
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[WasteRecordUpdateError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to update waste record.' });
  }
});

router.patch('/records/:id/archive', async (req, res) => {
  try {
    const userId = req.user._id;
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid waste record ID.' });
    }

    const result = await withWasteLock(req.params.id, async () => {
      const doc = await WasteRecord.findOne({ _id: req.params.id, userId });
      if (!doc) {
        return { status: 404, body: { success: false, message: 'Waste record not found.' } };
      }
      const alloc = await getAllocatedActiveKg(userId, doc._id);
      if (alloc.activeCount > 0) {
        return {
          status: 409,
          body: {
            success: false,
            message: `Cannot archive "${doc.wasteCode}" while ${alloc.activeCount} active processing allocation(s) (${alloc.allocatedKg} kg) remain. Cancel active allocations first.`
          }
        };
      }
      if (!doc.isArchived) {
        doc.isArchived = true;
        doc.archivedAt = new Date();
        doc.status = 'Archived';
        doc.auditHistory.push({
          action: 'Record Archived',
          previousQtyKg: doc.generatedQuantityKg,
          newQtyKg: doc.generatedQuantityKg,
          reason: String(req.body?.reason || 'Farmer archived waste record').trim()
        });
        await doc.save();
      }
      return { status: 200, body: { success: true, record: enrichWasteRecord(doc, alloc) } };
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[WasteRecordArchiveError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to archive waste record.' });
  }
});

router.delete('/records/:id', (req, res) => {
  return res.status(405).json({
    success: false,
    message: 'Permanent deletion of waste records is disabled to preserve audit history. Use PATCH /api/waste/records/:id/archive instead.'
  });
});

// ============================================================================
// 3. WASTE ISSUE & CORRECTION WORKFLOW
// ============================================================================

router.post('/records/:id/issues', async (req, res) => {
  try {
    const userId = req.user._id;
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid waste record ID.' });
    }

    const { reportedQtyKg, reason } = req.body || {};
    const qty = round2(Number(reportedQtyKg));
    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ success: false, message: 'reportedQtyKg must be a positive finite number.' });
    }
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ success: false, message: 'A reason is required to report a waste issue.' });
    }

    const result = await withWasteLock(req.params.id, async () => {
      const doc = await WasteRecord.findOne({ _id: req.params.id, userId });
      if (!doc) {
        return { status: 404, body: { success: false, message: 'Waste record not found.' } };
      }
      if (doc.isArchived || doc.status === 'Archived') {
        return { status: 409, body: { success: false, message: 'Cannot report an issue on an archived waste record.' } };
      }

      const nextNum = (doc.issues?.length || 0) + 1;
      const issueCode = `WIC-${String(doc.wasteCode).slice(-3)}-${String(nextNum).padStart(2, '0')}`;
      doc.issues.push({
        issueCode,
        reportedQtyKg: qty,
        correctedQtyKg: null,
        reason: String(reason).trim(),
        status: 'Under Review',
        reportedAt: new Date()
      });
      await doc.save();

      const alloc = await getAllocatedActiveKg(userId, doc._id);
      return { status: 201, body: { success: true, issueCode, record: enrichWasteRecord(doc, alloc) } };
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[WasteIssueReportError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to report waste issue.' });
  }
});

router.patch('/records/:id/issues/:issueCode', async (req, res) => {
  try {
    const userId = req.user._id;
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid waste record ID.' });
    }
    const targetCode = String(req.params.issueCode || '').trim().toUpperCase();
    const { action, correctedQtyKg, resolvedNote = '' } = req.body || {};
    if (!['Corrected', 'Dismissed'].includes(action)) {
      return res.status(400).json({ success: false, message: 'action must be Corrected or Dismissed.' });
    }

    const result = await withWasteLock(req.params.id, async () => {
      const doc = await WasteRecord.findOne({ _id: req.params.id, userId });
      if (!doc) {
        return { status: 404, body: { success: false, message: 'Waste record not found.' } };
      }
      const issue = (doc.issues || []).find((i) => i.issueCode === targetCode);
      if (!issue) {
        return { status: 404, body: { success: false, message: 'Issue not found on this waste record.' } };
      }
      if (issue.status !== 'Under Review') {
        return { status: 409, body: { success: false, message: `Issue ${targetCode} is already ${issue.status}.` } };
      }

      const alloc = await getAllocatedActiveKg(userId, doc._id);
      if (action === 'Corrected') {
        const nextKg = round2(Number(correctedQtyKg));
        if (!Number.isFinite(nextKg) || nextKg <= 0) {
          return { status: 400, body: { success: false, message: 'correctedQtyKg must be a positive finite number.' } };
        }
        if (nextKg < alloc.allocatedKg) {
          return {
            status: 409,
            body: {
              success: false,
              message: `Cannot correct quantity to ${nextKg} kg because ${alloc.allocatedKg} kg is already allocated to active processing.`
            }
          };
        }

        const prevKg = doc.generatedQuantityKg;
        doc.generatedQuantityKg = nextKg;
        issue.correctedQtyKg = nextKg;
        issue.status = 'Corrected';
        issue.resolvedAt = new Date();
        issue.resolvedNote = String(resolvedNote || '').trim();
        doc.auditHistory.push({
          action: `Issue ${targetCode} Corrected`,
          previousQtyKg: prevKg,
          newQtyKg: nextKg,
          reason: issue.reason
        });
      } else {
        issue.status = 'Dismissed';
        issue.resolvedAt = new Date();
        issue.resolvedNote = String(resolvedNote || 'Dismissed after review').trim();
        doc.auditHistory.push({
          action: `Issue ${targetCode} Dismissed`,
          previousQtyKg: doc.generatedQuantityKg,
          newQtyKg: doc.generatedQuantityKg,
          reason: issue.resolvedNote
        });
      }

      await doc.save();
      return { status: 200, body: { success: true, record: enrichWasteRecord(doc, alloc) } };
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[WasteIssueResolveError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to resolve waste issue.' });
  }
});

// ============================================================================
// 4. WASTE PROCESSING & UTILIZATION ALLOCATIONS
// ============================================================================

router.get('/processing', async (req, res) => {
  try {
    const userId = req.user._id;
    const filter = { userId };
    if (req.query.processCategory && PROCESS_CATEGORIES.includes(req.query.processCategory)) {
      filter.processCategory = req.query.processCategory;
    }
    if (req.query.status && ['Active', 'Cancelled'].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    const items = await WasteProcessing.find(filter)
      .populate('wasteRecordId', 'wasteCode itemName category')
      .populate('compostBatchId', 'batchCode batchName status')
      .sort({ processedDate: -1, createdAt: -1 })
      .lean();
    res.json({ success: true, processing: items });
  } catch (err) {
    console.error('[WasteProcessingListError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load waste processing records.' });
  }
});

router.post('/processing', async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      wasteRecordId,
      compostBatchId = null,
      processCategory,
      method,
      quantity,
      quantityKg: rawKg,
      displayUnit = 'kg',
      processedDate,
      notes = ''
    } = req.body || {};

    if (!isValidObjectId(wasteRecordId)) {
      return res.status(400).json({ success: false, message: 'Valid wasteRecordId is required.' });
    }
    if (!PROCESS_CATEGORIES.includes(processCategory)) {
      return res.status(400).json({ success: false, message: 'Invalid processCategory.' });
    }
    if (!method || !String(method).trim()) {
      return res.status(400).json({ success: false, message: 'Processing method is required.' });
    }
    if (!processedDate || !isValidDateString(processedDate)) {
      return res.status(400).json({ success: false, message: 'Valid processedDate (YYYY-MM-DD) is required.' });
    }
    if (!UNIT_TO_KG[displayUnit]) {
      return res.status(400).json({ success: false, message: 'displayUnit must be kg, Quintals, or Tonnes.' });
    }
    if (processCategory !== 'Composting' && compostBatchId) {
      return res.status(400).json({ success: false, message: 'Only Composting allocations may reference a compostBatchId.' });
    }

    const quantityKg = rawKg !== undefined ? round2(Number(rawKg)) : toKg(quantity, displayUnit);
    if (!Number.isFinite(quantityKg) || quantityKg <= 0) {
      return res.status(400).json({ success: false, message: 'Processing quantity must be greater than 0.' });
    }

    let verifiedBatchId = null;
    if (compostBatchId) {
      if (!isValidObjectId(compostBatchId)) {
        return res.status(400).json({ success: false, message: 'Invalid compostBatchId.' });
      }
      const batch = await CompostBatch.findOne({ _id: compostBatchId, userId }).lean();
      if (!batch) {
        return res.status(404).json({ success: false, message: 'Referenced compost batch not found.' });
      }
      if (batch.status === 'Archived' || batch.status === 'Completed') {
        return res.status(409).json({ success: false, message: `Compost batch "${batch.batchCode}" is ${batch.status} and cannot accept new waste.` });
      }
      verifiedBatchId = batch._id;
    }

    const result = await withWasteLock(wasteRecordId, async () => {
      const waste = await WasteRecord.findOne({ _id: wasteRecordId, userId });
      if (!waste) {
        return { status: 404, body: { success: false, message: 'Waste record not found.' } };
      }
      if (waste.isArchived || waste.status === 'Archived') {
        return { status: 409, body: { success: false, message: 'Cannot allocate processing for an archived waste record.' } };
      }

      const alloc = await getAllocatedActiveKg(userId, waste._id);
      const availableKg = round2(waste.generatedQuantityKg - alloc.allocatedKg);
      if (alloc.allocatedKg + quantityKg > waste.generatedQuantityKg) {
        return {
          status: 409,
          body: {
            success: false,
            message: `Allocation exceeds available waste (${availableKg} kg remaining of ${waste.generatedQuantityKg} kg).`
          }
        };
      }

      const created = await WasteProcessing.create({
        userId,
        wasteRecordId: waste._id,
        compostBatchId: verifiedBatchId,
        processCategory,
        method: String(method).trim(),
        quantityKg,
        processedDate,
        status: 'Active',
        notes: String(notes || '').trim()
      });

      // Post-write invariant check: SUM(active processing quantityKg) <= generatedQuantityKg
      const postAlloc = await getAllocatedActiveKg(userId, waste._id);
      if (postAlloc.allocatedKg > waste.generatedQuantityKg) {
        await WasteProcessing.deleteOne({ _id: created._id, userId });
        return {
          status: 409,
          body: { success: false, message: 'Concurrent allocation limit exceeded for this waste record.' }
        };
      }

      if (postAlloc.allocatedKg >= waste.generatedQuantityKg) {
        waste.status = postAlloc.disposedKg === postAlloc.allocatedKg ? 'Disposed' : 'Utilized';
      } else {
        waste.status = 'In Processing';
      }
      await waste.save();

      return { status: 201, body: { success: true, processing: created, waste: enrichWasteRecord(waste, postAlloc) } };
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[WasteProcessingCreateError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to create waste processing allocation.' });
  }
});

router.patch('/processing/:id/cancel', async (req, res) => {
  try {
    const userId = req.user._id;
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid processing record ID.' });
    }

    const existing = await WasteProcessing.findOne({ _id: req.params.id, userId }).lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Waste processing record not found.' });
    }

    const result = await withWasteLock(existing.wasteRecordId, async () => {
      const proc = await WasteProcessing.findOne({ _id: req.params.id, userId });
      if (!proc) {
        return { status: 404, body: { success: false, message: 'Waste processing record not found.' } };
      }
      if (proc.status === 'Cancelled') {
        return { status: 409, body: { success: false, message: 'Processing record is already cancelled.' } };
      }

      proc.status = 'Cancelled';
      await proc.save();

      const waste = await WasteRecord.findOne({ _id: proc.wasteRecordId, userId });
      const postAlloc = await getAllocatedActiveKg(userId, proc.wasteRecordId);
      if (waste && !waste.isArchived) {
        waste.status = postAlloc.allocatedKg > 0 ? 'In Processing' : 'Registered';
        await waste.save();
      }

      return { status: 200, body: { success: true, processing: proc, waste: waste ? enrichWasteRecord(waste, postAlloc) : null } };
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[WasteProcessingCancelError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to cancel processing allocation.' });
  }
});

// ============================================================================
// 5. COMPOST BATCH LIFECYCLE APIS
// ============================================================================

async function enrichCompostBatch(userId, batch) {
  const obj = batch && typeof batch.toObject === 'function' ? batch.toObject() : { ...batch };
  const linked = await WasteProcessing.find({
    userId,
    compostBatchId: obj._id,
    processCategory: 'Composting',
    status: 'Active'
  }).lean();
  const inputWasteKg = round2(linked.reduce((s, r) => s + Number(r.quantityKg || 0), 0));
  const outputCompostKg = round2(obj.outputCompostKg || 0);
  const conversionRatePct = inputWasteKg > 0 ? round2((outputCompostKg / inputWasteKg) * 100) : null;
  return { ...obj, inputWasteKg, outputCompostKg, conversionRatePct, linkedAllocations: linked };
}

router.get('/compost', async (req, res) => {
  try {
    const userId = req.user._id;
    const batches = await CompostBatch.find({ userId }).sort({ startDate: -1, createdAt: -1 }).lean();
    const enriched = await Promise.all(batches.map((b) => enrichCompostBatch(userId, b)));
    res.json({ success: true, compostBatches: enriched });
  } catch (err) {
    console.error('[CompostListError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load compost batches.' });
  }
});

router.get('/compost/:id', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid compost batch ID.' });
    }
    const batch = await CompostBatch.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Compost batch not found.' });
    }
    res.json({ success: true, compostBatch: await enrichCompostBatch(req.user._id, batch) });
  } catch (err) {
    console.error('[CompostGetError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to load compost batch.' });
  }
});

router.post('/compost', async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      batchCode: rawCode,
      batchName,
      startDate,
      targetMaturationDays = 14,
      outputCompostKg = 0,
      status = 'Composting',
      completedDate = null,
      notes = ''
    } = req.body || {};

    if (!batchName || !String(batchName).trim()) {
      return res.status(400).json({ success: false, message: 'batchName is required.' });
    }
    if (!startDate || !isValidDateString(startDate)) {
      return res.status(400).json({ success: false, message: 'Valid startDate (YYYY-MM-DD) is required.' });
    }
    if (!COMPOST_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid compost batch status.' });
    }

    const days = Number(targetMaturationDays);
    if (!Number.isFinite(days) || days < 1) {
      return res.status(400).json({ success: false, message: 'targetMaturationDays must be >= 1.' });
    }
    const outKg = round2(Number(outputCompostKg));
    if (!Number.isFinite(outKg) || outKg < 0) {
      return res.status(400).json({ success: false, message: 'outputCompostKg must be non-negative.' });
    }

    const batchCode = rawCode && String(rawCode).trim()
      ? String(rawCode).trim().toUpperCase()
      : await generateUniqueCompostCode(userId, startDate);

    const created = await CompostBatch.create({
      userId,
      batchCode,
      batchName: String(batchName).trim(),
      startDate,
      targetMaturationDays: Math.round(days),
      outputCompostKg: outKg,
      status,
      completedDate: completedDate || null,
      notes: String(notes || '').trim()
    });

    res.status(201).json({ success: true, compostBatch: await enrichCompostBatch(userId, created) });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ success: false, message: 'Compost batch code already exists for this farmer.' });
    }
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[CompostCreateError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to create compost batch.' });
  }
});

router.patch('/compost/:id', async (req, res) => {
  try {
    const userId = req.user._id;
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid compost batch ID.' });
    }
    const batch = await CompostBatch.findOne({ _id: req.params.id, userId });
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Compost batch not found.' });
    }

    const body = req.body || {};
    if (body.batchName !== undefined) batch.batchName = String(body.batchName).trim();
    if (body.startDate !== undefined) batch.startDate = body.startDate;
    if (body.targetMaturationDays !== undefined) batch.targetMaturationDays = Math.round(Number(body.targetMaturationDays));
    if (body.outputCompostKg !== undefined) batch.outputCompostKg = round2(Number(body.outputCompostKg));
    if (body.completedDate !== undefined) batch.completedDate = body.completedDate || null;
    if (body.notes !== undefined) batch.notes = String(body.notes || '').trim();
    if (body.status !== undefined) {
      if (!COMPOST_STATUSES.includes(body.status) || body.status === 'Archived') {
        return res.status(400).json({ success: false, message: 'Invalid status. Use /archive endpoint to archive.' });
      }
      batch.status = body.status;
    }

    await batch.save();
    res.json({ success: true, compostBatch: await enrichCompostBatch(userId, batch) });
  } catch (err) {
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[CompostUpdateError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to update compost batch.' });
  }
});

router.patch('/compost/:id/archive', async (req, res) => {
  try {
    const userId = req.user._id;
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid compost batch ID.' });
    }
    const batch = await CompostBatch.findOne({ _id: req.params.id, userId });
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Compost batch not found.' });
    }

    const activeLinked = await WasteProcessing.countDocuments({
      userId,
      compostBatchId: batch._id,
      status: 'Active'
    });
    if (activeLinked > 0 && batch.status !== 'Completed') {
      return res.status(409).json({
        success: false,
        message: `Cannot archive "${batch.batchCode}" while ${activeLinked} active processing allocation(s) remain linked and batch is not Completed.`
      });
    }

    batch.status = 'Archived';
    await batch.save();
    res.json({ success: true, compostBatch: await enrichCompostBatch(userId, batch) });
  } catch (err) {
    console.error('[CompostArchiveError]:', err.message);
    res.status(500).json({ success: false, message: 'Failed to archive compost batch.' });
  }
});

module.exports = router;
