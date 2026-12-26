import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';
import { refreshModuleStatusCache } from './ModuleAccessGuard';
import './ModuleControlDashboard.css';

const formatDateTime = (isoValue, emptyLabel = 'Unavailable') => {
    if (!isoValue) return emptyLabel;
    const parsed = new Date(isoValue);
    if (Number.isNaN(parsed.getTime())) return emptyLabel;
    return parsed.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

const formatAuditActionLabel = (action) => {
    const labels = {
        MODULE_REGISTERED: 'Module Registered',
        MODULE_METADATA_UPDATED: 'Settings Updated',
        MODULE_STATUS_CHANGED: 'Module Status Changed',
        MODULE_PERMISSIONS_CHANGED: 'Permissions Updated',
        MODULE_ARCHIVED: 'Module Archived',
        MODULE_RESTORED: 'Module Restored'
    };
    return labels[action] || action || 'Module Action';
};

const STATUS_BADGE_CONFIG = {
    Active: { label: 'Active', className: 'status-active' },
    Disabled: { label: 'Frozen', className: 'status-disabled' },
    Archived: { label: 'Archived', className: 'status-archived' },
    Maintenance: { label: 'Maintenance', className: 'status-maintenance' },
    Draft: { label: 'Draft', className: 'status-draft' }
};

const ModuleControlDashboard = () => {
    const navigate = useNavigate();
    const requestSeqRef = useRef(0);
    const tableSectionRef = useRef(null);

    const [modulesState, setModulesState] = useState({
        loading: true,
        error: null,
        modules: [],
        summary: {
            total: 0,
            active: 0,
            disabled: 0,
            maintenance: 0,
            draft: 0,
            archived: 0
        }
    });

    const [usageState, setUsageState] = useState({
        loading: true,
        error: null,
        usageByKey: {}
    });

    const [auditState, setAuditState] = useState({
        loading: true,
        error: null,
        logs: []
    });

    // Step 5 Filters & Selection
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [selectedIds, setSelectedIds] = useState([]);
    const [actionBusyId, setActionBusyId] = useState(null);
    const [bulkBusy, setBulkBusy] = useState(false);

    // Feedback & Modals
    const [feedback, setFeedback] = useState(null); // { tone: 'success'|'warning'|'error', message, details?: string[] }
    const [confirmModal, setConfirmModal] = useState({
        open: false,
        type: null, // 'single-archive' | 'bulk-archive'
        module: null,
        count: 0
    });
    const [manageModal, setManageModal] = useState({
        open: false,
        saving: false,
        error: null,
        module: null,
        form: {
            name: '',
            description: '',
            category: '',
            icon: '',
            sortOrder: 0,
            route: ''
        }
    });

    const fetchDashboardData = useCallback(async (signal) => {
        const currentSeq = ++requestSeqRef.current;
        const token = localStorage.getItem('token');

        if (!token) {
            setModulesState(prev => ({ ...prev, loading: false, error: 'Authentication required. Please sign in as Admin.' }));
            setUsageState(prev => ({ ...prev, loading: false, error: 'Authentication required.' }));
            setAuditState(prev => ({ ...prev, loading: false, error: 'Authentication required.' }));
            return;
        }

        setModulesState(prev => ({ ...prev, loading: true, error: null }));
        setUsageState(prev => ({ ...prev, loading: true, error: null }));
        setAuditState(prev => ({ ...prev, loading: true, error: null }));

        const headers = { Authorization: `Bearer ${token}` };

        const [modResult, usageResult, auditResult] = await Promise.allSettled([
            apiFetch(`${API_BASE_URL}/api/admin/modules?limit=50`, { headers, signal }),
            apiFetch(`${API_BASE_URL}/api/admin/dashboard/module-usage-trends?range=30d`, { headers, signal }),
            apiFetch(`${API_BASE_URL}/api/admin/system-audit?targetType=SystemModule&excludeTests=true&limit=6`, { headers, signal })
        ]);

        if (signal?.aborted || currentSeq !== requestSeqRef.current) return;

        // 1. Modules Summary & List
        if (modResult.status === 'fulfilled') {
            const res = modResult.value;
            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }
            try {
                const json = await res.json();
                if (!res.ok || !json.success) {
                    setModulesState(prev => ({
                        ...prev,
                        loading: false,
                        error: json.message || 'Unable to load system modules.'
                    }));
                } else {
                    const s = json.summary || {};
                    setModulesState({
                        loading: false,
                        error: null,
                        modules: Array.isArray(json.data) ? json.data : [],
                        summary: {
                            total: Number(s.total) || 0,
                            active: Number(s.active) || 0,
                            disabled: Number(s.disabled) || 0,
                            maintenance: Number(s.maintenance) || 0,
                            draft: Number(s.draft) || 0,
                            archived: Number(s.archived) || 0
                        }
                    });
                }
            } catch {
                setModulesState(prev => ({ ...prev, loading: false, error: 'Invalid response from modules endpoint.' }));
            }
        } else if (modResult.reason?.name !== 'AbortError') {
            setModulesState(prev => ({ ...prev, loading: false, error: 'Failed to reach modules API.' }));
        }

        // 2. 30-Day Usage Trends (ApiMetricBucket grouped by moduleKey)
        if (usageResult.status === 'fulfilled') {
            const res = usageResult.value;
            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }
            try {
                const json = await res.json();
                if (!res.ok || !json.success) {
                    setUsageState(prev => ({ ...prev, loading: false, error: json.message || 'Unable to load usage trends.' }));
                } else {
                    const map = {};
                    if (Array.isArray(json.modules)) {
                        for (const entry of json.modules) {
                            if (entry.moduleKey && entry.isRegistered) {
                                map[entry.moduleKey] = Number(entry.totalUsage) || 0;
                            }
                        }
                    }
                    setUsageState({ loading: false, error: null, usageByKey: map });
                }
            } catch {
                setUsageState(prev => ({ ...prev, loading: false, error: 'Invalid response from usage trends endpoint.' }));
            }
        } else if (usageResult.reason?.name !== 'AbortError') {
            setUsageState(prev => ({ ...prev, loading: false, error: 'Failed to reach usage trends API.' }));
        }

        // 3. Recent Module Actions (Audit Logs)
        if (auditResult.status === 'fulfilled') {
            const res = auditResult.value;
            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }
            try {
                const json = await res.json();
                if (!res.ok || !json.success) {
                    setAuditState(prev => ({
                        ...prev,
                        loading: false,
                        error: json.message || 'Unable to load recent module actions.'
                    }));
                } else {
                    setAuditState({
                        loading: false,
                        error: null,
                        logs: Array.isArray(json.data) ? json.data : []
                    });
                }
            } catch {
                setAuditState(prev => ({ ...prev, loading: false, error: 'Invalid response from audit endpoint.' }));
            }
        } else if (auditResult.reason?.name !== 'AbortError') {
            setAuditState(prev => ({ ...prev, loading: false, error: 'Failed to reach audit logs API.' }));
        }
    }, [navigate]);

    useEffect(() => {
        const controller = new AbortController();
        Promise.resolve().then(() => {
            if (!controller.signal.aborted) {
                fetchDashboardData(controller.signal);
            }
        });
        return () => controller.abort();
    }, [fetchDashboardData]);

    // Scope table strictly to Farmer-accessible non-core modules (excludes 3 Admin-only core modules)
    const farmerModules = useMemo(() => {
        return modulesState.modules.filter(m => m.farmerAccess === true && !m.isCore);
    }, [modulesState.modules]);

    const availableCategories = useMemo(() => {
        const set = new Set(farmerModules.map(m => m.category).filter(Boolean));
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [farmerModules]);

    const filteredModules = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return farmerModules.filter(m => {
            if (statusFilter !== 'all' && m.status !== statusFilter) return false;
            if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
            if (q) {
                const nameMatch = (m.name || '').toLowerCase().includes(q);
                const keyMatch = (m.moduleKey || '').toLowerCase().includes(q);
                if (!nameMatch && !keyMatch) return false;
            }
            return true;
        });
    }, [farmerModules, searchTerm, statusFilter, categoryFilter]);

    // Scale 30-day progress bars relative to the highest displayed Farmer module usage
    const maxDisplayedUsage = useMemo(() => {
        let max = 0;
        for (const m of filteredModules) {
            const count = usageState.usageByKey[m.moduleKey] || 0;
            if (count > max) max = count;
        }
        return max;
    }, [filteredModules, usageState.usageByKey]);

    const eligibleFilteredIds = useMemo(() => {
        return filteredModules.filter(m => !m.isCore).map(m => m._id);
    }, [filteredModules]);

    const allFilteredSelected = eligibleFilteredIds.length > 0 && eligibleFilteredIds.every(id => selectedIds.includes(id));

    const toggleSelectAll = () => {
        if (allFilteredSelected) {
            setSelectedIds(prev => prev.filter(id => !eligibleFilteredIds.includes(id)));
        } else {
            setSelectedIds(prev => Array.from(new Set([...prev, ...eligibleFilteredIds])));
        }
    };

    const toggleSelectOne = (mod) => {
        if (mod.isCore) return;
        setSelectedIds(prev =>
            prev.includes(mod._id) ? prev.filter(id => id !== mod._id) : [...prev, mod._id]
        );
    };

    const clearFilters = () => {
        setSearchTerm('');
        setStatusFilter('all');
        setCategoryFilter('all');
    };

    const hasActiveFilters = searchTerm.trim() !== '' || statusFilter !== 'all' || categoryFilter !== 'all';

    // Individual module status / archive / restore
    const executeSingleAction = async (mod, actionType) => {
        if (mod.isCore && (actionType === 'freeze' || actionType === 'archive')) {
            setFeedback({
                tone: 'error',
                message: `Protected core module "${mod.name}" cannot be frozen or archived.`
            });
            return;
        }

        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/admin-login');
            return;
        }

        setActionBusyId(mod._id);
        setFeedback(null);

        try {
            let url = `${API_BASE_URL}/api/admin/modules/${mod._id}/status`;
            let body = null;

            if (actionType === 'activate') {
                body = JSON.stringify({ status: 'Active' });
            } else if (actionType === 'freeze') {
                body = JSON.stringify({ status: 'Disabled' });
            } else if (actionType === 'archive') {
                url = `${API_BASE_URL}/api/admin/modules/${mod._id}/archive`;
            } else if (actionType === 'restore') {
                url = `${API_BASE_URL}/api/admin/modules/${mod._id}/restore`;
            }

            const res = await apiFetch(url, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body
            });

            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }

            const json = await res.json();
            if (!res.ok || !json.success) {
                setFeedback({
                    tone: 'error',
                    message: json.message || `Failed to ${actionType} "${mod.name}".`
                });
                return;
            }

            await refreshModuleStatusCache();
            await fetchDashboardData();
            setFeedback({
                tone: 'success',
                message: json.message || `Updated "${mod.name}" successfully.`
            });
        } catch {
            setFeedback({
                tone: 'error',
                message: `Network error while updating "${mod.name}".`
            });
        } finally {
            setActionBusyId(null);
        }
    };

    // Bulk status / archive via PATCH /api/admin/modules/bulk-status
    const executeBulkAction = async (bulkAction) => {
        if (selectedIds.length === 0) {
            setFeedback({
                tone: 'warning',
                message: 'Select one or more eligible Farmer modules from the table first.'
            });
            tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
        }

        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/admin-login');
            return;
        }

        setBulkBusy(true);
        setFeedback(null);

        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/modules/bulk-status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    moduleIds: selectedIds,
                    action: bulkAction
                })
            });

            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }

            const json = await res.json();
            const failedItems = Array.isArray(json.results) ? json.results.filter(r => !r.success) : [];
            const detailLines = failedItems.map(r => `${r.name || r.moduleId}: ${r.message}`);

            if (res.status === 207 || json.partialSuccess) {
                setFeedback({
                    tone: 'warning',
                    message: json.message || 'Bulk action partially completed.',
                    details: detailLines
                });
            } else if (!res.ok || !json.success) {
                setFeedback({
                    tone: 'error',
                    message: json.message || 'Bulk action failed.',
                    details: detailLines
                });
            } else {
                setFeedback({
                    tone: 'success',
                    message: json.message || `Bulk "${bulkAction}" completed.`
                });
            }

            setSelectedIds([]);
            await refreshModuleStatusCache();
            await fetchDashboardData();
        } catch {
            setFeedback({
                tone: 'error',
                message: 'Network error while executing bulk module action.'
            });
        } finally {
            setBulkBusy(false);
        }
    };

    const openManageModal = (mod) => {
        setManageModal({
            open: true,
            saving: false,
            error: null,
            module: mod,
            form: {
                name: mod.name || '',
                description: mod.description || '',
                category: mod.category || '',
                icon: mod.icon || '📦',
                sortOrder: typeof mod.sortOrder === 'number' ? mod.sortOrder : 0,
                route: mod.route || ''
            }
        });
    };

    const handleSaveMetadata = async (e) => {
        e.preventDefault();
        const mod = manageModal.module;
        if (!mod) return;

        const trimmedName = manageModal.form.name.trim();
        if (!trimmedName) {
            setManageModal(prev => ({ ...prev, error: 'Module name is required.' }));
            return;
        }

        const parsedSort = Number(manageModal.form.sortOrder);
        if (Number.isNaN(parsedSort)) {
            setManageModal(prev => ({ ...prev, error: 'Sort order must be a valid number.' }));
            return;
        }

        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/admin-login');
            return;
        }

        setManageModal(prev => ({ ...prev, saving: true, error: null }));

        try {
            const payload = {
                name: trimmedName,
                description: manageModal.form.description.trim(),
                category: manageModal.form.category.trim() || 'General',
                icon: manageModal.form.icon.trim() || '📦',
                sortOrder: parsedSort
            };
            if (!mod.isCore && manageModal.form.route.trim()) {
                payload.route = manageModal.form.route.trim();
            }

            const res = await apiFetch(`${API_BASE_URL}/api/admin/modules/${mod._id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }

            const json = await res.json();
            if (!res.ok || !json.success) {
                setManageModal(prev => ({
                    ...prev,
                    saving: false,
                    error: json.message || 'Failed to update module metadata.'
                }));
                return;
            }

            setManageModal(prev => ({ ...prev, open: false, saving: false }));
            await refreshModuleStatusCache();
            await fetchDashboardData();
            setFeedback({
                tone: 'success',
                message: json.message || `Updated "${trimmedName}" configuration.`
            });
        } catch {
            setManageModal(prev => ({ ...prev, saving: false, error: 'Network error saving module settings.' }));
        }
    };

    const handleQuickAction = (actionType) => {
        if (actionType === 'details') {
            if (filteredModules.length > 0) {
                const target = selectedIds.length === 1
                    ? farmerModules.find(m => m._id === selectedIds[0]) || filteredModules[0]
                    : filteredModules[0];
                openManageModal(target);
            } else {
                tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            return;
        }

        if (selectedIds.length === 0) {
            setFeedback({
                tone: 'warning',
                message: `Select one or more modules in the table below to ${actionType}.`
            });
            tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
        }

        if (actionType === 'archive') {
            setConfirmModal({ open: true, type: 'bulk-archive', module: null, count: selectedIds.length });
        } else {
            executeBulkAction(actionType);
        }
    };

    const { summary } = modulesState;

    const donutSegments = [
        { key: 'active', label: 'Active', count: summary.active, color: '#16a34a' },
        { key: 'disabled', label: 'Frozen (Disabled)', count: summary.disabled, color: '#f59e0b' },
        { key: 'archived', label: 'Archived', count: summary.archived, color: '#ef4444' },
        { key: 'maintenance', label: 'Maintenance', count: summary.maintenance, color: '#3b82f6' },
        { key: 'draft', label: 'Draft', count: summary.draft, color: '#8b5cf6' }
    ];

    const radius = 48;
    const circumference = 2 * Math.PI * radius;
    const totalCount = summary.total;

    const renderedArcs = (() => {
        if (totalCount <= 0) return [];
        let cumulativeRatio = 0;
        return donutSegments
            .filter(seg => seg.count > 0)
            .map(seg => {
                const ratio = seg.count / totalCount;
                const dashLength = ratio * circumference;
                const dashOffset = -cumulativeRatio * circumference;
                cumulativeRatio += ratio;
                return {
                    ...seg,
                    dashArray: `${dashLength} ${circumference}`,
                    dashOffset
                };
            });
    })();

    return (
        <div className="mc-dashboard">
            {/* Hero Banner */}
            <section className="mc-hero" aria-label="Module Control Banner">
                <div className="mc-hero-content">
                    <div className="mc-hero-gear-badge" aria-hidden="true">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="3" />
                            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                        </svg>
                    </div>
                    <div>
                        <div className="mc-hero-title-row">
                            <h1 className="mc-hero-title">Module Control</h1>
                            <span className="mc-hero-leaf" aria-hidden="true">🌿</span>
                        </div>
                        <p className="mc-hero-subtitle">
                            Activate, Freeze, Archive and Manage all Farmer Modules
                        </p>
                    </div>
                </div>
                <div className="mc-hero-bg-art" aria-hidden="true" />
            </section>

            {/* Feedback Banner */}
            {feedback && (
                <div className={`mc-feedback tone-${feedback.tone}`} role="status">
                    <div className="mc-feedback-top">
                        <span>{feedback.message}</span>
                        <button
                            type="button"
                            className="mc-feedback-close"
                            onClick={() => setFeedback(null)}
                            aria-label="Dismiss notification"
                        >
                            ✕
                        </button>
                    </div>
                    {Array.isArray(feedback.details) && feedback.details.length > 0 && (
                        <ul className="mc-feedback-details">
                            {feedback.details.map((line, i) => (
                                <li key={i}>{line}</li>
                            ))}
                        </ul>
                    )}
                </div>
            )}

            {/* Main 72% / 28% Content Split */}
            <div className="mc-main-layout">
                <div className="mc-left-column">
                    {/* Four Live KPI Cards */}
                    {modulesState.error ? (
                        <div className="mc-error-box" role="alert">
                            <span>{modulesState.error}</span>
                            <button type="button" className="mc-retry-btn" onClick={() => fetchDashboardData()}>
                                Retry
                            </button>
                        </div>
                    ) : (
                        <section className="mc-kpi-grid" aria-label="Module Status KPIs">
                            <div className="mc-kpi-card tone-total">
                                <div className="mc-kpi-icon" aria-hidden="true">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polygon points="12 2 2 7 12 12 22 7 12 2" />
                                        <polyline points="2 17 12 22 22 17" />
                                        <polyline points="2 12 12 17 22 12" />
                                    </svg>
                                </div>
                                <div className="mc-kpi-body">
                                    <span className="mc-kpi-label">Total Modules</span>
                                    {modulesState.loading ? (
                                        <div className="mc-skeleton" style={{ width: '48px', height: '28px', marginTop: '6px' }} />
                                    ) : (
                                        <span className="mc-kpi-value">{summary.total}</span>
                                    )}
                                    <span className="mc-kpi-sub">Registered modules</span>
                                </div>
                            </div>

                            <div className="mc-kpi-card tone-active">
                                <div className="mc-kpi-icon" aria-hidden="true">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                        <polyline points="22 4 12 14.01 9 11.01" />
                                    </svg>
                                </div>
                                <div className="mc-kpi-body">
                                    <span className="mc-kpi-label">Active Modules</span>
                                    {modulesState.loading ? (
                                        <div className="mc-skeleton" style={{ width: '48px', height: '28px', marginTop: '6px' }} />
                                    ) : (
                                        <span className="mc-kpi-value">{summary.active}</span>
                                    )}
                                    <span className="mc-kpi-sub">Status: Active</span>
                                </div>
                            </div>

                            <div className="mc-kpi-card tone-frozen">
                                <div className="mc-kpi-icon" aria-hidden="true">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="6" y="4" width="4" height="16" rx="1" />
                                        <rect x="14" y="4" width="4" height="16" rx="1" />
                                    </svg>
                                </div>
                                <div className="mc-kpi-body">
                                    <span className="mc-kpi-label">Frozen Modules</span>
                                    {modulesState.loading ? (
                                        <div className="mc-skeleton" style={{ width: '48px', height: '28px', marginTop: '6px' }} />
                                    ) : (
                                        <span className="mc-kpi-value">{summary.disabled}</span>
                                    )}
                                    <span className="mc-kpi-sub">Status: Disabled</span>
                                </div>
                            </div>

                            <div className="mc-kpi-card tone-archived">
                                <div className="mc-kpi-icon" aria-hidden="true">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="21 8 21 21 3 21 3 8" />
                                        <rect x="1" y="3" width="22" height="5" />
                                        <line x1="10" y1="12" x2="14" y2="12" />
                                    </svg>
                                </div>
                                <div className="mc-kpi-body">
                                    <span className="mc-kpi-label">Archived Modules</span>
                                    {modulesState.loading ? (
                                        <div className="mc-skeleton" style={{ width: '48px', height: '28px', marginTop: '6px' }} />
                                    ) : (
                                        <span className="mc-kpi-value">{summary.archived}</span>
                                    )}
                                    <span className="mc-kpi-sub">Status: Archived</span>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Step 5: Manage Farmer Modules Table */}
                    <section ref={tableSectionRef} className="mc-card mc-table-card" aria-label="Manage Farmer Modules">
                        <div className="mc-table-header">
                            <div className="mc-card-title-wrap">
                                <span aria-hidden="true">🧩</span>
                                <h2 className="mc-card-title">Manage Farmer Modules</h2>
                            </div>
                            <span className="mc-table-count-badge">
                                Showing {filteredModules.length} of {farmerModules.length} Farmer Modules
                            </span>
                        </div>

                        {/* Search & Filters Toolbar */}
                        <div className="mc-toolbar">
                            <div className="mc-search-wrap">
                                <span className="mc-search-icon" aria-hidden="true">🔍</span>
                                <input
                                    type="text"
                                    className="mc-search-input"
                                    placeholder="Search by module name or key..."
                                    aria-label="Search modules by name or key"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>

                            <select
                                className="mc-filter-select"
                                aria-label="Filter by status"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="all">All Modules (All Statuses)</option>
                                <option value="Active">Active</option>
                                <option value="Disabled">Frozen (Disabled)</option>
                                <option value="Archived">Archived</option>
                                <option value="Maintenance">Maintenance</option>
                                <option value="Draft">Draft</option>
                            </select>

                            <select
                                className="mc-filter-select"
                                aria-label="Filter by category"
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                            >
                                <option value="all">All Categories</option>
                                {availableCategories.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>

                            {hasActiveFilters && (
                                <button type="button" className="mc-clear-btn" onClick={clearFilters}>
                                    Clear Filters
                                </button>
                            )}
                        </div>

                        {/* Bulk Actions Bar */}
                        {selectedIds.length > 0 && (
                            <div className="mc-bulk-bar" role="region" aria-label="Bulk module actions">
                                <span className="mc-bulk-info">
                                    {selectedIds.length} module(s) selected
                                </span>
                                <div className="mc-bulk-buttons">
                                    <button
                                        type="button"
                                        className="mc-act-btn btn-activate"
                                        disabled={bulkBusy}
                                        onClick={() => executeBulkAction('activate')}
                                    >
                                        ▶ Bulk Activate
                                    </button>
                                    <button
                                        type="button"
                                        className="mc-act-btn btn-freeze"
                                        disabled={bulkBusy}
                                        onClick={() => executeBulkAction('freeze')}
                                    >
                                        ⏸ Bulk Freeze
                                    </button>
                                    <button
                                        type="button"
                                        className="mc-act-btn btn-archive"
                                        disabled={bulkBusy}
                                        onClick={() => setConfirmModal({ open: true, type: 'bulk-archive', module: null, count: selectedIds.length })}
                                    >
                                        🗄 Bulk Archive
                                    </button>
                                    <button
                                        type="button"
                                        className="mc-clear-btn"
                                        disabled={bulkBusy}
                                        onClick={() => setSelectedIds([])}
                                    >
                                        Clear Selection
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Table Body */}
                        {modulesState.loading ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <div className="mc-skeleton" style={{ height: '42px', width: '100%' }} />
                                <div className="mc-skeleton" style={{ height: '42px', width: '100%' }} />
                                <div className="mc-skeleton" style={{ height: '42px', width: '100%' }} />
                                <div className="mc-skeleton" style={{ height: '42px', width: '100%' }} />
                            </div>
                        ) : modulesState.error ? (
                            <div className="mc-error-box" role="alert">
                                <span>{modulesState.error}</span>
                                <button type="button" className="mc-retry-btn" onClick={() => fetchDashboardData()}>
                                    Retry
                                </button>
                            </div>
                        ) : filteredModules.length === 0 ? (
                            <div className="mc-empty-box">
                                No Farmer modules match the active search or filter criteria.
                                {hasActiveFilters && (
                                    <div style={{ marginTop: '10px' }}>
                                        <button type="button" className="mc-clear-btn" onClick={clearFilters}>
                                            Reset Filters
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="mc-table-scroll">
                                <table className="mc-table">
                                    <thead>
                                        <tr>
                                            <th style={{ width: '34px' }}>
                                                <input
                                                    type="checkbox"
                                                    aria-label="Select all filtered eligible modules"
                                                    checked={allFilteredSelected}
                                                    onChange={toggleSelectAll}
                                                />
                                            </th>
                                            <th style={{ width: '36px' }}>#</th>
                                            <th>Module Name</th>
                                            <th>Category</th>
                                            <th>Status</th>
                                            <th>Usage (30 Days)</th>
                                            <th>Last Updated</th>
                                            <th>Control Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredModules.map((mod, idx) => {
                                            const badge = STATUS_BADGE_CONFIG[mod.status] || { label: mod.status, className: 'status-draft' };
                                            const usageCount = usageState.usageByKey[mod.moduleKey] || 0;
                                            const barPct = maxDisplayedUsage > 0 ? Math.round((usageCount / maxDisplayedUsage) * 100) : 0;
                                            const isSelected = selectedIds.includes(mod._id);
                                            const isBusy = actionBusyId === mod._id || bulkBusy;

                                            return (
                                                <tr key={mod._id}>
                                                    <td>
                                                        <input
                                                            type="checkbox"
                                                            aria-label={`Select ${mod.name}`}
                                                            checked={isSelected}
                                                            disabled={mod.isCore}
                                                            title={mod.isCore ? 'Protected core modules cannot be bulk-modified' : `Select ${mod.name}`}
                                                            onChange={() => toggleSelectOne(mod)}
                                                        />
                                                    </td>
                                                    <td>{idx + 1}</td>
                                                    <td>
                                                        <div className="mc-module-cell">
                                                            <span className="mc-module-icon" aria-hidden="true">{mod.icon || '📦'}</span>
                                                            <div>
                                                                <div className="mc-module-name">{mod.name}</div>
                                                                <div className="mc-module-key">{mod.moduleKey}</div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <span className="mc-cat-chip">{mod.category || 'General'}</span>
                                                    </td>
                                                    <td>
                                                        <span className={`mc-status-pill ${badge.className}`}>
                                                            <span className="mc-status-dot" aria-hidden="true" />
                                                            {badge.label}
                                                        </span>
                                                    </td>
                                                    <td className="mc-usage-cell">
                                                        {usageState.loading ? (
                                                            <div className="mc-skeleton" style={{ height: '16px', width: '90px' }} />
                                                        ) : usageState.error ? (
                                                            <span style={{ fontSize: '11.5px', color: '#94a3b8' }}>Unavailable</span>
                                                        ) : (
                                                            <>
                                                                <div className="mc-usage-top">
                                                                    <span>{usageCount.toLocaleString('en-IN')}</span>
                                                                    <span className="mc-usage-pct">{barPct}%</span>
                                                                </div>
                                                                <div className="mc-usage-track" aria-label={`30-day usage: ${usageCount} requests`}>
                                                                    <div className="mc-usage-fill" style={{ width: `${barPct}%` }} />
                                                                </div>
                                                            </>
                                                        )}
                                                    </td>
                                                    <td className="mc-date-cell">
                                                        {formatDateTime(mod.updatedAt)}
                                                    </td>
                                                    <td>
                                                        <div className="mc-actions-wrap">
                                                            {mod.status === 'Archived' ? (
                                                                <button
                                                                    type="button"
                                                                    className="mc-act-btn btn-activate"
                                                                    disabled={isBusy}
                                                                    onClick={() => executeSingleAction(mod, 'restore')}
                                                                >
                                                                    ▶ Restore
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    className="mc-act-btn btn-activate"
                                                                    disabled={isBusy || mod.status === 'Active'}
                                                                    title={mod.status === 'Active' ? 'Module is already Active' : `Activate ${mod.name}`}
                                                                    onClick={() => executeSingleAction(mod, 'activate')}
                                                                >
                                                                    ▶ Activate
                                                                </button>
                                                            )}

                                                            <button
                                                                type="button"
                                                                className="mc-act-btn btn-freeze"
                                                                disabled={isBusy || mod.isCore || mod.status === 'Disabled'}
                                                                title={
                                                                    mod.isCore
                                                                        ? 'Protected core module cannot be frozen'
                                                                        : mod.status === 'Disabled'
                                                                            ? 'Module is already Frozen'
                                                                            : `Freeze ${mod.name}`
                                                                }
                                                                onClick={() => executeSingleAction(mod, 'freeze')}
                                                            >
                                                                ⏸ Freeze
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="mc-act-btn btn-archive"
                                                                disabled={isBusy || mod.isCore || mod.status === 'Archived'}
                                                                title={
                                                                    mod.isCore
                                                                        ? 'Protected core module cannot be archived'
                                                                        : mod.status === 'Archived'
                                                                            ? 'Module is already Archived'
                                                                            : `Archive ${mod.name}`
                                                                }
                                                                onClick={() => setConfirmModal({ open: true, type: 'single-archive', module: mod, count: 1 })}
                                                            >
                                                                🗄 Archive
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="mc-act-btn btn-manage"
                                                                disabled={isBusy}
                                                                onClick={() => openManageModal(mod)}
                                                            >
                                                                ⚙ Manage
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>

                {/* Right Sidebar Widgets (28%) */}
                <aside className="mc-right-column" aria-label="Module Control Widgets">
                    {/* Quick Actions */}
                    <section className="mc-card" aria-label="Quick Actions">
                        <div className="mc-card-header">
                            <div className="mc-card-title-wrap">
                                <span aria-hidden="true">⚡</span>
                                <h2 className="mc-card-title">Quick Actions</h2>
                            </div>
                        </div>
                        <div className="mc-quick-grid">
                            <button
                                type="button"
                                className="mc-quick-btn mc-quick-btn-active tone-green"
                                disabled={bulkBusy}
                                onClick={() => handleQuickAction('activate')}
                            >
                                <span className="mc-quick-icon" aria-hidden="true">▶</span>
                                <span className="mc-quick-text">
                                    <span className="mc-quick-label">Activate Modules</span>
                                    <span className="mc-quick-hint">
                                        {selectedIds.length > 0 ? `${selectedIds.length} selected` : 'Enable selected'}
                                    </span>
                                </span>
                            </button>
                            <button
                                type="button"
                                className="mc-quick-btn mc-quick-btn-active tone-blue"
                                disabled={bulkBusy}
                                onClick={() => handleQuickAction('freeze')}
                            >
                                <span className="mc-quick-icon" aria-hidden="true">⏸</span>
                                <span className="mc-quick-text">
                                    <span className="mc-quick-label">Freeze Modules</span>
                                    <span className="mc-quick-hint">
                                        {selectedIds.length > 0 ? `${selectedIds.length} selected` : 'Temporarily disable'}
                                    </span>
                                </span>
                            </button>
                            <button
                                type="button"
                                className="mc-quick-btn mc-quick-btn-active tone-red"
                                disabled={bulkBusy}
                                onClick={() => handleQuickAction('archive')}
                            >
                                <span className="mc-quick-icon" aria-hidden="true">🗄</span>
                                <span className="mc-quick-text">
                                    <span className="mc-quick-label">Archive Modules</span>
                                    <span className="mc-quick-hint">
                                        {selectedIds.length > 0 ? `${selectedIds.length} selected` : 'Soft-archive'}
                                    </span>
                                </span>
                            </button>
                            <button
                                type="button"
                                className="mc-quick-btn mc-quick-btn-active tone-slate"
                                onClick={() => handleQuickAction('details')}
                            >
                                <span className="mc-quick-icon" aria-hidden="true">⚙</span>
                                <span className="mc-quick-text">
                                    <span className="mc-quick-label">View Module Details</span>
                                    <span className="mc-quick-hint">Inspect &amp; configure</span>
                                </span>
                            </button>
                        </div>
                    </section>

                    {/* Module Health Donut Chart */}
                    <section className="mc-card" aria-label="Module Health">
                        <div className="mc-card-header">
                            <div className="mc-card-title-wrap">
                                <span aria-hidden="true">💓</span>
                                <h2 className="mc-card-title">Module Health</h2>
                            </div>
                        </div>

                        {modulesState.loading ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                <div className="mc-skeleton" style={{ width: '128px', height: '128px', borderRadius: '50%' }} />
                                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <div className="mc-skeleton" style={{ height: '14px', width: '100%' }} />
                                    <div className="mc-skeleton" style={{ height: '14px', width: '90%' }} />
                                    <div className="mc-skeleton" style={{ height: '14px', width: '80%' }} />
                                </div>
                            </div>
                        ) : modulesState.error ? (
                            <div className="mc-empty-box">Module health data unavailable.</div>
                        ) : (
                            <div className="mc-health-body">
                                <div className="mc-donut-wrap">
                                    <svg
                                        width="128"
                                        height="128"
                                        viewBox="0 0 128 128"
                                        role="img"
                                        aria-label={`Module Health distribution: Total ${totalCount}, Active ${summary.active}, Frozen ${summary.disabled}, Archived ${summary.archived}, Maintenance ${summary.maintenance}, Draft ${summary.draft}`}
                                    >
                                        <title>Module Health Distribution</title>
                                        <circle
                                            cx="64"
                                            cy="64"
                                            r={radius}
                                            fill="transparent"
                                            stroke="#e2e8f0"
                                            strokeWidth="16"
                                        />
                                        {renderedArcs.map(arc => (
                                            <circle
                                                key={arc.key}
                                                cx="64"
                                                cy="64"
                                                r={radius}
                                                fill="transparent"
                                                stroke={arc.color}
                                                strokeWidth="16"
                                                strokeDasharray={arc.dashArray}
                                                strokeDashoffset={arc.dashOffset}
                                                transform="rotate(-90 64 64)"
                                            />
                                        ))}
                                    </svg>
                                    <div className="mc-donut-center">
                                        <span className="mc-donut-total">{totalCount}</span>
                                        <span className="mc-donut-sub">Total</span>
                                    </div>
                                </div>

                                <ul className="mc-health-legend">
                                    {donutSegments.map(seg => (
                                        <li key={seg.key} className="mc-legend-item">
                                            <span className="mc-legend-left">
                                                <span className="mc-legend-dot" style={{ background: seg.color }} aria-hidden="true" />
                                                <span>{seg.label}</span>
                                            </span>
                                            <span className="mc-legend-count">{seg.count}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </section>

                    {/* Recent Module Actions Timeline */}
                    <section className="mc-card" aria-label="Recent Module Actions">
                        <div className="mc-card-header">
                            <div className="mc-card-title-wrap">
                                <span aria-hidden="true">🕒</span>
                                <h2 className="mc-card-title">Recent Module Actions</h2>
                            </div>
                        </div>

                        {auditState.loading ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <div className="mc-skeleton" style={{ height: '38px', width: '100%' }} />
                                <div className="mc-skeleton" style={{ height: '38px', width: '100%' }} />
                                <div className="mc-skeleton" style={{ height: '38px', width: '100%' }} />
                            </div>
                        ) : auditState.error ? (
                            <div className="mc-error-box" role="alert">
                                <span>{auditState.error}</span>
                                <button type="button" className="mc-retry-btn" onClick={() => fetchDashboardData()}>
                                    Retry
                                </button>
                            </div>
                        ) : auditState.logs.length === 0 ? (
                            <div className="mc-empty-box">
                                No genuine module control actions have been recorded yet.
                            </div>
                        ) : (
                            <ul className="mc-timeline-list">
                                {auditState.logs.map((log) => (
                                    <li key={log._id} className="mc-timeline-item">
                                        <span className="mc-timeline-dot" aria-hidden="true">🧩</span>
                                        <div className="mc-timeline-content">
                                            <span className="mc-timeline-action">
                                                {formatAuditActionLabel(log.action)}
                                                {log.targetName ? `: ${log.targetName}` : log.targetId ? `: ${log.targetId}` : ''}
                                            </span>
                                            <span className="mc-timeline-meta">
                                                {log.actorName ? `By ${log.actorName} · ` : ''}
                                                {formatDateTime(log.createdAt)}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </aside>
            </div>

            {/* Archive Confirmation Modal */}
            {confirmModal.open && (
                <div className="mc-modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm Archive Action">
                    <div className="mc-modal-card" style={{ maxWidth: '440px' }}>
                        <div className="mc-modal-header">
                            <h3 className="mc-modal-title">Confirm Soft-Archive</h3>
                            <button
                                type="button"
                                className="mc-feedback-close"
                                onClick={() => setConfirmModal({ open: false, type: null, module: null, count: 0 })}
                                aria-label="Close confirmation"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="mc-modal-body">
                            <p style={{ margin: 0, fontSize: '13.5px', color: '#334155', lineHeight: 1.55 }}>
                                {confirmModal.type === 'bulk-archive'
                                    ? `Are you sure you want to archive ${confirmModal.count} selected Farmer module(s)? Archived modules are hidden from farmers and can be restored later.`
                                    : `Are you sure you want to archive "${confirmModal.module?.name}"? It will be set to Archived and can be restored later.`}
                            </p>
                        </div>
                        <div className="mc-modal-footer">
                            <button
                                type="button"
                                className="mc-btn-secondary"
                                onClick={() => setConfirmModal({ open: false, type: null, module: null, count: 0 })}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="mc-btn-danger"
                                onClick={() => {
                                    const { type, module: mod } = confirmModal;
                                    setConfirmModal({ open: false, type: null, module: null, count: 0 });
                                    if (type === 'bulk-archive') {
                                        executeBulkAction('archive');
                                    } else if (mod) {
                                        executeSingleAction(mod, 'archive');
                                    }
                                }}
                            >
                                Confirm Archive
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Manage Module Metadata Modal */}
            {manageModal.open && manageModal.module && (
                <div className="mc-modal-backdrop" role="dialog" aria-modal="true" aria-label="Manage Module Settings">
                    <div className="mc-modal-card">
                        <div className="mc-modal-header">
                            <h3 className="mc-modal-title">
                                Manage Module: {manageModal.module.name}
                            </h3>
                            <button
                                type="button"
                                className="mc-feedback-close"
                                onClick={() => setManageModal(prev => ({ ...prev, open: false }))}
                                aria-label="Close modal"
                            >
                                ✕
                            </button>
                        </div>
                        <form onSubmit={handleSaveMetadata}>
                            <div className="mc-modal-body">
                                {manageModal.error && (
                                    <div className="mc-error-box" role="alert">{manageModal.error}</div>
                                )}
                                <div className="mc-form-grid">
                                    <div className="mc-form-group full">
                                        <label htmlFor="mc-mod-key">Module Key (Read-Only)</label>
                                        <input id="mc-mod-key" type="text" value={manageModal.module.moduleKey} disabled />
                                    </div>
                                    <div className="mc-form-group">
                                        <label htmlFor="mc-mod-name">Module Name *</label>
                                        <input
                                            id="mc-mod-name"
                                            type="text"
                                            maxLength={100}
                                            required
                                            value={manageModal.form.name}
                                            onChange={(e) => setManageModal(prev => ({ ...prev, form: { ...prev.form, name: e.target.value } }))}
                                        />
                                    </div>
                                    <div className="mc-form-group">
                                        <label htmlFor="mc-mod-cat">Category</label>
                                        <input
                                            id="mc-mod-cat"
                                            type="text"
                                            value={manageModal.form.category}
                                            onChange={(e) => setManageModal(prev => ({ ...prev, form: { ...prev.form, category: e.target.value } }))}
                                        />
                                    </div>
                                    <div className="mc-form-group">
                                        <label htmlFor="mc-mod-icon">Icon</label>
                                        <input
                                            id="mc-mod-icon"
                                            type="text"
                                            value={manageModal.form.icon}
                                            onChange={(e) => setManageModal(prev => ({ ...prev, form: { ...prev.form, icon: e.target.value } }))}
                                        />
                                    </div>
                                    <div className="mc-form-group">
                                        <label htmlFor="mc-mod-sort">Sort Order</label>
                                        <input
                                            id="mc-mod-sort"
                                            type="number"
                                            value={manageModal.form.sortOrder}
                                            onChange={(e) => setManageModal(prev => ({ ...prev, form: { ...prev.form, sortOrder: e.target.value } }))}
                                        />
                                    </div>
                                    <div className="mc-form-group full">
                                        <label htmlFor="mc-mod-route">
                                            Route {manageModal.module.isCore ? '(Locked for Core Module)' : ''}
                                        </label>
                                        <input
                                            id="mc-mod-route"
                                            type="text"
                                            disabled={manageModal.module.isCore}
                                            value={manageModal.form.route}
                                            onChange={(e) => setManageModal(prev => ({ ...prev, form: { ...prev.form, route: e.target.value } }))}
                                        />
                                    </div>
                                    <div className="mc-form-group full">
                                        <label htmlFor="mc-mod-desc">Description</label>
                                        <textarea
                                            id="mc-mod-desc"
                                            rows={3}
                                            maxLength={500}
                                            value={manageModal.form.description}
                                            onChange={(e) => setManageModal(prev => ({ ...prev, form: { ...prev.form, description: e.target.value } }))}
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="mc-modal-footer">
                                <button
                                    type="button"
                                    className="mc-btn-secondary"
                                    onClick={() => setManageModal(prev => ({ ...prev, open: false }))}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="mc-btn-primary" disabled={manageModal.saving}>
                                    {manageModal.saving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModuleControlDashboard;
