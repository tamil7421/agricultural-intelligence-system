import { useCallback, useEffect, useMemo, useState } from 'react';
import CropImage from './CropImage';
import { apiFetch } from '../utils/apiFetch';
import './HarvestPostHarvest.css';
import { API_BASE_URL } from '../config/apiConfig';

const API_BASE = `${API_BASE_URL}/api/harvest`;
const CALENDAR_CYCLES_URL = `${API_BASE_URL}/api/calendar/cycles`;

const formatApiError = (err, fallback) => {
  const msg = err?.message || '';
  if (!msg || msg === 'Failed to fetch' || msg.includes('NetworkError') || msg.includes('Load failed')) {
    return 'Unable to connect to the Harvest Management server (${API_BASE_URL}). Please ensure the backend server is running and try again.';
  }
  return msg || fallback;
};

const formatKg = (val) => {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '0 kg';
  return `${Number(val).toLocaleString('en-IN', { maximumFractionDigits: 2 })} kg`;
};

const gradeBadgeClass = (grade) => {
  if (grade === 'A') return 'hp-badge hp-badge-green';
  if (grade === 'B') return 'hp-badge hp-badge-amber';
  if (grade === 'C') return 'hp-badge hp-badge-blue';
  return 'hp-badge hp-badge-slate';
};

const statusBadgeClass = (status) => {
  if (status === 'Stored' || status === 'Active') return 'hp-badge hp-badge-green';
  if (status === 'Processing' || status === 'Maintenance') return 'hp-badge hp-badge-amber';
  if (status === 'Distributed') return 'hp-badge hp-badge-purple';
  if (status === 'Full') return 'hp-badge hp-badge-red';
  return 'hp-badge hp-badge-slate';
};

const TEXT = {
  en: {
    title: 'Harvest & Post-Harvest Management',
    subtitle: 'Monitor harvest operations, inspect produce quality, manage storage and reduce post-harvest losses.',
    addHarvest: '+ Add Harvest Record',
    addStorage: '+ Add Storage Unit',
    refresh: 'Refresh',
    viewReport: 'View Report',
    kpiTotalHarvested: 'Total Harvested Quantity',
    kpiUsableProduce: 'Usable Produce',
    kpiTotalLoss: 'Total Post-Harvest Loss',
    kpiAvgLossPct: 'Average Loss Percentage',
    kpiActiveBatches: 'Active Harvest Batches',
    kpiStorageUtil: 'Storage Utilization',
    harvestRecords: 'Harvest Records',
    qualityDist: 'Quality Distribution',
    lossAnalysis: 'Post-Harvest Loss Analysis',
    storageMgmt: 'Storage Management',
    harvestBatches: 'Harvest Batches',
    qualityInspect: 'Quality Inspection & Grading',
    monthlyTrends: 'Monthly Harvest Trends',
    keyInsights: 'Key Insights',
    noRecords: 'No harvest records recorded yet. Add your first harvest record to begin tracking yield, losses, and storage.',
    noStorage: 'No storage units added yet. Add a Warehouse, Cold Storage, or Dry Storage unit to track capacity.',
    noInsights: 'Record at least one harvest to view calculated yield, loss, and storage insights.',
    noTrend: 'Monthly harvest trends will appear once harvest records are logged.',
    notInspected: 'Not inspected yet. Click Inspect / Grade to record moisture, grain quality, foreign matter, and damage.'
  },
  ta: {
    title: 'அறுவடை & பிந்தைய மேலாண்மை',
    subtitle: 'அறுவடை செயல்பாடுகள், தர ஆய்வு, சேமிப்பு மற்றும் இழப்புக் குறைப்பை கண்காணிக்கவும்.',
    addHarvest: '+ அறுவடை பதிவு சேர்',
    addStorage: '+ சேமிப்பு அலகு சேர்',
    refresh: 'புதுப்பி',
    viewReport: 'அறிக்கை பார்',
    kpiTotalHarvested: 'மொத்த அறுவடை அளவு',
    kpiUsableProduce: 'பயன்படுத்தக்கூடிய மகசூல்',
    kpiTotalLoss: 'மொத்த பிந்தைய இழப்பு',
    kpiAvgLossPct: 'சராசரி இழப்பு சதவீதம்',
    kpiActiveBatches: 'செயலில் உள்ள தொகுதிகள்',
    kpiStorageUtil: 'சேமிப்பு பயன்பாடு',
    harvestRecords: 'அறுவடை பதிவுகள்',
    qualityDist: 'தரப் பிரிவு',
    lossAnalysis: 'பிந்தைய இழப்பு பகுப்பாய்வு',
    storageMgmt: 'சேமிப்பு மேலாண்மை',
    harvestBatches: 'அறுவடை தொகுதிகள்',
    qualityInspect: 'தர ஆய்வு & தரப்படுத்தல்',
    monthlyTrends: 'மாதாந்திர அறுவடை போக்கு',
    keyInsights: 'முக்கிய நுண்ணறிவுகள்',
    noRecords: 'அறுவடை பதிவுகள் இன்னும் இல்லை. மகசூல் மற்றும் சேமிப்பை கண்காணிக்க முதல் பதிவை சேர்க்கவும்.',
    noStorage: 'சேமிப்பு அலகுகள் இன்னும் சேர்க்கப்படவில்லை.',
    noInsights: 'கணக்கிடப்பட்ட நுண்ணறிவுகளைப் பார்க்க குறைந்தது ஒரு அறுவடை பதிவைச் சேர்க்கவும்.',
    noTrend: 'அறுவடை பதிவுகள் சேர்க்கப்பட்டவுடன் மாதாந்திர போக்கு தோன்றும்.',
    notInspected: 'இன்னும் ஆய்வு செய்யப்படவில்லை. தர விவரங்களைப் பதிவு செய்ய ஆய்வு பொத்தானை அழுத்தவும்.'
  }
};

export default function HarvestPostHarvest({ lang = 'en', onNavigateTab }) {
  const t = TEXT[lang] || TEXT.en;
  const [overview, setOverview] = useState(null);
  const [cycles, setCycles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [trendCropFilter, setTrendCropFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  // Selection & Modals
  const [selectedRecordId, setSelectedRecordId] = useState(null);
  const [showHarvestModal, setShowHarvestModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [showStorageModal, setShowStorageModal] = useState(false);
  const [editingStorage, setEditingStorage] = useState(null);
  const [showInspectModal, setShowInspectModal] = useState(false);
  const [detailRecord, setDetailRecord] = useState(null);
  const [detailStorage, setDetailStorage] = useState(null);
  const [showAllBatches, setShowAllBatches] = useState(false);
  const [formError, setFormError] = useState(null);
  const [confirmEditSave, setConfirmEditSave] = useState(false);
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);
  const [archiveReleaseChecked, setArchiveReleaseChecked] = useState(false);
  const [storageDetailBatches, setStorageDetailBatches] = useState([]);
  const [storageDetailLoading, setStorageDetailLoading] = useState(false);
  const [reassignUnitId, setReassignUnitId] = useState('');
  const [lossModalRecord, setLossModalRecord] = useState(null);
  const [lossForm, setLossForm] = useState({ harvestingLossKg: '0', handlingLossKg: '0', storageLossKg: '0' });
  const [confirmLossSave, setConfirmLossSave] = useState(false);
  const [linkedWasteRecords, setLinkedWasteRecords] = useState([]);

  const [harvestForm, setHarvestForm] = useState({
    cropName: '',
    variety: '',
    cropCycleId: '',
    harvestDate: new Date().toISOString().slice(0, 10),
    harvestedArea: '',
    areaUnit: 'Acres',
    harvestedQuantity: '',
    displayUnit: 'kg',
    harvestingLoss: '0',
    handlingLoss: '0',
    storageLoss: '0',
    batchCode: '',
    batchStatus: 'Stored',
    qualityGrade: 'Ungraded',
    storageUnitId: ''
  });

  const [storageForm, setStorageForm] = useState({
    name: '',
    storageType: 'Warehouse',
    capacityKg: '',
    location: '',
    status: 'Active',
    notes: ''
  });

  const [inspectForm, setInspectForm] = useState({
    qualityGrade: 'A',
    moisturePct: '',
    grainQuality: '',
    foreignMatterPct: '',
    damagedProducePct: '',
    notes: ''
  });

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}`, 'x-auth-token': token } : {})
    };
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ovRes, cycRes] = await Promise.all([
        apiFetch(`${API_BASE}/overview`, { headers: getAuthHeaders() }),
        apiFetch(CALENDAR_CYCLES_URL, { headers: getAuthHeaders() }).catch(() => null)
      ]);
      const ovJson = await ovRes.json();
      if (!ovRes.ok || !ovJson.success) {
        throw new Error(ovJson.message || `Failed to load harvest overview (${ovRes.status})`);
      }
      setOverview(ovJson);
      if (cycRes && cycRes.ok) {
        const cycJson = await cycRes.json();
        setCycles(Array.isArray(cycJson.cycles) ? cycJson.cycles : []);
      }
    } catch (err) {
      setError(formatApiError(err, 'Unable to load harvest overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const headers = getAuthHeaders();
    Promise.all([
      apiFetch(`${API_BASE}/overview`, { headers }),
      apiFetch(CALENDAR_CYCLES_URL, { headers }).catch(() => null)
    ])
      .then(async ([ovRes, cycRes]) => {
        const ovJson = await ovRes.json();
        if (!active) return;
        if (!ovRes.ok || !ovJson.success) {
          throw new Error(ovJson.message || `Failed to load harvest overview (${ovRes.status})`);
        }
        setOverview(ovJson);
        setError(null);
        if (cycRes && cycRes.ok) {
          const cycJson = await cycRes.json();
          if (active) setCycles(Array.isArray(cycJson.cycles) ? cycJson.cycles : []);
        }
      })
      .catch((err) => {
        if (active) setError(formatApiError(err, 'Unable to load harvest overview.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    const token = localStorage.getItem('token');
    if (token) {
      apiFetch(`${API_BASE_URL}/api/waste/records`, {
        headers: { Authorization: `Bearer ${token}`, 'x-auth-token': token }
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((wJson) => {
          if (active && wJson?.success && Array.isArray(wJson.records)) {
            setLinkedWasteRecords(wJson.records.filter((w) => !w.isArchived && w.status !== 'Archived'));
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, []);

  const records = useMemo(() => (Array.isArray(overview?.records) ? overview.records : []), [overview]);
  const storageUnits = useMemo(() => (Array.isArray(overview?.storageUnits) ? overview.storageUnits : []), [overview]);

  const storageNameMap = useMemo(() => {
    const map = new Map();
    storageUnits.forEach((s) => map.set(String(s._id), s.name));
    return map;
  }, [storageUnits]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (gradeFilter !== 'all' && r.qualityGrade !== gradeFilter) return false;
      if (statusFilter !== 'all' && r.batchStatus !== statusFilter) return false;
      if (q) {
        const match =
          String(r.cropName || '').toLowerCase().includes(q) ||
          String(r.variety || '').toLowerCase().includes(q) ||
          String(r.batchCode || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [records, searchQuery, gradeFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRecords = useMemo(
    () => filteredRecords.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRecords, safePage]
  );

  const selectedRecord = useMemo(() => {
    if (!records.length) return null;
    return records.find((r) => String(r._id) === String(selectedRecordId)) || records[0];
  }, [records, selectedRecordId]);

  const uniqueCrops = useMemo(
    () => Array.from(new Set(records.map((r) => r.cropName).filter(Boolean))),
    [records]
  );

  const monthlyTrendData = useMemo(() => {
    if (trendCropFilter === 'all') {
      return Array.isArray(overview?.monthlyTrend) ? overview.monthlyTrend : [];
    }
    const map = new Map();
    records
      .filter((r) => r.cropName === trendCropFilter)
      .forEach((r) => {
        const mKey = String(r.harvestDate || '').slice(0, 7);
        if (mKey.length !== 7) return;
        const prev = map.get(mKey) || { month: mKey, harvestedKg: 0, usableKg: 0 };
        prev.harvestedKg += Number(r.harvestedQuantityKg || 0);
        prev.usableKg += Number(r.usableQuantityKg || 0);
        map.set(mKey, prev);
      });
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [overview, records, trendCropFilter]);

  const notifySuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg((cur) => (cur === msg ? null : cur)), 4500);
  };

  const openAddHarvest = () => {
    setEditingRecord(null);
    setConfirmEditSave(false);
    setFormError(null);
    setHarvestForm({
      cropName: '',
      variety: '',
      cropCycleId: '',
      harvestDate: new Date().toISOString().slice(0, 10),
      harvestedArea: '',
      areaUnit: 'Acres',
      harvestedQuantity: '',
      displayUnit: 'kg',
      harvestingLoss: '0',
      handlingLoss: '0',
      storageLoss: '0',
      batchCode: '',
      batchStatus: 'Stored',
      qualityGrade: 'Ungraded',
      storageUnitId: ''
    });
    setShowHarvestModal(true);
  };

  const openEditHarvest = (rec) => {
    setEditingRecord(rec);
    setConfirmEditSave(false);
    setFormError(null);
    setHarvestForm({
      cropName: rec.cropName || '',
      variety: rec.variety || '',
      cropCycleId: rec.cropCycleId || '',
      harvestDate: rec.harvestDate || new Date().toISOString().slice(0, 10),
      harvestedArea: rec.harvestedArea ?? '',
      areaUnit: rec.areaUnit || 'Acres',
      harvestedQuantity: rec.harvestedQuantityKg ?? '',
      displayUnit: 'kg',
      harvestingLoss: rec.harvestingLossKg ?? 0,
      handlingLoss: rec.handlingLossKg ?? 0,
      storageLoss: rec.storageLossKg ?? 0,
      batchCode: rec.batchCode || '',
      batchStatus: rec.batchStatus || 'Stored',
      qualityGrade: rec.qualityGrade || 'Ungraded',
      storageUnitId: rec.storageUnitId || ''
    });
    setShowHarvestModal(true);
  };

  const handleCycleSelect = (cycleId) => {
    const matched = cycles.find((c) => String(c._id) === String(cycleId));
    setHarvestForm((prev) => ({
      ...prev,
      cropCycleId: cycleId,
      cropName: !prev.cropName.trim() && matched ? matched.cropName : prev.cropName,
      variety: !prev.variety.trim() && matched?.variety ? matched.variety : prev.variety,
      harvestedArea: prev.harvestedArea === '' && matched?.acreage ? matched.acreage : prev.harvestedArea,
      areaUnit: matched?.acreageUnit || prev.areaUnit
    }));
  };

  const handleSaveHarvest = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    const qty = Number(harvestForm.harvestedQuantity);
    const hLoss = Number(harvestForm.harvestingLoss || 0);
    const haLoss = Number(harvestForm.handlingLoss || 0);
    const sLoss = Number(harvestForm.storageLoss || 0);
    if (!harvestForm.cropName.trim()) {
      setFormError('Crop name is required.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setFormError('Harvested quantity must be greater than 0.');
      return;
    }
    if (harvestForm.harvestedArea !== '' && (!Number.isFinite(Number(harvestForm.harvestedArea)) || Number(harvestForm.harvestedArea) <= 0)) {
      setFormError('Harvested area must be greater than 0 when provided.');
      return;
    }
    if (!Number.isFinite(hLoss) || !Number.isFinite(haLoss) || !Number.isFinite(sLoss) || hLoss < 0 || haLoss < 0 || sLoss < 0 || hLoss + haLoss + sLoss > qty) {
      setFormError('Losses must be non-negative finite numbers and total loss cannot exceed harvested quantity.');
      return;
    }

    if (editingRecord && !confirmEditSave) {
      setConfirmEditSave(true);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        cropName: harvestForm.cropName.trim(),
        variety: harvestForm.variety.trim(),
        cropCycleId: harvestForm.cropCycleId || null,
        harvestDate: harvestForm.harvestDate,
        harvestedArea: harvestForm.harvestedArea === '' ? null : Number(harvestForm.harvestedArea),
        areaUnit: harvestForm.areaUnit,
        harvestedQuantity: qty,
        displayUnit: harvestForm.displayUnit,
        harvestingLoss: hLoss,
        handlingLoss: haLoss,
        storageLoss: sLoss,
        ...(harvestForm.batchCode.trim() ? { batchCode: harvestForm.batchCode.trim() } : {}),
        batchStatus: harvestForm.batchStatus,
        qualityGrade: harvestForm.qualityGrade,
        storageUnitId: harvestForm.storageUnitId || null
      };

      const url = editingRecord ? `${API_BASE}/records/${editingRecord._id}` : `${API_BASE}/records`;
      const method = editingRecord ? 'PATCH' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to save harvest record.');
      }
      setShowHarvestModal(false);
      notifySuccess(editingRecord ? 'Harvest record updated.' : 'Harvest record saved.');
      await fetchData();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to save harvest record.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleBatchStatusChange = async (rec, nextStatus) => {
    if (submitting || !rec || rec.batchStatus === nextStatus) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch(`${API_BASE}/records/${rec._id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ batchStatus: nextStatus })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to update batch status.');
      }
      if (detailRecord && String(detailRecord._id) === String(rec._id)) {
        setDetailRecord(json.record);
      }
      notifySuccess(`Batch ${rec.batchCode} moved to ${nextStatus}.`);
      await fetchData();
    } catch (err) {
      setError(formatApiError(err, 'Failed to update batch status.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveRecord = async (rec, releaseStorage = false) => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch(`${API_BASE}/records/${rec._id}/archive`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ releaseStorage })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to archive harvest record.');
      }
      setArchiveConfirmOpen(false);
      setArchiveReleaseChecked(false);
      setDetailRecord(null);
      notifySuccess('Harvest batch archived safely; historical yield and inspection records preserved.');
      await fetchData();
    } catch (err) {
      setError(formatApiError(err, 'Failed to archive harvest record.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openAddStorage = () => {
    setEditingStorage(null);
    setFormError(null);
    setStorageForm({ name: '', storageType: 'Warehouse', capacityKg: '', location: '', status: 'Active', notes: '' });
    setShowStorageModal(true);
  };

  const openEditStorage = (unit) => {
    setEditingStorage(unit);
    setFormError(null);
    setStorageForm({
      name: unit.name || '',
      storageType: unit.storageType || 'Warehouse',
      capacityKg: unit.capacityKg ?? '',
      location: unit.location || '',
      status: unit.status || 'Active',
      notes: unit.notes || ''
    });
    setShowStorageModal(true);
  };

  const handleSaveStorage = async (e) => {
    e.preventDefault();
    setFormError(null);
    const cap = Number(storageForm.capacityKg);
    if (!storageForm.name.trim()) {
      setFormError('Storage unit name is required.');
      return;
    }
    if (!Number.isFinite(cap) || cap < 1) {
      setFormError('Capacity must be at least 1 kg.');
      return;
    }
    setSubmitting(true);
    try {
      const url = editingStorage ? `${API_BASE}/storage/${editingStorage._id}` : `${API_BASE}/storage`;
      const method = editingStorage ? 'PATCH' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify({ ...storageForm, capacityKg: cap })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to save storage unit.');
      }
      setShowStorageModal(false);
      notifySuccess(editingStorage ? 'Storage unit updated.' : 'Storage unit created.');
      await fetchData();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to save storage unit.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveStorage = async (unit) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch(`${API_BASE}/storage/${unit._id}/archive`, {
        method: 'PATCH',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to archive storage unit.');
      }
      setDetailStorage(null);
      notifySuccess(`Storage unit "${unit.name}" archived.`);
      await fetchData();
    } catch (err) {
      setError(formatApiError(err, 'Failed to archive storage unit.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openInspect = (rec) => {
    setSelectedRecordId(rec._id);
    setFormError(null);
    setInspectForm({
      qualityGrade: rec.qualityGrade && rec.qualityGrade !== 'Ungraded' ? rec.qualityGrade : 'A',
      moisturePct: rec.inspection?.moisturePct ?? '',
      grainQuality: rec.inspection?.grainQuality || '',
      foreignMatterPct: rec.inspection?.foreignMatterPct ?? '',
      damagedProducePct: rec.inspection?.damagedProducePct ?? '',
      notes: rec.inspection?.notes || ''
    });
    setShowInspectModal(true);
  };

  const openStorageDetails = async (unit) => {
    setDetailStorage(unit);
    setStorageDetailBatches([]);
    setStorageDetailLoading(true);
    try {
      const res = await apiFetch(`${API_BASE}/storage/${unit._id}`, { headers: getAuthHeaders() });
      const json = await res.json();
      if (res.ok && json.success) {
        if (json.storageUnit) setDetailStorage(json.storageUnit);
        setStorageDetailBatches(Array.isArray(json.batches) ? json.batches : []);
      }
    } catch {
      // Non-blocking: fallback to overview unit info
    } finally {
      setStorageDetailLoading(false);
    }
  };

  const handleStorageReassign = async (rec, nextStorageUnitId) => {
    if (submitting || !rec) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch(`${API_BASE}/records/${rec._id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ storageUnitId: nextStorageUnitId || null })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to update storage assignment.');
      }
      setDetailRecord(json.record);
      notifySuccess(`Storage assignment updated for ${rec.batchCode}.`);
      await fetchData();
    } catch (err) {
      setError(formatApiError(err, 'Failed to update storage assignment.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openLossUpdateModal = (rec) => {
    setLossModalRecord(rec);
    setFormError(null);
    setConfirmLossSave(false);
    setLossForm({
      harvestingLossKg: String(rec.harvestingLossKg ?? 0),
      handlingLossKg: String(rec.handlingLossKg ?? 0),
      storageLossKg: String(rec.storageLossKg ?? 0)
    });
  };

  const handleSaveLosses = async (e) => {
    e.preventDefault();
    if (submitting || !lossModalRecord) return;
    setFormError(null);
    const h = Number(lossForm.harvestingLossKg || 0);
    const ha = Number(lossForm.handlingLossKg || 0);
    const s = Number(lossForm.storageLossKg || 0);
    if (!Number.isFinite(h) || !Number.isFinite(ha) || !Number.isFinite(s) || h < 0 || ha < 0 || s < 0) {
      setFormError('Loss quantities must be non-negative finite numbers.');
      return;
    }
    if (h + ha + s > Number(lossModalRecord.harvestedQuantityKg || 0)) {
      setFormError('Total losses cannot exceed harvested quantity.');
      return;
    }
    if (!confirmLossSave) {
      setConfirmLossSave(true);
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch(`${API_BASE}/records/${lossModalRecord._id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          harvestingLossKg: h,
          handlingLossKg: ha,
          storageLossKg: s
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to update loss values.');
      }
      setLossModalRecord(null);
      setConfirmLossSave(false);
      if (detailRecord && String(detailRecord._id) === String(lossModalRecord._id)) {
        setDetailRecord(json.record);
      }
      notifySuccess(`Post-harvest losses updated for ${lossModalRecord.batchCode}.`);
      await fetchData();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to update loss values.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveInspection = async (e) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setFormError(null);
    for (const [lbl, val] of [
      ['Moisture %', inspectForm.moisturePct],
      ['Foreign Matter %', inspectForm.foreignMatterPct],
      ['Damaged Produce %', inspectForm.damagedProducePct]
    ]) {
      if (val !== '' && (Number(val) < 0 || Number(val) > 100 || !Number.isFinite(Number(val)))) {
        setFormError(`${lbl} must be between 0 and 100.`);
        return;
      }
    }
    setSubmitting(true);
    try {
      const res = await apiFetch(`${API_BASE}/records/${selectedRecord._id}/inspection`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          qualityGrade: inspectForm.qualityGrade,
          moisturePct: inspectForm.moisturePct === '' ? null : Number(inspectForm.moisturePct),
          grainQuality: inspectForm.grainQuality.trim(),
          foreignMatterPct: inspectForm.foreignMatterPct === '' ? null : Number(inspectForm.foreignMatterPct),
          damagedProducePct: inspectForm.damagedProducePct === '' ? null : Number(inspectForm.damagedProducePct),
          notes: inspectForm.notes.trim()
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to save inspection.');
      }
      setShowInspectModal(false);
      notifySuccess('Quality inspection saved.');
      await fetchData();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to save inspection.'));
    } finally {
      setSubmitting(false);
    }
  };

  const kpis = overview?.kpis || {};
  const gradeDist = overview?.gradeDistribution || {};
  const lossAnalysis = overview?.lossAnalysis || {};
  const batchCounts = overview?.batchCounts || { Stored: 0, Processing: 0, Distributed: 0 };
  const activeBatchCount = (batchCounts.Stored || 0) + (batchCounts.Processing || 0);
  const insights = overview?.insights || {};

  // Donut segments for Quality Distribution
  const donutC = 2 * Math.PI * 52;
  const gAPct = gradeDist.gradeA?.pct || 0;
  const gBPct = gradeDist.gradeB?.pct || 0;
  const gCPct = gradeDist.gradeC?.pct || 0;
  const hasGraded = (gradeDist.totalGradedKg || 0) > 0;

  const displayedBatches = showAllBatches ? records : records.slice(0, 5);
  const maxTrendKg = Math.max(100, ...monthlyTrendData.map((m) => m.harvestedKg || 0));

  return (
    <section className="hp-wrapper" aria-label={t.title}>
      {/* STANDALONE TOP BANNER */}
      <div className="hp-banner-shell">
        <img
          src="/harvest_postharvest_banner.png"
          alt={`${t.title} — ${t.subtitle}`}
          className="hp-banner-img"
        />
      </div>

      {/* HEADER & ACTION CONTROLS */}
      <header className="hp-hero">
        <div className="hp-hero-left">
          <div className="hp-hero-icon" aria-hidden="true">🌾</div>
          <div>
            <h1 className="hp-hero-title">{t.title}</h1>
            <p className="hp-hero-sub">{t.subtitle}</p>
            <span className="hp-date-pill">
              📅 {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </div>
        <div className="hp-hero-actions">
          <button type="button" className="hp-btn-primary" onClick={openAddHarvest}>
            {t.addHarvest}
          </button>
          <button type="button" className="hp-btn-ghost" onClick={openAddStorage}>
            {t.addStorage}
          </button>
          <button type="button" className="hp-btn-ghost" onClick={fetchData} disabled={loading}>
            🔄 {t.refresh}
          </button>
          {typeof onNavigateTab === 'function' && (
            <button type="button" className="hp-btn-ghost" onClick={() => onNavigateTab('report')}>
              📄 {t.viewReport}
            </button>
          )}
        </div>
      </header>

      {/* STATUS BANNERS */}
      {error && (
        <div role="alert" className="hp-alert hp-alert-error">
          <span>⚠️ {error}</span>
          <button type="button" className="hp-btn-ghost" onClick={fetchData}>
            Retry
          </button>
        </div>
      )}
      {successMsg && (
        <div role="status" className="hp-alert hp-alert-success">
          <span>✅ {successMsg}</span>
        </div>
      )}

      {/* 6 KPI CARDS */}
      <div className="hp-kpi-grid">
        <div className="hp-kpi-card">
          <div className="hp-kpi-icon">🌾</div>
          <div>
            <div className="hp-kpi-val">{loading && !overview ? '...' : formatKg(kpis.totalHarvestedKg)}</div>
            <div className="hp-kpi-lbl">{t.kpiTotalHarvested}</div>
          </div>
        </div>
        <div className="hp-kpi-card">
          <div className="hp-kpi-icon">✅</div>
          <div>
            <div className="hp-kpi-val">{loading && !overview ? '...' : formatKg(kpis.usableProduceKg)}</div>
            <div className="hp-kpi-lbl">{t.kpiUsableProduce}</div>
            {kpis.usablePct !== null && kpis.usablePct !== undefined && (
              <div className="hp-kpi-sub">{kpis.usablePct}% of total</div>
            )}
          </div>
        </div>
        <div className="hp-kpi-card">
          <div className="hp-kpi-icon">⚠️</div>
          <div>
            <div className="hp-kpi-val">{loading && !overview ? '...' : formatKg(kpis.totalLossKg)}</div>
            <div className="hp-kpi-lbl">{t.kpiTotalLoss}</div>
          </div>
        </div>
        <div className="hp-kpi-card">
          <div className="hp-kpi-icon">📉</div>
          <div>
            <div className="hp-kpi-val">
              {loading && !overview ? '...' : (kpis.totalLossPct !== null && kpis.totalLossPct !== undefined ? `${kpis.totalLossPct}%` : 'N/A')}
            </div>
            <div className="hp-kpi-lbl">{t.kpiAvgLossPct}</div>
          </div>
        </div>
        <div className="hp-kpi-card">
          <div className="hp-kpi-icon">📦</div>
          <div>
            <div className="hp-kpi-val">{loading && !overview ? '...' : activeBatchCount}</div>
            <div className="hp-kpi-lbl">{t.kpiActiveBatches}</div>
            <div className="hp-kpi-sub">{kpis.harvestBatchesCount || 0} total logged</div>
          </div>
        </div>
        <div className="hp-kpi-card">
          <div className="hp-kpi-icon">🏭</div>
          <div>
            <div className="hp-kpi-val">
              {loading && !overview ? '...' : (kpis.storageUtilizationPct !== null && kpis.storageUtilizationPct !== undefined ? `${kpis.storageUtilizationPct}%` : 'N/A')}
            </div>
            <div className="hp-kpi-lbl">{t.kpiStorageUtil}</div>
            <div className="hp-kpi-sub">{formatKg(kpis.totalStoredKg)} / {formatKg(kpis.totalCapacityKg)}</div>
          </div>
        </div>
      </div>

      {/* MAIN 3-COLUMN DASHBOARD */}
      <div className="hp-grid-main">
        {/* LEFT: HARVEST RECORDS */}
        <article className="hp-card">
          <div className="hp-card-hdr">
            <h2 className="hp-card-title">📋 {t.harvestRecords}</h2>
            <button type="button" className="hp-btn-primary" style={{ padding: '5px 10px', fontSize: '11.5px' }} onClick={openAddHarvest}>
              {t.addHarvest}
            </button>
          </div>

          <div className="hp-filter-row">
            <input
              type="search"
              className="hp-input"
              style={{ flex: '1 1 120px' }}
              placeholder="Search crop, variety, batch..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            />
            <select className="hp-select" value={gradeFilter} onChange={(e) => { setGradeFilter(e.target.value); setPage(1); }}>
              <option value="all">All Grades</option>
              <option value="A">Grade A</option>
              <option value="B">Grade B</option>
              <option value="C">Grade C</option>
              <option value="Ungraded">Ungraded</option>
            </select>
            <select className="hp-select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="all">All Status</option>
              <option value="Stored">Stored</option>
              <option value="Processing">Processing</option>
              <option value="Distributed">Distributed</option>
            </select>
          </div>

          {pagedRecords.length > 0 ? (
            <div className="hp-records-list">
              {pagedRecords.map((rec) => (
                <div
                  key={rec._id}
                  className={`hp-record-item ${selectedRecord?._id === rec._id ? 'active' : ''}`}
                  onClick={() => setSelectedRecordId(rec._id)}
                >
                  <div className="hp-record-left">
                    <div className="hp-thumb">
                      <CropImage cropName={rec.cropName} lang={lang} style={{ width: '100%', height: '100%' }} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="hp-record-title">
                        {rec.cropName} {rec.variety ? `(${rec.variety})` : ''}
                      </div>
                      <div className="hp-record-meta">
                        📅 {rec.harvestDate} • <strong>{rec.batchCode}</strong>
                      </div>
                      <div className="hp-record-meta">
                        Usable: {formatKg(rec.usableQuantityKg)}
                        {rec.storageUnitId ? ` • 🏭 ${storageNameMap.get(String(rec.storageUnitId)) || 'Storage'}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="hp-record-right">
                    <span className="hp-badge hp-badge-green">{formatKg(rec.harvestedQuantityKg)}</span>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <span className={gradeBadgeClass(rec.qualityGrade)}>Grade {rec.qualityGrade}</span>
                      <span className={statusBadgeClass(rec.batchStatus)}>{rec.batchStatus}</span>
                    </div>
                    <button
                      type="button"
                      className="hp-btn-ghost"
                      style={{ padding: '2px 8px', fontSize: '11px' }}
                      onClick={(e) => { e.stopPropagation(); setReassignUnitId(rec.storageUnitId || ''); setDetailRecord(rec); }}
                    >
                      Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="hp-empty">{t.noRecords}</div>
          )}

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
              <button type="button" className="hp-btn-ghost" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                ← Prev
              </button>
              <span>Page {safePage} of {totalPages}</span>
              <button type="button" className="hp-btn-ghost" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next →
              </button>
            </div>
          )}
        </article>

        {/* CENTER STACK: QUALITY DISTRIBUTION + STORAGE MANAGEMENT */}
        <div className="hp-col-stack">
          <article className="hp-card">
            <div className="hp-card-hdr">
              <h2 className="hp-card-title">🏅 {t.qualityDist}</h2>
              <span className="hp-badge hp-badge-slate">Graded: {formatKg(gradeDist.totalGradedKg)}</span>
            </div>

            {records.length > 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <svg width="136" height="136" viewBox="0 0 136 136" aria-label="Quality grade distribution">
                  <circle cx="68" cy="68" r="52" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="14" />
                  {hasGraded && (
                    <>
                      <circle
                        cx="68" cy="68" r="52" fill="none" stroke="#22c55e" strokeWidth="14"
                        strokeDasharray={`${(gAPct / 100) * donutC} ${donutC}`}
                        transform="rotate(-90 68 68)"
                      />
                      <circle
                        cx="68" cy="68" r="52" fill="none" stroke="#f59e0b" strokeWidth="14"
                        strokeDasharray={`${(gBPct / 100) * donutC} ${donutC}`}
                        strokeDashoffset={-((gAPct / 100) * donutC)}
                        transform="rotate(-90 68 68)"
                      />
                      <circle
                        cx="68" cy="68" r="52" fill="none" stroke="#38bdf8" strokeWidth="14"
                        strokeDasharray={`${(gCPct / 100) * donutC} ${donutC}`}
                        strokeDashoffset={-(((gAPct + gBPct) / 100) * donutC)}
                        transform="rotate(-90 68 68)"
                      />
                    </>
                  )}
                  <text x="68" y="65" textAnchor="middle" fill="#173B2A" fontSize="14" fontWeight="800">
                    {formatKg(kpis.totalHarvestedKg)}
                  </text>
                  <text x="68" y="82" textAnchor="middle" fill="#557365" fontSize="10">
                    Harvested
                  </text>
                </svg>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1, fontSize: '12.5px' }}>
                  <div>🟢 <strong>Grade A:</strong> {formatKg(gradeDist.gradeA?.kg)} ({gradeDist.gradeA?.pct ?? 'N/A'}%)</div>
                  <div>🟠 <strong>Grade B:</strong> {formatKg(gradeDist.gradeB?.kg)} ({gradeDist.gradeB?.pct ?? 'N/A'}%)</div>
                  <div>🔵 <strong>Grade C:</strong> {formatKg(gradeDist.gradeC?.kg)} ({gradeDist.gradeC?.pct ?? 'N/A'}%)</div>
                  <div>⚪ <strong>Ungraded:</strong> {formatKg(gradeDist.ungradedKg)}</div>
                </div>
              </div>
            ) : (
              <div className="hp-empty">No graded harvest quantities recorded yet.</div>
            )}
          </article>

          <article className="hp-card">
            <div className="hp-card-hdr">
              <h2 className="hp-card-title">🏭 {t.storageMgmt}</h2>
              <button type="button" className="hp-btn-ghost" style={{ padding: '4px 10px', fontSize: '11.5px' }} onClick={openAddStorage}>
                {t.addStorage}
              </button>
            </div>

            {storageUnits.length > 0 && (
              <div className="hp-status-pills">
                <span className="hp-badge hp-badge-green">Active: {overview?.storageStatusCounts?.Active ?? storageUnits.filter((s) => s.status === 'Active').length}</span>
                <span className="hp-badge hp-badge-red">Full: {overview?.storageStatusCounts?.Full ?? storageUnits.filter((s) => s.status === 'Full').length}</span>
                <span className="hp-badge hp-badge-amber">Maintenance: {overview?.storageStatusCounts?.Maintenance ?? storageUnits.filter((s) => s.status === 'Maintenance').length}</span>
                <span className="hp-badge hp-badge-slate">Archived: {overview?.storageStatusCounts?.Archived ?? storageUnits.filter((s) => s.status === 'Archived').length}</span>
                <span className="hp-badge hp-badge-blue">Avail: {formatKg(Math.max(0, (kpis.totalCapacityKg || 0) - (kpis.totalStoredKg || 0)))}</span>
              </div>
            )}

            {storageUnits.length > 0 ? (
              <div className="hp-storage-grid">
                {storageUnits.map((unit) => {
                  const availableKg = Math.max(0, Number(unit.capacityKg || 0) - Number(unit.storedKg || 0));
                  return (
                    <div key={unit._id} className="hp-storage-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <strong style={{ fontSize: '13px', color: '#173B2A' }}>{unit.name}</strong>
                        <span className={statusBadgeClass(unit.status)}>{unit.status}</span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#557365' }}>{unit.storageType}{unit.location ? ` • ${unit.location}` : ''}</div>
                      <div style={{ fontSize: '11.5px' }}>Capacity: <strong>{formatKg(unit.capacityKg)}</strong></div>
                      <div style={{ fontSize: '11.5px' }}>Stored: <strong>{formatKg(unit.storedKg)}</strong> ({unit.utilizationPct}%) • {unit.batchCount || 0} batch(es)</div>
                      <div style={{ fontSize: '11px', color: '#15803D', fontWeight: '600' }}>Available: {formatKg(availableKg)}</div>
                      <div className="hp-bar-track">
                        <div
                          className="hp-bar-fill"
                          style={{
                            width: `${Math.min(100, unit.utilizationPct || 0)}%`,
                            background: unit.utilizationPct >= 85 ? '#f59e0b' : '#22c55e'
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                        <button type="button" className="hp-btn-ghost" style={{ padding: '3px 8px', fontSize: '11px' }} onClick={() => openStorageDetails(unit)}>
                          Manage
                        </button>
                        <button type="button" className="hp-btn-ghost" style={{ padding: '3px 8px', fontSize: '11px' }} onClick={() => openEditStorage(unit)}>
                          Edit
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="hp-empty">{t.noStorage}</div>
            )}
          </article>
        </div>

        {/* RIGHT STACK: LOSS ANALYSIS + HARVEST BATCHES */}
        <div className="hp-col-stack">
          <article className="hp-card">
            <div className="hp-card-hdr">
              <h2 className="hp-card-title">📉 {t.lossAnalysis}</h2>
              {selectedRecord && (
                <button type="button" className="hp-btn-ghost" style={{ padding: '4px 10px', fontSize: '11.5px' }} onClick={() => openLossUpdateModal(selectedRecord)}>
                  Update Losses
                </button>
              )}
            </div>

            {records.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px' }}>
                {[
                  ['Harvesting Loss', lossAnalysis.harvestingLossKg, lossAnalysis.harvestingLossPct, '#f87171'],
                  ['Handling Loss', lossAnalysis.handlingLossKg, lossAnalysis.handlingLossPct, '#fb923c'],
                  ['Storage Loss', lossAnalysis.storageLossKg, lossAnalysis.storageLossPct, '#facc15']
                ].map(([label, kg, pct, color]) => (
                  <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>{label}</span>
                      <strong>{formatKg(kg)} ({pct ?? 0}%)</strong>
                    </div>
                    <div className="hp-bar-track">
                      <div className="hp-bar-fill" style={{ width: `${Math.min(100, pct || 0)}%`, background: color }} />
                    </div>
                  </div>
                ))}
                <div className="hp-alert hp-alert-error" style={{ marginTop: '4px' }}>
                  <span>Total Loss</span>
                  <strong>{formatKg(lossAnalysis.totalLossKg)} ({lossAnalysis.totalLossPct ?? 0}%)</strong>
                </div>
              </div>
            ) : (
              <div className="hp-empty">No post-harvest loss records yet.</div>
            )}
          </article>

          <article className="hp-card">
            <div className="hp-card-hdr">
              <h2 className="hp-card-title">📦 {t.harvestBatches}</h2>
              {records.length > 5 && (
                <button type="button" className="hp-btn-ghost" style={{ padding: '4px 10px', fontSize: '11.5px' }} onClick={() => setShowAllBatches((v) => !v)}>
                  {showAllBatches ? 'Show Top 5' : `View All (${records.length})`}
                </button>
              )}
            </div>

            {displayedBatches.length > 0 ? (
              <div className="hp-table-wrap">
                <table className="hp-table">
                  <thead>
                    <tr>
                      <th>Batch ID</th>
                      <th>Crop</th>
                      <th>Usable</th>
                      <th>Grade</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedBatches.map((b) => (
                      <tr key={b._id} style={{ cursor: 'pointer' }} onClick={() => setSelectedRecordId(b._id)}>
                        <td><strong>{b.batchCode}</strong></td>
                        <td>{b.cropName}</td>
                        <td>{formatKg(b.usableQuantityKg)}</td>
                        <td><span className={gradeBadgeClass(b.qualityGrade)}>{b.qualityGrade}</span></td>
                        <td><span className={statusBadgeClass(b.batchStatus)}>{b.batchStatus}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="hp-empty">No harvest batches logged yet.</div>
            )}
          </article>
        </div>
      </div>

      {/* BOTTOM 3-COLUMN: QUALITY INSPECTION + MONTHLY TRENDS + KEY INSIGHTS */}
      <div className="hp-grid-bottom">
        {/* QUALITY INSPECTION */}
        <article className="hp-card">
          <div className="hp-card-hdr">
            <h2 className="hp-card-title">🔎 {t.qualityInspect}</h2>
            {selectedRecord && (
              <button type="button" className="hp-btn-primary" style={{ padding: '4px 10px', fontSize: '11.5px' }} onClick={() => openInspect(selectedRecord)}>
                Inspect / Grade
              </button>
            )}
          </div>

          {selectedRecord ? (
            <>
              <div style={{ fontSize: '12px', color: '#557365' }}>
                Selected Batch: <strong>{selectedRecord.batchCode}</strong> ({selectedRecord.cropName})
              </div>
              <div className="hp-grade-boxes">
                {[
                  ['A', 'Grade A', 'High Quality', '#22c55e'],
                  ['B', 'Grade B', 'Standard', '#f59e0b'],
                  ['C', 'Grade C', 'Acceptable', '#38bdf8']
                ].map(([gKey, gTitle, gSub, borderCol]) => (
                  <div
                    key={gKey}
                    className={`hp-grade-box ${selectedRecord.qualityGrade === gKey ? 'active' : ''}`}
                    style={{ borderColor: selectedRecord.qualityGrade === gKey ? borderCol : undefined }}
                  >
                    <div style={{ fontSize: '15px', fontWeight: '800', color: '#173B2A' }}>{gTitle}</div>
                    <div style={{ fontSize: '10.5px', color: '#557365' }}>{gSub}</div>
                  </div>
                ))}
              </div>
              {selectedRecord.inspection?.inspectedAt ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
                    <div>Moisture: <strong>{selectedRecord.inspection.moisturePct ?? 'N/A'}%</strong></div>
                    <div>Grain Quality: <strong>{selectedRecord.inspection.grainQuality || 'N/A'}</strong></div>
                    <div>Foreign Matter: <strong>{selectedRecord.inspection.foreignMatterPct ?? 'N/A'}%</strong></div>
                    <div>Damaged: <strong>{selectedRecord.inspection.damagedProducePct ?? 'N/A'}%</strong></div>
                  </div>
                  {selectedRecord.inspection.notes && (
                    <div style={{ fontSize: '11.5px', color: '#557365' }}>
                      Notes: {selectedRecord.inspection.notes}
                    </div>
                  )}
                  <div style={{ fontSize: '11px', color: '#15803D' }}>
                    Inspected: {new Date(selectedRecord.inspection.inspectedAt).toLocaleString('en-IN')} • Self-recorded field inspection (not a lab certification).
                  </div>
                </div>
              ) : (
                <div className="hp-empty">{t.notInspected}</div>
              )}
            </>
          ) : (
            <div className="hp-empty">{t.noRecords}</div>
          )}
        </article>

        {/* MONTHLY HARVEST TRENDS */}
        <article className="hp-card">
          <div className="hp-card-hdr">
            <h2 className="hp-card-title">📊 {t.monthlyTrends}</h2>
            <select className="hp-select" value={trendCropFilter} onChange={(e) => setTrendCropFilter(e.target.value)}>
              <option value="all">All Crops</option>
              {uniqueCrops.map((crop) => (
                <option key={crop} value={crop}>{crop}</option>
              ))}
            </select>
          </div>

          {monthlyTrendData.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <svg viewBox="0 0 360 150" style={{ width: '100%', height: '150px' }} aria-label="Monthly harvest trend chart">
                {monthlyTrendData.map((m, idx) => {
                  const barW = Math.min(34, Math.floor(280 / monthlyTrendData.length));
                  const step = 300 / monthlyTrendData.length;
                  const x = 35 + idx * step + (step - barW) / 2;
                  const hHarv = Math.max(4, Math.round((m.harvestedKg / maxTrendKg) * 100));
                  const hUsable = Math.max(4, Math.round((m.usableKg / maxTrendKg) * 100));
                  return (
                    <g key={m.month}>
                      <rect x={x} y={115 - hHarv} width={barW * 0.48} height={hHarv} rx="3" fill="#22c55e" />
                      <rect x={x + barW * 0.52} y={115 - hUsable} width={barW * 0.48} height={hUsable} rx="3" fill="#fb923c" />
                      <text x={x + barW / 2} y="135" textAnchor="middle" fill="#557365" fontSize="10">{m.month}</text>
                    </g>
                  );
                })}
              </svg>
              <div style={{ display: 'flex', gap: '16px', fontSize: '11.5px', justifyContent: 'center' }}>
                <span>🟢 Harvested (kg)</span>
                <span>🟠 Usable Produce (kg)</span>
              </div>
            </div>
          ) : (
            <div className="hp-empty">{t.noTrend}</div>
          )}
        </article>

        {/* KEY INSIGHTS & MARKET BENCHMARKS */}
        <article className="hp-card">
          <div className="hp-card-hdr">
            <h2 className="hp-card-title">🎯 {t.keyInsights}</h2>
          </div>

          {records.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', fontSize: '12.5px' }}>
              <div>🏆 <strong>Highest Yield Crop:</strong> {insights.highestYieldCrop ? `${insights.highestYieldCrop.cropName} (${formatKg(insights.highestYieldCrop.qtyKg)})` : 'N/A'}</div>
              <div>🌿 <strong>Overall Usable Produce:</strong> {formatKg(insights.usableProduceKg)} ({insights.usablePct ?? 'N/A'}%)</div>
              <div>♻️ <strong>Total Post-Harvest Loss:</strong> {formatKg(insights.totalLossKg)} ({insights.totalLossPct ?? 'N/A'}%)</div>
              <div>🏭 <strong>Storage Utilization:</strong> {insights.storageUtilizationPct !== null && insights.storageUtilizationPct !== undefined ? `${insights.storageUtilizationPct}%` : 'N/A'}</div>

              <div style={{ borderTop: '1px solid #C8E6C9', paddingTop: '8px', marginTop: '2px' }}>
                <div style={{ fontWeight: '700', color: '#15803D', marginBottom: '4px' }}>📊 Mandi Price Benchmarks (Live Market DB)</div>
                {overview?.marketBenchmarks?.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11.5px' }}>
                    {overview.marketBenchmarks.map((m, idx) => (
                      <div key={`${m.commodity}-${m.market}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
                        <span>{m.commodity} • {m.market} ({m.district})</span>
                        <strong>₹{m.modalPrice}/{m.unit || 'Quintal'}</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '11.5px', color: '#94a3b8' }}>No matching mandi price benchmarks found for your harvested crops yet.</div>
                )}
              </div>

              {typeof onNavigateTab === 'function' && (
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                  <button type="button" className="hp-btn-ghost" style={{ padding: '4px 9px', fontSize: '11.5px' }} onClick={() => onNavigateTab('market')}>
                    📊 Market Insights
                  </button>
                  <button type="button" className="hp-btn-ghost" style={{ padding: '4px 9px', fontSize: '11.5px' }} onClick={() => onNavigateTab('calendar')}>
                    📆 Crop Calendar
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hp-empty">{t.noInsights}</div>
          )}
        </article>
      </div>

      {/* MODAL: ADD / EDIT HARVEST RECORD */}
      {showHarvestModal && (
        <div className="hp-modal-backdrop" role="dialog" aria-modal="true" aria-label={editingRecord ? 'Edit Harvest Record' : 'Add Harvest Record'}>
          <form className="hp-modal" onSubmit={handleSaveHarvest}>
            <div className="hp-card-hdr">
              <h3 className="hp-card-title">{editingRecord ? '✏️ Edit Harvest Record' : '🌾 Add Harvest Record'}</h3>
              <button type="button" className="hp-btn-ghost" onClick={() => setShowHarvestModal(false)}>✕</button>
            </div>
            {formError && <div className="hp-alert hp-alert-error">⚠️ {formError}</div>}
            <div className="hp-form-grid">
              <label className="hp-field">
                Crop Name *
                <input className="hp-input" required value={harvestForm.cropName} onChange={(e) => setHarvestForm({ ...harvestForm, cropName: e.target.value })} placeholder="e.g. Paddy" />
              </label>
              <label className="hp-field">
                Variety
                <input className="hp-input" value={harvestForm.variety} onChange={(e) => setHarvestForm({ ...harvestForm, variety: e.target.value })} placeholder="e.g. ADT 53" />
              </label>
              <label className="hp-field">
                Harvest Date *
                <input type="date" className="hp-input" required value={harvestForm.harvestDate} onChange={(e) => setHarvestForm({ ...harvestForm, harvestDate: e.target.value })} />
              </label>
              <label className="hp-field">
                Linked Crop Cycle
                <select className="hp-select" value={harvestForm.cropCycleId} onChange={(e) => handleCycleSelect(e.target.value)}>
                  <option value="">None</option>
                  {cycles.map((c) => (
                    <option key={c._id} value={c._id}>{c.cropName} {c.variety ? `(${c.variety})` : ''} • Sown {c.sowingDate}</option>
                  ))}
                </select>
              </label>
              <label className="hp-field">
                Harvested Area
                <input type="number" step="0.01" min="0.01" className="hp-input" value={harvestForm.harvestedArea} onChange={(e) => setHarvestForm({ ...harvestForm, harvestedArea: e.target.value })} placeholder="Optional" />
              </label>
              <label className="hp-field">
                Area Unit
                <select className="hp-select" value={harvestForm.areaUnit} onChange={(e) => setHarvestForm({ ...harvestForm, areaUnit: e.target.value })}>
                  <option value="Acres">Acres</option>
                  <option value="Hectares">Hectares</option>
                  <option value="Cents">Cents</option>
                </select>
              </label>
              <label className="hp-field">
                Harvested Quantity *
                <input type="number" step="0.01" min="0.1" className="hp-input" required value={harvestForm.harvestedQuantity} onChange={(e) => setHarvestForm({ ...harvestForm, harvestedQuantity: e.target.value })} />
              </label>
              <label className="hp-field">
                Unit
                <select className="hp-select" value={harvestForm.displayUnit} onChange={(e) => setHarvestForm({ ...harvestForm, displayUnit: e.target.value })}>
                  <option value="kg">kg</option>
                  <option value="Quintals">Quintals (100 kg)</option>
                  <option value="Tonnes">Tonnes (1000 kg)</option>
                </select>
              </label>
              <label className="hp-field">
                Harvesting Loss ({harvestForm.displayUnit})
                <input type="number" step="0.01" min="0" className="hp-input" value={harvestForm.harvestingLoss} onChange={(e) => setHarvestForm({ ...harvestForm, harvestingLoss: e.target.value })} />
              </label>
              <label className="hp-field">
                Handling Loss ({harvestForm.displayUnit})
                <input type="number" step="0.01" min="0" className="hp-input" value={harvestForm.handlingLoss} onChange={(e) => setHarvestForm({ ...harvestForm, handlingLoss: e.target.value })} />
              </label>
              <label className="hp-field">
                Storage Loss ({harvestForm.displayUnit})
                <input type="number" step="0.01" min="0" className="hp-input" value={harvestForm.storageLoss} onChange={(e) => setHarvestForm({ ...harvestForm, storageLoss: e.target.value })} />
              </label>
              <label className="hp-field">
                Quality Grade
                <select className="hp-select" value={harvestForm.qualityGrade} onChange={(e) => setHarvestForm({ ...harvestForm, qualityGrade: e.target.value })}>
                  <option value="Ungraded">Ungraded</option>
                  <option value="A">Grade A</option>
                  <option value="B">Grade B</option>
                  <option value="C">Grade C</option>
                </select>
              </label>
              <label className="hp-field">
                Batch Status
                <select className="hp-select" value={harvestForm.batchStatus} onChange={(e) => setHarvestForm({ ...harvestForm, batchStatus: e.target.value })}>
                  <option value="Stored">Stored</option>
                  <option value="Processing">Processing</option>
                  <option value="Distributed">Distributed</option>
                </select>
              </label>
              <label className="hp-field">
                Storage Unit
                <select className="hp-select" value={harvestForm.storageUnitId} onChange={(e) => setHarvestForm({ ...harvestForm, storageUnitId: e.target.value })}>
                  <option value="">Unassigned</option>
                  {storageUnits.filter((s) => s.status === 'Active' || String(s._id) === String(harvestForm.storageUnitId)).map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} (Avail: {formatKg(Math.max(0, s.capacityKg - s.storedKg))})
                    </option>
                  ))}
                </select>
              </label>
              <label className="hp-field">
                Batch Code (optional)
                <input className="hp-input" value={harvestForm.batchCode} disabled={Boolean(editingRecord)} onChange={(e) => setHarvestForm({ ...harvestForm, batchCode: e.target.value })} placeholder="Auto-generated if empty" />
              </label>
            </div>
            {Number(harvestForm.harvestedQuantity) > 0 && (
              <div style={{ fontSize: '12px', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(52,211,153,0.3)', borderRadius: '10px', padding: '8px 10px', color: '#a7f3d0' }}>
                Preview ({harvestForm.displayUnit}): Total Loss ={' '}
                <strong>
                  {(Number(harvestForm.harvestingLoss || 0) + Number(harvestForm.handlingLoss || 0) + Number(harvestForm.storageLoss || 0)).toFixed(2)}
                </strong>{' '}
                | Estimated Usable ={' '}
                <strong>
                  {Math.max(0, Number(harvestForm.harvestedQuantity) - (Number(harvestForm.harvestingLoss || 0) + Number(harvestForm.handlingLoss || 0) + Number(harvestForm.storageLoss || 0))).toFixed(2)}
                </strong>{' '}
                (canonical kg validated & saved by server)
              </div>
            )}
            {editingRecord && confirmEditSave && (
              <div className="hp-alert hp-alert-success">
                <span>Confirm saving updates to {editingRecord.batchCode}? (Existing inspection details are preserved.)</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
              <button type="button" className="hp-btn-ghost" onClick={() => { setShowHarvestModal(false); setConfirmEditSave(false); }}>Cancel</button>
              <button type="submit" className="hp-btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : (editingRecord ? (confirmEditSave ? 'Confirm Update' : 'Review & Save') : 'Save Harvest')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD / EDIT STORAGE UNIT */}
      {showStorageModal && (
        <div className="hp-modal-backdrop" role="dialog" aria-modal="true" aria-label={editingStorage ? 'Edit Storage Unit' : 'Add Storage Unit'}>
          <form className="hp-modal" onSubmit={handleSaveStorage}>
            <div className="hp-card-hdr">
              <h3 className="hp-card-title">{editingStorage ? '✏️ Edit Storage Unit' : '🏭 Add Storage Unit'}</h3>
              <button type="button" className="hp-btn-ghost" onClick={() => setShowStorageModal(false)}>✕</button>
            </div>
            {formError && <div className="hp-alert hp-alert-error">⚠️ {formError}</div>}
            <div className="hp-form-grid">
              <label className="hp-field">
                Unit Name *
                <input className="hp-input" required value={storageForm.name} onChange={(e) => setStorageForm({ ...storageForm, name: e.target.value })} placeholder="e.g. Warehouse 01" />
              </label>
              <label className="hp-field">
                Storage Type
                <select className="hp-select" value={storageForm.storageType} onChange={(e) => setStorageForm({ ...storageForm, storageType: e.target.value })}>
                  <option value="Warehouse">Warehouse</option>
                  <option value="Cold Storage">Cold Storage</option>
                  <option value="Dry Storage">Dry Storage</option>
                  <option value="Silo">Silo</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <label className="hp-field">
                Capacity (kg) *
                <input type="number" min="1" step="1" className="hp-input" required value={storageForm.capacityKg} onChange={(e) => setStorageForm({ ...storageForm, capacityKg: e.target.value })} />
              </label>
              <label className="hp-field">
                Status
                <select className="hp-select" value={storageForm.status} onChange={(e) => setStorageForm({ ...storageForm, status: e.target.value })}>
                  <option value="Active">Active</option>
                  <option value="Full">Full</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Archived">Archived</option>
                </select>
              </label>
              <label className="hp-field" style={{ gridColumn: '1 / -1' }}>
                Location
                <input className="hp-input" value={storageForm.location} onChange={(e) => setStorageForm({ ...storageForm, location: e.target.value })} placeholder="e.g. North Field Shed" />
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
              <button type="button" className="hp-btn-ghost" onClick={() => setShowStorageModal(false)}>Cancel</button>
              <button type="submit" className="hp-btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Storage'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: QUALITY INSPECTION */}
      {showInspectModal && (
        <div className="hp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Quality Inspection">
          <form className="hp-modal" onSubmit={handleSaveInspection}>
            <div className="hp-card-hdr">
              <h3 className="hp-card-title">🔎 Quality Inspection — {selectedRecord?.batchCode}</h3>
              <button type="button" className="hp-btn-ghost" onClick={() => setShowInspectModal(false)}>✕</button>
            </div>
            {selectedRecord?.inspection?.inspectedAt && (
              <div style={{ fontSize: '11.5px', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(52,211,153,0.3)', borderRadius: '8px', padding: '7px 10px', color: '#a7f3d0' }}>
                Previous Inspection ({new Date(selectedRecord.inspection.inspectedAt).toLocaleString('en-IN')}): Grade {selectedRecord.qualityGrade}, Moisture {selectedRecord.inspection.moisturePct ?? 'N/A'}%, Quality {selectedRecord.inspection.grainQuality || 'N/A'}. Updating replaces this current inspection record.
              </div>
            )}
            {formError && <div className="hp-alert hp-alert-error">⚠️ {formError}</div>}
            <div className="hp-form-grid">
              <label className="hp-field">
                Quality Grade
                <select className="hp-select" value={inspectForm.qualityGrade} onChange={(e) => setInspectForm({ ...inspectForm, qualityGrade: e.target.value })}>
                  <option value="A">Grade A (High Quality)</option>
                  <option value="B">Grade B (Standard)</option>
                  <option value="C">Grade C (Acceptable)</option>
                  <option value="Ungraded">Ungraded</option>
                </select>
              </label>
              <label className="hp-field">
                Moisture Content (%)
                <input type="number" step="0.1" min="0" max="100" className="hp-input" value={inspectForm.moisturePct} onChange={(e) => setInspectForm({ ...inspectForm, moisturePct: e.target.value })} />
              </label>
              <label className="hp-field">
                Grain Quality
                <input className="hp-input" value={inspectForm.grainQuality} onChange={(e) => setInspectForm({ ...inspectForm, grainQuality: e.target.value })} placeholder="e.g. Good" />
              </label>
              <label className="hp-field">
                Foreign Matter (%)
                <input type="number" step="0.1" min="0" max="100" className="hp-input" value={inspectForm.foreignMatterPct} onChange={(e) => setInspectForm({ ...inspectForm, foreignMatterPct: e.target.value })} />
              </label>
              <label className="hp-field">
                Damaged Produce (%)
                <input type="number" step="0.1" min="0" max="100" className="hp-input" value={inspectForm.damagedProducePct} onChange={(e) => setInspectForm({ ...inspectForm, damagedProducePct: e.target.value })} />
              </label>
              <label className="hp-field">
                Notes
                <input className="hp-input" value={inspectForm.notes} onChange={(e) => setInspectForm({ ...inspectForm, notes: e.target.value })} />
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
              <button type="button" className="hp-btn-ghost" onClick={() => setShowInspectModal(false)}>Cancel</button>
              <button type="submit" className="hp-btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Inspection'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: RECORD DETAILS */}
      {detailRecord && (
        <div className="hp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Harvest Record Details">
          <div className="hp-modal">
            <div className="hp-card-hdr">
              <h3 className="hp-card-title">📋 {detailRecord.cropName} — {detailRecord.batchCode}</h3>
              <button type="button" className="hp-btn-ghost" onClick={() => { setDetailRecord(null); setArchiveConfirmOpen(false); setArchiveReleaseChecked(false); }}>✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12.5px' }}>
              <div>Harvest Date: <strong>{detailRecord.harvestDate}</strong></div>
              <div>Variety: <strong>{detailRecord.variety || 'Not recorded'}</strong></div>
              <div>Harvested Area: <strong>{detailRecord.harvestedArea ? `${detailRecord.harvestedArea} ${detailRecord.areaUnit}` : 'Not recorded'}</strong></div>
              <div>Storage Unit: <strong>{detailRecord.storageUnitId ? (storageNameMap.get(String(detailRecord.storageUnitId)) || 'Assigned') : 'Unassigned'}</strong></div>
              <div>Harvested: <strong>{formatKg(detailRecord.harvestedQuantityKg)}</strong></div>
              <div>Usable: <strong>{formatKg(detailRecord.usableQuantityKg)}</strong></div>
              <div>Harvesting Loss: <strong>{formatKg(detailRecord.harvestingLossKg)}</strong></div>
              <div>Handling Loss: <strong>{formatKg(detailRecord.handlingLossKg)}</strong></div>
              <div>Storage Loss: <strong>{formatKg(detailRecord.storageLossKg)}</strong></div>
              <div>Total Loss: <strong>{formatKg(detailRecord.totalLossKg)} ({detailRecord.lossPct}%)</strong></div>
              <div>Quality Grade: <strong>Grade {detailRecord.qualityGrade}</strong></div>
              <div>Batch Status: <strong>{detailRecord.batchStatus}</strong></div>
            </div>

            <div style={{ background: 'rgba(2,24,17,0.65)', border: '1px solid rgba(52,211,153,0.22)', borderRadius: '10px', padding: '9px 11px', fontSize: '12px' }}>
              <strong>Inspection:</strong>{' '}
              {detailRecord.inspection?.inspectedAt ? (
                <span>
                  Moisture {detailRecord.inspection.moisturePct ?? 'N/A'}% • Quality {detailRecord.inspection.grainQuality || 'N/A'} • Foreign Matter {detailRecord.inspection.foreignMatterPct ?? 'N/A'}% • Damaged {detailRecord.inspection.damagedProducePct ?? 'N/A'}% (Recorded {new Date(detailRecord.inspection.inspectedAt).toLocaleString('en-IN')})
                </span>
              ) : (
                <span>Not inspected yet (manual field entry only).</span>
              )}
            </div>

            {(() => {
              const relatedWaste = linkedWasteRecords.filter((w) => String(w.harvestRecordId) === String(detailRecord._id));
              return (
                <div style={{ background: 'rgba(2,24,17,0.65)', border: '1px solid rgba(52,211,153,0.22)', borderRadius: '10px', padding: '9px 11px', fontSize: '12px' }}>
                  <strong>Related Agricultural Waste:</strong>{' '}
                  {relatedWaste.length > 0 ? (
                    <span>
                      {relatedWaste.map((w) => `${w.wasteCode} • ${w.itemName} (${formatKg(w.generatedQuantityKg)})`).join(' | ')}
                    </span>
                  ) : (
                    <span>Not Linked</span>
                  )}
                </div>
              );
            })()}

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '12px' }}>
              <span>Batch Lifecycle:</span>
              {['Stored', 'Processing', 'Distributed'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={detailRecord.batchStatus === st ? 'hp-btn-primary' : 'hp-btn-ghost'}
                  style={{ padding: '4px 9px', fontSize: '11.5px' }}
                  disabled={submitting || detailRecord.batchStatus === st}
                  onClick={() => handleBatchStatusChange(detailRecord, st)}
                >
                  {st}
                </button>
              ))}
            </div>

            {archiveConfirmOpen && (
              <div style={{ background: 'rgba(245,158,11,0.14)', border: '1px solid rgba(251,191,36,0.45)', borderRadius: '10px', padding: '10px', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div>
                  Archiving transitions this batch to <strong>Distributed</strong> and preserves all harvest yield, losses, quality grade, and inspection data.
                </div>
                {detailRecord.batchStatus === 'Stored' && detailRecord.storageUnitId && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={archiveReleaseChecked}
                      onChange={(e) => setArchiveReleaseChecked(e.target.checked)}
                    />
                    <span>I confirm this produce has been physically removed/reassigned from storage (release storage capacity).</span>
                  </label>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  <button type="button" className="hp-btn-ghost" onClick={() => { setArchiveConfirmOpen(false); setArchiveReleaseChecked(false); }}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="hp-btn-primary"
                    disabled={submitting || (detailRecord.batchStatus === 'Stored' && Boolean(detailRecord.storageUnitId) && !archiveReleaseChecked)}
                    onClick={() => handleArchiveRecord(detailRecord, archiveReleaseChecked)}
                  >
                    Confirm Archive
                  </button>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '12px' }}>
              <span>Storage Assignment:</span>
              <select
                className="hp-select"
                aria-label="Assign Storage Unit"
                value={reassignUnitId}
                onChange={(e) => setReassignUnitId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {storageUnits.filter((s) => s.status === 'Active' || String(s._id) === String(detailRecord.storageUnitId)).map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} (Avail: {formatKg(Math.max(0, s.capacityKg - s.storedKg))})
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="hp-btn-ghost"
                style={{ padding: '4px 9px', fontSize: '11.5px' }}
                disabled={submitting || String(reassignUnitId || '') === String(detailRecord.storageUnitId || '')}
                onClick={() => handleStorageReassign(detailRecord, reassignUnitId)}
              >
                Assign Storage
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="hp-btn-ghost" onClick={() => { const r = detailRecord; setDetailRecord(null); openLossUpdateModal(r); }}>
                📉 Update Losses
              </button>
              <button type="button" className="hp-btn-ghost" onClick={() => { const r = detailRecord; setDetailRecord(null); openEditHarvest(r); }}>
                ✏️ Edit
              </button>
              <button type="button" className="hp-btn-ghost" onClick={() => { const r = detailRecord; setDetailRecord(null); openInspect(r); }}>
                🔎 Inspect
              </button>
              {detailRecord.batchStatus !== 'Distributed' && !archiveConfirmOpen && (
                <button type="button" className="hp-btn-ghost" disabled={submitting} onClick={() => { setArchiveConfirmOpen(true); setArchiveReleaseChecked(false); }}>
                  📦 Archive Batch
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: STORAGE DETAILS */}
      {detailStorage && (
        <div className="hp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Storage Unit Details">
          <div className="hp-modal">
            <div className="hp-card-hdr">
              <h3 className="hp-card-title">🏭 {detailStorage.name}</h3>
              <button type="button" className="hp-btn-ghost" onClick={() => setDetailStorage(null)}>✕</button>
            </div>
            <div style={{ fontSize: '13px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div>Type: <strong>{detailStorage.storageType}</strong></div>
              <div>Status: <strong>{detailStorage.status}</strong></div>
              <div>Location: <strong>{detailStorage.location || 'Not specified'}</strong></div>
              <div>Available: <strong>{formatKg(Math.max(0, Number(detailStorage.capacityKg || 0) - Number(detailStorage.storedKg || 0)))}</strong></div>
              <div>Capacity: <strong>{formatKg(detailStorage.capacityKg)}</strong></div>
              <div>Stored: <strong>{formatKg(detailStorage.storedKg)} ({detailStorage.utilizationPct}%)</strong></div>
            </div>
            {detailStorage.notes && (
              <div style={{ fontSize: '12px', color: '#557365' }}>Notes: {detailStorage.notes}</div>
            )}

            <div style={{ background: '#F1F8E9', border: '1px solid #C8E6C9', borderRadius: '10px', padding: '10px', fontSize: '12px' }}>
              <strong style={{ display: 'block', marginBottom: '6px' }}>Assigned Harvest Batches ({storageDetailBatches.length}):</strong>
              {storageDetailLoading ? (
                <span>Loading assigned batches...</span>
              ) : storageDetailBatches.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  {storageDetailBatches.map((b) => (
                    <div key={b._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span><strong>{b.batchCode}</strong> • {b.cropName} ({b.batchStatus})</span>
                      <span>{formatKg(b.usableQuantityKg)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <span style={{ color: '#94a3b8' }}>No harvest batches currently assigned to this storage unit.</span>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="hp-btn-ghost" onClick={() => { const u = detailStorage; setDetailStorage(null); openEditStorage(u); }}>
                ✏️ Edit
              </button>
              {detailStorage.status !== 'Archived' && (
                <button type="button" className="hp-btn-ghost" disabled={submitting} onClick={() => handleArchiveStorage(detailStorage)}>
                  📦 Archive Unit
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: UPDATE POST-HARVEST LOSSES (AGGREGATE RECORD UPDATE) */}
      {lossModalRecord && (
        <div className="hp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Update Post-Harvest Losses">
          <form className="hp-modal" onSubmit={handleSaveLosses}>
            <div className="hp-card-hdr">
              <h3 className="hp-card-title">📉 Update Losses — {lossModalRecord.batchCode}</h3>
              <button type="button" className="hp-btn-ghost" onClick={() => { setLossModalRecord(null); setConfirmLossSave(false); }}>✕</button>
            </div>
            <div style={{ fontSize: '11.5px', color: '#557365' }}>
              Aggregate loss values for this record (canonical kg). Harvested: <strong>{formatKg(lossModalRecord.harvestedQuantityKg)}</strong>
            </div>
            {formError && <div className="hp-alert hp-alert-error">⚠️ {formError}</div>}
            <div className="hp-form-grid">
              <label className="hp-field">
                Harvesting Loss (kg)
                <input type="number" step="0.01" min="0" className="hp-input" value={lossForm.harvestingLossKg} onChange={(e) => { setLossForm({ ...lossForm, harvestingLossKg: e.target.value }); setConfirmLossSave(false); }} />
              </label>
              <label className="hp-field">
                Handling Loss (kg)
                <input type="number" step="0.01" min="0" className="hp-input" value={lossForm.handlingLossKg} onChange={(e) => { setLossForm({ ...lossForm, handlingLossKg: e.target.value }); setConfirmLossSave(false); }} />
              </label>
              <label className="hp-field">
                Storage Loss (kg)
                <input type="number" step="0.01" min="0" className="hp-input" value={lossForm.storageLossKg} onChange={(e) => { setLossForm({ ...lossForm, storageLossKg: e.target.value }); setConfirmLossSave(false); }} />
              </label>
            </div>

            {(() => {
              const prevLoss = Number(lossModalRecord.totalLossKg || 0);
              const prevUsable = Number(lossModalRecord.usableQuantityKg || 0);
              const nextLoss = (Number(lossForm.harvestingLossKg || 0) + Number(lossForm.handlingLossKg || 0) + Number(lossForm.storageLossKg || 0));
              const nextUsable = Math.max(0, Number(lossModalRecord.harvestedQuantityKg || 0) - nextLoss);
              return (
                <div style={{ background: 'rgba(2,24,17,0.65)', border: '1px solid rgba(52,211,153,0.28)', borderRadius: '10px', padding: '9px 11px', fontSize: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <div>Previous Total Loss: <strong>{formatKg(prevLoss)}</strong></div>
                  <div>Updated Total Loss: <strong>{formatKg(nextLoss)}</strong></div>
                  <div>Previous Usable: <strong>{formatKg(prevUsable)}</strong></div>
                  <div>Updated Usable: <strong>{formatKg(nextUsable)}</strong></div>
                </div>
              );
            })()}

            {confirmLossSave && (
              <div className="hp-alert hp-alert-success">
                <span>Confirm saving updated aggregate loss values for {lossModalRecord.batchCode}?</span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="hp-btn-ghost" onClick={() => { setLossModalRecord(null); setConfirmLossSave(false); }}>Cancel</button>
              <button type="submit" className="hp-btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : (confirmLossSave ? 'Confirm Loss Update' : 'Review Loss Update')}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
