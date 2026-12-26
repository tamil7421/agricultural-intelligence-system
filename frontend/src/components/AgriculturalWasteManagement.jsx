import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CropImage from './CropImage';
import { apiFetch } from '../utils/apiFetch';
import './AgriculturalWasteManagement.css';
import { API_BASE_URL } from '../config/apiConfig';

const API_BASE = `${API_BASE_URL}/api/waste`;
const CYCLES_URL = `${API_BASE_URL}/api/calendar/cycles`;
const HARVEST_URL = `${API_BASE_URL}/api/harvest/records`;

const WASTE_CATEGORIES = ['Crop Residue', 'Organic Waste', 'Processing Waste', 'Animal Waste', 'Other Waste'];
const WASTE_STATUSES = ['Registered', 'Categorized', 'In Processing', 'Utilized', 'Disposed', 'Archived'];
const PROCESS_CATEGORIES = ['Composting', 'Recycling', 'Other Utilization', 'Disposal'];
const UNIT_FACTOR = { kg: 1, Quintals: 100, Tonnes: 1000 };

const CATEGORY_COLORS = {
  'Crop Residue': '#22c55e',
  'Organic Waste': '#f59e0b',
  'Processing Waste': '#38bdf8',
  'Animal Waste': '#a855f7',
  'Other Waste': '#94a3b8'
};

const formatKg = (val) => {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '0 kg';
  return `${Number(val).toLocaleString('en-IN', { maximumFractionDigits: 2 })} kg`;
};

const formatApiError = (err, fallback) => {
  const msg = err?.message || '';
  if (!msg || msg === 'Failed to fetch' || msg.includes('NetworkError') || msg.includes('Load failed')) {
    return 'Unable to connect to the Agricultural Waste server (${API_BASE_URL}). Please ensure the backend service is running and try again.';
  }
  return msg || fallback;
};

const statusBadge = (status) => {
  if (status === 'Utilized' || status === 'Completed' || status === 'Corrected' || status === 'Active') return 'aw-badge aw-badge-green';
  if (status === 'In Processing' || status === 'Maturation' || status === 'Composting' || status === 'Under Review') return 'aw-badge aw-badge-amber';
  if (status === 'Categorized' || status === 'Registered') return 'aw-badge aw-badge-blue';
  if (status === 'Disposed' || status === 'Cancelled') return 'aw-badge aw-badge-red';
  return 'aw-badge aw-badge-slate';
};

const TEXT = {
  en: {
    title: 'Agricultural Waste Management',
    subtitle: 'Track • Correct • Reuse • Recycle • Compost • Manage Sustainably',
    btnAddWaste: '+ Register Waste',
    btnAllocate: '+ Allocate Processing',
    btnNewCompost: '+ New Compost Batch',
    btnReportIssue: '+ Report Waste Issue',
    btnRefresh: 'Refresh',
    btnRetry: 'Retry',
    kpiGenerated: 'Total Waste Generated',
    kpiRecycled: 'Waste Recycled',
    kpiCompost: 'Compost Produced',
    kpiOther: 'Other Utilization',
    kpiDisposed: 'Waste Disposed',
    kpiUtilRate: 'Waste Utilization Rate',
    wasteRegistration: 'Waste Registration',
    wasteDist: 'Waste Distribution by Category',
    workflowTitle: 'Waste Management Workflow',
    recyclingTitle: 'Recycling & Utilization',
    utilSummary: 'Waste Utilization Summary',
    issuesTitle: 'Waste Issue & Correction',
    compostTitle: 'Compost Production',
    trendTitle: 'Monthly Waste Trend',
    insightsTitle: 'Waste Insights',
    noWaste: 'No agricultural waste records registered yet. Click "+ Register Waste" to begin tracking.',
    noCategory: 'No categorized waste data recorded yet.',
    noProcessing: 'No recycling, composting, or disposal allocations recorded yet.',
    noCompost: 'No compost batches created yet. Click "+ New Compost Batch" to start tracking.',
    noIssues: 'No waste issues reported yet.',
    noTrend: 'Monthly waste trends will appear once waste records are logged.',
    noInsights: 'Register waste and processing activities to view verified utilization insights.',
    lblItemName: 'Waste Item Name *',
    lblCategory: 'Waste Category *',
    lblSourceCrop: 'Source Crop',
    lblCycle: 'Linked Crop Cycle',
    lblHarvest: 'Linked Harvest Record',
    lblDate: 'Recorded Date *',
    lblQty: 'Quantity *',
    lblUnit: 'Unit',
    lblNotes: 'Notes',
    btnSaveWaste: 'Save Waste Record',
    btnCancel: 'Cancel'
  },
  ta: {
    title: 'வேளாண் கழிவு மேலாண்மை',
    subtitle: 'கண்காணி • திருத்து • மறுபயன்பாடு • மறுசுழற்சி • உரமாக்கல்',
    btnAddWaste: '+ கழிவு பதிவு செய்',
    btnAllocate: '+ செயலாக்கம் ஒதுக்கீடு',
    btnNewCompost: '+ புதிய உரத் தொகுதி',
    btnReportIssue: '+ கழிவு சிக்கல் புகார்',
    btnRefresh: 'புதுப்பி',
    btnRetry: 'மீண்டும் முயற்சி',
    kpiGenerated: 'மொத்த கழிவு அளவு',
    kpiRecycled: 'மறுசுழற்சி செய்யப்பட்ட கழிவு',
    kpiCompost: 'உற்பத்தி செய்யப்பட்ட உரம்',
    kpiOther: 'மற்ற பயன்பாடு',
    kpiDisposed: 'அகற்றப்பட்ட கழிவு',
    kpiUtilRate: 'கழிவு பயன்பாட்டு விகிதம்',
    wasteRegistration: 'கழிவு பதிவுகள்',
    wasteDist: 'வகை வாரியான கழிவுப் பிரிவு',
    workflowTitle: 'கழிவு மேலாண்மை செயல்முறை',
    recyclingTitle: 'மறுசுழற்சி & பயன்பாடு',
    utilSummary: 'கழிவு பயன்பாட்டு சுருக்கம்',
    issuesTitle: 'கழிவு சிக்கல் & திருத்தம்',
    compostTitle: 'உர உற்பத்தி',
    trendTitle: 'மாதாந்திர கழிவு போக்கு',
    insightsTitle: 'கழிவு நுண்ணறிவுகள்',
    noWaste: 'வேளாண் கழிவு பதிவுகள் இன்னும் இல்லை. தொடங்க "+ கழிவு பதிவு செய்" என்பதைக் கிளிக்கவும்.',
    noCategory: 'வகை வாரியான கழிவு தரவு இன்னும் இல்லை.',
    noProcessing: 'மறுசுழற்சி, உரமாக்கல் அல்லது அகற்றல் பதிவுகள் இன்னும் இல்லை.',
    noCompost: 'உரத் தொகுதிகள் இன்னும் உருவாக்கப்படவில்லை.',
    noIssues: 'கழிவு சிக்கல்கள் இன்னும் புகாரளிக்கப்படவில்லை.',
    noTrend: 'கழிவு பதிவுகள் சேர்க்கப்பட்டவுடன் மாதாந்திர போக்கு தோன்றும்.',
    noInsights: 'பயன்பாட்டு நுண்ணறிவுகளைப் பார்க்க கழிவுப் பதிவுகளைச் சேர்க்கவும்.',
    lblItemName: 'கழிவு பொருள் பெயர் *',
    lblCategory: 'கழிவு வகை *',
    lblSourceCrop: 'மூலப் பயிர்',
    lblCycle: 'இணைக்கப்பட்ட பயிர் சுழற்சி',
    lblHarvest: 'இணைக்கப்பட்ட அறுவடை பதிவு',
    lblDate: 'பதிவு தேதி *',
    lblQty: 'அளவு *',
    lblUnit: 'அலகு',
    lblNotes: 'குறிப்புகள்',
    btnSaveWaste: 'கழிவு பதிவைச் சேமி',
    btnCancel: 'ரத்து செய்'
  }
};

export default function AgriculturalWasteManagement({ lang = 'en', setLang, onNavigateTab }) {
  const t = TEXT[lang] || TEXT.en;
  const [overview, setOverview] = useState(null);
  const [cycles, setCycles] = useState([]);
  const [harvests, setHarvests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('desc');
  const [processingList, setProcessingList] = useState([]);
  const fetchSeqRef = useRef(0);

  // Modals & Workflows
  const [showAddWaste, setShowAddWaste] = useState(false);
  const [showEditWaste, setShowEditWaste] = useState(false);
  const [showAllocateModal, setShowAllocateModal] = useState(false);
  const [showCompostModal, setShowCompostModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [resolveIssueTarget, setResolveIssueTarget] = useState(null);
  const [detailWaste, setDetailWaste] = useState(null);
  const [detailWasteProcessing, setDetailWasteProcessing] = useState([]);
  const [confirmArchiveWaste, setConfirmArchiveWaste] = useState(false);
  const [archiveReason, setArchiveReason] = useState('');
  const [showProcessingModal, setShowProcessingModal] = useState(false);
  const [confirmCancelProc, setConfirmCancelProc] = useState(null);
  const [detailCompost, setDetailCompost] = useState(null);
  const [compostEditMode, setCompostEditMode] = useState(false);
  const [confirmArchiveCompost, setConfirmArchiveCompost] = useState(false);
  const [formError, setFormError] = useState(null);

  const [wasteForm, setWasteForm] = useState({
    wasteCode: '',
    itemName: '',
    category: 'Crop Residue',
    sourceCrop: '',
    cropCycleId: '',
    harvestRecordId: '',
    recordedDate: new Date().toISOString().slice(0, 10),
    generatedQuantity: '',
    displayUnit: 'kg',
    notes: ''
  });

  const [editWasteForm, setEditWasteForm] = useState({
    _id: '',
    wasteCode: '',
    itemName: '',
    category: 'Crop Residue',
    status: 'Registered',
    sourceCrop: '',
    cropCycleId: '',
    harvestRecordId: '',
    recordedDate: '',
    existingQtyKg: 0,
    allocatedQtyKg: 0,
    generatedQuantity: '',
    displayUnit: 'kg',
    reason: '',
    notes: ''
  });

  const [processForm, setProcessForm] = useState({
    wasteRecordId: '',
    processCategory: 'Composting',
    method: '',
    quantity: '',
    displayUnit: 'kg',
    processedDate: new Date().toISOString().slice(0, 10),
    compostBatchId: '',
    notes: ''
  });

  const [compostForm, setCompostForm] = useState({
    batchCode: '',
    batchName: '',
    startDate: new Date().toISOString().slice(0, 10),
    targetMaturationDays: '14',
    notes: ''
  });

  const [editCompostForm, setEditCompostForm] = useState({
    _id: '',
    batchName: '',
    startDate: '',
    targetMaturationDays: '14',
    status: 'Composting',
    outputCompostKg: '0',
    completedDate: '',
    notes: ''
  });

  const [issueForm, setIssueForm] = useState({
    wasteRecordId: '',
    reportedQtyKg: '',
    reason: ''
  });

  const [resolveIssueForm, setResolveIssueForm] = useState({
    action: 'Corrected',
    correctedQtyKg: '',
    resolvedNote: ''
  });

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}`, 'x-auth-token': token } : {})
    };
  };

  const fetchOverview = useCallback(async () => {
    const seq = ++fetchSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const headers = getAuthHeaders();
      const [ovRes, procRes, cycRes, harRes] = await Promise.all([
        apiFetch(`${API_BASE}/overview`, { headers }),
        apiFetch(`${API_BASE}/processing`, { headers }).catch(() => null),
        apiFetch(CYCLES_URL, { headers }).catch(() => null),
        apiFetch(HARVEST_URL, { headers }).catch(() => null)
      ]);
      const ovJson = await ovRes.json();
      if (seq !== fetchSeqRef.current) return;
      if (!ovRes.ok || !ovJson.success) {
        throw new Error(ovJson.message || `Failed to load waste overview (${ovRes.status})`);
      }
      setOverview(ovJson);
      if (procRes && procRes.ok) {
        const pJson = await procRes.json();
        if (seq === fetchSeqRef.current) {
          setProcessingList(Array.isArray(pJson.processing) ? pJson.processing : []);
        }
      }
      if (cycRes && cycRes.ok) {
        const cJson = await cycRes.json();
        if (seq === fetchSeqRef.current) setCycles(Array.isArray(cJson.cycles) ? cJson.cycles : []);
      }
      if (harRes && harRes.ok) {
        const hJson = await harRes.json();
        if (seq === fetchSeqRef.current) setHarvests(Array.isArray(hJson.records) ? hJson.records : []);
      }
    } catch (err) {
      if (seq === fetchSeqRef.current) {
        setError(formatApiError(err, 'Unable to load waste overview.'));
      }
    } finally {
      if (seq === fetchSeqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const seq = ++fetchSeqRef.current;
    const headers = getAuthHeaders();
    Promise.all([
      apiFetch(`${API_BASE}/overview`, { headers }),
      apiFetch(`${API_BASE}/processing`, { headers }).catch(() => null),
      apiFetch(CYCLES_URL, { headers }).catch(() => null),
      apiFetch(HARVEST_URL, { headers }).catch(() => null)
    ])
      .then(async ([ovRes, procRes, cycRes, harRes]) => {
        const ovJson = await ovRes.json();
        if (seq !== fetchSeqRef.current) return;
        if (!ovRes.ok || !ovJson.success) {
          throw new Error(ovJson.message || `Failed to load waste overview (${ovRes.status})`);
        }
        setOverview(ovJson);
        setError(null);
        if (procRes && procRes.ok) {
          const pJson = await procRes.json();
          if (seq === fetchSeqRef.current) setProcessingList(Array.isArray(pJson.processing) ? pJson.processing : []);
        }
        if (cycRes && cycRes.ok) {
          const cJson = await cycRes.json();
          if (seq === fetchSeqRef.current) setCycles(Array.isArray(cJson.cycles) ? cJson.cycles : []);
        }
        if (harRes && harRes.ok) {
          const hJson = await harRes.json();
          if (seq === fetchSeqRef.current) setHarvests(Array.isArray(hJson.records) ? hJson.records : []);
        }
      })
      .catch((err) => {
        if (seq === fetchSeqRef.current) setError(formatApiError(err, 'Unable to load waste overview.'));
      })
      .finally(() => {
        if (seq === fetchSeqRef.current) setLoading(false);
      });
  }, []);

  const records = useMemo(() => (Array.isArray(overview?.records) ? overview.records : []), [overview]);
  const activeRecords = useMemo(() => records.filter((r) => !r.isArchived && r.status !== 'Archived'), [records]);
  const processingRecords = useMemo(
    () => (processingList.length > 0 ? processingList : (Array.isArray(overview?.processingRecords) ? overview.processingRecords : [])),
    [processingList, overview]
  );
  const compostBatches = useMemo(() => (Array.isArray(overview?.compostBatches) ? overview.compostBatches : []), [overview]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = records.filter((r) => {
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q) {
        const match =
          String(r.itemName || '').toLowerCase().includes(q) ||
          String(r.wasteCode || '').toLowerCase().includes(q) ||
          String(r.sourceCrop || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const cmp = String(a.recordedDate || '').localeCompare(String(b.recordedDate || ''));
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [records, searchQuery, categoryFilter, statusFilter, sortOrder]);

  const allIssues = useMemo(() => {
    const p = overview?.issues?.pending || [];
    const c = overview?.issues?.corrected || [];
    const d = overview?.issues?.dismissed || [];
    return [...p, ...c, ...d];
  }, [overview]);

  const notifySuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg((cur) => (cur === msg ? null : cur)), 4500);
  };

  const apiJson = async (url, options = {}, fallbackErr = 'Request failed.') => {
    const res = await apiFetch(url, { headers: getAuthHeaders(), ...options });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || `${fallbackErr} (${res.status})`);
    }
    return json;
  };

  const openWasteDetails = async (rec) => {
    setFormError(null);
    setConfirmArchiveWaste(false);
    setArchiveReason('');
    setDetailWaste(rec);
    setDetailWasteProcessing([]);
    try {
      const data = await apiJson(`${API_BASE}/records/${rec._id}`, {}, 'Failed to load waste details');
      if (data.record) {
        setDetailWaste((cur) => (cur && cur._id === rec._id ? data.record : cur));
      }
      if (Array.isArray(data.processing)) setDetailWasteProcessing(data.processing);
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to load waste details.'));
    }
  };

  const openEditWaste = (rec) => {
    setFormError(null);
    setEditWasteForm({
      _id: rec._id,
      wasteCode: rec.wasteCode || '',
      itemName: rec.itemName || '',
      category: rec.category || 'Crop Residue',
      status: rec.status || 'Registered',
      sourceCrop: rec.sourceCrop || '',
      cropCycleId: rec.cropCycleId || '',
      harvestRecordId: rec.harvestRecordId || '',
      recordedDate: rec.recordedDate || new Date().toISOString().slice(0, 10),
      existingQtyKg: Number(rec.generatedQuantityKg || 0),
      allocatedQtyKg: Number(rec.allocatedQuantityKg || 0),
      generatedQuantity: String(rec.generatedQuantityKg ?? ''),
      displayUnit: 'kg',
      reason: '',
      notes: rec.notes || ''
    });
    setDetailWaste(null);
    setShowEditWaste(true);
  };

  const openAllocateModal = (preselectId = '') => {
    setFormError(null);
    const candidate = preselectId
      ? activeRecords.find((r) => r._id === preselectId)
      : activeRecords.find((r) => (r.availableQuantityKg || 0) > 0) || activeRecords[0];
    setProcessForm({
      wasteRecordId: candidate?._id || '',
      processCategory: 'Composting',
      method: '',
      quantity: '',
      displayUnit: 'kg',
      processedDate: new Date().toISOString().slice(0, 10),
      compostBatchId: '',
      notes: ''
    });
    setShowAllocateModal(true);
  };

  const openCompostDetails = async (batch) => {
    setFormError(null);
    setCompostEditMode(false);
    setConfirmArchiveCompost(false);
    setDetailCompost(batch);
    setEditCompostForm({
      _id: batch._id,
      batchName: batch.batchName || '',
      startDate: batch.startDate || '',
      targetMaturationDays: String(batch.targetMaturationDays || 14),
      status: batch.status === 'Archived' ? 'Completed' : (batch.status || 'Composting'),
      outputCompostKg: String(batch.outputCompostKg ?? 0),
      completedDate: batch.completedDate || new Date().toISOString().slice(0, 10),
      notes: batch.notes || ''
    });
    try {
      const data = await apiJson(`${API_BASE}/compost/${batch._id}`, {}, 'Failed to load compost batch');
      if (data.compostBatch) {
        const b = data.compostBatch;
        setDetailCompost((cur) => (cur && cur._id === batch._id ? b : cur));
        setEditCompostForm({
          _id: b._id,
          batchName: b.batchName || '',
          startDate: b.startDate || '',
          targetMaturationDays: String(b.targetMaturationDays || 14),
          status: b.status === 'Archived' ? 'Completed' : (b.status || 'Composting'),
          outputCompostKg: String(b.outputCompostKg ?? 0),
          completedDate: b.completedDate || new Date().toISOString().slice(0, 10),
          notes: b.notes || ''
        });
      }
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to load compost batch details.'));
    }
  };

  const openResolveIssue = (iss) => {
    setFormError(null);
    setResolveIssueTarget(iss);
    setResolveIssueForm({
      action: 'Corrected',
      correctedQtyKg: String(iss.reportedQtyKg || ''),
      resolvedNote: ''
    });
  };

  const handleSaveWaste = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    const qty = Number(wasteForm.generatedQuantity);
    if (!wasteForm.itemName.trim()) {
      setFormError(lang === 'ta' ? 'கழிவு பெயர் அவசியம்.' : 'Waste item name is required.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setFormError(lang === 'ta' ? 'அளவு 0-ஐ விட அதிகமாக இருக்க வேண்டும்.' : 'Quantity must be a positive finite number.');
      return;
    }
    setSubmitting(true);
    try {
      await apiJson(`${API_BASE}/records`, {
        method: 'POST',
        body: JSON.stringify({
          ...(wasteForm.wasteCode.trim() ? { wasteCode: wasteForm.wasteCode.trim().toUpperCase() } : {}),
          itemName: wasteForm.itemName.trim(),
          category: wasteForm.category,
          sourceCrop: wasteForm.sourceCrop.trim(),
          cropCycleId: wasteForm.cropCycleId || null,
          harvestRecordId: wasteForm.harvestRecordId || null,
          recordedDate: wasteForm.recordedDate,
          generatedQuantity: qty,
          displayUnit: wasteForm.displayUnit,
          notes: wasteForm.notes.trim()
        })
      }, 'Failed to register waste');
      setShowAddWaste(false);
      setWasteForm({
        wasteCode: '', itemName: '', category: 'Crop Residue', sourceCrop: '', cropCycleId: '', harvestRecordId: '',
        recordedDate: new Date().toISOString().slice(0, 10), generatedQuantity: '', displayUnit: 'kg', notes: ''
      });
      notifySuccess(lang === 'ta' ? 'கழிவு வெற்றிகரமாக பதிவு செய்யப்பட்டது.' : 'Waste record registered.');
      await fetchOverview();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to register waste.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateWaste = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    const qty = Number(editWasteForm.generatedQuantity);
    const factor = UNIT_FACTOR[editWasteForm.displayUnit] || 1;
    const nextKg = Math.round(qty * factor * 100) / 100;
    if (!editWasteForm.itemName.trim()) {
      setFormError(lang === 'ta' ? 'கழிவு பெயர் அவசியம்.' : 'Waste item name is required.');
      return;
    }
    if (!Number.isFinite(nextKg) || nextKg <= 0) {
      setFormError(lang === 'ta' ? 'அளவு 0-ஐ விட அதிகமாக இருக்க வேண்டும்.' : 'Quantity must be positive.');
      return;
    }
    if (nextKg < editWasteForm.allocatedQtyKg) {
      setFormError(`Cannot reduce quantity (${nextKg} kg) below active allocations (${editWasteForm.allocatedQtyKg} kg).`);
      return;
    }
    if (nextKg !== editWasteForm.existingQtyKg && !editWasteForm.reason.trim()) {
      setFormError(lang === 'ta' ? 'அளவை மாற்ற காரணம் அவசியம்.' : 'A reason is required when modifying generated quantity.');
      return;
    }
    setSubmitting(true);
    try {
      await apiJson(`${API_BASE}/records/${editWasteForm._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          itemName: editWasteForm.itemName.trim(),
          category: editWasteForm.category,
          status: editWasteForm.status,
          sourceCrop: editWasteForm.sourceCrop.trim(),
          cropCycleId: editWasteForm.cropCycleId || null,
          harvestRecordId: editWasteForm.harvestRecordId || null,
          recordedDate: editWasteForm.recordedDate,
          generatedQuantity: qty,
          displayUnit: editWasteForm.displayUnit,
          ...(editWasteForm.reason.trim() ? { reason: editWasteForm.reason.trim() } : {}),
          notes: editWasteForm.notes.trim()
        })
      }, 'Failed to update waste record');
      setShowEditWaste(false);
      notifySuccess(lang === 'ta' ? 'கழிவு பதிவு புதுப்பிக்கப்பட்டது.' : 'Waste record updated.');
      await fetchOverview();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to update waste record.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveWaste = async () => {
    if (!detailWaste || submitting) return;
    setFormError(null);
    setSubmitting(true);
    try {
      await apiJson(`${API_BASE}/records/${detailWaste._id}/archive`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: archiveReason.trim() || 'Farmer archived waste record' })
      }, 'Failed to archive waste record');
      setConfirmArchiveWaste(false);
      setDetailWaste(null);
      notifySuccess(lang === 'ta' ? 'கழிவு பதிவு காப்பகப்படுத்தப்பட்டது.' : 'Waste record archived.');
      await fetchOverview();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to archive waste record.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateProcessing = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    const selectedWaste = activeRecords.find((r) => r._id === processForm.wasteRecordId);
    if (!selectedWaste) {
      setFormError(lang === 'ta' ? 'செயலாக்கத்திற்கு கழிவு பதிவைத் தேர்ந்தெடுக்கவும்.' : 'Please select an active waste record.');
      return;
    }
    const qty = Number(processForm.quantity);
    const qtyKg = Math.round(qty * (UNIT_FACTOR[processForm.displayUnit] || 1) * 100) / 100;
    if (!Number.isFinite(qtyKg) || qtyKg <= 0) {
      setFormError(lang === 'ta' ? 'செயலாக்க அளவு 0-ஐ விட அதிகமாக இருக்க வேண்டும்.' : 'Processing quantity must be positive and finite.');
      return;
    }
    if (qtyKg > Number(selectedWaste.availableQuantityKg || 0)) {
      setFormError(`Allocation (${qtyKg} kg) exceeds available quantity (${selectedWaste.availableQuantityKg} kg).`);
      return;
    }
    if (!processForm.method.trim()) {
      setFormError(lang === 'ta' ? 'செயலாக்க முறை அவசியம்.' : 'Processing method is required.');
      return;
    }
    setSubmitting(true);
    try {
      await apiJson(`${API_BASE}/processing`, {
        method: 'POST',
        body: JSON.stringify({
          wasteRecordId: processForm.wasteRecordId,
          processCategory: processForm.processCategory,
          method: processForm.method.trim(),
          quantity: qty,
          displayUnit: processForm.displayUnit,
          processedDate: processForm.processedDate,
          compostBatchId: processForm.processCategory === 'Composting' && processForm.compostBatchId ? processForm.compostBatchId : null,
          notes: processForm.notes.trim()
        })
      }, 'Failed to allocate processing');
      setShowAllocateModal(false);
      notifySuccess(lang === 'ta' ? 'கழிவு செயலாக்க ஒதுக்கீடு சேமிக்கப்பட்டது.' : 'Waste processing allocation created.');
      await fetchOverview();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to allocate waste processing.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelProcessing = async () => {
    if (!confirmCancelProc || submitting) return;
    setFormError(null);
    setSubmitting(true);
    try {
      await apiJson(`${API_BASE}/processing/${confirmCancelProc._id}/cancel`, { method: 'PATCH' }, 'Failed to cancel processing allocation');
      setConfirmCancelProc(null);
      notifySuccess(lang === 'ta' ? 'செயலாக்க ஒதுக்கீடு ரத்து செய்யப்பட்டு அளவு விடுவிக்கப்பட்டது.' : 'Processing allocation cancelled and quantity released.');
      await fetchOverview();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to cancel processing allocation.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveCompost = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    const days = Number(compostForm.targetMaturationDays);
    if (!compostForm.batchName.trim()) {
      setFormError(lang === 'ta' ? 'தொகுதி பெயர் அவசியம்.' : 'Batch name is required.');
      return;
    }
    if (!Number.isFinite(days) || days < 1) {
      setFormError('Maturation days must be at least 1.');
      return;
    }
    setSubmitting(true);
    try {
      await apiJson(`${API_BASE}/compost`, {
        method: 'POST',
        body: JSON.stringify({
          ...(compostForm.batchCode.trim() ? { batchCode: compostForm.batchCode.trim().toUpperCase() } : {}),
          batchName: compostForm.batchName.trim(),
          startDate: compostForm.startDate,
          targetMaturationDays: Math.round(days),
          notes: compostForm.notes.trim()
        })
      }, 'Failed to create compost batch');
      setShowCompostModal(false);
      setCompostForm({ batchCode: '', batchName: '', startDate: new Date().toISOString().slice(0, 10), targetMaturationDays: '14', notes: '' });
      notifySuccess(lang === 'ta' ? 'புதிய உரத் தொகுதி உருவாக்கப்பட்டது.' : 'Compost batch created.');
      await fetchOverview();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to create compost batch.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateCompost = async (e, forceComplete = false) => {
    if (e) e.preventDefault();
    if (submitting) return;
    setFormError(null);
    const days = Number(editCompostForm.targetMaturationDays);
    const outKg = Number(editCompostForm.outputCompostKg);
    const nextStatus = forceComplete ? 'Completed' : editCompostForm.status;
    if (!editCompostForm.batchName.trim()) {
      setFormError('Batch name is required.');
      return;
    }
    if (!Number.isFinite(days) || days < 1) {
      setFormError('Target maturation days must be at least 1.');
      return;
    }
    if (!Number.isFinite(outKg) || outKg < 0) {
      setFormError('Output compost quantity must be a non-negative finite number.');
      return;
    }
    if (nextStatus === 'Completed' && !editCompostForm.completedDate) {
      setFormError('Completion date is required when completing a compost batch.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await apiJson(`${API_BASE}/compost/${editCompostForm._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          batchName: editCompostForm.batchName.trim(),
          startDate: editCompostForm.startDate,
          targetMaturationDays: Math.round(days),
          outputCompostKg: outKg,
          status: nextStatus,
          completedDate: nextStatus === 'Completed' ? editCompostForm.completedDate : (editCompostForm.completedDate || null),
          notes: editCompostForm.notes.trim()
        })
      }, 'Failed to update compost batch');
      if (data.compostBatch) setDetailCompost(data.compostBatch);
      setCompostEditMode(false);
      notifySuccess(nextStatus === 'Completed'
        ? (lang === 'ta' ? 'உரத் தொகுதி முடிக்கப்பட்டது.' : 'Compost batch completed.')
        : (lang === 'ta' ? 'உரத் தொகுதி புதுப்பிக்கப்பட்டது.' : 'Compost batch updated.'));
      await fetchOverview();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to update compost batch.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveCompost = async () => {
    if (!detailCompost || submitting) return;
    setFormError(null);
    setSubmitting(true);
    try {
      await apiJson(`${API_BASE}/compost/${detailCompost._id}/archive`, { method: 'PATCH' }, 'Failed to archive compost batch');
      setConfirmArchiveCompost(false);
      setDetailCompost(null);
      notifySuccess(lang === 'ta' ? 'உரத் தொகுதி காப்பகப்படுத்தப்பட்டது.' : 'Compost batch archived.');
      await fetchOverview();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to archive compost batch.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportIssue = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    const qty = Number(issueForm.reportedQtyKg);
    if (!issueForm.wasteRecordId) {
      setFormError('Please select a waste record.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setFormError('Reported quantity must be a positive number.');
      return;
    }
    if (!issueForm.reason.trim()) {
      setFormError('Reason is required.');
      return;
    }
    setSubmitting(true);
    try {
      await apiJson(`${API_BASE}/records/${issueForm.wasteRecordId}/issues`, {
        method: 'POST',
        body: JSON.stringify({
          reportedQtyKg: qty,
          reason: issueForm.reason.trim()
        })
      }, 'Failed to report waste issue');
      setShowIssueModal(false);
      setIssueForm({ wasteRecordId: '', reportedQtyKg: '', reason: '' });
      notifySuccess(lang === 'ta' ? 'கழிவு சிக்கல் பதிவு செய்யப்பட்டது.' : 'Waste issue reported for review.');
      await fetchOverview();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to report waste issue.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveIssue = async (e) => {
    e.preventDefault();
    if (!resolveIssueTarget || submitting) return;
    setFormError(null);
    if (resolveIssueForm.action === 'Corrected') {
      const qty = Number(resolveIssueForm.correctedQtyKg);
      if (!Number.isFinite(qty) || qty <= 0) {
        setFormError('Corrected quantity must be a positive finite number.');
        return;
      }
    }
    setSubmitting(true);
    try {
      await apiJson(`${API_BASE}/records/${resolveIssueTarget.wasteRecordId}/issues/${resolveIssueTarget.issueCode}`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: resolveIssueForm.action,
          ...(resolveIssueForm.action === 'Corrected' ? { correctedQtyKg: Number(resolveIssueForm.correctedQtyKg) } : {}),
          resolvedNote: resolveIssueForm.resolvedNote.trim()
        })
      }, 'Failed to resolve waste issue');
      setResolveIssueTarget(null);
      notifySuccess(lang === 'ta' ? 'கழிவு சிக்கல் தீர்க்கப்பட்டது.' : `Issue ${resolveIssueTarget.issueCode} marked ${resolveIssueForm.action}.`);
      await fetchOverview();
    } catch (err) {
      setFormError(formatApiError(err, 'Failed to resolve waste issue.'));
    } finally {
      setSubmitting(false);
    }
  };

  const kpis = overview?.kpis || {};
  const catDist = Array.isArray(overview?.categoryDistribution) ? overview.categoryDistribution : [];
  const procDist = overview?.processingDistribution || {};
  const statusCounts = overview?.wasteStatusCounts || {};
  const monthlyTrend = Array.isArray(overview?.monthlyTrend) ? overview.monthlyTrend : [];
  const insights = overview?.insights || {};

  const donutC = 2 * Math.PI * 52;
  const maxTrendKg = Math.max(100, ...monthlyTrend.map((m) => Math.max(m.generatedKg || 0, m.utilizedKg || 0)));

  return (
    <section className="aw-wrapper" aria-label={t.title}>
      {/* STANDALONE TOP BANNER */}
      <div className="aw-banner-shell">
        <img
          src="/waste_management_banner.png"
          alt={`${t.title} — ${t.subtitle}`}
          className="aw-banner-img"
        />
      </div>

      {/* HEADER & ACTION CONTROLS */}
      <header className="aw-hero">
        <div className="aw-hero-left">
          <div className="aw-hero-icon" aria-hidden="true">♻️</div>
          <div>
            <h1 className="aw-hero-title">{t.title}</h1>
            <p className="aw-hero-sub">{t.subtitle}</p>
            <span className="aw-date-pill">
              📅 {new Date().toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </div>
        <div className="aw-hero-actions">
          {typeof setLang === 'function' && (
            <button
              type="button"
              className="aw-btn-ghost"
              onClick={() => setLang(lang === 'ta' ? 'en' : 'ta')}
            >
              🌐 {lang === 'ta' ? 'English' : 'தமிழ்'}
            </button>
          )}
          <button type="button" className="aw-btn-primary" onClick={() => { setFormError(null); setShowAddWaste(true); }}>
            {t.btnAddWaste}
          </button>
          <button type="button" className="aw-btn-ghost" onClick={() => openAllocateModal()} disabled={activeRecords.length === 0}>
            {t.btnAllocate}
          </button>
          <button type="button" className="aw-btn-ghost" onClick={() => { setFormError(null); setShowCompostModal(true); }}>
            {t.btnNewCompost}
          </button>
          <button type="button" className="aw-btn-ghost" onClick={fetchOverview} disabled={loading}>
            🔄 {t.btnRefresh}
          </button>
        </div>
      </header>

      {/* BANNERS */}
      {error && (
        <div role="alert" className="aw-alert aw-alert-error">
          <span>⚠️ {error}</span>
          <button type="button" className="aw-btn-ghost" onClick={fetchOverview}>{t.btnRetry}</button>
        </div>
      )}
      {successMsg && (
        <div role="status" className="aw-alert aw-alert-success">
          <span>✅ {successMsg}</span>
        </div>
      )}

      {/* 6 KPI CARDS */}
      <div className="aw-kpi-grid">
        <div className="aw-kpi-card">
          <div className="aw-kpi-icon">🌱</div>
          <div>
            <div className="aw-kpi-val">{loading && !overview ? '...' : formatKg(kpis.totalWasteGeneratedKg)}</div>
            <div className="aw-kpi-lbl">{t.kpiGenerated}</div>
          </div>
        </div>
        <div className="aw-kpi-card">
          <div className="aw-kpi-icon">♻️</div>
          <div>
            <div className="aw-kpi-val">{loading && !overview ? '...' : formatKg(kpis.totalWasteRecycledKg)}</div>
            <div className="aw-kpi-lbl">{t.kpiRecycled}</div>
            {kpis.recycledPct !== null && kpis.recycledPct !== undefined && (
              <div className="aw-kpi-sub">{kpis.recycledPct}%</div>
            )}
          </div>
        </div>
        <div className="aw-kpi-card">
          <div className="aw-kpi-icon">🪴</div>
          <div>
            <div className="aw-kpi-val">{loading && !overview ? '...' : formatKg(kpis.totalCompostProducedKg)}</div>
            <div className="aw-kpi-lbl">{t.kpiCompost}</div>
          </div>
        </div>
        <div className="aw-kpi-card">
          <div className="aw-kpi-icon">🔄</div>
          <div>
            <div className="aw-kpi-val">{loading && !overview ? '...' : formatKg(kpis.totalOtherUtilizationKg)}</div>
            <div className="aw-kpi-lbl">{t.kpiOther}</div>
          </div>
        </div>
        <div className="aw-kpi-card">
          <div className="aw-kpi-icon">🗑️</div>
          <div>
            <div className="aw-kpi-val">{loading && !overview ? '...' : formatKg(kpis.totalDisposedKg)}</div>
            <div className="aw-kpi-lbl">{t.kpiDisposed}</div>
            {kpis.disposedPct !== null && kpis.disposedPct !== undefined && (
              <div className="aw-kpi-sub">{kpis.disposedPct}%</div>
            )}
          </div>
        </div>
        <div className="aw-kpi-card">
          <div className="aw-kpi-icon">📈</div>
          <div>
            <div className="aw-kpi-val">
              {loading && !overview ? '...' : (kpis.wasteUtilizationRatePct !== null && kpis.wasteUtilizationRatePct !== undefined ? `${kpis.wasteUtilizationRatePct}%` : 'N/A')}
            </div>
            <div className="aw-kpi-lbl">{t.kpiUtilRate}</div>
          </div>
        </div>
      </div>

      {/* MAIN 3-COLUMN GRID */}
      <div className="aw-grid-main">
        {/* LEFT: WASTE REGISTRATION + RECYCLING & UTILIZATION */}
        <div className="aw-col-stack">
          <article className="aw-card">
            <div className="aw-card-hdr">
              <h2 className="aw-card-title">📋 {t.wasteRegistration}</h2>
              <button type="button" className="aw-btn-primary" style={{ padding: '4px 10px', fontSize: '11.5px' }} onClick={() => { setFormError(null); setShowAddWaste(true); }}>
                {t.btnAddWaste}
              </button>
            </div>
            <div className="aw-filter-row">
              <input
                type="search"
                className="aw-input"
                style={{ flex: '1 1 130px' }}
                placeholder={lang === 'ta' ? 'பொருள் / குறியீடு தேடுக...' : 'Search item or code...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <select className="aw-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="all">{lang === 'ta' ? 'அனைத்து வகைகள்' : 'All Categories'}</option>
                {WASTE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select className="aw-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">{lang === 'ta' ? 'அனைத்து நிலைகள்' : 'All Statuses'}</option>
                {WASTE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select className="aw-select" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
                <option value="desc">{lang === 'ta' ? 'புதியது முதலில்' : 'Newest First'}</option>
                <option value="asc">{lang === 'ta' ? 'பழையது முதலில்' : 'Oldest First'}</option>
              </select>
            </div>

            {filteredRecords.length > 0 ? (
              <div className="aw-list">
                {filteredRecords.slice(0, 6).map((rec) => (
                  <div key={rec._id} className="aw-item">
                    <div className="aw-item-left">
                      <div className="aw-thumb">
                        <CropImage cropName={rec.sourceCrop || rec.itemName} lang={lang} style={{ width: '100%', height: '100%' }} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13.5px', fontWeight: '800', color: '#14532D' }}>{rec.itemName}</div>
                        <div style={{ fontSize: '11px', color: '#64756A' }}>
                          {rec.category}{rec.sourceCrop ? ` • ${rec.sourceCrop}` : ''} • {rec.wasteCode}
                        </div>
                        <div style={{ fontSize: '11px', color: '#15803D', fontWeight: '600' }}>
                          📅 {rec.recordedDate} • Alloc: {formatKg(rec.allocatedQuantityKg)} • Avail: {formatKg(rec.availableQuantityKg)}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                      <span className="aw-badge aw-badge-green">{formatKg(rec.generatedQuantityKg)}</span>
                      <span className={statusBadge(rec.status)}>{rec.status}</span>
                      <button type="button" className="aw-btn-ghost" style={{ padding: '2px 8px', fontSize: '11px' }} onClick={() => openWasteDetails(rec)}>
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="aw-empty">{t.noWaste}</div>
            )}
          </article>

          <article className="aw-card">
            <div className="aw-card-hdr">
              <h2 className="aw-card-title">♻️ {t.recyclingTitle}</h2>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button type="button" className="aw-btn-primary" style={{ padding: '4px 10px', fontSize: '11.5px' }} disabled={activeRecords.length === 0} onClick={() => openAllocateModal()}>
                  {t.btnAllocate}
                </button>
                <button type="button" className="aw-btn-ghost" style={{ padding: '4px 10px', fontSize: '11.5px' }} onClick={() => { setFormError(null); setConfirmCancelProc(null); setShowProcessingModal(true); }}>
                  View Details ({processingRecords.length})
                </button>
              </div>
            </div>

            {processingRecords.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
                <div className="aw-workflow-box">♻️ Recycling<br /><strong>{formatKg(procDist.recyclingKg)}</strong></div>
                <div className="aw-workflow-box">🪴 Composting<br /><strong>{formatKg(procDist.compostingInputKg)}</strong></div>
                <div className="aw-workflow-box">🔄 Other Use<br /><strong>{formatKg(procDist.otherUtilizationKg)}</strong></div>
                <div className="aw-workflow-box">🗑️ Disposal<br /><strong>{formatKg(procDist.disposalKg)}</strong></div>
              </div>
            ) : (
              <div className="aw-empty">{t.noProcessing}</div>
            )}
          </article>
        </div>

        {/* CENTER: CATEGORY DISTRIBUTION + WASTE ISSUES & CORRECTION */}
        <div className="aw-col-stack">
          <article className="aw-card">
            <div className="aw-card-hdr">
              <h2 className="aw-card-title">📊 {t.wasteDist}</h2>
            </div>

            {(kpis.totalWasteGeneratedKg || 0) > 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <svg width="136" height="136" viewBox="0 0 136 136" aria-label={t.wasteDist}>
                  <circle cx="68" cy="68" r="52" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="14" />
                  {(() => {
                    let offset = 0;
                    return catDist.map((c) => {
                      const pct = c.pct || 0;
                      const dash = (pct / 100) * donutC;
                      const el = (
                        <circle
                          key={c.category}
                          cx="68" cy="68" r="52" fill="none"
                          stroke={CATEGORY_COLORS[c.category] || '#22c55e'}
                          strokeWidth="14"
                          strokeDasharray={`${dash} ${donutC}`}
                          strokeDashoffset={-offset}
                          transform="rotate(-90 68 68)"
                        />
                      );
                      offset += dash;
                      return el;
                    });
                  })()}
                  <text x="68" y="65" textAnchor="middle" fill="#14532D" fontSize="14" fontWeight="800">
                    {formatKg(kpis.totalWasteGeneratedKg)}
                  </text>
                  <text x="68" y="81" textAnchor="middle" fill="#64756A" fontSize="10">
                    Total Waste
                  </text>
                </svg>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', flex: 1, fontSize: '12px' }}>
                  {catDist.map((c) => (
                    <div key={c.category} style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
                      <span>
                        <span style={{ display: 'inline-block', width: '9px', height: '9px', borderRadius: '50%', background: CATEGORY_COLORS[c.category], marginRight: '6px' }} />
                        {c.category}
                      </span>
                      <strong>{formatKg(c.quantityKg)} ({c.pct ?? 0}%)</strong>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="aw-empty">{t.noCategory}</div>
            )}
          </article>

          <article className="aw-card">
            <div className="aw-card-hdr">
              <h2 className="aw-card-title">⚠️ {t.issuesTitle}</h2>
              <button
                type="button"
                className="aw-btn-primary"
                style={{ padding: '4px 10px', fontSize: '11.5px' }}
                disabled={activeRecords.length === 0}
                onClick={() => {
                  setFormError(null);
                  setIssueForm({ wasteRecordId: activeRecords[0]?._id || '', reportedQtyKg: activeRecords[0]?.generatedQuantityKg || '', reason: '' });
                  setShowIssueModal(true);
                }}
              >
                {t.btnReportIssue}
              </button>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <span className="aw-badge aw-badge-amber">Pending: {overview?.issues?.pending?.length || 0}</span>
              <span className="aw-badge aw-badge-green">Corrected: {overview?.issues?.corrected?.length || 0}</span>
              <span className="aw-badge aw-badge-slate">Dismissed: {overview?.issues?.dismissed?.length || 0}</span>
            </div>

            {allIssues.length > 0 ? (
              <div className="aw-table-wrap">
                <table className="aw-table">
                  <thead>
                    <tr>
                      <th>Issue ID</th>
                      <th>Item</th>
                      <th>Reported</th>
                      <th>Corrected</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allIssues.slice(0, 8).map((iss) => (
                      <tr key={`${iss.wasteRecordId}-${iss.issueCode}`}>
                        <td><strong>{iss.issueCode}</strong></td>
                        <td>{iss.itemName}</td>
                        <td>{formatKg(iss.reportedQtyKg)}</td>
                        <td>{iss.correctedQtyKg ? formatKg(iss.correctedQtyKg) : '—'}</td>
                        <td><span className={statusBadge(iss.status)}>{iss.status}</span></td>
                        <td>
                          {iss.status === 'Under Review' ? (
                            <button type="button" className="aw-btn-ghost" style={{ padding: '2px 8px', fontSize: '11px' }} onClick={() => openResolveIssue(iss)}>
                              Resolve
                            </button>
                          ) : (
                            <button type="button" className="aw-btn-ghost" style={{ padding: '2px 8px', fontSize: '11px' }} onClick={() => openResolveIssue(iss)}>
                              Details
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="aw-empty">{t.noIssues}</div>
            )}
          </article>
        </div>

        {/* RIGHT: WORKFLOW + COMPOST PRODUCTION */}
        <div className="aw-col-stack">
          <article className="aw-card">
            <div className="aw-card-hdr">
              <h2 className="aw-card-title">⚙️ {t.workflowTitle}</h2>
            </div>
            <div className="aw-workflow-steps">
              {['Registered', 'Categorized', 'In Processing', 'Utilized', 'Disposed', 'Archived'].map((st) => (
                <div key={st} className="aw-workflow-box">
                  <div style={{ fontSize: '16px', fontWeight: '800', color: '#14532D' }}>{statusCounts[st] || 0}</div>
                  <div style={{ color: '#64756A', fontSize: '11px' }}>{st}</div>
                </div>
              ))}
            </div>
          </article>

          <article className="aw-card">
            <div className="aw-card-hdr">
              <h2 className="aw-card-title">🪴 {t.compostTitle}</h2>
              <button type="button" className="aw-btn-ghost" style={{ padding: '4px 10px', fontSize: '11.5px' }} onClick={() => { setFormError(null); setShowCompostModal(true); }}>
                {t.btnNewCompost}
              </button>
            </div>

            {compostBatches.length > 0 ? (
              <div className="aw-list">
                {compostBatches.slice(0, 4).map((b) => (
                  <div key={b._id} className="aw-item">
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: '#14532D' }}>{b.batchName} ({b.batchCode})</div>
                      <div style={{ fontSize: '11px', color: '#64756A' }}>
                        Start: {b.startDate} • Target: {b.targetMaturationDays}d
                      </div>
                      <div style={{ fontSize: '11px', color: '#15803D', fontWeight: '600' }}>
                        Input: {formatKg(b.inputWasteKg)} → Output: {formatKg(b.outputCompostKg)} ({b.conversionRatePct !== null ? `${b.conversionRatePct}%` : 'N/A'})
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                      <span className={statusBadge(b.status)}>{b.status}</span>
                      <button type="button" className="aw-btn-ghost" style={{ padding: '2px 8px', fontSize: '11px' }} onClick={() => openCompostDetails(b)}>
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="aw-empty">{t.noCompost}</div>
            )}
          </article>
        </div>
      </div>

      {/* BOTTOM 3-COLUMN: UTILIZATION SUMMARY + MONTHLY TREND + INSIGHTS */}
      <div className="aw-grid-bottom">
        <article className="aw-card">
          <div className="aw-card-hdr">
            <h2 className="aw-card-title">📊 {t.utilSummary}</h2>
          </div>
          {(kpis.totalWasteGeneratedKg || 0) > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px' }}>
              {[
                ['Composting Input', procDist.compostingInputKg, procDist.compostingPct, '#22c55e'],
                ['Recycled', procDist.recyclingKg, procDist.recyclingPct, '#38bdf8'],
                ['Other Utilization', procDist.otherUtilizationKg, procDist.otherUtilizationPct, '#f59e0b'],
                ['Disposed', procDist.disposalKg, procDist.disposalPct, '#f87171']
              ].map(([lbl, kg, pct, col]) => (
                <div key={lbl} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{lbl}</span>
                    <strong>{formatKg(kg)} ({pct ?? 0}%)</strong>
                  </div>
                  <div className="aw-bar-track">
                    <div className="aw-bar-fill" style={{ width: `${Math.min(100, pct || 0)}%`, background: col }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="aw-empty">{t.noProcessing}</div>
          )}
        </article>

        <article className="aw-card">
          <div className="aw-card-hdr">
            <h2 className="aw-card-title">📈 {t.trendTitle}</h2>
          </div>
          {monthlyTrend.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <svg viewBox="0 0 360 150" style={{ width: '100%', height: '150px' }} aria-label={t.trendTitle}>
                {monthlyTrend.map((m, idx) => {
                  const barW = Math.min(34, Math.floor(280 / monthlyTrend.length));
                  const step = 300 / monthlyTrend.length;
                  const x = 35 + idx * step + (step - barW) / 2;
                  const hGen = Math.max(4, Math.round((m.generatedKg / maxTrendKg) * 95));
                  const hUtil = Math.max(4, Math.round((m.utilizedKg / maxTrendKg) * 95));
                  return (
                    <g key={m.month}>
                      <rect x={x} y={115 - hGen} width={barW * 0.48} height={hGen} rx="3" fill="#22c55e" />
                      <rect x={x + barW * 0.52} y={115 - hUtil} width={barW * 0.48} height={hUtil} rx="3" fill="#38bdf8" />
                      <text x={x + barW / 2} y="135" textAnchor="middle" fill="#64756A" fontSize="10">{m.month}</text>
                    </g>
                  );
                })}
              </svg>
              <div style={{ display: 'flex', gap: '16px', fontSize: '11.5px', justifyContent: 'center' }}>
                <span>🟢 Generated (kg)</span>
                <span>🔵 Utilized (kg)</span>
              </div>
            </div>
          ) : (
            <div className="aw-empty">{t.noTrend}</div>
          )}
        </article>

        <article className="aw-card">
          <div className="aw-card-hdr">
            <h2 className="aw-card-title">💡 {t.insightsTitle}</h2>
          </div>
          {records.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12.5px' }}>
              <div>🌾 <strong>Most Generated Waste:</strong> {insights.mostGeneratedWaste ? `${insights.mostGeneratedWaste.itemName} (${insights.mostGeneratedWaste.pct ?? 0}%)` : 'N/A'}</div>
              <div>♻️ <strong>Highest Utilization Pathway:</strong> {insights.highestUtilizationPathway ? `${insights.highestUtilizationPathway.pathway} (${insights.highestUtilizationPathway.pct ?? 0}%)` : 'N/A'}</div>
              <div>🪴 <strong>Total Compost Produced:</strong> {formatKg(insights.totalCompostProducedKg)}</div>
              <div>📈 <strong>Utilization Rate:</strong> {insights.wasteUtilizationRatePct !== null && insights.wasteUtilizationRatePct !== undefined ? `${insights.wasteUtilizationRatePct}%` : 'N/A'}</div>
              {typeof onNavigateTab === 'function' && (
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                  <button type="button" className="aw-btn-ghost" style={{ padding: '4px 9px', fontSize: '11.5px' }} onClick={() => onNavigateTab('calendar')}>
                    📆 Crop Calendar
                  </button>
                  <button type="button" className="aw-btn-ghost" style={{ padding: '4px 9px', fontSize: '11.5px' }} onClick={() => onNavigateTab('harvest')}>
                    🌾 Harvest Mgmt
                  </button>
                  <button type="button" className="aw-btn-ghost" style={{ padding: '4px 9px', fontSize: '11.5px' }} onClick={() => onNavigateTab('report')}>
                    📄 Smart Report
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="aw-empty">{t.noInsights}</div>
          )}
        </article>
      </div>

      {/* MODAL: REGISTER WASTE */}
      {showAddWaste && (
        <div className="aw-modal-backdrop" role="dialog" aria-modal="true" aria-label={t.btnAddWaste}>
          <form className="aw-modal" onSubmit={handleSaveWaste}>
            <div className="aw-card-hdr">
              <h3 className="aw-card-title">♻️ {t.btnAddWaste}</h3>
              <button type="button" className="aw-btn-ghost" onClick={() => setShowAddWaste(false)}>✕</button>
            </div>
            {formError && <div className="aw-alert aw-alert-error">⚠️ {formError}</div>}
            <div className="aw-form-grid">
              <label className="aw-field">
                {t.lblItemName}
                <input className="aw-input" required value={wasteForm.itemName} onChange={(e) => setWasteForm({ ...wasteForm, itemName: e.target.value })} placeholder="e.g. Paddy Straw" />
              </label>
              <label className="aw-field">
                Waste Code (Optional)
                <input className="aw-input" value={wasteForm.wasteCode} onChange={(e) => setWasteForm({ ...wasteForm, wasteCode: e.target.value })} placeholder="Auto-generated if blank" />
              </label>
              <label className="aw-field">
                {t.lblCategory}
                <select className="aw-select" value={wasteForm.category} onChange={(e) => setWasteForm({ ...wasteForm, category: e.target.value })}>
                  {WASTE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="aw-field">
                {t.lblSourceCrop}
                <input className="aw-input" value={wasteForm.sourceCrop} onChange={(e) => setWasteForm({ ...wasteForm, sourceCrop: e.target.value })} placeholder="e.g. Paddy" />
              </label>
              <label className="aw-field">
                {t.lblDate}
                <input type="date" className="aw-input" required value={wasteForm.recordedDate} onChange={(e) => setWasteForm({ ...wasteForm, recordedDate: e.target.value })} />
              </label>
              <label className="aw-field">
                {t.lblQty}
                <input type="number" step="0.01" min="0.1" className="aw-input" required value={wasteForm.generatedQuantity} onChange={(e) => setWasteForm({ ...wasteForm, generatedQuantity: e.target.value })} />
              </label>
              <label className="aw-field">
                {t.lblUnit}
                <select className="aw-select" value={wasteForm.displayUnit} onChange={(e) => setWasteForm({ ...wasteForm, displayUnit: e.target.value })}>
                  <option value="kg">kg</option>
                  <option value="Quintals">Quintals (100 kg)</option>
                  <option value="Tonnes">Tonnes (1000 kg)</option>
                </select>
              </label>
              <label className="aw-field">
                {t.lblCycle}
                <select className="aw-select" value={wasteForm.cropCycleId} onChange={(e) => setWasteForm({ ...wasteForm, cropCycleId: e.target.value })}>
                  <option value="">None</option>
                  {cycles.map((c) => (
                    <option key={c._id} value={c._id}>{c.cropName} ({c.sowingDate})</option>
                  ))}
                </select>
              </label>
              <label className="aw-field">
                {t.lblHarvest}
                <select className="aw-select" value={wasteForm.harvestRecordId} onChange={(e) => setWasteForm({ ...wasteForm, harvestRecordId: e.target.value })}>
                  <option value="">None</option>
                  {harvests.map((h) => (
                    <option key={h._id} value={h._id}>{h.batchCode} • {h.cropName}</option>
                  ))}
                </select>
              </label>
              <label className="aw-field" style={{ gridColumn: '1 / -1' }}>
                {t.lblNotes}
                <input className="aw-input" value={wasteForm.notes} onChange={(e) => setWasteForm({ ...wasteForm, notes: e.target.value })} />
              </label>
            </div>
            <div className="aw-btn-row">
              <button type="button" className="aw-btn-ghost" onClick={() => setShowAddWaste(false)}>{t.btnCancel}</button>
              <button type="submit" className="aw-btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : t.btnSaveWaste}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: EDIT / CATEGORIZE WASTE RECORD */}
      {showEditWaste && (
        <div className="aw-modal-backdrop" role="dialog" aria-modal="true" aria-label="Edit Waste Record">
          <form className="aw-modal" onSubmit={handleUpdateWaste}>
            <div className="aw-card-hdr">
              <h3 className="aw-card-title">✏️ Edit & Categorize — {editWasteForm.wasteCode}</h3>
              <button type="button" className="aw-btn-ghost" onClick={() => setShowEditWaste(false)}>✕</button>
            </div>
            {formError && <div className="aw-alert aw-alert-error">⚠️ {formError}</div>}
            {(() => {
              const nextKg = Math.round(Number(editWasteForm.generatedQuantity || 0) * (UNIT_FACTOR[editWasteForm.displayUnit] || 1) * 100) / 100;
              const remKg = Math.round((nextKg - editWasteForm.allocatedQtyKg) * 100) / 100;
              return (
                <div className="aw-info-box">
                  <div>Existing Generated: <strong>{formatKg(editWasteForm.existingQtyKg)}</strong> • Active Allocated: <strong>{formatKg(editWasteForm.allocatedQtyKg)}</strong></div>
                  <div>Updated Quantity: <strong>{Number.isFinite(nextKg) ? formatKg(nextKg) : '—'}</strong> • Remaining After Edit: <strong>{Number.isFinite(remKg) ? formatKg(remKg) : '—'}</strong></div>
                </div>
              );
            })()}
            <div className="aw-form-grid">
              <label className="aw-field">
                {t.lblItemName}
                <input className="aw-input" required value={editWasteForm.itemName} onChange={(e) => setEditWasteForm({ ...editWasteForm, itemName: e.target.value })} />
              </label>
              <label className="aw-field">
                {t.lblCategory}
                <select className="aw-select" value={editWasteForm.category} onChange={(e) => setEditWasteForm({ ...editWasteForm, category: e.target.value })}>
                  {WASTE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="aw-field">
                Status
                <select className="aw-select" value={editWasteForm.status} onChange={(e) => setEditWasteForm({ ...editWasteForm, status: e.target.value })}>
                  {WASTE_STATUSES.filter((s) => s !== 'Archived').map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="aw-field">
                {t.lblSourceCrop}
                <input className="aw-input" value={editWasteForm.sourceCrop} onChange={(e) => setEditWasteForm({ ...editWasteForm, sourceCrop: e.target.value })} />
              </label>
              <label className="aw-field">
                {t.lblDate}
                <input type="date" className="aw-input" required value={editWasteForm.recordedDate} onChange={(e) => setEditWasteForm({ ...editWasteForm, recordedDate: e.target.value })} />
              </label>
              <label className="aw-field">
                Updated Quantity *
                <input type="number" step="0.01" min="0.1" className="aw-input" required value={editWasteForm.generatedQuantity} onChange={(e) => setEditWasteForm({ ...editWasteForm, generatedQuantity: e.target.value })} />
              </label>
              <label className="aw-field">
                {t.lblUnit}
                <select className="aw-select" value={editWasteForm.displayUnit} onChange={(e) => setEditWasteForm({ ...editWasteForm, displayUnit: e.target.value })}>
                  <option value="kg">kg</option>
                  <option value="Quintals">Quintals (100 kg)</option>
                  <option value="Tonnes">Tonnes (1000 kg)</option>
                </select>
              </label>
              <label className="aw-field">
                Quantity Change Reason
                <input className="aw-input" value={editWasteForm.reason} onChange={(e) => setEditWasteForm({ ...editWasteForm, reason: e.target.value })} placeholder="Required if quantity changed" />
              </label>
              <label className="aw-field" style={{ gridColumn: '1 / -1' }}>
                {t.lblNotes}
                <input className="aw-input" value={editWasteForm.notes} onChange={(e) => setEditWasteForm({ ...editWasteForm, notes: e.target.value })} />
              </label>
            </div>
            <div className="aw-btn-row">
              <button type="button" className="aw-btn-ghost" onClick={() => setShowEditWaste(false)}>{t.btnCancel}</button>
              <button type="submit" className="aw-btn-primary" disabled={submitting}>
                {submitting ? 'Updating...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ALLOCATE PROCESSING */}
      {showAllocateModal && (
        <div className="aw-modal-backdrop" role="dialog" aria-modal="true" aria-label="Allocate Waste Processing">
          <form className="aw-modal" onSubmit={handleCreateProcessing}>
            <div className="aw-card-hdr">
              <h3 className="aw-card-title">♻️ {t.btnAllocate}</h3>
              <button type="button" className="aw-btn-ghost" onClick={() => setShowAllocateModal(false)}>✕</button>
            </div>
            {formError && <div className="aw-alert aw-alert-error">⚠️ {formError}</div>}
            {(() => {
              const sel = activeRecords.find((r) => r._id === processForm.wasteRecordId);
              return sel ? (
                <div className="aw-info-box">
                  Selected: <strong>{sel.wasteCode} • {sel.itemName}</strong> — Generated: <strong>{formatKg(sel.generatedQuantityKg)}</strong> • Available to Allocate: <strong>{formatKg(sel.availableQuantityKg)}</strong>
                </div>
              ) : null;
            })()}
            <div className="aw-form-grid">
              <label className="aw-field" style={{ gridColumn: '1 / -1' }}>
                Waste Record *
                <select className="aw-select" required value={processForm.wasteRecordId} onChange={(e) => setProcessForm({ ...processForm, wasteRecordId: e.target.value })}>
                  {activeRecords.map((r) => (
                    <option key={r._id} value={r._id}>{r.wasteCode} • {r.itemName} (Avail: {formatKg(r.availableQuantityKg)})</option>
                  ))}
                </select>
              </label>
              <label className="aw-field">
                Processing Category *
                <select
                  className="aw-select"
                  value={processForm.processCategory}
                  onChange={(e) => setProcessForm({
                    ...processForm,
                    processCategory: e.target.value,
                    compostBatchId: e.target.value === 'Composting' ? processForm.compostBatchId : ''
                  })}
                >
                  {PROCESS_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="aw-field">
                Processing Method *
                <input className="aw-input" required value={processForm.method} onChange={(e) => setProcessForm({ ...processForm, method: e.target.value })} placeholder="e.g. Aerobic Composting / Mulching" />
              </label>
              <label className="aw-field">
                Processing Quantity *
                <input type="number" step="0.01" min="0.1" className="aw-input" required value={processForm.quantity} onChange={(e) => setProcessForm({ ...processForm, quantity: e.target.value })} />
              </label>
              <label className="aw-field">
                Unit
                <select className="aw-select" value={processForm.displayUnit} onChange={(e) => setProcessForm({ ...processForm, displayUnit: e.target.value })}>
                  <option value="kg">kg</option>
                  <option value="Quintals">Quintals (100 kg)</option>
                  <option value="Tonnes">Tonnes (1000 kg)</option>
                </select>
              </label>
              <label className="aw-field">
                Processing Date *
                <input type="date" className="aw-input" required value={processForm.processedDate} onChange={(e) => setProcessForm({ ...processForm, processedDate: e.target.value })} />
              </label>
              {processForm.processCategory === 'Composting' && (
                <label className="aw-field">
                  Link Compost Batch (Optional)
                  <select className="aw-select" value={processForm.compostBatchId} onChange={(e) => setProcessForm({ ...processForm, compostBatchId: e.target.value })}>
                    <option value="">None</option>
                    {compostBatches.filter((b) => b.status === 'Composting' || b.status === 'Maturation').map((b) => (
                      <option key={b._id} value={b._id}>{b.batchCode} • {b.batchName}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="aw-field" style={{ gridColumn: '1 / -1' }}>
                Notes
                <input className="aw-input" value={processForm.notes} onChange={(e) => setProcessForm({ ...processForm, notes: e.target.value })} />
              </label>
            </div>
            <div className="aw-btn-row">
              <button type="button" className="aw-btn-ghost" onClick={() => setShowAllocateModal(false)}>{t.btnCancel}</button>
              <button type="submit" className="aw-btn-primary" disabled={submitting}>
                {submitting ? 'Allocating...' : 'Allocate Processing'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: NEW COMPOST BATCH */}
      {showCompostModal && (
        <div className="aw-modal-backdrop" role="dialog" aria-modal="true" aria-label={t.btnNewCompost}>
          <form className="aw-modal" onSubmit={handleSaveCompost}>
            <div className="aw-card-hdr">
              <h3 className="aw-card-title">🪴 {t.btnNewCompost}</h3>
              <button type="button" className="aw-btn-ghost" onClick={() => setShowCompostModal(false)}>✕</button>
            </div>
            {formError && <div className="aw-alert aw-alert-error">⚠️ {formError}</div>}
            <div className="aw-form-grid">
              <label className="aw-field">
                Batch Code (Optional)
                <input className="aw-input" value={compostForm.batchCode} onChange={(e) => setCompostForm({ ...compostForm, batchCode: e.target.value })} placeholder="Auto-generated if blank" />
              </label>
              <label className="aw-field">
                Batch Name *
                <input className="aw-input" required value={compostForm.batchName} onChange={(e) => setCompostForm({ ...compostForm, batchName: e.target.value })} placeholder="e.g. Compost Pit 01" />
              </label>
              <label className="aw-field">
                Start Date *
                <input type="date" className="aw-input" required value={compostForm.startDate} onChange={(e) => setCompostForm({ ...compostForm, startDate: e.target.value })} />
              </label>
              <label className="aw-field">
                Target Maturation (Days) *
                <input type="number" min="1" step="1" className="aw-input" required value={compostForm.targetMaturationDays} onChange={(e) => setCompostForm({ ...compostForm, targetMaturationDays: e.target.value })} />
              </label>
              <label className="aw-field" style={{ gridColumn: '1 / -1' }}>
                Notes
                <input className="aw-input" value={compostForm.notes} onChange={(e) => setCompostForm({ ...compostForm, notes: e.target.value })} />
              </label>
            </div>
            <div className="aw-btn-row">
              <button type="button" className="aw-btn-ghost" onClick={() => setShowCompostModal(false)}>{t.btnCancel}</button>
              <button type="submit" className="aw-btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Create Batch'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: REPORT WASTE ISSUE */}
      {showIssueModal && (
        <div className="aw-modal-backdrop" role="dialog" aria-modal="true" aria-label={t.btnReportIssue}>
          <form className="aw-modal" onSubmit={handleReportIssue}>
            <div className="aw-card-hdr">
              <h3 className="aw-card-title">⚠️ {t.btnReportIssue}</h3>
              <button type="button" className="aw-btn-ghost" onClick={() => setShowIssueModal(false)}>✕</button>
            </div>
            {formError && <div className="aw-alert aw-alert-error">⚠️ {formError}</div>}
            <div className="aw-form-grid">
              <label className="aw-field" style={{ gridColumn: '1 / -1' }}>
                Waste Record *
                <select className="aw-select" value={issueForm.wasteRecordId} onChange={(e) => setIssueForm({ ...issueForm, wasteRecordId: e.target.value })}>
                  {activeRecords.map((r) => (
                    <option key={r._id} value={r._id}>{r.wasteCode} • {r.itemName} ({formatKg(r.generatedQuantityKg)})</option>
                  ))}
                </select>
              </label>
              <label className="aw-field">
                Reported Quantity (kg) *
                <input type="number" step="0.01" min="0.1" className="aw-input" required value={issueForm.reportedQtyKg} onChange={(e) => setIssueForm({ ...issueForm, reportedQtyKg: e.target.value })} />
              </label>
              <label className="aw-field">
                Reason *
                <input className="aw-input" required value={issueForm.reason} onChange={(e) => setIssueForm({ ...issueForm, reason: e.target.value })} placeholder="e.g. Weighing entry discrepancy" />
              </label>
            </div>
            <div className="aw-btn-row">
              <button type="button" className="aw-btn-ghost" onClick={() => setShowIssueModal(false)}>{t.btnCancel}</button>
              <button type="submit" className="aw-btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Issue'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: RESOLVE OR VIEW WASTE ISSUE */}
      {resolveIssueTarget && (
        <div className="aw-modal-backdrop" role="dialog" aria-modal="true" aria-label="Waste Issue Details">
          <form className="aw-modal" onSubmit={handleResolveIssue}>
            <div className="aw-card-hdr">
              <h3 className="aw-card-title">⚠️ Issue {resolveIssueTarget.issueCode} — {resolveIssueTarget.itemName}</h3>
              <button type="button" className="aw-btn-ghost" onClick={() => setResolveIssueTarget(null)}>✕</button>
            </div>
            {formError && <div className="aw-alert aw-alert-error">⚠️ {formError}</div>}
            <div className="aw-info-box">
              <div>Waste Code: <strong>{resolveIssueTarget.wasteCode}</strong> • Status: <strong>{resolveIssueTarget.status}</strong></div>
              <div>Reported Qty: <strong>{formatKg(resolveIssueTarget.reportedQtyKg)}</strong> • Corrected Qty: <strong>{resolveIssueTarget.correctedQtyKg ? formatKg(resolveIssueTarget.correctedQtyKg) : '—'}</strong></div>
              <div>Reason: <strong>{resolveIssueTarget.reason}</strong></div>
              <div>Reported: <strong>{resolveIssueTarget.reportedAt ? new Date(resolveIssueTarget.reportedAt).toLocaleString() : '—'}</strong></div>
              {resolveIssueTarget.resolvedAt && (
                <div>Resolved: <strong>{new Date(resolveIssueTarget.resolvedAt).toLocaleString()}</strong> {resolveIssueTarget.resolvedNote ? `(${resolveIssueTarget.resolvedNote})` : ''}</div>
              )}
            </div>
            {resolveIssueTarget.status === 'Under Review' ? (
              <>
                <div className="aw-form-grid">
                  <label className="aw-field">
                    Resolution Action *
                    <select className="aw-select" value={resolveIssueForm.action} onChange={(e) => setResolveIssueForm({ ...resolveIssueForm, action: e.target.value })}>
                      <option value="Corrected">Corrected</option>
                      <option value="Dismissed">Dismissed</option>
                    </select>
                  </label>
                  {resolveIssueForm.action === 'Corrected' && (
                    <label className="aw-field">
                      Corrected Quantity (kg) *
                      <input type="number" step="0.01" min="0.1" className="aw-input" required value={resolveIssueForm.correctedQtyKg} onChange={(e) => setResolveIssueForm({ ...resolveIssueForm, correctedQtyKg: e.target.value })} />
                    </label>
                  )}
                  <label className="aw-field" style={{ gridColumn: '1 / -1' }}>
                    Resolution Note
                    <input className="aw-input" value={resolveIssueForm.resolvedNote} onChange={(e) => setResolveIssueForm({ ...resolveIssueForm, resolvedNote: e.target.value })} placeholder="e.g. Verified weighbridge slip" />
                  </label>
                </div>
                <div className="aw-btn-row">
                  <button type="button" className="aw-btn-ghost" onClick={() => setResolveIssueTarget(null)}>{t.btnCancel}</button>
                  <button type="submit" className="aw-btn-primary" disabled={submitting}>
                    {submitting ? 'Saving...' : 'Confirm Resolution'}
                  </button>
                </div>
              </>
            ) : (
              <div className="aw-btn-row">
                <button type="button" className="aw-btn-ghost" onClick={() => setResolveIssueTarget(null)}>Close</button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* MODAL: WASTE RECORD DETAILS & ARCHIVE */}
      {detailWaste && (
        <div className="aw-modal-backdrop" role="dialog" aria-modal="true" aria-label="Waste Record Details">
          <div className="aw-modal aw-modal-lg">
            <div className="aw-card-hdr">
              <h3 className="aw-card-title">📋 {detailWaste.itemName} — {detailWaste.wasteCode}</h3>
              <button type="button" className="aw-btn-ghost" onClick={() => setDetailWaste(null)}>✕</button>
            </div>
            {formError && <div className="aw-alert aw-alert-error">⚠️ {formError}</div>}
            <div className="aw-detail-grid">
              <div>Category: <strong>{detailWaste.category}</strong></div>
              <div>Status: <strong>{detailWaste.status}</strong></div>
              <div>Generated: <strong>{formatKg(detailWaste.generatedQuantityKg)}</strong></div>
              <div>Allocated: <strong>{formatKg(detailWaste.allocatedQuantityKg)}</strong></div>
              <div>Available: <strong>{formatKg(detailWaste.availableQuantityKg)}</strong></div>
              <div>Date: <strong>{detailWaste.recordedDate}</strong></div>
              <div>
                Linked Crop Cycle:{' '}
                <strong>
                  {(() => {
                    if (!detailWaste.cropCycleId) return 'Not Linked';
                    const cyc = cycles.find((c) => String(c._id) === String(detailWaste.cropCycleId));
                    return cyc ? `${cyc.cropName} (${cyc.sowingDate} • ${cyc.status})` : 'Linked Cycle';
                  })()}
                </strong>
              </div>
              <div>
                Linked Harvest Record:{' '}
                <strong>
                  {(() => {
                    if (!detailWaste.harvestRecordId) return 'Not Linked';
                    const har = harvests.find((h) => String(h._id) === String(detailWaste.harvestRecordId));
                    return har ? `${har.batchCode} • ${har.cropName} (${har.harvestDate})` : 'Linked Harvest';
                  })()}
                </strong>
              </div>
              {detailWaste.sourceCrop && <div>Source Crop: <strong>{detailWaste.sourceCrop}</strong></div>}
              {detailWaste.notes && <div>Notes: <strong>{detailWaste.notes}</strong></div>}
            </div>
            {detailWasteProcessing.length > 0 && (
              <div className="aw-info-box">
                <strong>Linked Processing Allocations ({detailWasteProcessing.length}):</strong>
                {detailWasteProcessing.map((p) => (
                  <div key={p._id}>{p.processCategory} ({p.method}) — {formatKg(p.quantityKg)} on {p.processedDate} [{p.status}]</div>
                ))}
              </div>
            )}
            {detailWaste.auditHistory?.length > 0 && (
              <div className="aw-info-box">
                <strong>Audit History ({detailWaste.auditHistory.length}):</strong>
                {detailWaste.auditHistory.map((a, i) => (
                  <div key={i} style={{ color: '#334155' }}>
                    {a.action}: {formatKg(a.previousQtyKg)} → {formatKg(a.newQtyKg)} ({a.reason})
                  </div>
                ))}
              </div>
            )}
            {confirmArchiveWaste && (
              <div className="aw-confirm-box">
                <strong>Confirm Archive Waste Record</strong>
                <div>Item: <strong>{detailWaste.itemName} ({detailWaste.wasteCode})</strong> • Generated: <strong>{formatKg(detailWaste.generatedQuantityKg)}</strong> • Active Allocated: <strong>{formatKg(detailWaste.allocatedQuantityKg)}</strong></div>
                <div>Archiving preserves all processing & correction history. Records with active allocations cannot be archived until active allocations are cancelled.</div>
                <input className="aw-input" value={archiveReason} onChange={(e) => setArchiveReason(e.target.value)} placeholder="Archive reason (optional)" />
                <div className="aw-btn-row">
                  <button type="button" className="aw-btn-ghost" onClick={() => setConfirmArchiveWaste(false)}>Cancel</button>
                  <button type="button" className="aw-btn-danger" disabled={submitting} onClick={handleArchiveWaste}>
                    {submitting ? 'Archiving...' : 'Confirm Archive'}
                  </button>
                </div>
              </div>
            )}
            <div className="aw-btn-row">
              {!detailWaste.isArchived && detailWaste.status !== 'Archived' && (
                <>
                  <button type="button" className="aw-btn-ghost" onClick={() => openEditWaste(detailWaste)}>✏️ Edit / Categorize</button>
                  <button type="button" className="aw-btn-ghost" onClick={() => { const id = detailWaste._id; setDetailWaste(null); openAllocateModal(id); }}>♻️ Allocate</button>
                  <button
                    type="button"
                    className="aw-btn-ghost"
                    onClick={() => {
                      const w = detailWaste;
                      setDetailWaste(null);
                      setFormError(null);
                      setIssueForm({ wasteRecordId: w._id, reportedQtyKg: w.generatedQuantityKg, reason: '' });
                      setShowIssueModal(true);
                    }}
                  >
                    ⚠️ Report Issue
                  </button>
                  {!confirmArchiveWaste && (
                    <button type="button" className="aw-btn-danger" onClick={() => setConfirmArchiveWaste(true)}>📦 Archive</button>
                  )}
                </>
              )}
              <button type="button" className="aw-btn-ghost" onClick={() => setDetailWaste(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PROCESSING DETAILS & SAFE CANCELLATION */}
      {showProcessingModal && (
        <div className="aw-modal-backdrop" role="dialog" aria-modal="true" aria-label="Waste Processing Details">
          <div className="aw-modal aw-modal-lg">
            <div className="aw-card-hdr">
              <h3 className="aw-card-title">♻️ Waste Processing Allocations ({processingRecords.length})</h3>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button type="button" className="aw-btn-primary" style={{ padding: '4px 10px', fontSize: '11.5px' }} disabled={activeRecords.length === 0} onClick={() => { setShowProcessingModal(false); openAllocateModal(); }}>
                  {t.btnAllocate}
                </button>
                <button type="button" className="aw-btn-ghost" onClick={() => setShowProcessingModal(false)}>✕</button>
              </div>
            </div>
            {formError && <div className="aw-alert aw-alert-error">⚠️ {formError}</div>}
            {confirmCancelProc && (
              <div className="aw-confirm-box">
                <strong>Confirm Cancel Processing Allocation</strong>
                <div>Cancelling <strong>{confirmCancelProc.processCategory} ({confirmCancelProc.method})</strong> for <strong>{formatKg(confirmCancelProc.quantityKg)}</strong> will release the allocated quantity back to the waste record&apos;s available quantity.</div>
                <div className="aw-btn-row">
                  <button type="button" className="aw-btn-ghost" onClick={() => setConfirmCancelProc(null)}>Keep Active</button>
                  <button type="button" className="aw-btn-danger" disabled={submitting} onClick={handleCancelProcessing}>
                    {submitting ? 'Cancelling...' : 'Confirm Cancellation'}
                  </button>
                </div>
              </div>
            )}
            {processingRecords.length > 0 ? (
              <div className="aw-table-wrap">
                <table className="aw-table">
                  <thead>
                    <tr>
                      <th>Waste Item</th>
                      <th>Category</th>
                      <th>Method</th>
                      <th>Qty</th>
                      <th>Date</th>
                      <th>Batch</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {processingRecords.map((p) => (
                      <tr key={p._id}>
                        <td>{p.wasteRecordId?.itemName ? `${p.wasteRecordId.wasteCode} • ${p.wasteRecordId.itemName}` : 'Waste Record'}</td>
                        <td>{p.processCategory}</td>
                        <td>{p.method}</td>
                        <td>{formatKg(p.quantityKg)}</td>
                        <td>{p.processedDate}</td>
                        <td>{p.compostBatchId?.batchCode ? `${p.compostBatchId.batchCode}` : '—'}</td>
                        <td><span className={statusBadge(p.status)}>{p.status}</span></td>
                        <td>
                          {p.status === 'Active' ? (
                            <button type="button" className="aw-btn-danger" style={{ padding: '2px 8px', fontSize: '11px' }} onClick={() => { setFormError(null); setConfirmCancelProc(p); }}>
                              Cancel
                            </button>
                          ) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="aw-empty">{t.noProcessing}</div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: COMPOST BATCH DETAILS, UPDATE, COMPLETE & ARCHIVE */}
      {detailCompost && (
        <div className="aw-modal-backdrop" role="dialog" aria-modal="true" aria-label="Compost Batch Details">
          <div className="aw-modal aw-modal-lg">
            <div className="aw-card-hdr">
              <h3 className="aw-card-title">🪴 {detailCompost.batchName} — {detailCompost.batchCode}</h3>
              <button type="button" className="aw-btn-ghost" onClick={() => setDetailCompost(null)}>✕</button>
            </div>
            {formError && <div className="aw-alert aw-alert-error">⚠️ {formError}</div>}
            <div className="aw-detail-grid">
              <div>Status: <strong>{detailCompost.status}</strong></div>
              <div>Start Date: <strong>{detailCompost.startDate}</strong></div>
              <div>Target Maturation: <strong>{detailCompost.targetMaturationDays} days</strong></div>
              <div>Completion Date: <strong>{detailCompost.completedDate || '—'}</strong></div>
              <div>Active Input Waste: <strong>{formatKg(detailCompost.inputWasteKg)}</strong></div>
              <div>Actual Output Compost: <strong>{formatKg(detailCompost.outputCompostKg)}</strong></div>
              <div>Conversion Rate: <strong>{detailCompost.conversionRatePct !== null ? `${detailCompost.conversionRatePct}%` : 'N/A'}</strong></div>
              {detailCompost.notes && <div>Notes: <strong>{detailCompost.notes}</strong></div>}
            </div>
            {compostEditMode && detailCompost.status !== 'Archived' && (
              <form className="aw-info-box" onSubmit={(e) => handleUpdateCompost(e, false)}>
                <strong>Update / Complete Compost Batch</strong>
                <div className="aw-form-grid">
                  <label className="aw-field">
                    Batch Name *
                    <input className="aw-input" required value={editCompostForm.batchName} onChange={(e) => setEditCompostForm({ ...editCompostForm, batchName: e.target.value })} />
                  </label>
                  <label className="aw-field">
                    Status
                    <select className="aw-select" value={editCompostForm.status} onChange={(e) => setEditCompostForm({ ...editCompostForm, status: e.target.value })}>
                      <option value="Composting">Composting</option>
                      <option value="Maturation">Maturation</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </label>
                  <label className="aw-field">
                    Target Maturation (Days) *
                    <input type="number" min="1" step="1" className="aw-input" required value={editCompostForm.targetMaturationDays} onChange={(e) => setEditCompostForm({ ...editCompostForm, targetMaturationDays: e.target.value })} />
                  </label>
                  <label className="aw-field">
                    Actual Output Compost (kg) *
                    <input type="number" min="0" step="0.01" className="aw-input" required value={editCompostForm.outputCompostKg} onChange={(e) => setEditCompostForm({ ...editCompostForm, outputCompostKg: e.target.value })} />
                  </label>
                  <label className="aw-field">
                    Completion Date
                    <input type="date" className="aw-input" value={editCompostForm.completedDate} onChange={(e) => setEditCompostForm({ ...editCompostForm, completedDate: e.target.value })} />
                  </label>
                  <label className="aw-field">
                    Notes
                    <input className="aw-input" value={editCompostForm.notes} onChange={(e) => setEditCompostForm({ ...editCompostForm, notes: e.target.value })} />
                  </label>
                </div>
                <div className="aw-btn-row">
                  <button type="button" className="aw-btn-ghost" onClick={() => setCompostEditMode(false)}>Cancel</button>
                  <button type="submit" className="aw-btn-ghost" disabled={submitting}>Save Updates</button>
                  <button type="button" className="aw-btn-primary" disabled={submitting} onClick={() => handleUpdateCompost(null, true)}>
                    {submitting ? 'Completing...' : 'Complete Batch'}
                  </button>
                </div>
              </form>
            )}
            {confirmArchiveCompost && (
              <div className="aw-confirm-box">
                <strong>Confirm Archive Compost Batch</strong>
                <div>Archiving <strong>{detailCompost.batchName} ({detailCompost.batchCode})</strong> preserves all historical batch and linked allocation records. Non-completed batches with active allocations cannot be archived.</div>
                <div className="aw-btn-row">
                  <button type="button" className="aw-btn-ghost" onClick={() => setConfirmArchiveCompost(false)}>Cancel</button>
                  <button type="button" className="aw-btn-danger" disabled={submitting} onClick={handleArchiveCompost}>
                    {submitting ? 'Archiving...' : 'Confirm Archive'}
                  </button>
                </div>
              </div>
            )}
            <div className="aw-btn-row">
              {detailCompost.status !== 'Archived' && (
                <>
                  <button type="button" className="aw-btn-ghost" onClick={() => { setFormError(null); setCompostEditMode((v) => !v); }}>
                    {compostEditMode ? 'Hide Editor' : '✏️ Update / Complete'}
                  </button>
                  {!confirmArchiveCompost && (
                    <button type="button" className="aw-btn-danger" onClick={() => setConfirmArchiveCompost(true)}>📦 Archive Batch</button>
                  )}
                </>
              )}
              <button type="button" className="aw-btn-ghost" onClick={() => setDetailCompost(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
