const express = require('express');
const mongoose = require('mongoose');
const { GoogleGenAI } = require('@google/genai');

const router = express.Router();
const { verifyToken, checkRole } = require('../middleware/authMiddleware');
const CropCycle = require('../models/CropCycle');
const FarmActivity = require('../models/FarmActivity');
const { ACTIVITY_CATEGORIES } = require('../models/FarmActivity');
const CropRecommendation = require('../models/CropRecommendation');
const FertilizerRecommendation = require('../models/FertilizerRecommendation');
const Detection = require('../models/Detection');
const Scheme = require('../models/Scheme');
const MarketPrice = require('../models/MarketPrice');
const User = require('../models/User');
const {
  STAGE_LABELS,
  isValidDateString,
  getTodayDateString,
  addDaysToDateString,
  diffCalendarDays,
  getCropStageTemplate,
  computeGrowthStageStatus
} = require('../utils/cropStageCatalog');

const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

// Enforce Farmer authentication and authorization on every calendar endpoint
router.use(verifyToken, checkRole(['Farmer']));

function isValidObjectId(id) {
  return Boolean(id && mongoose.Types.ObjectId.isValid(id));
}

function summarizeResources(activities) {
  let fertilizerKg = 0;
  let waterLiters = 0;
  let laborDays = 0;
  let recordedCount = 0;

  for (const act of activities) {
    const f = Number(act.resources?.fertilizerKg || 0);
    const w = Number(act.resources?.waterLiters || 0);
    const l = Number(act.resources?.laborDays || 0);
    if (f > 0 || w > 0 || l > 0) recordedCount++;
    fertilizerKg += f;
    waterLiters += w;
    laborDays += l;
  }

  return {
    fertilizerKg: Math.round(fertilizerKg * 100) / 100,
    waterLiters: Math.round(waterLiters * 100) / 100,
    laborDays: Math.round(laborDays * 100) / 100,
    recordedActivityCount: recordedCount,
    hasRecordedResources: recordedCount > 0
  };
}

/**
 * Transparent Activity Compliance Formula:
 * - eligible = activities with scheduledDate <= today (excludes future scheduledDate > today)
 * - activeEligible = eligible excluding status === 'Skipped' (skipped counted separately)
 * - compliancePct = activeEligible.length > 0 ? Math.round((completedEligible / activeEligible.length) * 100) : null
 */
function computeCalendarMetrics(cycles, activities, today) {
  const weekAhead = addDaysToDateString(today, 7);

  const activeCropCycles = cycles.filter(
    (c) => c.status === 'Active' || c.status === 'Growing'
  ).length;

  const totalActivities = activities.length;
  const completedActivities = activities.filter((a) => a.status === 'Completed').length;
  const pendingOrInProgress = activities.filter(
    (a) => a.status === 'Pending' || a.status === 'In Progress'
  );
  const upcoming7Days = pendingOrInProgress.filter(
    (a) => a.scheduledDate >= today && a.scheduledDate <= weekAhead
  ).length;

  const eligible = activities.filter((a) => a.scheduledDate <= today);
  const skippedEligible = eligible.filter((a) => a.status === 'Skipped').length;
  const activeEligible = eligible.filter((a) => a.status !== 'Skipped');
  const completedEligible = activeEligible.filter((a) => a.status === 'Completed').length;
  const overdueCount = activeEligible.filter(
    (a) => a.scheduledDate < today && (a.status === 'Pending' || a.status === 'In Progress')
  ).length;

  const compliancePct =
    activeEligible.length > 0
      ? Math.round((completedEligible / activeEligible.length) * 100)
      : null;

  // Progress breakdown across all activities
  const dueOrPastPending = pendingOrInProgress.filter((a) => a.scheduledDate <= today).length;
  const futureUpcoming = pendingOrInProgress.filter((a) => a.scheduledDate > today).length;
  const totalSkipped = activities.filter((a) => a.status === 'Skipped').length;

  // In-App Reminders (genuine scheduled activities only, deduplicated by activity _id)
  const seenReminderIds = new Set();
  const reminders = [];
  for (const act of pendingOrInProgress) {
    const idStr = String(act._id);
    if (seenReminderIds.has(idStr)) continue;
    if (!act.reminder?.enabled || act.reminder?.status !== 'Scheduled') continue;
    const remindAt = act.reminder.remindAtDate || act.scheduledDate;
    if (remindAt <= today) {
      seenReminderIds.add(idStr);
      reminders.push({
        activityId: act._id,
        cropCycleId: act.cropCycleId,
        title: act.title,
        category: act.category,
        scheduledDate: act.scheduledDate,
        remindAtDate: remindAt,
        daysUntilDue: diffCalendarDays(today, act.scheduledDate),
        reminderStatus: act.reminder.status
      });
    }
  }

  return {
    kpis: {
      activeCropCycles,
      totalActivities,
      pendingActivities: pendingOrInProgress.length,
      completedActivities,
      upcoming7Days,
      compliancePct,
      overdueCount
    },
    complianceMeta: {
      formula: 'completedEligible / (eligible(<=today) - skippedEligible) * 100',
      eligibleCount: activeEligible.length,
      completedEligible,
      skippedEligible,
      overdueCount
    },
    progress: {
      completed: completedActivities,
      pending: dueOrPastPending,
      upcoming: futureUpcoming,
      skipped: totalSkipped,
      total: totalActivities,
      completedPct: totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : null
    },
    resources: summarizeResources(activities),
    reminders
  };
}

// ============================================================================
// 1. GET /api/calendar/overview
// ============================================================================
router.get('/overview', async (req, res) => {
  try {
    const userId = req.user._id;
    const today = getTodayDateString();
    const selectedCycleId = req.query.cropCycleId;

    const [cyclesRaw, activities, farmerDoc, relatedSchemes] = await Promise.all([
      CropCycle.find({ userId }).sort({ status: 1, sowingDate: -1, createdAt: -1 }).lean(),
      FarmActivity.find({ userId }).sort({ scheduledDate: 1, createdAt: -1 }).lean(),
      User.findById(userId).select('district farmDetails').lean(),
      Scheme.find({}).sort({ createdAt: -1 }).limit(3).select('schemeName category governmentLevel officialWebsite').lean()
    ]);

    const cycles = cyclesRaw.map((c) => ({
      ...c,
      stageStatus: computeGrowthStageStatus(c, today),
      harvestEstimateNote: 'Estimated harvest window (not guaranteed)'
    }));

    const metrics = computeCalendarMetrics(cycles, activities, today);

    // Fetch real MarketPrice records for active cycle crops (no fabricated prices)
    let marketInsights = [];
    try {
      const cropNames = [...new Set(cycles.map((c) => c.cropName).filter(Boolean))];
      if (cropNames.length > 0) {
        const cropRegexes = cropNames.map((n) => new RegExp(n.split('(')[0].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
        const farmerDistrict = farmerDoc?.district || farmerDoc?.farmDetails?.district || '';
        const districtMatches = farmerDistrict
          ? await MarketPrice.find({ commodity: { $in: cropRegexes }, district: new RegExp(farmerDistrict.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') })
              .sort({ date: -1 })
              .limit(4)
              .select('commodity market district modalPrice minPrice maxPrice date unit')
              .lean()
          : [];
        marketInsights = districtMatches.length > 0
          ? districtMatches
          : await MarketPrice.find({ commodity: { $in: cropRegexes } })
              .sort({ date: -1 })
              .limit(4)
              .select('commodity market district modalPrice minPrice maxPrice date unit')
              .lean();
      }
    } catch {
      marketInsights = [];
    }

    let selectedCycleResources = metrics.resources;
    if (selectedCycleId) {
      if (!isValidObjectId(selectedCycleId)) {
        return res.status(400).json({ success: false, message: 'Invalid cropCycleId parameter.' });
      }
      const cycleActivities = activities.filter(
        (a) => a.cropCycleId && String(a.cropCycleId) === String(selectedCycleId)
      );
      selectedCycleResources = summarizeResources(cycleActivities);
    }

    res.json({
      success: true,
      today,
      cycles,
      activities,
      selectedCycleResources,
      relatedSchemes: relatedSchemes || [],
      marketInsights,
      ...metrics
    });
  } catch (err) {
    console.error('Calendar Overview Error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to retrieve calendar overview.' });
  }
});

// ============================================================================
// 2. GET /api/calendar/cycles
// ============================================================================
router.get('/cycles', async (req, res) => {
  try {
    const userId = req.user._id;
    const today = getTodayDateString();
    const filter = { userId };
    if (req.query.status) {
      filter.status = String(req.query.status);
    }

    const cyclesRaw = await CropCycle.find(filter)
      .sort({ status: 1, sowingDate: -1, createdAt: -1 })
      .lean();

    const cycles = cyclesRaw.map((c) => ({
      ...c,
      stageStatus: computeGrowthStageStatus(c, today),
      harvestEstimateNote: 'Estimated harvest window (not guaranteed)'
    }));

    res.json({ success: true, today, cycles });
  } catch (err) {
    console.error('Get Crop Cycles Error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to retrieve crop cycles.' });
  }
});

// ============================================================================
// 3. POST /api/calendar/cycles
// ============================================================================
router.post('/cycles', async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      cropName,
      variety = '',
      acreage,
      acreageUnit = 'Acres',
      soilType = '',
      sowingDate,
      expectedDurationDays,
      customStageTimeline,
      status = 'Active',
      notes = ''
    } = req.body || {};

    if (!cropName || typeof cropName !== 'string' || !cropName.trim()) {
      return res.status(400).json({ success: false, message: 'cropName is required.' });
    }
    if (!isValidDateString(sowingDate)) {
      return res.status(400).json({ success: false, message: 'Valid sowingDate (YYYY-MM-DD) is required.' });
    }
    const parsedAcreage = Number(acreage);
    if (!Number.isFinite(parsedAcreage) || parsedAcreage < 0.01) {
      return res.status(400).json({ success: false, message: 'acreage must be a positive number (>= 0.01).' });
    }

    const template = getCropStageTemplate(cropName, expectedDurationDays);
    const durationDays = template.defaultDurationDays;
    const estimatedHarvestDate = addDaysToDateString(sowingDate, durationDays);

    const stageTimeline =
      Array.isArray(customStageTimeline) && customStageTimeline.length > 0
        ? customStageTimeline
        : template.stages;

    const cycle = await CropCycle.create({
      userId,
      cropName: cropName.trim(),
      variety: String(variety || '').trim(),
      acreage: parsedAcreage,
      acreageUnit,
      soilType: String(soilType || '').trim(),
      sowingDate,
      expectedDurationDays: durationDays,
      estimatedHarvestDate,
      stageTimeline,
      observedStage: null,
      observedStageUpdatedAt: null,
      stageSource: 'Estimated',
      status,
      notes: String(notes || '').trim()
    });

    const today = getTodayDateString();
    res.status(201).json({
      success: true,
      cycle: {
        ...cycle.toObject(),
        stageStatus: computeGrowthStageStatus(cycle, today),
        harvestEstimateNote: 'Estimated harvest window (not guaranteed)'
      }
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('Create Crop Cycle Error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to create crop cycle.' });
  }
});

// ============================================================================
// 4. PATCH /api/calendar/cycles/:id
// ============================================================================
router.patch('/cycles/:id', async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid crop cycle ID.' });
    }

    const cycle = await CropCycle.findOne({ _id: id, userId });
    if (!cycle) {
      return res.status(404).json({ success: false, message: 'Crop cycle not found.' });
    }

    const body = req.body || {};
    if (body.cropName !== undefined) cycle.cropName = String(body.cropName).trim();
    if (body.variety !== undefined) cycle.variety = String(body.variety).trim();
    if (body.acreage !== undefined) cycle.acreage = Number(body.acreage);
    if (body.acreageUnit !== undefined) cycle.acreageUnit = body.acreageUnit;
    if (body.soilType !== undefined) cycle.soilType = String(body.soilType).trim();
    if (body.status !== undefined) cycle.status = body.status;
    if (body.notes !== undefined) cycle.notes = String(body.notes).trim();

    let recalcDates = false;
    if (body.sowingDate !== undefined) {
      if (!isValidDateString(body.sowingDate)) {
        return res.status(400).json({ success: false, message: 'Invalid sowingDate (YYYY-MM-DD).' });
      }
      cycle.sowingDate = body.sowingDate;
      recalcDates = true;
    }
    if (body.expectedDurationDays !== undefined) {
      const dur = Number(body.expectedDurationDays);
      if (!Number.isFinite(dur) || dur < 1 || dur > 1825) {
        return res.status(400).json({ success: false, message: 'expectedDurationDays must be between 1 and 1825.' });
      }
      cycle.expectedDurationDays = Math.round(dur);
      cycle.stageTimeline = getCropStageTemplate(cycle.cropName, cycle.expectedDurationDays).stages;
      recalcDates = true;
    }
    if (Array.isArray(body.stageTimeline) && body.stageTimeline.length > 0) {
      cycle.stageTimeline = body.stageTimeline;
    }
    if (recalcDates) {
      cycle.estimatedHarvestDate = addDaysToDateString(cycle.sowingDate, cycle.expectedDurationDays);
    }

    await cycle.save();
    const today = getTodayDateString();
    res.json({
      success: true,
      cycle: {
        ...cycle.toObject(),
        stageStatus: computeGrowthStageStatus(cycle, today),
        harvestEstimateNote: 'Estimated harvest window (not guaranteed)'
      }
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('Update Crop Cycle Error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to update crop cycle.' });
  }
});

// ============================================================================
// 5. PATCH /api/calendar/cycles/:id/stage
// ============================================================================
router.patch('/cycles/:id/stage', async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid crop cycle ID.' });
    }

    const cycle = await CropCycle.findOne({ _id: id, userId });
    if (!cycle) {
      return res.status(404).json({ success: false, message: 'Crop cycle not found.' });
    }

    const { observedStage, resetToEstimated } = req.body || {};
    if (resetToEstimated === true || observedStage === null || observedStage === '') {
      cycle.observedStage = null;
      cycle.observedStageUpdatedAt = null;
      cycle.stageSource = 'Estimated';
    } else {
      if (!Object.keys(STAGE_LABELS).includes(observedStage)) {
        return res.status(400).json({ success: false, message: 'Invalid observedStage key.' });
      }
      cycle.observedStage = observedStage;
      cycle.observedStageUpdatedAt = new Date();
      cycle.stageSource = 'FarmerConfirmed';
    }

    await cycle.save();
    const today = getTodayDateString();
    res.json({
      success: true,
      cycle: {
        ...cycle.toObject(),
        stageStatus: computeGrowthStageStatus(cycle, today),
        harvestEstimateNote: 'Estimated harvest window (not guaranteed)'
      }
    });
  } catch (err) {
    console.error('Update Cycle Stage Error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to update crop growth stage.' });
  }
});

// ============================================================================
// 6. DELETE /api/calendar/cycles/:id
// Rejects deletion when linked historical activities exist unless ?mode=archive
// ============================================================================
router.delete('/cycles/:id', async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid crop cycle ID.' });
    }

    const cycle = await CropCycle.findOne({ _id: id, userId });
    if (!cycle) {
      return res.status(404).json({ success: false, message: 'Crop cycle not found.' });
    }

    const linkedCount = await FarmActivity.countDocuments({ userId, cropCycleId: cycle._id });
    if (linkedCount > 0) {
      if (req.query.mode === 'archive') {
        cycle.status = 'Archived';
        await cycle.save();
        return res.json({
          success: true,
          archived: true,
          message: `Crop cycle archived to preserve ${linkedCount} linked activity record(s).`,
          cycle
        });
      }
      return res.status(409).json({
        success: false,
        linkedActivitiesCount: linkedCount,
        message: `Cannot delete crop cycle with ${linkedCount} linked activity record(s). Archive the cycle instead.`
      });
    }

    await CropCycle.deleteOne({ _id: cycle._id, userId });
    res.json({ success: true, deleted: true, id: cycle._id });
  } catch (err) {
    console.error('Delete Crop Cycle Error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to delete crop cycle.' });
  }
});

// ============================================================================
// 7. GET /api/calendar/activities
// ============================================================================
router.get('/activities', async (req, res) => {
  try {
    const userId = req.user._id;
    const filter = { userId };

    if (req.query.cropCycleId) {
      if (!isValidObjectId(req.query.cropCycleId)) {
        return res.status(400).json({ success: false, message: 'Invalid cropCycleId.' });
      }
      filter.cropCycleId = req.query.cropCycleId;
    }
    if (req.query.status) {
      filter.status = String(req.query.status);
    }
    if (req.query.year && req.query.month) {
      const y = String(req.query.year).padStart(4, '0');
      const m = String(req.query.month).padStart(2, '0');
      if (/^\d{4}$/.test(y) && /^(0[1-9]|1[0-2])$/.test(m)) {
        filter.scheduledDate = { $regex: `^${y}-${m}-` };
      }
    }

    const activities = await FarmActivity.find(filter)
      .sort({ scheduledDate: 1, createdAt: -1 })
      .lean();

    res.json({ success: true, activities });
  } catch (err) {
    console.error('Get Activities Error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to retrieve activities.' });
  }
});

// ============================================================================
// 8. POST /api/calendar/activities
// ============================================================================
router.post('/activities', async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      cropCycleId = null,
      title,
      category,
      scheduledDate,
      endDate = null,
      status = 'Pending',
      resources = {},
      reminder = {},
      source = 'Manual'
    } = req.body || {};

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Activity title is required.' });
    }
    if (!ACTIVITY_CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, message: 'Invalid activity category.' });
    }
    if (!isValidDateString(scheduledDate)) {
      return res.status(400).json({ success: false, message: 'Valid scheduledDate (YYYY-MM-DD) is required.' });
    }

    let verifiedCycleId = null;
    if (cropCycleId) {
      if (!isValidObjectId(cropCycleId)) {
        return res.status(400).json({ success: false, message: 'Invalid cropCycleId.' });
      }
      const ownedCycle = await CropCycle.findOne({ _id: cropCycleId, userId }).select('_id').lean();
      if (!ownedCycle) {
        return res.status(404).json({ success: false, message: 'Referenced crop cycle not found.' });
      }
      verifiedCycleId = ownedCycle._id;
    }

    const reminderEnabled = reminder.enabled !== undefined ? Boolean(reminder.enabled) : true;
    const reminderDaysBefore = Number.isFinite(Number(reminder.reminderDaysBefore))
      ? Math.max(0, Math.min(30, Number(reminder.reminderDaysBefore)))
      : 1;
    const remindAtDate = reminderEnabled
      ? (isValidDateString(reminder.remindAtDate)
          ? reminder.remindAtDate
          : addDaysToDateString(scheduledDate, -reminderDaysBefore))
      : null;

    const activity = await FarmActivity.create({
      userId,
      cropCycleId: verifiedCycleId,
      title: title.trim(),
      category,
      scheduledDate,
      endDate: endDate || null,
      status,
      resources: {
        fertilizerKg: Math.max(0, Number(resources.fertilizerKg || 0)),
        waterLiters: Math.max(0, Number(resources.waterLiters || 0)),
        laborDays: Math.max(0, Number(resources.laborDays || 0)),
        notes: String(resources.notes || '').trim()
      },
      reminder: {
        enabled: reminderEnabled,
        reminderDaysBefore,
        remindAtDate,
        status: 'Scheduled'
      },
      source
    });

    res.status(201).json({ success: true, activity });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('Create Activity Error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to create activity.' });
  }
});

// ============================================================================
// 9. PATCH /api/calendar/activities/:id
// ============================================================================
router.patch('/activities/:id', async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid activity ID.' });
    }

    const activity = await FarmActivity.findOne({ _id: id, userId });
    if (!activity) {
      return res.status(404).json({ success: false, message: 'Activity not found.' });
    }

    const body = req.body || {};
    if (body.cropCycleId !== undefined) {
      if (body.cropCycleId === null || body.cropCycleId === '') {
        activity.cropCycleId = null;
      } else {
        if (!isValidObjectId(body.cropCycleId)) {
          return res.status(400).json({ success: false, message: 'Invalid cropCycleId.' });
        }
        const ownedCycle = await CropCycle.findOne({ _id: body.cropCycleId, userId }).select('_id').lean();
        if (!ownedCycle) {
          return res.status(404).json({ success: false, message: 'Referenced crop cycle not found.' });
        }
        activity.cropCycleId = ownedCycle._id;
      }
    }

    if (body.title !== undefined) activity.title = String(body.title).trim();
    if (body.category !== undefined) activity.category = body.category;
    if (body.scheduledDate !== undefined) {
      if (!isValidDateString(body.scheduledDate)) {
        return res.status(400).json({ success: false, message: 'Invalid scheduledDate (YYYY-MM-DD).' });
      }
      activity.scheduledDate = body.scheduledDate;
      if (activity.reminder?.enabled) {
        activity.reminder.remindAtDate = addDaysToDateString(
          activity.scheduledDate,
          Number(activity.reminder.reminderDaysBefore ?? 1) * -1
        );
      }
    }
    if (body.endDate !== undefined) activity.endDate = body.endDate || null;
    if (body.status !== undefined) activity.status = body.status;

    if (body.resources && typeof body.resources === 'object') {
      if (body.resources.fertilizerKg !== undefined) {
        activity.resources.fertilizerKg = Math.max(0, Number(body.resources.fertilizerKg || 0));
      }
      if (body.resources.waterLiters !== undefined) {
        activity.resources.waterLiters = Math.max(0, Number(body.resources.waterLiters || 0));
      }
      if (body.resources.laborDays !== undefined) {
        activity.resources.laborDays = Math.max(0, Number(body.resources.laborDays || 0));
      }
      if (body.resources.notes !== undefined) {
        activity.resources.notes = String(body.resources.notes || '').trim();
      }
    }

    if (body.reminder && typeof body.reminder === 'object') {
      if (body.reminder.enabled !== undefined) {
        activity.reminder.enabled = Boolean(body.reminder.enabled);
      }
      if (body.reminder.reminderDaysBefore !== undefined) {
        activity.reminder.reminderDaysBefore = Math.max(0, Math.min(30, Number(body.reminder.reminderDaysBefore || 0)));
      }
      if (activity.reminder.enabled) {
        activity.reminder.remindAtDate = addDaysToDateString(
          activity.scheduledDate,
          -Number(activity.reminder.reminderDaysBefore ?? 1)
        );
      } else {
        activity.reminder.remindAtDate = null;
      }
    }

    await activity.save();
    res.json({ success: true, activity });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('Update Activity Error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to update activity.' });
  }
});

// ============================================================================
// 10. PATCH /api/calendar/activities/:id/reminder
// ============================================================================
router.patch('/activities/:id/reminder', async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid activity ID.' });
    }

    const activity = await FarmActivity.findOne({ _id: id, userId });
    if (!activity) {
      return res.status(404).json({ success: false, message: 'Activity not found.' });
    }

    const { status } = req.body || {};
    if (!['Scheduled', 'Acknowledged', 'Dismissed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid reminder status.' });
    }

    activity.reminder.status = status;
    if (status === 'Acknowledged') {
      activity.reminder.acknowledgedAt = new Date();
    } else if (status === 'Dismissed') {
      activity.reminder.dismissedAt = new Date();
    } else {
      activity.reminder.acknowledgedAt = null;
      activity.reminder.dismissedAt = null;
    }

    await activity.save();
    res.json({ success: true, activity });
  } catch (err) {
    console.error('Update Reminder Status Error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to update reminder status.' });
  }
});

// ============================================================================
// 11. DELETE /api/calendar/activities/:id
// ============================================================================
router.delete('/activities/:id', async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid activity ID.' });
    }

    const deleted = await FarmActivity.findOneAndDelete({ _id: id, userId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Activity not found.' });
    }

    res.json({ success: true, deleted: true, id: deleted._id });
  } catch (err) {
    console.error('Delete Activity Error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to delete activity.' });
  }
});

// ============================================================================
// 12. POST /api/calendar/ai-recommendations
// Advisory only — never auto-saves to FarmActivity
// ============================================================================
function buildDeterministicRecommendations({ cycle, stageStatus, latestFert, latestDetection, existingActivities = [], weather, today, language }) {
  const isTa = language === 'ta';
  const stageKey = stageStatus.activeStage.key;
  const stageLabel = isTa ? stageStatus.activeStage.labelTa : stageStatus.activeStage.labelEn;
  const rainProb = Number(weather?.rainChance ?? weather?.precipitationProbability ?? 0);
  const windKmh = Number(weather?.windSpeed ?? 0);
  const existingSet = new Set(
    existingActivities.map((a) => `${String(a.category || '').toLowerCase()}|${String(a.scheduledDate || '')}`)
  );
  const items = [];

  const pushIfUnique = (item) => {
    const k = `${String(item.category || '').toLowerCase()}|${String(item.suggestedDate || '')}`;
    if (!existingSet.has(k)) {
      existingSet.add(k);
      items.push(item);
    }
  };

  if (rainProb >= 60 || windKmh > 15) {
    pushIfUnique({
      title: isTa
        ? `${cycle.cropName}: வானிலை எச்சரிக்கை (மழை ${rainProb}%, காற்று ${Math.round(windKmh)} km/h) — தெளிப்பதைத் தள்ளிவைக்கவும்`
        : `${cycle.cropName}: Weather alert (Rain ${rainProb}%, Wind ${Math.round(windKmh)} km/h) — postpone spraying`,
      category: 'Field Inspection',
      suggestedDate: addDaysToDateString(today, 1),
      reason: isTa
        ? `தற்போதைய வானிலை தகவலின்படி மழை வாய்ப்பு ${rainProb}% மற்றும் காற்று ${Math.round(windKmh)} km/h உள்ளது.`
        : `Live weather indicates ${rainProb}% rain probability and ${Math.round(windKmh)} km/h wind.`,
      resources: { fertilizerKg: 0, waterLiters: 0, laborDays: 1 }
    });
  } else {
    pushIfUnique({
      title: isTa
        ? `${cycle.cropName}: ${stageLabel} பயிர் வயல் ஆய்வு`
        : `${cycle.cropName}: Field inspection for ${stageLabel} stage`,
      category: 'Field Inspection',
      suggestedDate: addDaysToDateString(today, 1),
      reason: isTa
        ? `தற்போதைய ${stageLabel} நிலையில் பூச்சி மற்றும் ஈரப்பதத்தை ஆய்வு செய்யவும்.`
        : `Routine inspection aligned with your ${stageLabel} stage.`,
      resources: { fertilizerKg: 0, waterLiters: 0, laborDays: 1 }
    });
  }

  if (stageKey === 'vegetative' || stageKey === 'sowing' || latestFert?.recommendedFertilizer) {
    const fertNote = latestFert?.recommendedFertilizer
      ? ` (${latestFert.recommendedFertilizer})`
      : '';
    pushIfUnique({
      title: isTa
        ? `${cycle.cropName}: உர மேலாண்மை திட்டமிடல்${fertNote}`
        : `${cycle.cropName}: Plan nutrient application${fertNote}`,
      category: 'Fertilizer Application',
      suggestedDate: addDaysToDateString(today, 2),
      reason: latestFert?.recommendedFertilizer
        ? (isTa
            ? `உங்கள் ${latestFert.cropName || cycle.cropName} உரப் பரிந்துரை (${latestFert.recommendedFertilizer}) அடிப்படையில்.`
            : `Grounded in your recorded fertilizer plan for ${latestFert.cropName || cycle.cropName} (${latestFert.recommendedFertilizer}).`)
        : (isTa
            ? `${stageLabel} வளர்ச்சி நிலைக்கு ஊட்டச்சத்து திட்டமிடல் பரிந்துரைக்கப்படுகிறது.`
            : `Nutrient planning is recommended during ${stageLabel} growth.`),
      resources: { fertilizerKg: 0, waterLiters: 0, laborDays: 1 }
    });
  }

  if (latestDetection?.diseaseName && !latestDetection.diseaseName.toLowerCase().includes('healthy')) {
    pushIfUnique({
      title: isTa
        ? `${latestDetection.cropName || cycle.cropName}: ${latestDetection.diseaseName} தொடர் கண்காணிப்பு`
        : `${latestDetection.cropName || cycle.cropName}: Follow-up check for ${latestDetection.diseaseName}`,
      category: 'Pest / Disease Control',
      suggestedDate: addDaysToDateString(today, 3),
      reason: isTa
        ? `உங்கள் சமீபத்திய நோய் கண்டறிதல் பதிவின் (${latestDetection.diseaseName}) அடிப்படையில்.`
        : `Based on your recorded disease scan (${latestDetection.diseaseName}).`,
      resources: { fertilizerKg: 0, waterLiters: 0, laborDays: 1 }
    });
  } else {
    pushIfUnique({
      title: isTa
        ? `${cycle.cropName}: நீர் மேலாண்மை & பாசன ஆய்வு`
        : `${cycle.cropName}: Check irrigation requirement`,
      category: 'Irrigation',
      suggestedDate: addDaysToDateString(today, 3),
      reason: weather?.temperature !== undefined
        ? (isTa
            ? `தற்போதைய வெப்பநிலை ${weather.temperature}°C அடிப்படையில் பாசனத்தைச் சரிபார்க்கவும்.`
            : `Verify field moisture based on current ${weather.temperature}°C weather.`)
        : (isTa
            ? 'மண் ஈரப்பதத்தை நேரில் சரிபார்த்து பாசனம் செய்யவும்.'
            : 'Verify soil moisture in-field before scheduling irrigation.'),
      resources: { fertilizerKg: 0, waterLiters: 0, laborDays: 1 }
    });
  }

  return items;
}

router.post('/ai-recommendations', async (req, res) => {
  try {
    const userId = req.user._id;
    const { cropCycleId, language = 'en', weather = null } = req.body || {};
    const today = getTodayDateString();

    let cycle = null;
    if (cropCycleId) {
      if (!isValidObjectId(cropCycleId)) {
        return res.status(400).json({ success: false, message: 'Invalid cropCycleId.' });
      }
      cycle = await CropCycle.findOne({ _id: cropCycleId, userId }).lean();
      if (!cycle) {
        return res.status(404).json({ success: false, message: 'Crop cycle not found.' });
      }
    } else {
      cycle = await CropCycle.findOne({ userId, status: { $in: ['Active', 'Growing'] } })
        .sort({ sowingDate: -1 })
        .lean();
    }

    if (!cycle) {
      return res.status(400).json({
        success: false,
        message: 'Create or select an active crop cycle before requesting AI activity recommendations.'
      });
    }

    const cropPattern = new RegExp(
      String(cycle.cropName || '').split('(')[0].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );

    const [
      farmer,
      matchedCropRec,
      fallbackCropRec,
      matchedFert,
      fallbackFert,
      matchedDetection,
      fallbackDetection,
      existingActivities
    ] = await Promise.all([
      User.findById(userId).select('district farmDetails').lean(),
      CropRecommendation.findOne({ userId, recommendedCrop: cropPattern }).sort({ createdAt: -1 }).lean(),
      CropRecommendation.findOne({ userId }).sort({ createdAt: -1 }).lean(),
      FertilizerRecommendation.findOne({ userId, cropName: cropPattern }).sort({ date: -1 }).lean(),
      FertilizerRecommendation.findOne({ userId }).sort({ date: -1 }).lean(),
      Detection.findOne({ userId, cropName: cropPattern }).sort({ date: -1 }).lean(),
      Detection.findOne({ userId }).sort({ date: -1 }).lean(),
      FarmActivity.find({
        userId,
        cropCycleId: cycle._id,
        status: { $in: ['Pending', 'In Progress'] }
      })
        .select('title category scheduledDate')
        .sort({ scheduledDate: 1 })
        .limit(15)
        .lean()
    ]);

    const latestCropRec = matchedCropRec || fallbackCropRec;
    const latestFert = matchedFert || fallbackFert;
    const latestDetection = matchedDetection || fallbackDetection;

    const stageStatus = computeGrowthStageStatus(cycle, today);
    let recommendations = null;
    let sourceType = 'DeterministicFallback';
    let modelUsed = 'Deterministic-Agronomic-Fallback';

    if (ai) {
      const promptPayload = {
        today,
        language: language === 'ta' ? 'Tamil' : 'English',
        district: farmer?.district || farmer?.farmDetails?.district || 'Unavailable',
        cropCycle: {
          cropName: cycle.cropName,
          variety: cycle.variety || 'Not specified',
          sowingDate: cycle.sowingDate,
          expectedDurationDays: cycle.expectedDurationDays,
          stage: stageStatus.activeStage.labelEn,
          stageSource: stageStatus.stageSource
        },
        cropMatchedFertilizerPlan: latestFert ? {
          cropName: latestFert.cropName,
          recommendedFertilizer: latestFert.recommendedFertilizer
        } : null,
        cropMatchedDiseaseScan: latestDetection ? {
          cropName: latestDetection.cropName,
          diseaseName: latestDetection.diseaseName
        } : null,
        latestCropRecommendation: latestCropRec ? latestCropRec.recommendedCrop : null,
        alreadyScheduledActivities: existingActivities.map((a) => ({
          title: a.title,
          category: a.category,
          scheduledDate: a.scheduledDate
        })),
        liveWeather: weather ? {
          temperatureC: weather.temperature ?? null,
          humidityPct: weather.humidity ?? null,
          windKmh: weather.windSpeed ?? null,
          rainChancePct: weather.rainChance ?? null
        } : null
      };

      const prompt = `You are an agricultural planner. Generate 3 practical, concise advisory activity suggestions ONLY from these verified farmer facts. Never invent soil moisture, weather values, or crop observations not in the input. Do not duplicate any item in alreadyScheduledActivities (same category and date).
Allowed categories: ${JSON.stringify(ACTIVITY_CATEGORIES)}.
Suggested dates must be YYYY-MM-DD >= ${today}.
Respond in ${language === 'ta' ? 'Tamil' : 'English'} for title and reason.
Return strict JSON: {"recommendations":[{"title":"...","category":"...","suggestedDate":"YYYY-MM-DD","reason":"...","resources":{"fertilizerKg":0,"waterLiters":0,"laborDays":1}}]}
Facts: ${JSON.stringify(promptPayload)}`;

      const models = ['gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-3.5-flash'];
      for (const mName of models) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 16000);
        try {
          const resp = await ai.models.generateContent({
            model: mName,
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
              temperature: 0.2,
              abortSignal: controller.signal
            }
          });
          clearTimeout(timer);
          const text = resp?.text ? resp.text.trim() : '';
          if (text) {
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed.recommendations) && parsed.recommendations.length > 0) {
              const existingKeys = new Set(
                existingActivities.map((a) => `${String(a.category || '').toLowerCase()}|${String(a.scheduledDate || '')}`)
              );
              const mapped = parsed.recommendations.map((item) => ({
                title: String(item.title || '').trim() || `${cycle.cropName} Field Activity`,
                category: ACTIVITY_CATEGORIES.includes(item.category) ? item.category : 'Field Inspection',
                suggestedDate: isValidDateString(item.suggestedDate) && item.suggestedDate >= today
                  ? item.suggestedDate
                  : addDaysToDateString(today, 1),
                reason: String(item.reason || '').trim(),
                resources: {
                  fertilizerKg: Math.max(0, Number(item.resources?.fertilizerKg || 0)),
                  waterLiters: Math.max(0, Number(item.resources?.waterLiters || 0)),
                  laborDays: Math.max(0, Number(item.resources?.laborDays || 0))
                }
              })).filter((rec) => !existingKeys.has(`${rec.category.toLowerCase()}|${rec.suggestedDate}`));

              if (mapped.length > 0) {
                recommendations = mapped.slice(0, 3);
                sourceType = 'GeminiAI';
                modelUsed = mName;
                break;
              }
            }
          }
        } catch {
          clearTimeout(timer);
        }
      }
    }

    if (!recommendations) {
      recommendations = buildDeterministicRecommendations({
        cycle,
        stageStatus,
        latestFert,
        latestDetection,
        existingActivities,
        weather,
        today,
        language
      });
    }

    res.json({
      success: true,
      isAdvisoryOnly: true,
      autoSaved: false,
      sourceType,
      modelUsed,
      advisoryNotice:
        language === 'ta'
          ? 'ஆலோசனை மட்டுமே — நாட்காட்டியில் சேர்க்கும் முன் உறுதிப்படுத்தவும்.'
          : 'Advisory only — review and confirm before adding to your calendar.',
      cropCycleId: cycle._id,
      recommendations
    });
  } catch (err) {
    console.error('AI Calendar Recommendations Error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to generate activity recommendations.' });
  }
});

module.exports = router;
