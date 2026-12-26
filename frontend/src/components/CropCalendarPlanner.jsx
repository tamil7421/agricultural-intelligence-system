import { useCallback, useEffect, useMemo, useState } from 'react';
import CropImage from './CropImage';
import { apiFetch } from '../utils/apiFetch';
import './CropCalendarPlanner.css';
import { API_BASE_URL } from '../config/apiConfig';

const API_BASE = `${API_BASE_URL}/api/calendar`;

const formatApiError = (err, fallbackMsg) => {
  const msg = err?.message || '';
  if (!msg || msg === 'Failed to fetch' || msg.includes('NetworkError') || msg.includes('Load failed')) {
    return 'Unable to reach the Crop Calendar server (${API_BASE_URL}). Please ensure the backend service is running and try again.';
  }
  return msg || fallbackMsg;
};

const CATEGORY_COLORS = {
  'Sowing / Planting': '#22c55e',
  'Fertilizer Application': '#f59e0b',
  'Irrigation': '#38bdf8',
  'Pest / Disease Control': '#a855f7',
  'Field Inspection': '#cbd5e1',
  'Harvest': '#fb923c'
};

const CATEGORIES = Object.keys(CATEGORY_COLORS);

const STAGE_OPTIONS = [
  { key: 'land_preparation', en: 'Land Preparation', ta: 'நிலம் தயாரிப்பு' },
  { key: 'sowing', en: 'Sowing / Planting', ta: 'விதைப்பு / நடவு' },
  { key: 'vegetative', en: 'Vegetative', ta: 'வளர்ச்சி நிலை' },
  { key: 'reproductive', en: 'Reproductive', ta: 'பூக்கும் / கதிர் நிலை' },
  { key: 'maturity', en: 'Maturity', ta: 'முதிர்ச்சி நிலை' },
  { key: 'harvest', en: 'Harvest', ta: 'அறுவடை' }
];

const TEXT = {
  en: {
    title: 'Crop Calendar & Activity Planner',
    subtitle: 'Plan • Schedule • Monitor • Optimize Your Crop Journey',
    btnAddCycle: '+ Add Crop Cycle',
    btnAddActivity: '+ Add Activity',
    btnRefresh: 'Refresh',
    kpiActiveCycles: 'Active Crop Cycles',
    kpiTotalAct: 'Total Activities',
    kpiPending: 'Pending',
    kpiCompleted: 'Completed',
    kpiUpcoming7: 'Upcoming (7 Days)',
    kpiCompliance: 'Activity Compliance',
    complianceEmptyHint: 'No due activities yet',
    myCropCycles: 'My Crop Cycles',
    emptyCycles: 'No crop cycles created yet. Click "+ Add Crop Cycle" to start tracking your field.',
    sownPrefix: 'Sown:',
    daysLabel: 'Days',
    activityCalendar: 'Activity Calendar',
    viewMonth: 'Month',
    viewWeek: 'Week',
    viewDay: 'Day',
    emptyCalendar: 'No scheduled activities for this period.',
    cropGrowthStage: 'Crop Growth Stage',
    noCycleSelected: 'Select or add a crop cycle to view growth stage tracking.',
    estimatedBadge: 'Estimated Stage',
    confirmedBadge: 'Farmer-Confirmed Stage',
    harvestEstimateNote: 'Estimated Harvest Window (Not Guaranteed):',
    updateStageLabel: 'Update Observed Stage:',
    useEstimatedBtn: 'Reset to Estimated',
    weatherTitle: 'Weather & Field Conditions',
    humidity: 'Humidity',
    wind: 'Wind',
    rainChance: 'Rain Chance',
    soilMoistureLabel: 'Soil Moisture',
    soilMoistureNA: 'N/A (No sensor)',
    weatherUnavailable: 'Live weather data is currently unavailable.',
    aiTitle: 'AI Activity Recommendation',
    btnGetAi: 'Get Advisory',
    aiLoading: 'Analyzing...',
    aiAdvisoryNotice: 'Advisory only — confirm each suggestion before adding to your calendar.',
    aiSourceGemini: 'Gemini AI Advisory',
    aiSourceFallback: 'Deterministic Agronomic Fallback',
    aiEmpty: 'Select an active crop cycle and click "Get Advisory" for grounded suggestions.',
    btnConfirmAdd: '+ Confirm & Add to Calendar',
    progressTitle: 'Activity Progress',
    progressEmpty: 'No scheduled activities recorded yet.',
    timelineTitle: 'Activity Timeline',
    timelineEmpty: 'Add activities to view the cycle timeline.',
    resourcesTitle: 'Resource & Input Plan',
    resFert: 'Fertilizer (kg)',
    resWater: 'Water (L)',
    resLabor: 'Labor (Days)',
    resEmpty: 'No resource quantities logged yet.',
    remindersTitle: 'In-App Alerts & Reminders',
    remindersEmpty: 'No active due reminders.',
    btnAck: 'Acknowledge',
    btnDismiss: 'Dismiss',
    loadingText: 'Loading crop calendar data...',
    modalSave: 'Save',
    modalCancel: 'Cancel'
  },
  ta: {
    title: 'பயிர் நாள்காட்டி & செயல்பாட்டுத் திட்டமிடல்',
    subtitle: 'திட்டமிடுங்கள் • அட்டவணையிடுங்கள் • கண்காணியுங்கள் • மகசூலை மேம்படுத்துங்கள்',
    btnAddCycle: '+ பயிர் சுழற்சி சேர்',
    btnAddActivity: '+ செயல்பாடு சேர்',
    btnRefresh: 'புதுப்பி',
    kpiActiveCycles: 'செயலில் உள்ள பயிர்கள்',
    kpiTotalAct: 'மொத்த செயல்பாடுகள்',
    kpiPending: 'நிலுவையில்',
    kpiCompleted: 'முடிந்தது',
    kpiUpcoming7: 'வரவிருக்கும் (7 நாட்கள்)',
    kpiCompliance: 'செயல்பாட்டு இணக்கம்',
    complianceEmptyHint: 'நிலுவை பணிகள் இல்லை',
    myCropCycles: 'என் பயிர் சுழற்சிகள்',
    emptyCycles: 'பயிர் சுழற்சிகள் இன்னும் இல்லை. தொடங்க "+ பயிர் சுழற்சி சேர்" என்பதைக் கிளிக் செய்யவும்.',
    sownPrefix: 'விதைப்பு:',
    daysLabel: 'நாட்கள்',
    activityCalendar: 'செயல்பாட்டு நாள்காட்டி',
    viewMonth: 'மாதம்',
    viewWeek: 'வாரம்',
    viewDay: 'நாள்',
    emptyCalendar: 'இந்தக் காலத்திற்குத் திட்டமிடப்பட்ட செயல்பாடுகள் இல்லை.',
    cropGrowthStage: 'பயிர் வளர்ச்சி நிலை',
    noCycleSelected: 'வளர்ச்சி நிலையைக் காண ஒரு பயிர் சுழற்சியைத் தேர்ந்தெடுக்கவும்.',
    estimatedBadge: 'மதிப்பிடப்பட்ட நிலை',
    confirmedBadge: 'விவசாயி உறுதிப்படுத்திய நிலை',
    harvestEstimateNote: 'மதிப்பிடப்பட்ட அறுவடை காலம் (உத்தரவாதமல்ல):',
    updateStageLabel: 'கவனித்த நிலையைப் புதுப்பிக்கவும்:',
    useEstimatedBtn: 'மதிப்பீட்டிற்கு மீட்டமை',
    weatherTitle: 'வானிலை & வயல் நிலைமைகள்',
    humidity: 'ஈரப்பதம்',
    wind: 'காற்று',
    rainChance: 'மழை வாய்ப்பு',
    soilMoistureLabel: 'மண் ஈரப்பதம்',
    soilMoistureNA: 'தரவு இல்லை (சென்சார் இல்லை)',
    weatherUnavailable: 'நேரடி வானிலை தரவு தற்போது கிடைக்கவில்லை.',
    aiTitle: 'AI செயல்பாட்டுப் பரிந்துரை',
    btnGetAi: 'ஆலோசனை பெறுக',
    aiLoading: 'ஆராய்கிறது...',
    aiAdvisoryNotice: 'ஆலோசனை மட்டுமே — நாள்காட்டியில் சேர்க்கும் முன் உறுதிப்படுத்தவும்.',
    aiSourceGemini: 'Gemini AI ஆலோசனை',
    aiSourceFallback: 'விதி-அடிப்படையிலான மாற்று ஆலோசனை',
    aiEmpty: 'ஆலோசனைகளைப் பெற ஒரு பயிர் சுழற்சியைத் தேர்ந்தெடுத்து "ஆலோசனை பெறுக" என்பதைக் கிளிக் செய்யவும்.',
    btnConfirmAdd: '+ உறுதிப்படுத்தி சேர்',
    progressTitle: 'செயல்பாட்டு முன்னேற்றம்',
    progressEmpty: 'செயல்பாடுகள் இன்னும் பதிவாகவில்லை.',
    timelineTitle: 'செயல்பாட்டு கால அட்டவணை',
    timelineEmpty: 'கால அட்டவணையைக் காண செயல்பாடுகளைச் சேர்க்கவும்.',
    resourcesTitle: 'வள & இடுபொருள் திட்டம்',
    resFert: 'உரம் (கிலோ)',
    resWater: 'நீர் (லிட்டர்)',
    resLabor: 'தொழிலாளர் (நாட்கள்)',
    resEmpty: 'வள அளவுகள் இன்னும் பதிவாகவில்லை.',
    remindersTitle: 'செயலி எச்சரிக்கைகள் & நினைவூட்டல்கள்',
    remindersEmpty: 'நிலுவையில் உள்ள நினைவூட்டல்கள் இல்லை.',
    btnAck: 'ஏற்கவும்',
    btnDismiss: 'நிராகரி',
    loadingText: 'பயிர் நாள்காட்டி தரவு ஏற்றப்படுகிறது...',
    modalSave: 'சேமி',
    modalCancel: 'ரத்து'
  }
};

function getIstTodayYmd(now = new Date()) {
  const ist = new Date(now.getTime() + 330 * 60 * 1000);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysYmd(ymd, deltaDays) {
  const [y, m, d] = ymd.split('-').map(Number);
  const utc = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + Number(deltaDays || 0)));
  return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, '0')}-${String(utc.getUTCDate()).padStart(2, '0')}`;
}

const STAGE_PLANNING_MAP = {
  land_preparation: { category: 'Field Inspection', titleEn: 'Land preparation & soil check', titleTa: 'நிலம் தயாரிப்பு & மண் ஆய்வு' },
  sowing: { category: 'Sowing / Planting', titleEn: 'Sowing / planting & basal check', titleTa: 'விதைப்பு / நடவு ஆய்வு' },
  vegetative: { category: 'Fertilizer Application', titleEn: 'Vegetative top-dressing & irrigation check', titleTa: 'வளர்ச்சி நிலை உரம் & பாசன ஆய்வு' },
  reproductive: { category: 'Pest / Disease Control', titleEn: 'Flowering-stage pest & disease inspection', titleTa: 'பூக்கும் நிலை பூச்சி & நோய் ஆய்வு' },
  maturity: { category: 'Irrigation', titleEn: 'Pre-harvest moisture & maturity check', titleTa: 'முதிர்ச்சி நிலை ஈரப்பதம் & அறுவடை ஆய்வு' },
  harvest: { category: 'Harvest', titleEn: 'Harvest readiness & planning', titleTa: 'அறுவடைத் தயார் நிலை திட்டமிடல்' }
};

const CropCalendarPlanner = ({
  lang = 'en',
  farmDetails = null,
  onNavigateTab,
  overviewData: propOverviewData = null,
  loading: propLoading = false,
  error: propError = null,
  reportWeather = null,
  aiAdvisory: propAiAdvisory = null,
  aiLoading: propAiLoading = false,
  onRefresh: propOnRefresh,
  onCreateCycle: propOnCreateCycle,
  onUpdateCycle: propOnUpdateCycle,
  onUpdateStage: propOnUpdateStage,
  onArchiveOrDeleteCycle: propOnArchiveOrDeleteCycle,
  onCreateActivity: propOnCreateActivity,
  onUpdateActivity: propOnUpdateActivity,
  onUpdateReminder: propOnUpdateReminder,
  onDeleteActivity: propOnDeleteActivity,
  onRequestAiRecommendations: propOnRequestAiRecommendations
}) => {
  const t = TEXT[lang] || TEXT.en;
  const [internalOverview, setInternalOverview] = useState(null);
  const [internalLoading, setInternalLoading] = useState(false);
  const [internalError, setInternalError] = useState(null);
  const [internalAiAdvisory, setInternalAiAdvisory] = useState(null);
  const [internalAiLoading, setInternalAiLoading] = useState(false);
  const [internalAiError, setInternalAiError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedCycleId, setSelectedCycleId] = useState(null);

  const overviewData = propOverviewData !== null ? propOverviewData : internalOverview;
  const loading = propLoading || internalLoading;
  const error = propError || internalError;
  const aiAdvisory = propAiAdvisory !== null ? propAiAdvisory : internalAiAdvisory;
  const aiLoading = propAiLoading || internalAiLoading;

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token') || '';
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'x-auth-token': token
    };
  };

  const fetchOverview = useCallback(async (cycleIdOverride) => {
    if (propOverviewData !== null) return;
    setInternalLoading(true);
    setInternalError(null);
    try {
      const targetCycle = cycleIdOverride !== undefined ? cycleIdOverride : selectedCycleId;
      const qs = targetCycle ? `?cropCycleId=${encodeURIComponent(targetCycle)}` : '';
      const res = await apiFetch(`${API_BASE}/overview${qs}`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || `Request failed (${res.status})`);
      }
      setInternalOverview(data);
    } catch (err) {
      setInternalError(formatApiError(err, 'Unable to load crop calendar data.'));
    } finally {
      setInternalLoading(false);
    }
  }, [propOverviewData, selectedCycleId]);

  useEffect(() => {
    if (propOverviewData !== null) return;
    let active = true;
    const qs = selectedCycleId ? `?cropCycleId=${encodeURIComponent(selectedCycleId)}` : '';
    apiFetch(`${API_BASE}/overview${qs}`, { headers: getAuthHeaders() })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok || !data.success) {
          throw new Error(data.message || `Request failed (${res.status})`);
        }
        setInternalOverview(data);
        setInternalError(null);
      })
      .catch((err) => {
        if (active) setInternalError(formatApiError(err, 'Unable to load crop calendar data.'));
      });
    return () => {
      active = false;
    };
  }, [propOverviewData, selectedCycleId]);

  const mutateApi = async (url, method, bodyObj, nextCycleId) => {
    if (submitting) return false;
    setSubmitting(true);
    setInternalError(null);
    try {
      const res = await apiFetch(url, {
        method,
        headers: getAuthHeaders(),
        ...(bodyObj !== undefined ? { body: JSON.stringify(bodyObj) } : {})
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || `Operation failed (${res.status})`);
      }
      await fetchOverview(nextCycleId);
      return data;
    } catch (err) {
      setInternalError(formatApiError(err, 'Operation failed.'));
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const onRefresh = propOnRefresh || (() => fetchOverview());
  const onCreateCycle = propOnCreateCycle || ((payload) => mutateApi(`${API_BASE}/cycles`, 'POST', payload));
  const onUpdateCycle = propOnUpdateCycle || ((id, payload) => mutateApi(`${API_BASE}/cycles/${id}`, 'PATCH', payload, id));
  const onUpdateStage = propOnUpdateStage || ((id, observedStage) =>
    mutateApi(`${API_BASE}/cycles/${id}/stage`, 'PATCH', observedStage ? { observedStage } : { resetToEstimated: true }, id)
  );
  const onArchiveOrDeleteCycle = propOnArchiveOrDeleteCycle || (async (id) => {
    if (submitting) return;
    setSubmitting(true);
    setInternalError(null);
    try {
      let res = await apiFetch(`${API_BASE}/cycles/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
      if (res.status === 409) {
        res = await apiFetch(`${API_BASE}/cycles/${id}?mode=archive`, { method: 'DELETE', headers: getAuthHeaders() });
      }
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to archive or delete crop cycle.');
      }
      await fetchOverview(null);
    } catch (err) {
      setInternalError(formatApiError(err, 'Failed to archive crop cycle.'));
    } finally {
      setSubmitting(false);
    }
  });
  const onCreateActivity = propOnCreateActivity || ((payload) => mutateApi(`${API_BASE}/activities`, 'POST', payload));
  const onUpdateActivity = propOnUpdateActivity || ((id, payload) => mutateApi(`${API_BASE}/activities/${id}`, 'PATCH', payload));
  const onUpdateReminder = propOnUpdateReminder || ((id, status) => mutateApi(`${API_BASE}/activities/${id}/reminder`, 'PATCH', { status }));
  const onDeleteActivity = propOnDeleteActivity || ((id) => mutateApi(`${API_BASE}/activities/${id}`, 'DELETE'));
  const onRequestAiRecommendations = propOnRequestAiRecommendations || (async (cropCycleId) => {
    if (internalAiLoading) return;
    setInternalAiLoading(true);
    setInternalAiError(null);
    try {
      const weatherPayload = reportWeather?.current ? {
        temperature: reportWeather.current.temperature,
        humidity: reportWeather.current.humidity,
        windSpeed: reportWeather.current.windSpeed,
        rainChance: reportWeather?.hourly?.precipitationProbability?.[0] ?? reportWeather?.daily?.precipitationProbabilityMax?.[0] ?? null
      } : null;
      const res = await apiFetch(`${API_BASE}/ai-recommendations`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ cropCycleId, language: lang, weather: weatherPayload })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to generate AI advisory.');
      }
      setInternalAiAdvisory(data);
    } catch (err) {
      setInternalAiError(formatApiError(err, 'Failed to generate AI advisory.'));
    } finally {
      setInternalAiLoading(false);
    }
  });

  const cycles = useMemo(() => (Array.isArray(overviewData?.cycles) ? overviewData.cycles : []), [overviewData]);
  const activities = useMemo(() => (Array.isArray(overviewData?.activities) ? overviewData.activities : []), [overviewData]);
  const reminders = useMemo(() => (Array.isArray(overviewData?.reminders) ? overviewData.reminders : []), [overviewData]);

  const kpis = overviewData?.kpis || {
    activeCropCycles: 0,
    totalActivities: 0,
    pendingActivities: 0,
    completedActivities: 0,
    upcoming7Days: 0,
    compliancePct: null
  };
  const progress = overviewData?.progress || { completed: 0, pending: 0, upcoming: 0, skipped: 0, total: 0, completedPct: null };
  const resources = overviewData?.selectedCycleResources || overviewData?.resources || {
    fertilizerKg: 0,
    waterLiters: 0,
    laborDays: 0,
    hasRecordedResources: false
  };

  const todayStr = overviewData?.today || getIstTodayYmd();
  const [calendarView, setCalendarView] = useState('month');
  const [currentMonth, setCurrentMonth] = useState(() => {
    const [y, m] = todayStr.split('-').map(Number);
    return new Date(y, (m || 1) - 1, 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const shiftSelectedDate = (deltaDays) => {
    const next = addDaysYmd(selectedDate, deltaDays);
    setSelectedDate(next);
    const [ny, nm] = next.split('-').map(Number);
    setCurrentMonth(new Date(ny, (nm || 1) - 1, 1));
  };

  // Modals state
  const [cycleModalOpen, setCycleModalOpen] = useState(false);
  const [editingCycle, setEditingCycle] = useState(null);
  const [cycleForm, setCycleForm] = useState({
    cropName: '',
    variety: '',
    acreage: '1',
    acreageUnit: 'Acres',
    soilType: '',
    sowingDate: todayStr,
    expectedDurationDays: '120',
    status: 'Active',
    notes: ''
  });

  const [initialPrefill] = useState(() => {
    try {
      const raw = sessionStorage.getItem('calendarPrefillTask');
      if (raw) {
        sessionStorage.removeItem('calendarPrefillTask');
        return JSON.parse(raw);
      }
    } catch { /* sessionStorage unavailable */ }
    return null;
  });

  const [activityModalOpen, setActivityModalOpen] = useState(() => Boolean(initialPrefill));
  const [editingActivity, setEditingActivity] = useState(null);
  const [activityForm, setActivityForm] = useState(() => ({
    cropCycleId: '',
    title: initialPrefill?.title || '',
    category: CATEGORIES.includes(initialPrefill?.category) ? initialPrefill.category : CATEGORIES[0],
    scheduledDate: initialPrefill?.scheduledDate || todayStr,
    endDate: '',
    status: 'Pending',
    fertilizerKg: '0',
    waterLiters: '0',
    laborDays: '0',
    notes: initialPrefill?.notes || '',
    reminderEnabled: true,
    reminderDaysBefore: '1',
    source: initialPrefill?.source || 'Manual'
  }));

  const activeCycle = useMemo(() => {
    if (cycles.length === 0) return null;
    return cycles.find((c) => c._id === selectedCycleId) || cycles[0];
  }, [cycles, selectedCycleId]);

  const activitiesByDate = useMemo(() => {
    const map = {};
    for (const act of activities) {
      if (!act.scheduledDate) continue;
      if (!map[act.scheduledDate]) map[act.scheduledDate] = [];
      map[act.scheduledDate].push(act);
    }
    return map;
  }, [activities]);

  const monthCells = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDow = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const ymd = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, ymd });
    }
    return cells;
  }, [currentMonth]);

  const weekDates = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const base = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
    const startOffset = -base.getUTCDay();
    return Array.from({ length: 7 }, (_, i) => addDaysYmd(selectedDate, startOffset + i));
  }, [selectedDate]);

  const selectedDayActivities = activitiesByDate[selectedDate] || [];

  const openAddCycle = () => {
    setEditingCycle(null);
    setCycleForm({
      cropName: farmDetails?.mainCrops?.[0] || '',
      variety: '',
      acreage: farmDetails?.landSize ? String(farmDetails.landSize) : '1',
      acreageUnit: farmDetails?.landUnit || 'Acres',
      soilType: farmDetails?.soilType || '',
      sowingDate: todayStr,
      expectedDurationDays: '120',
      status: 'Active',
      notes: ''
    });
    setCycleModalOpen(true);
  };

  const openEditCycle = (cycle) => {
    setEditingCycle(cycle);
    setCycleForm({
      cropName: cycle.cropName || '',
      variety: cycle.variety || '',
      acreage: String(cycle.acreage ?? 1),
      acreageUnit: cycle.acreageUnit || 'Acres',
      soilType: cycle.soilType || '',
      sowingDate: cycle.sowingDate || todayStr,
      expectedDurationDays: String(cycle.expectedDurationDays ?? 120),
      status: cycle.status || 'Active',
      notes: cycle.notes || ''
    });
    setCycleModalOpen(true);
  };

  const openAddActivity = (prefill = {}) => {
    setEditingActivity(null);
    setActivityForm({
      cropCycleId: prefill.cropCycleId || activeCycle?._id || '',
      title: prefill.title || '',
      category: prefill.category || CATEGORIES[0],
      scheduledDate: prefill.scheduledDate || selectedDate || todayStr,
      endDate: prefill.endDate || '',
      status: 'Pending',
      fertilizerKg: String(prefill.fertilizerKg ?? 0),
      waterLiters: String(prefill.waterLiters ?? 0),
      laborDays: String(prefill.laborDays ?? 0),
      notes: prefill.notes || '',
      reminderEnabled: true,
      reminderDaysBefore: '1',
      source: prefill.source || 'Manual'
    });
    setActivityModalOpen(true);
  };

  const openEditActivity = (act) => {
    setEditingActivity(act);
    setActivityForm({
      cropCycleId: act.cropCycleId || '',
      title: act.title || '',
      category: act.category || CATEGORIES[0],
      scheduledDate: act.scheduledDate || todayStr,
      endDate: act.endDate || '',
      status: act.status || 'Pending',
      fertilizerKg: String(act.resources?.fertilizerKg ?? 0),
      waterLiters: String(act.resources?.waterLiters ?? 0),
      laborDays: String(act.resources?.laborDays ?? 0),
      notes: act.resources?.notes || '',
      reminderEnabled: act.reminder?.enabled !== false,
      reminderDaysBefore: String(act.reminder?.reminderDaysBefore ?? 1),
      source: act.source || 'Manual'
    });
    setActivityModalOpen(true);
  };

  const handleCycleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      cropName: cycleForm.cropName.trim(),
      variety: cycleForm.variety.trim(),
      acreage: Number(cycleForm.acreage),
      acreageUnit: cycleForm.acreageUnit,
      soilType: cycleForm.soilType.trim(),
      sowingDate: cycleForm.sowingDate,
      expectedDurationDays: Number(cycleForm.expectedDurationDays),
      status: cycleForm.status,
      notes: cycleForm.notes.trim()
    };
    let ok = true;
    if (editingCycle && onUpdateCycle) {
      ok = await onUpdateCycle(editingCycle._id, payload);
    } else if (onCreateCycle) {
      ok = await onCreateCycle(payload);
    }
    if (ok !== false) setCycleModalOpen(false);
  };

  const handleActivitySubmit = async (e) => {
    e.preventDefault();
    const payload = {
      cropCycleId: activityForm.cropCycleId || null,
      title: activityForm.title.trim(),
      category: activityForm.category,
      scheduledDate: activityForm.scheduledDate,
      endDate: activityForm.endDate || null,
      status: activityForm.status,
      resources: {
        fertilizerKg: Math.max(0, Number(activityForm.fertilizerKg || 0)),
        waterLiters: Math.max(0, Number(activityForm.waterLiters || 0)),
        laborDays: Math.max(0, Number(activityForm.laborDays || 0)),
        notes: activityForm.notes.trim()
      },
      reminder: {
        enabled: Boolean(activityForm.reminderEnabled),
        reminderDaysBefore: Number(activityForm.reminderDaysBefore || 1)
      },
      source: activityForm.source
    };
    let ok = true;
    if (editingActivity && onUpdateActivity) {
      ok = await onUpdateActivity(editingActivity._id, payload);
    } else if (onCreateActivity) {
      ok = await onCreateActivity(payload);
    }
    if (ok !== false) setActivityModalOpen(false);
  };

  // Rain chance from live weather
  const rainChance =
    reportWeather?.hourly?.precipitationProbability?.[0] ??
    reportWeather?.daily?.precipitationProbabilityMax?.[0] ??
    null;

  // Donut progress geometry
  const radius = 36;
  const circ = 2 * Math.PI * radius;
  const pct = progress.completedPct ?? 0;
  const dashOffset = circ - (pct / 100) * circ;

  // Timeline activities for selected cycle
  const cycleActivities = useMemo(() => {
    if (!activeCycle) return activities;
    return activities.filter((a) => !a.cropCycleId || String(a.cropCycleId) === String(activeCycle._id));
  }, [activities, activeCycle]);

  return (
    <div className="cc-wrapper">
      {/* 1. HERO BANNER (Original Downloaded Artwork) */}
      <header className="cc-banner-shell" aria-label={t.title}>
        <img
          src="/crop_calendar_banner.png"
          alt={`${t.title} — ${t.subtitle}`}
          className="cc-banner-img"
        />
      </header>

      {/* 1B. ACTION BAR & BILINGUAL CONTEXT */}
      <div className="cc-action-bar">
        <div className="cc-action-title-group">
          <h2 className="cc-action-title">{t.title}</h2>
          <p className="cc-action-sub">{t.subtitle}</p>
        </div>
        <div className="cc-hero-actions">
          <button type="button" className="cc-btn-neon" onClick={openAddCycle}>
            {t.btnAddCycle}
          </button>
          <button type="button" className="cc-btn-ghost" onClick={() => openAddActivity()}>
            {t.btnAddActivity}
          </button>
          {typeof onNavigateTab === 'function' && (
            <button type="button" className="cc-btn-ghost" onClick={() => onNavigateTab('report')}>
              📄 {lang === 'ta' ? 'ஸ்மார்ட் அறிக்கை' : 'Smart Report'}
            </button>
          )}
          {typeof onRefresh === 'function' && (
            <button type="button" className="cc-btn-ghost" onClick={onRefresh} disabled={loading}>
              🔄 {t.btnRefresh}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" style={{ padding: '10px 14px', borderRadius: '10px', background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
          <span>⚠️ {error}</span>
          <button
            type="button"
            className="cc-btn-ghost"
            style={{ padding: '4px 10px', fontSize: '12px', color: '#991B1B', borderColor: '#FCA5A5', background: '#FFFFFF' }}
            onClick={() => fetchOverview()}
          >
            {t.btnRefresh}
          </button>
        </div>
      )}

      {loading && !overviewData && (
        <div className="cc-empty">{t.loadingText}</div>
      )}

      {/* 2. SIX KPI CARDS */}
      <section className="cc-kpi-grid" aria-label="Calendar KPIs">
        <div className="cc-kpi-card">
          <div className="cc-kpi-icon">🌱</div>
          <div>
            <div className="cc-kpi-val">{kpis.activeCropCycles}</div>
            <div className="cc-kpi-lbl">{t.kpiActiveCycles}</div>
          </div>
        </div>
        <div className="cc-kpi-card">
          <div className="cc-kpi-icon">📋</div>
          <div>
            <div className="cc-kpi-val">{kpis.totalActivities}</div>
            <div className="cc-kpi-lbl">{t.kpiTotalAct}</div>
          </div>
        </div>
        <div className="cc-kpi-card">
          <div className="cc-kpi-icon">⏳</div>
          <div>
            <div className="cc-kpi-val">{kpis.pendingActivities}</div>
            <div className="cc-kpi-lbl">{t.kpiPending}</div>
          </div>
        </div>
        <div className="cc-kpi-card">
          <div className="cc-kpi-icon">✅</div>
          <div>
            <div className="cc-kpi-val">{kpis.completedActivities}</div>
            <div className="cc-kpi-lbl">{t.kpiCompleted}</div>
          </div>
        </div>
        <div className="cc-kpi-card">
          <div className="cc-kpi-icon">📆</div>
          <div>
            <div className="cc-kpi-val">{kpis.upcoming7Days}</div>
            <div className="cc-kpi-lbl">{t.kpiUpcoming7}</div>
          </div>
        </div>
        <div className="cc-kpi-card" title={overviewData?.complianceMeta?.formula || t.complianceEmptyHint}>
          <div className="cc-kpi-icon">📈</div>
          <div>
            <div className="cc-kpi-val">{kpis.compliancePct !== null ? `${kpis.compliancePct}%` : 'N/A'}</div>
            <div className="cc-kpi-lbl">{t.kpiCompliance}</div>
          </div>
        </div>
      </section>

      {/* 3. MAIN 3-COLUMN SECTION */}
      <section className="cc-main-grid">
        {/* LEFT: MY CROP CYCLES */}
        <article className="cc-card">
          <div className="cc-card-hdr">
            <h3 className="cc-card-title">🌾 {t.myCropCycles}</h3>
            <button type="button" className="cc-btn-neon" onClick={openAddCycle} style={{ padding: '5px 10px', fontSize: '11.5px' }}>
              {t.btnAddCycle}
            </button>
          </div>

          {cycles.length > 0 ? (
            <div className="cc-cycle-list">
              {cycles.map((cycle) => {
                const isSelected = activeCycle?._id === cycle._id;
                return (
                  <div
                    key={cycle._id}
                    className={`cc-cycle-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedCycleId(cycle._id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedCycleId(cycle._id);
                    }}
                  >
                    <CropImage cropName={cycle.cropName} lang={lang} className="cc-cycle-thumb" />
                    <div className="cc-cycle-info">
                      <div className="cc-cycle-name">
                        {cycle.cropName}
                        {cycle.variety ? ` (${cycle.variety})` : ''}
                      </div>
                      <div className="cc-cycle-meta">
                        {cycle.acreage} {cycle.acreageUnit} • {cycle.expectedDurationDays} {t.daysLabel}
                      </div>
                      <div className="cc-cycle-meta">
                        {t.sownPrefix} {cycle.sowingDate}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '5px' }}>
                      <span className={`cc-badge ${cycle.status === 'Completed' ? 'cc-badge-cyan' : cycle.status === 'Archived' ? 'cc-badge-amber' : 'cc-badge-green'}`}>
                        {cycle.status}
                      </span>
                      <div style={{ display: 'flex', gap: '4px' }} onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="cc-icon-btn" aria-label={`Edit ${cycle.cropName}`} onClick={() => openEditCycle(cycle)}>
                          ✏️
                        </button>
                        {typeof onArchiveOrDeleteCycle === 'function' && (
                          <button type="button" className="cc-icon-btn" aria-label={`Archive ${cycle.cropName}`} onClick={() => onArchiveOrDeleteCycle(cycle._id)}>
                            📦
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="cc-empty">{t.emptyCycles}</div>
          )}
        </article>

        {/* CENTER: ACTIVITY CALENDAR + CROP GROWTH STAGE */}
        <div className="cc-col-stack">
          {/* Activity Calendar */}
          <article className="cc-card">
            <div className="cc-card-hdr">
              <h3 className="cc-card-title">📅 {t.activityCalendar}</h3>
              <div className="cc-view-tabs" role="tablist" aria-label="Calendar View Mode">
                {[
                  { id: 'month', label: t.viewMonth },
                  { id: 'week', label: t.viewWeek },
                  { id: 'day', label: t.viewDay }
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    role="tab"
                    aria-selected={calendarView === v.id}
                    className={`cc-view-tab ${calendarView === v.id ? 'active' : ''}`}
                    onClick={() => setCalendarView(v.id)}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            {calendarView === 'month' && (
              <div className="cc-cal-body">
                <div>
                  <div className="cc-cal-nav">
                    <button
                      type="button"
                      className="cc-icon-btn"
                      aria-label="Previous Month"
                      onClick={() => setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
                    >
                      ‹
                    </button>
                    <span>
                      {currentMonth.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-US', {
                        month: 'long',
                        year: 'numeric'
                      })}
                    </span>
                    <button
                      type="button"
                      className="cc-icon-btn"
                      aria-label="Next Month"
                      onClick={() => setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
                    >
                      ›
                    </button>
                  </div>
                  <div className="cc-cal-grid">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d} className="cc-cal-dow">{d}</div>
                    ))}
                    {monthCells.map((cell, idx) => {
                      if (!cell) return <div key={`e-${idx}`} />;
                      const dayActs = activitiesByDate[cell.ymd] || [];
                      return (
                        <button
                          key={cell.ymd}
                          type="button"
                          className={`cc-cal-cell ${selectedDate === cell.ymd ? 'selected' : ''} ${cell.ymd === todayStr ? 'today' : ''}`}
                          onClick={() => setSelectedDate(cell.ymd)}
                        >
                          <span>{cell.day}</span>
                          {dayActs.length > 0 && (
                            <span className="cc-dots-row">
                              {dayActs.slice(0, 3).map((a, i) => (
                                <span
                                  key={a._id || i}
                                  className="cc-dot"
                                  style={{ background: CATEGORY_COLORS[a.category] || '#22c55e' }}
                                />
                              ))}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="cc-legend">
                  {CATEGORIES.map((cat) => (
                    <div key={cat} className="cc-legend-item">
                      <span className="cc-legend-swatch" style={{ background: CATEGORY_COLORS[cat] }} />
                      <span>{cat}</span>
                    </div>
                  ))}
                  <div style={{ marginTop: '6px', borderTop: '1px solid rgba(52,211,153,0.2)', paddingTop: '8px', fontSize: '11.5px', color: '#86efac' }}>
                    <strong>{selectedDate}</strong> ({selectedDayActivities.length})
                  </div>
                </div>
              </div>
            )}

            {(calendarView === 'week' || calendarView === 'day') && (
              <div className="cc-cal-nav" style={{ marginBottom: '6px' }}>
                <button
                  type="button"
                  className="cc-icon-btn"
                  aria-label={calendarView === 'week' ? 'Previous Week' : 'Previous Day'}
                  onClick={() => shiftSelectedDate(calendarView === 'week' ? -7 : -1)}
                >
                  ‹
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>
                    {calendarView === 'week'
                      ? `${weekDates[0]} → ${weekDates[6]}`
                      : selectedDate}
                  </span>
                  <button
                    type="button"
                    className="cc-icon-btn"
                    onClick={() => {
                      setSelectedDate(todayStr);
                      const [ty, tm] = todayStr.split('-').map(Number);
                      setCurrentMonth(new Date(ty, (tm || 1) - 1, 1));
                    }}
                  >
                    {lang === 'ta' ? 'இன்று' : 'Today'}
                  </button>
                </div>
                <button
                  type="button"
                  className="cc-icon-btn"
                  aria-label={calendarView === 'week' ? 'Next Week' : 'Next Day'}
                  onClick={() => shiftSelectedDate(calendarView === 'week' ? 7 : 1)}
                >
                  ›
                </button>
              </div>
            )}

            {calendarView === 'week' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {weekDates.map((ymd) => {
                  const list = activitiesByDate[ymd] || [];
                  return (
                    <div
                      key={ymd}
                      className="cc-act-row"
                      style={{ cursor: 'pointer', borderColor: ymd === selectedDate ? '#087A42' : undefined }}
                      onClick={() => setSelectedDate(ymd)}
                    >
                      <span style={{ fontWeight: '800', fontSize: '12px', color: ymd === todayStr ? '#087A42' : '#587466' }}>{ymd}</span>
                      <span style={{ fontSize: '12px', color: '#123D2A' }}>
                        {list.length > 0 ? list.map((a) => `${a.title} (${a.status})`).join(', ') : t.emptyCalendar}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {(calendarView === 'day' || selectedDayActivities.length > 0) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
                {selectedDayActivities.length > 0 ? (
                  selectedDayActivities.map((act) => {
                    const isOverdue = act.scheduledDate < todayStr && (act.status === 'Pending' || act.status === 'In Progress');
                    const completedYmd = act.completedAt ? String(act.completedAt).slice(0, 10) : null;
                    return (
                      <div key={act._id} className="cc-act-row">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                          <span className="cc-legend-swatch" style={{ background: CATEGORY_COLORS[act.category] || '#22c55e' }} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#123D2A', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span>{act.title}</span>
                              {isOverdue && <span className="cc-badge cc-badge-amber">Overdue</span>}
                            </div>
                            <div style={{ fontSize: '11px', color: '#587466' }}>
                              {act.category} • {act.scheduledDate}
                              {completedYmd ? ` • Completed: ${completedYmd}` : ''}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flexWrap: 'wrap' }}>
                          {typeof onUpdateActivity === 'function' && (
                            <select
                              aria-label={`Status ${act.title}`}
                              className="cc-input"
                              style={{ padding: '3px 6px', fontSize: '11px' }}
                              value={act.status}
                              disabled={submitting}
                              onChange={(e) => onUpdateActivity(act._id, { status: e.target.value })}
                            >
                              <option value="Pending">Pending</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Completed">Completed</option>
                              <option value="Skipped">Skipped</option>
                            </select>
                          )}
                          {act.status !== 'Completed' && typeof onUpdateActivity === 'function' && (
                            <button type="button" className="cc-icon-btn" aria-label={`Complete ${act.title}`} disabled={submitting} onClick={() => onUpdateActivity(act._id, { status: 'Completed' })}>
                              ✓
                            </button>
                          )}
                          {typeof onNavigateTab === 'function' && (act.category === 'Fertilizer Application' || act.category === 'Pest / Disease Control') && (
                            <button type="button" className="cc-icon-btn" title={lang === 'ta' ? 'பரிந்துரைக்கப்பட்ட பொருட்கள்' : 'View Recommended Products'} onClick={() => onNavigateTab('products')}>
                              🛒
                            </button>
                          )}
                          <button type="button" className="cc-icon-btn" aria-label={`Edit ${act.title}`} onClick={() => openEditActivity(act)}>
                            ✏️
                          </button>
                          {typeof onDeleteActivity === 'function' && (
                            <button type="button" className="cc-icon-btn" aria-label={`Delete ${act.title}`} disabled={submitting} onClick={() => onDeleteActivity(act._id)}>
                              🗑️
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  calendarView === 'day' && <div className="cc-empty">{t.emptyCalendar}</div>
                )}
              </div>
            )}
          </article>

          {/* Crop Growth Stage */}
          <article className="cc-card">
            <div className="cc-card-hdr">
              <h3 className="cc-card-title">
                🌿 {t.cropGrowthStage}
                {activeCycle ? ` — ${activeCycle.cropName}${activeCycle.variety ? ` (${activeCycle.variety})` : ''}` : ''}
              </h3>
              {activeCycle?.stageStatus && (
                <span className={`cc-badge ${activeCycle.stageStatus.stageSource === 'FarmerConfirmed' ? 'cc-badge-green' : 'cc-badge-amber'}`}>
                  {activeCycle.stageStatus.stageSource === 'FarmerConfirmed' ? t.confirmedBadge : t.estimatedBadge}
                </span>
              )}
            </div>

            {activeCycle?.stageStatus ? (
              <>
                <div className="cc-stepper">
                  {(activeCycle.stageTimeline || STAGE_OPTIONS.map((s) => ({ ...s, labelEn: s.en, labelTa: s.ta }))).map((st, idx) => {
                    const activeKey = activeCycle.stageStatus.activeStage.key;
                    const activeIdx = (activeCycle.stageTimeline || STAGE_OPTIONS).findIndex((x) => x.key === activeKey);
                    const isActive = st.key === activeKey;
                    const isDone = activeIdx > idx;
                    return (
                      <div key={st.key} className={`cc-step ${isActive ? 'active' : isDone ? 'done' : ''}`}>
                        <div className="cc-step-circle">{isDone ? '✓' : idx + 1}</div>
                        <div style={{ fontSize: '11px', fontWeight: '700', color: '#123D2A' }}>
                          {lang === 'ta' ? (st.labelTa || st.ta) : (st.labelEn || st.en)}
                        </div>
                        {st.startDay !== undefined && (
                          <div style={{ fontSize: '10px', color: '#587466' }}>
                            {st.startDay < 0 ? 'Pre' : `D${st.startDay}–${st.endDay}`}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: '#587466', marginBottom: '4px' }}>
                    <span>Day {activeCycle.stageStatus.clampedDay} / {activeCycle.stageStatus.totalDays} ({activeCycle.stageStatus.progressPct}%)</span>
                    <span>{t.harvestEstimateNote} {activeCycle.estimatedHarvestDate}</span>
                  </div>
                  <div className="cc-progress-bar-bg">
                    <div className="cc-progress-bar-fill" style={{ width: `${activeCycle.stageStatus.progressPct}%` }} />
                  </div>
                </div>

                {typeof onUpdateStage === 'function' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '12px' }}>
                    <label htmlFor="cc-stage-select" style={{ color: '#587466', fontWeight: '700' }}>{t.updateStageLabel}</label>
                    <select
                      id="cc-stage-select"
                      className="cc-input"
                      style={{ padding: '4px 8px', fontSize: '12px' }}
                      value={activeCycle.observedStage || ''}
                      onChange={(e) => onUpdateStage(activeCycle._id, e.target.value || null)}
                    >
                      <option value="">-- {t.estimatedBadge} --</option>
                      {STAGE_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {lang === 'ta' ? opt.ta : opt.en}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Stage-Timeline Planning Suggestions (Require Farmer Review & Confirmation) */}
                {activeCycle.stageTimeline?.length > 0 && (
                  <div style={{ borderTop: '1px solid #CDE8D6', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                      <span style={{ fontSize: '11.5px', fontWeight: '800', color: '#92400E', background: '#FFF5D9', padding: '3px 8px', borderRadius: '6px', border: '1px solid #FDE68A' }}>
                        {lang === 'ta' ? 'நிலை-அடிப்படை திட்டமிடல் பரிந்துரைகள் (உறுதிப்படுத்தப்படாதவை):' : 'Planning Suggestions (Unverified Estimate — Confirm to Schedule):'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {activeCycle.stageTimeline
                        .filter((st) => st.key === activeCycle.stageStatus.activeStage.key || st.startDay >= activeCycle.stageStatus.clampedDay)
                        .slice(0, 3)
                        .map((st) => {
                          const plan = STAGE_PLANNING_MAP[st.key] || STAGE_PLANNING_MAP.vegetative;
                          const suggestedDate = addDaysYmd(activeCycle.sowingDate, Math.max(0, st.startDay));
                          const clampedDate = suggestedDate < todayStr ? todayStr : suggestedDate;
                          const title = `${activeCycle.cropName}: ${lang === 'ta' ? plan.titleTa : plan.titleEn}`;
                          return (
                            <button
                              key={st.key}
                              type="button"
                              className="cc-btn-ghost"
                              style={{ padding: '4px 9px', fontSize: '11px' }}
                              onClick={() =>
                                openAddActivity({
                                  cropCycleId: activeCycle._id,
                                  title,
                                  category: plan.category,
                                  scheduledDate: clampedDate,
                                  source: 'CropCyclePlan'
                                })
                              }
                            >
                              + {lang === 'ta' ? st.labelTa : st.labelEn} ({clampedDate})
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="cc-empty">{t.noCycleSelected}</div>
            )}
          </article>
        </div>

        {/* RIGHT: WEATHER & FIELD CONDITIONS + AI ACTIVITY RECOMMENDATION */}
        <div className="cc-col-stack">
          {/* Weather & Field Conditions */}
          <article className="cc-card">
            <div className="cc-card-hdr">
              <h3 className="cc-card-title">⛅ {t.weatherTitle}</h3>
              <span className="cc-badge cc-badge-cyan">
                📍 {lang === 'ta' ? (reportWeather?.districtTa || 'சேலம்') : (reportWeather?.districtEn || 'Salem')}
              </span>
            </div>

            {reportWeather?.current ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '30px', fontWeight: '900', color: '#123D2A' }}>
                      {Math.round(Number(reportWeather.current.temperature))}°C
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#075985' }}>{reportWeather.condition || 'Live'}</div>
                  </div>
                  <div style={{ fontSize: '40px' }}>{reportWeather.weatherIcon || '☀️'}</div>
                </div>
                <div className="cc-weather-grid">
                  <div className="cc-weather-stat">{t.humidity}: <strong>{reportWeather.current.humidity}%</strong></div>
                  <div className="cc-weather-stat">{t.wind}: <strong>{Math.round(Number(reportWeather.current.windSpeed))} km/h</strong></div>
                  <div className="cc-weather-stat">{t.rainChance}: <strong>{rainChance !== null ? `${rainChance}%` : 'N/A'}</strong></div>
                  <div className="cc-weather-stat">{t.soilMoistureLabel}: <strong>{t.soilMoistureNA}</strong></div>
                </div>
              </>
            ) : (
              <div className="cc-empty">{t.weatherUnavailable}</div>
            )}
          </article>

          {/* AI Activity Recommendation */}
          <article className="cc-card">
            <div className="cc-card-hdr">
              <h3 className="cc-card-title">✨ {t.aiTitle}</h3>
              {typeof onRequestAiRecommendations === 'function' && (
                <button
                  type="button"
                  className="cc-btn-neon"
                  style={{ padding: '5px 10px', fontSize: '11.5px' }}
                  disabled={!activeCycle || aiLoading}
                  onClick={() => onRequestAiRecommendations(activeCycle?._id)}
                >
                  {aiLoading ? t.aiLoading : t.btnGetAi}
                </button>
              )}
            </div>

            <div style={{ fontSize: '11.5px', color: '#92400E', background: '#FFF5D9', border: '1px solid #FDE68A', borderRadius: '8px', padding: '6px 9px' }}>
              ℹ️ {t.aiAdvisoryNotice}
            </div>

            {internalAiError && (
              <div role="alert" style={{ fontSize: '12px', color: '#991B1B', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '8px', padding: '7px 10px' }}>
                ⚠️ {internalAiError}
              </div>
            )}

            {aiAdvisory?.recommendations?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span className={`cc-badge ${aiAdvisory.sourceType === 'GeminiAI' ? 'cc-badge-purple' : 'cc-badge-amber'}`}>
                  {aiAdvisory.sourceType === 'GeminiAI' ? t.aiSourceGemini : t.aiSourceFallback}
                </span>
                {aiAdvisory.recommendations.map((rec, idx) => (
                  <div key={idx} className="cc-ai-item">
                    <div style={{ fontSize: '12.5px', fontWeight: '800', color: '#123D2A' }}>{rec.title}</div>
                    <div style={{ fontSize: '11.5px', color: '#587466' }}>{rec.reason}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span className="cc-badge cc-badge-cyan">{rec.category} • {rec.suggestedDate}</span>
                      <button
                        type="button"
                        className="cc-btn-neon"
                        style={{ padding: '4px 9px', fontSize: '11px' }}
                        onClick={() =>
                          openAddActivity({
                            cropCycleId: activeCycle?._id,
                            title: rec.title,
                            category: rec.category,
                            scheduledDate: rec.suggestedDate,
                            fertilizerKg: rec.resources?.fertilizerKg || 0,
                            waterLiters: rec.resources?.waterLiters || 0,
                            laborDays: rec.resources?.laborDays || 0,
                            source: aiAdvisory.sourceType === 'GeminiAI' ? 'GeminiAI' : 'DeterministicFallback'
                          })
                        }
                      >
                        {t.btnConfirmAdd}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="cc-empty">{t.aiEmpty}</div>
            )}
          </article>
        </div>
      </section>

      {/* 4. BOTTOM 4-CARD ROW */}
      <section className="cc-bottom-grid">
        {/* Activity Progress Donut */}
        <article className="cc-card">
          <div className="cc-card-hdr">
            <h3 className="cc-card-title">📊 {t.progressTitle}</h3>
          </div>
          {progress.total > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <svg width="92" height="92" viewBox="0 0 92 92" style={{ flexShrink: 0 }}>
                <circle cx="46" cy="46" r={radius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="10" />
                <circle
                  cx="46"
                  cy="46"
                  r={radius}
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 46 46)"
                />
                <text x="46" y="45" textAnchor="middle" fontSize="16" fontWeight="800" fill="#123D2A">{pct}%</text>
                <text x="46" y="58" textAnchor="middle" fontSize="9" fontWeight="700" fill="#587466">{t.kpiCompleted}</text>
              </svg>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', flex: 1 }}>
                <div>🟢 {t.kpiCompleted}: <strong>{progress.completed}</strong></div>
                <div>🟡 {t.kpiPending}: <strong>{progress.pending}</strong></div>
                <div>🟣 Upcoming: <strong>{progress.upcoming}</strong></div>
              </div>
            </div>
          ) : (
            <div className="cc-empty">{t.progressEmpty}</div>
          )}
        </article>

        {/* Activity Timeline (Gantt) */}
        <article className="cc-card">
          <div className="cc-card-hdr">
            <h3 className="cc-card-title">⏱️ {t.timelineTitle}</h3>
          </div>
          {cycleActivities.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {CATEGORIES.map((cat) => {
                const count = cycleActivities.filter((a) => a.category === cat).length;
                const widthPct = count > 0 ? Math.min(100, Math.max(18, count * 22)) : 0;
                return (
                  <div key={cat} className="cc-gantt-row">
                    <span style={{ color: '#123D2A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cat}</span>
                    <div className="cc-gantt-track">
                      {count > 0 && (
                        <div className="cc-gantt-bar" style={{ left: '4%', width: `${widthPct}%`, background: CATEGORY_COLORS[cat] }} />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="cc-empty">{t.timelineEmpty}</div>
          )}
        </article>

        {/* Resource & Input Plan */}
        <article className="cc-card">
          <div className="cc-card-hdr">
            <h3 className="cc-card-title">🧰 {t.resourcesTitle}</h3>
          </div>
          {resources.hasRecordedResources ? (
            <div className="cc-resource-grid">
              <div className="cc-resource-box">
                <span style={{ fontSize: '20px' }}>🧪</span>
                <strong style={{ fontSize: '16px', color: '#123D2A' }}>{resources.fertilizerKg > 0 ? resources.fertilizerKg : 'Not Recorded'}</strong>
                <span style={{ fontSize: '11px', color: '#587466' }}>{t.resFert}</span>
              </div>
              <div className="cc-resource-box">
                <span style={{ fontSize: '20px' }}>💧</span>
                <strong style={{ fontSize: '16px', color: '#123D2A' }}>{resources.waterLiters > 0 ? resources.waterLiters : 'Not Recorded'}</strong>
                <span style={{ fontSize: '11px', color: '#587466' }}>{t.resWater}</span>
              </div>
              <div className="cc-resource-box">
                <span style={{ fontSize: '20px' }}>👷</span>
                <strong style={{ fontSize: '16px', color: '#123D2A' }}>{resources.laborDays > 0 ? resources.laborDays : 'Not Recorded'}</strong>
                <span style={{ fontSize: '11px', color: '#587466' }}>{t.resLabor}</span>
              </div>
            </div>
          ) : (
            <div className="cc-empty">{lang === 'ta' ? 'பதிவு செய்யப்படவில்லை' : 'Not Recorded — add resource quantities in any activity.'}</div>
          )}
        </article>

        {/* In-App Alerts & Reminders */}
        <article className="cc-card">
          <div className="cc-card-hdr">
            <h3 className="cc-card-title">🔔 {t.remindersTitle}</h3>
          </div>
          {reminders.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {reminders.slice(0, 4).map((rem) => (
                <div key={rem.activityId} className="cc-act-row">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#123D2A' }}>{rem.title}</div>
                    <div style={{ fontSize: '11px', color: '#92400E' }}>
                      {rem.scheduledDate} ({rem.daysUntilDue < 0 ? 'Overdue' : rem.daysUntilDue === 0 ? 'Today' : `In ${rem.daysUntilDue}d`})
                    </div>
                  </div>
                  {typeof onUpdateReminder === 'function' && (
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button type="button" className="cc-icon-btn" title={t.btnAck} onClick={() => onUpdateReminder(rem.activityId, 'Acknowledged')}>✓</button>
                      <button type="button" className="cc-icon-btn" title={t.btnDismiss} onClick={() => onUpdateReminder(rem.activityId, 'Dismissed')}>✕</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="cc-empty">{t.remindersEmpty}</div>
          )}
        </article>
      </section>

      {/* 5. CROSS-MODULE VERIFIED CONTEXT: GOVERNMENT SCHEMES & MARKET INSIGHTS */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
        {/* Verified Government Schemes */}
        <article className="cc-card">
          <div className="cc-card-hdr">
            <h3 className="cc-card-title">🏛️ {lang === 'ta' ? 'அங்கீகரிக்கப்பட்ட அரசு திட்டங்கள்' : 'Verified Government Schemes'}</h3>
            {typeof onNavigateTab === 'function' && (
              <button type="button" className="cc-btn-ghost" style={{ padding: '4px 10px', fontSize: '11.5px' }} onClick={() => onNavigateTab('schemes')}>
                {lang === 'ta' ? 'அனைத்தையும் காண்க →' : 'View Schemes →'}
              </button>
            )}
          </div>
          {Array.isArray(overviewData?.relatedSchemes) && overviewData.relatedSchemes.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {overviewData.relatedSchemes.map((sch, idx) => (
                <div key={sch._id || idx} className="cc-act-row">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#123D2A' }}>{sch.schemeName}</div>
                    <div style={{ fontSize: '11px', color: '#587466' }}>{sch.category} • {sch.governmentLevel}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="cc-empty">
              {lang === 'ta' ? 'தற்போது தொடர்புடைய திட்டத் தரவுகள் இல்லை.' : 'No verified scheme records available.'}
            </div>
          )}
        </article>

        {/* Market & Price Insights */}
        <article className="cc-card">
          <div className="cc-card-hdr">
            <h3 className="cc-card-title">📊 {lang === 'ta' ? 'சந்தை & விலை நிலவரம்' : 'Market & Price Insights'}</h3>
            {typeof onNavigateTab === 'function' && (
              <button type="button" className="cc-btn-ghost" style={{ padding: '4px 10px', fontSize: '11.5px' }} onClick={() => onNavigateTab('market')}>
                {lang === 'ta' ? 'சந்தையைக் காண்க →' : 'Market Insights →'}
              </button>
            )}
          </div>
          {Array.isArray(overviewData?.marketInsights) && overviewData.marketInsights.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {overviewData.marketInsights.map((m, idx) => (
                <div key={m._id || idx} className="cc-act-row">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#123D2A' }}>{m.commodity}</div>
                    <div style={{ fontSize: '11px', color: '#587466' }}>
                      {m.market || m.district} • {m.date ? String(m.date).slice(0, 10) : ''}
                    </div>
                  </div>
                  <span className="cc-badge cc-badge-green">
                    ₹{m.modalPrice} / {m.unit || 'Quintal'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="cc-empty">
              {lang === 'ta' ? 'உங்கள் பயிர் சுழற்சிகளுக்கான நேரடி சந்தை விலை தரவு இல்லை.' : 'No market price records available for your current crop cycles.'}
            </div>
          )}
        </article>
      </section>

      {/* MODAL: ADD / EDIT CROP CYCLE */}
      {cycleModalOpen && (
        <div className="cc-modal-backdrop" role="dialog" aria-modal="true" aria-label={editingCycle ? 'Edit Crop Cycle' : 'Add Crop Cycle'}>
          <form className="cc-modal" onSubmit={handleCycleSubmit}>
            <h3 style={{ margin: 0 }}>{editingCycle ? 'Edit Crop Cycle' : t.btnAddCycle}</h3>
            <div className="cc-form-grid">
              <label className="cc-field">
                Crop Name *
                <input className="cc-input" required value={cycleForm.cropName} onChange={(e) => setCycleForm({ ...cycleForm, cropName: e.target.value })} />
              </label>
              <label className="cc-field">
                Variety
                <input className="cc-input" value={cycleForm.variety} onChange={(e) => setCycleForm({ ...cycleForm, variety: e.target.value })} />
              </label>
              <label className="cc-field">
                Acreage *
                <input className="cc-input" type="number" step="0.01" min="0.01" required value={cycleForm.acreage} onChange={(e) => setCycleForm({ ...cycleForm, acreage: e.target.value })} />
              </label>
              <label className="cc-field">
                Unit
                <select className="cc-input" value={cycleForm.acreageUnit} onChange={(e) => setCycleForm({ ...cycleForm, acreageUnit: e.target.value })}>
                  <option value="Acres">Acres</option>
                  <option value="Hectares">Hectares</option>
                  <option value="Cents">Cents</option>
                </select>
              </label>
              <label className="cc-field">
                Sowing Date *
                <input className="cc-input" type="date" required value={cycleForm.sowingDate} onChange={(e) => setCycleForm({ ...cycleForm, sowingDate: e.target.value })} />
              </label>
              <label className="cc-field">
                Estimated Duration (Days) *
                <input className="cc-input" type="number" min="1" max="1825" required value={cycleForm.expectedDurationDays} onChange={(e) => setCycleForm({ ...cycleForm, expectedDurationDays: e.target.value })} />
              </label>
              <label className="cc-field">
                Soil Type
                <input className="cc-input" placeholder="e.g. Clay, Loamy, Red" value={cycleForm.soilType} onChange={(e) => setCycleForm({ ...cycleForm, soilType: e.target.value })} />
              </label>
              <label className="cc-field">
                Cycle Status
                <select className="cc-input" value={cycleForm.status} onChange={(e) => setCycleForm({ ...cycleForm, status: e.target.value })}>
                  <option value="Active">Active</option>
                  <option value="Growing">Growing</option>
                  <option value="Completed">Completed</option>
                  <option value="Archived">Archived</option>
                </select>
              </label>
              <label className="cc-field" style={{ gridColumn: '1 / -1' }}>
                Notes
                <input className="cc-input" value={cycleForm.notes} onChange={(e) => setCycleForm({ ...cycleForm, notes: e.target.value })} />
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="cc-btn-ghost" onClick={() => setCycleModalOpen(false)} disabled={submitting}>{t.modalCancel}</button>
              <button type="submit" className="cc-btn-neon" disabled={submitting}>{submitting ? '...' : t.modalSave}</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD / EDIT ACTIVITY */}
      {activityModalOpen && (
        <div className="cc-modal-backdrop" role="dialog" aria-modal="true" aria-label={editingActivity ? 'Edit Activity' : 'Add Activity'}>
          <form className="cc-modal" onSubmit={handleActivitySubmit}>
            <h3 style={{ margin: 0 }}>{editingActivity ? 'Edit Activity' : t.btnAddActivity}</h3>
            <div className="cc-form-grid">
              <label className="cc-field" style={{ gridColumn: '1 / -1' }}>
                Title *
                <input className="cc-input" required value={activityForm.title} onChange={(e) => setActivityForm({ ...activityForm, title: e.target.value })} />
              </label>
              <label className="cc-field">
                Category *
                <select className="cc-input" value={activityForm.category} onChange={(e) => setActivityForm({ ...activityForm, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="cc-field">
                Scheduled Date *
                <input className="cc-input" type="date" required value={activityForm.scheduledDate} onChange={(e) => setActivityForm({ ...activityForm, scheduledDate: e.target.value })} />
              </label>
              <label className="cc-field">
                End Date (Optional)
                <input className="cc-input" type="date" value={activityForm.endDate} onChange={(e) => setActivityForm({ ...activityForm, endDate: e.target.value })} />
              </label>
              <label className="cc-field">
                Crop Cycle
                <select className="cc-input" value={activityForm.cropCycleId} onChange={(e) => setActivityForm({ ...activityForm, cropCycleId: e.target.value })}>
                  <option value="">-- General Farm Activity --</option>
                  {cycles.map((c) => <option key={c._id} value={c._id}>{c.cropName}{c.variety ? ` (${c.variety})` : ''}</option>)}
                </select>
              </label>
              <label className="cc-field">
                Status
                <select className="cc-input" value={activityForm.status} onChange={(e) => setActivityForm({ ...activityForm, status: e.target.value })}>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Skipped">Skipped</option>
                </select>
              </label>
              <label className="cc-field">
                Fertilizer (kg)
                <input className="cc-input" type="number" min="0" step="0.1" value={activityForm.fertilizerKg} onChange={(e) => setActivityForm({ ...activityForm, fertilizerKg: e.target.value })} />
              </label>
              <label className="cc-field">
                Water (Liters)
                <input className="cc-input" type="number" min="0" step="1" value={activityForm.waterLiters} onChange={(e) => setActivityForm({ ...activityForm, waterLiters: e.target.value })} />
              </label>
              <label className="cc-field">
                Labor (Days)
                <input className="cc-input" type="number" min="0" step="0.5" value={activityForm.laborDays} onChange={(e) => setActivityForm({ ...activityForm, laborDays: e.target.value })} />
              </label>
              <label className="cc-field">
                Enable In-App Reminder
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '6px' }}>
                  <input type="checkbox" checked={Boolean(activityForm.reminderEnabled)} onChange={(e) => setActivityForm({ ...activityForm, reminderEnabled: e.target.checked })} />
                  <span style={{ fontSize: '12px', color: '#123D2A' }}>Active</span>
                </div>
              </label>
              <label className="cc-field">
                Reminder Days Before
                <input className="cc-input" type="number" min="0" max="30" disabled={!activityForm.reminderEnabled} value={activityForm.reminderDaysBefore} onChange={(e) => setActivityForm({ ...activityForm, reminderDaysBefore: e.target.value })} />
              </label>
              <label className="cc-field" style={{ gridColumn: '1 / -1' }}>
                Resource / Activity Notes
                <input className="cc-input" value={activityForm.notes} onChange={(e) => setActivityForm({ ...activityForm, notes: e.target.value })} />
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="cc-btn-ghost" onClick={() => setActivityModalOpen(false)} disabled={submitting}>{t.modalCancel}</button>
              <button type="submit" className="cc-btn-neon" disabled={submitting}>{submitting ? '...' : t.modalSave}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default CropCalendarPlanner;
