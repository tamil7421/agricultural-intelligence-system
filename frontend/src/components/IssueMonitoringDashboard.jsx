import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';
import './IssueMonitoringDashboard.css';

const RANGE_LABELS = {
    '7d': 'Last 7 Days',
    '30d': 'Last 30 Days',
    '90d': 'Last 90 Days'
};

const PAGE_SIZE = 6;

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

const escapeCsvCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
};

const SEVERITY_COLORS = {
    Critical: '#ef4444',
    Warning: '#f59e0b',
    Informational: '#3b82f6'
};

const IssueMonitoringDashboard = () => {
    const navigate = useNavigate();
    const overviewSeqRef = useRef(0);
    const tableSeqRef = useRef(0);
    const tableSectionRef = useRef(null);

    const [range, setRange] = useState('30d');
    const [overviewState, setOverviewState] = useState({
        loading: true,
        error: null,
        data: null
    });

    // Step 5: Incidents Table State (GET /api/admin/incidents)
    const [tableState, setTableState] = useState({
        loading: true,
        error: null,
        incidents: [],
        total: 0,
        totalPages: 1
    });
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [severityFilter, setSeverityFilter] = useState('all');
    const [moduleFilter, setModuleFilter] = useState('all');
    const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest'
    const [page, setPage] = useState(1);

    // Step 5: Investigation Modal & Actions
    const [modalState, setModalState] = useState({
        open: false,
        loading: false,
        error: null,
        incident: null,
        events: [],
        contributingEvents: []
    });
    const [confirmAction, setConfirmAction] = useState(null); // null | 'acknowledge' | 'resolve'
    const [resolutionNote, setResolutionNote] = useState('');
    const [actionBusy, setActionBusy] = useState(false);
    const [feedback, setFeedback] = useState(null); // { tone: 'success'|'error', message }

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const fetchOverview = useCallback(async (selectedRange, signal) => {
        const seq = ++overviewSeqRef.current;
        const token = localStorage.getItem('token');

        if (!token) {
            setOverviewState({
                loading: false,
                error: 'Authentication required. Please sign in as Admin.',
                data: null
            });
            return;
        }

        setOverviewState(prev => ({ ...prev, loading: true, error: null }));

        try {
            const res = await apiFetch(
                `${API_BASE_URL}/api/admin/issue-monitoring/overview?range=${encodeURIComponent(selectedRange)}`,
                { headers: { Authorization: `Bearer ${token}` }, signal }
            );
            if (signal?.aborted || seq !== overviewSeqRef.current) return;
            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }
            const json = await res.json();
            if (!res.ok || !json.success) {
                setOverviewState({ loading: false, error: json.message || 'Unable to load issue monitoring data.', data: null });
                return;
            }
            setOverviewState({ loading: false, error: null, data: json });
        } catch (err) {
            if (err?.name === 'AbortError' || seq !== overviewSeqRef.current) return;
            setOverviewState({ loading: false, error: 'Failed to reach issue monitoring API.', data: null });
        }
    }, [navigate]);

    const fetchIncidents = useCallback(async (signal) => {
        const seq = ++tableSeqRef.current;
        const token = localStorage.getItem('token');
        if (!token) {
            setTableState(prev => ({ ...prev, loading: false, error: 'Authentication required.' }));
            return;
        }

        setTableState(prev => ({ ...prev, loading: true, error: null }));

        try {
            const params = new URLSearchParams({
                page: String(page),
                limit: String(PAGE_SIZE)
            });
            if (statusFilter !== 'all') params.set('status', statusFilter);
            if (severityFilter !== 'all') params.set('severity', severityFilter);
            if (moduleFilter !== 'all') params.set('module', moduleFilter);
            if (debouncedSearch) params.set('search', debouncedSearch);

            const res = await apiFetch(
                `${API_BASE_URL}/api/admin/incidents?${params.toString()}`,
                { headers: { Authorization: `Bearer ${token}` }, signal }
            );
            if (signal?.aborted || seq !== tableSeqRef.current) return;
            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }
            const json = await res.json();
            if (!res.ok || !json.success) {
                setTableState(prev => ({ ...prev, loading: false, error: json.message || 'Unable to load incidents.' }));
                return;
            }
            setTableState({
                loading: false,
                error: null,
                incidents: Array.isArray(json.data) ? json.data : [],
                total: Number(json.total) || 0,
                totalPages: Number(json.totalPages) || 1
            });
        } catch (err) {
            if (err?.name === 'AbortError' || seq !== tableSeqRef.current) return;
            setTableState(prev => ({ ...prev, loading: false, error: 'Failed to reach incidents API.' }));
        }
    }, [navigate, page, statusFilter, severityFilter, moduleFilter, debouncedSearch]);

    useEffect(() => {
        const controller = new AbortController();
        Promise.resolve().then(() => {
            if (!controller.signal.aborted) fetchOverview(range, controller.signal);
        });
        return () => controller.abort();
    }, [range, fetchOverview]);

    useEffect(() => {
        const controller = new AbortController();
        Promise.resolve().then(() => {
            if (!controller.signal.aborted) fetchIncidents(controller.signal);
        });
        return () => controller.abort();
    }, [fetchIncidents]);

    const openInvestigation = async (incidentId) => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/admin-login');
            return;
        }

        setConfirmAction(null);
        setResolutionNote('');
        setModalState({
            open: true,
            loading: true,
            error: null,
            incident: null,
            events: [],
            contributingEvents: []
        });

        try {
            const headers = { Authorization: `Bearer ${token}` };
            const [incRes, evtRes] = await Promise.all([
                apiFetch(`${API_BASE_URL}/api/admin/incidents/${incidentId}`, { headers }),
                apiFetch(`${API_BASE_URL}/api/admin/incidents/${incidentId}/events`, { headers })
            ]);

            if (incRes.status === 401 || evtRes.status === 401) {
                navigate('/admin-login');
                return;
            }

            const incJson = await incRes.json();
            const evtJson = await evtRes.json();

            if (!incRes.ok || !incJson.success) {
                setModalState(prev => ({ ...prev, loading: false, error: incJson.message || 'Failed to load incident details.' }));
                return;
            }

            let contributing = [];
            if (incJson.data?.category === 'security') {
                try {
                    const contribRes = await apiFetch(`${API_BASE_URL}/api/admin/incidents/${incidentId}/contributing-events`, { headers });
                    if (contribRes.ok) {
                        const contribJson = await contribRes.json();
                        if (contribJson.success && Array.isArray(contribJson.data)) {
                            contributing = contribJson.data;
                        }
                    }
                } catch {
                    // Non-blocking
                }
            }

            setModalState({
                open: true,
                loading: false,
                error: null,
                incident: incJson.data,
                events: evtRes.ok && evtJson.success && Array.isArray(evtJson.data) ? evtJson.data : [],
                contributingEvents: contributing
            });
        } catch {
            setModalState(prev => ({ ...prev, loading: false, error: 'Network error loading incident investigation details.' }));
        }
    };

    const executeIncidentAction = async (actionType) => {
        const inc = modalState.incident;
        if (!inc || actionBusy) return;

        if (actionType === 'resolve' && !resolutionNote.trim()) {
            setFeedback({ tone: 'error', message: 'A resolution note is required to resolve an incident.' });
            return;
        }

        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/admin-login');
            return;
        }

        setActionBusy(true);
        setFeedback(null);

        try {
            const endpoint = actionType === 'acknowledge'
                ? `${API_BASE_URL}/api/admin/incidents/${inc._id}/acknowledge`
                : `${API_BASE_URL}/api/admin/incidents/${inc._id}/resolve`;

            const res = await apiFetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: actionType === 'resolve' ? JSON.stringify({ resolutionNote: resolutionNote.trim() }) : undefined
            });

            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }

            const json = await res.json();
            if (!res.ok || !json.success) {
                setFeedback({ tone: 'error', message: json.message || `Failed to ${actionType} incident.` });
                return;
            }

            setConfirmAction(null);
            setResolutionNote('');
            setFeedback({ tone: 'success', message: json.message || `Incident ${actionType}d successfully.` });
            await Promise.all([fetchOverview(range), fetchIncidents(), openInvestigation(inc._id)]);
        } catch {
            setFeedback({ tone: 'error', message: `Network error while attempting to ${actionType} incident.` });
        } finally {
            setActionBusy(false);
        }
    };

    const { loading, error, data } = overviewState;
    const allTime = data?.issueSummary?.allTime || {};
    const period = data?.issueSummary?.selectedPeriod || {};
    const sysHealth = data?.systemHealth || {};
    const issueTrend = useMemo(() => (Array.isArray(data?.issueTrend) ? data.issueTrend : []), [data]);
    const moduleDist = useMemo(() => (Array.isArray(data?.moduleDistribution) ? data.moduleDistribution : []), [data]);
    const severityDist = useMemo(() => (Array.isArray(data?.severityDistribution) ? data.severityDistribution : []), [data]);
    const farm = data?.farmInsights || {};

    const displayedIncidents = useMemo(() => {
        const list = [...tableState.incidents];
        if (sortOrder === 'oldest') {
            list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        } else {
            list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }
        return list;
    }, [tableState.incidents, sortOrder]);

    const availableModules = useMemo(() => {
        const set = new Set(moduleDist.map(m => m.moduleKey).filter(Boolean));
        return Array.from(set).sort();
    }, [moduleDist]);

    const hasActiveFilters = searchInput.trim() !== '' || statusFilter !== 'all' || severityFilter !== 'all' || moduleFilter !== 'all' || sortOrder !== 'newest';

    const clearFilters = () => {
        setSearchInput('');
        setDebouncedSearch('');
        setStatusFilter('all');
        setSeverityFilter('all');
        setModuleFilter('all');
        setSortOrder('newest');
        setPage(1);
    };

    const handleExportCsv = () => {
        if (displayedIncidents.length === 0) {
            setFeedback({ tone: 'error', message: 'No incident records currently loaded to export.' });
            return;
        }
        const headers = [
            'Incident Key',
            'Title',
            'Category',
            'Module',
            'Severity',
            'Status',
            'Occurrence Count',
            'Reported Date',
            'Acknowledged Date',
            'Resolved Date'
        ];
        const rows = displayedIncidents.map(inc => [
            escapeCsvCell(inc.incidentKey),
            escapeCsvCell(inc.title),
            escapeCsvCell(inc.category),
            escapeCsvCell(inc.affectedModule || 'unmapped'),
            escapeCsvCell(inc.severity),
            escapeCsvCell(inc.status),
            escapeCsvCell(inc.occurrenceCount ?? 1),
            escapeCsvCell(formatDateTime(inc.createdAt)),
            escapeCsvCell(formatDateTime(inc.acknowledgedAt, 'Not acknowledged')),
            escapeCsvCell(formatDateTime(inc.resolvedAt, 'Not resolved'))
        ].join(','));

        const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `issue-monitoring-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const trendChart = useMemo(() => {
        if (issueTrend.length === 0) return null;
        const width = 360;
        const height = 148;
        const padX = 12;
        const padY = 14;
        const maxVal = Math.max(1, ...issueTrend.flatMap(d => [d.opened || 0, d.acknowledged || 0, d.resolved || 0]));
        const stepX = issueTrend.length > 1 ? (width - padX * 2) / (issueTrend.length - 1) : 0;

        const buildPath = (field) =>
            issueTrend
                .map((d, i) => {
                    const x = issueTrend.length > 1 ? padX + i * stepX : width / 2;
                    const y = height - padY - ((d[field] || 0) / maxVal) * (height - padY * 2);
                    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                })
                .join(' ');

        return {
            width,
            height,
            openedPath: buildPath('opened'),
            ackPath: buildPath('acknowledged'),
            resolvedPath: buildPath('resolved')
        };
    }, [issueTrend]);

    const totalSeverity = severityDist.reduce((s, item) => s + (item.count || 0), 0);
    const donutArcs = useMemo(() => {
        if (totalSeverity <= 0) return [];
        const radius = 46;
        const circumference = 2 * Math.PI * radius;
        let cumulative = 0;
        return severityDist
            .filter(item => item.count > 0)
            .map(item => {
                const ratio = item.count / totalSeverity;
                const dashLength = ratio * circumference;
                const dashOffset = -cumulative * circumference;
                cumulative += ratio;
                return {
                    ...item,
                    color: SEVERITY_COLORS[item.severity] || '#64748b',
                    dashArray: `${dashLength} ${circumference}`,
                    dashOffset
                };
            });
    }, [severityDist, totalSeverity]);

    const maxModCount = Math.max(1, ...moduleDist.map(m => m.count || 0));

    return (
        <div className="im-dashboard">
            {/* Hero Banner */}
            <section className="im-hero" aria-label="Issue Monitoring Banner">
                <div className="im-hero-content">
                    <div className="im-hero-badge" aria-hidden="true">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            <line x1="12" y1="8" x2="12" y2="12" />
                            <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                    </div>
                    <div>
                        <h1 className="im-hero-title">Issue Monitoring</h1>
                        <p className="im-hero-subtitle">Identify and investigate errors</p>
                        <p className="im-hero-desc">
                            Track, analyze, and resolve system issues across all modules in real time.
                        </p>
                    </div>
                </div>
                <div className="im-hero-controls">
                    <div className="im-range-pills" role="group" aria-label="Issue monitoring date range">
                        {(['7d', '30d', '90d']).map(r => (
                            <button
                                key={r}
                                type="button"
                                className={`im-range-tab ${range === r ? 'active' : ''}`}
                                aria-pressed={range === r}
                                onClick={() => setRange(r)}
                            >
                                {r === '7d' ? '7 Days' : r === '30d' ? '30 Days' : '90 Days'}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="im-hero-bg-art" aria-hidden="true" />
            </section>

            {feedback && (
                <div className={`im-feedback tone-${feedback.tone}`} role="status">
                    <span>{feedback.message}</span>
                    <button type="button" className="im-modal-close" aria-label="Dismiss message" onClick={() => setFeedback(null)}>✕</button>
                </div>
            )}

            {error && (
                <div className="im-error-box" role="alert">
                    <span>{error}</span>
                    <button type="button" className="im-retry-btn" onClick={() => fetchOverview(range)}>Retry</button>
                </div>
            )}

            {/* Six KPI Cards */}
            <section className="im-kpi-grid" aria-label="Issue Monitoring KPIs">
                <div className="im-kpi-card tone-rose">
                    <div className="im-kpi-icon" aria-hidden="true">⚠️</div>
                    <div className="im-kpi-body">
                        <span className="im-kpi-label">Total Issues</span>
                        {loading ? <div className="im-skeleton" style={{ width: '44px', height: '24px', marginTop: '6px' }} /> : <span className="im-kpi-value">{period.total ?? 0}</span>}
                        <span className="im-kpi-sub">{loading ? '...' : `${allTime.total ?? 0} All-time`}</span>
                    </div>
                </div>

                <div className="im-kpi-card tone-amber">
                    <div className="im-kpi-icon" aria-hidden="true">🕒</div>
                    <div className="im-kpi-body">
                        <span className="im-kpi-label">Open Issues</span>
                        {loading ? <div className="im-skeleton" style={{ width: '44px', height: '24px', marginTop: '6px' }} /> : <span className="im-kpi-value">{allTime.open ?? 0}</span>}
                        <span className="im-kpi-sub">{loading ? '...' : `${period.open ?? 0} in ${RANGE_LABELS[range]}`}</span>
                    </div>
                </div>

                <div className="im-kpi-card tone-green">
                    <div className="im-kpi-icon" aria-hidden="true">✅</div>
                    <div className="im-kpi-body">
                        <span className="im-kpi-label">Resolved Issues</span>
                        {loading ? <div className="im-skeleton" style={{ width: '44px', height: '24px', marginTop: '6px' }} /> : <span className="im-kpi-value">{allTime.resolved ?? 0}</span>}
                        <span className="im-kpi-sub">{loading ? '...' : `${period.resolved ?? 0} in ${RANGE_LABELS[range]}`}</span>
                    </div>
                </div>

                <div className="im-kpi-card tone-blue">
                    <div className="im-kpi-icon" aria-hidden="true">🔄</div>
                    <div className="im-kpi-body">
                        <span className="im-kpi-label">Acknowledged</span>
                        {loading ? <div className="im-skeleton" style={{ width: '44px', height: '24px', marginTop: '6px' }} /> : <span className="im-kpi-value">{allTime.acknowledged ?? 0}</span>}
                        <span className="im-kpi-sub">In Progress</span>
                    </div>
                </div>

                <div className="im-kpi-card tone-purple">
                    <div className="im-kpi-icon" aria-hidden="true">🐞</div>
                    <div className="im-kpi-body">
                        <span className="im-kpi-label">Critical Issues</span>
                        {loading ? <div className="im-skeleton" style={{ width: '44px', height: '24px', marginTop: '6px' }} /> : <span className="im-kpi-value">{allTime.criticalOpen ?? 0}</span>}
                        <span className="im-kpi-sub">Active critical</span>
                    </div>
                </div>

                <div className="im-kpi-card tone-emerald">
                    <div className="im-kpi-icon" aria-hidden="true">🛡️</div>
                    <div className="im-kpi-body">
                        <span className="im-kpi-label">System Health</span>
                        {loading ? <div className="im-skeleton" style={{ width: '74px', height: '24px', marginTop: '6px' }} /> : (
                            <span className="im-kpi-value" style={{ fontSize: '18px' }}>{sysHealth.status || 'Unavailable'}</span>
                        )}
                        <span className="im-kpi-sub">
                            {loading ? '...' : sysHealth.apiSuccessRate !== null && sysHealth.apiSuccessRate !== undefined ? `${sysHealth.apiSuccessRate}% API Success` : 'No telemetry'}
                        </span>
                    </div>
                </div>
            </section>

            {/* Middle Row: Interactive Recent Issues & Alerts + Issue Trend */}
            <div className="im-middle-grid">
                <section ref={tableSectionRef} className="im-card" aria-label="Recent Issues and Alerts">
                    <div className="im-card-header">
                        <div className="im-card-title-wrap">
                            <span aria-hidden="true">📋</span>
                            <h2 className="im-card-title">Recent Issues &amp; Alerts</h2>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span className="im-pill">{tableState.total} Matching</span>
                            <button
                                type="button"
                                className="im-btn-export"
                                disabled={tableState.loading || displayedIncidents.length === 0}
                                onClick={handleExportCsv}
                            >
                                ⬇ Export Report
                            </button>
                        </div>
                    </div>

                    {/* Search, Filters & Sort Toolbar */}
                    <div className="im-toolbar">
                        <div className="im-search-wrap">
                            <span className="im-search-icon" aria-hidden="true">🔍</span>
                            <input
                                type="text"
                                className="im-search-input"
                                placeholder="Search title, key, or module..."
                                aria-label="Search incidents by title, incident key, or module"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                            />
                            {searchInput && (
                                <button type="button" className="im-search-clear" aria-label="Clear search" onClick={() => setSearchInput('')}>
                                    ✕
                                </button>
                            )}
                        </div>

                        <select className="im-select" aria-label="Filter by status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                            <option value="all">All Statuses</option>
                            <option value="Open">Open</option>
                            <option value="Acknowledged">Acknowledged</option>
                            <option value="Resolved">Resolved</option>
                        </select>

                        <select className="im-select" aria-label="Filter by severity" value={severityFilter} onChange={(e) => { setSeverityFilter(e.target.value); setPage(1); }}>
                            <option value="all">All Severities</option>
                            <option value="Critical">Critical</option>
                            <option value="Warning">Warning</option>
                            <option value="Informational">Informational</option>
                        </select>

                        <select className="im-select" aria-label="Filter by module" value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }}>
                            <option value="all">All Modules</option>
                            {availableModules.map(mod => (
                                <option key={mod} value={mod}>{mod}</option>
                            ))}
                        </select>

                        <select className="im-select" aria-label="Sort by reported date" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
                            <option value="newest">Newest First</option>
                            <option value="oldest">Oldest First</option>
                        </select>

                        {hasActiveFilters && (
                            <button type="button" className="im-btn-outline" onClick={clearFilters}>
                                Clear Filters
                            </button>
                        )}
                    </div>

                    {tableState.loading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <div className="im-skeleton" style={{ height: '38px' }} />
                            <div className="im-skeleton" style={{ height: '38px' }} />
                            <div className="im-skeleton" style={{ height: '38px' }} />
                        </div>
                    ) : tableState.error ? (
                        <div className="im-error-box" role="alert">
                            <span>{tableState.error}</span>
                            <button type="button" className="im-retry-btn" onClick={() => fetchIncidents()}>Retry</button>
                        </div>
                    ) : displayedIncidents.length === 0 ? (
                        <div className="im-empty-box">
                            No incidents match your active search or filter criteria.
                            {hasActiveFilters && (
                                <div style={{ marginTop: '10px' }}>
                                    <button type="button" className="im-btn-outline" onClick={clearFilters}>Reset Filters</button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="im-table-scroll">
                                <table className="im-table">
                                    <thead>
                                        <tr>
                                            <th>Issue ID</th>
                                            <th>Issue / Error</th>
                                            <th>Module</th>
                                            <th>Severity</th>
                                            <th>Status</th>
                                            <th>Reported On</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {displayedIncidents.map((inc) => (
                                            <tr key={inc._id}>
                                                <td><span className="im-key-code">{inc.incidentKey}</span></td>
                                                <td style={{ fontWeight: 600 }}>{inc.title}</td>
                                                <td>{inc.affectedModule || 'unmapped'}</td>
                                                <td>
                                                    <span className={`im-sev-pill sev-${(inc.severity || 'warning').toLowerCase()}`}>
                                                        {inc.severity}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={`im-stat-pill stat-${(inc.status || 'open').toLowerCase()}`}>
                                                        {inc.status}
                                                    </span>
                                                </td>
                                                <td style={{ whiteSpace: 'nowrap', color: '#475569' }}>{formatDateTime(inc.createdAt)}</td>
                                                <td>
                                                    <button
                                                        type="button"
                                                        className="im-view-btn"
                                                        aria-label={`Investigate ${inc.incidentKey}`}
                                                        onClick={() => openInvestigation(inc._id)}
                                                    >
                                                        👁 Investigate
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {tableState.totalPages > 1 && (
                                <div className="im-pagination">
                                    <span>Page {page} of {tableState.totalPages} ({tableState.total} total)</span>
                                    <div className="im-page-btns">
                                        <button type="button" className="im-page-btn" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
                                            Prev
                                        </button>
                                        <button type="button" className="im-page-btn" disabled={page >= tableState.totalPages} onClick={() => setPage(p => Math.min(tableState.totalPages, p + 1))}>
                                            Next
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </section>

                <section className="im-card" aria-label="Issue Trend">
                    <div className="im-card-header">
                        <div className="im-card-title-wrap">
                            <span aria-hidden="true">📈</span>
                            <h2 className="im-card-title">Issue Trend</h2>
                        </div>
                        <span className="im-pill">{RANGE_LABELS[range]}</span>
                    </div>

                    {loading ? (
                        <div className="im-skeleton" style={{ height: '160px' }} />
                    ) : !trendChart ? (
                        <div className="im-empty-box">No trend data available.</div>
                    ) : (
                        <div>
                            <svg viewBox={`0 0 ${trendChart.width} ${trendChart.height}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label={`Issue trend over ${RANGE_LABELS[range]}`}>
                                <path d={trendChart.openedPath} fill="none" stroke="#ef4444" strokeWidth="2.3" strokeLinejoin="round" />
                                <path d={trendChart.ackPath} fill="none" stroke="#f59e0b" strokeWidth="2.3" strokeLinejoin="round" />
                                <path d={trendChart.resolvedPath} fill="none" stroke="#16a34a" strokeWidth="2.3" strokeLinejoin="round" />
                            </svg>
                            <div className="im-axis-labels">
                                <span>{issueTrend[0]?.label}</span>
                                <span>{issueTrend[Math.floor(issueTrend.length / 2)]?.label}</span>
                                <span>{issueTrend[issueTrend.length - 1]?.label}</span>
                            </div>
                            <div className="im-trend-legend">
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><span className="im-legend-dot" style={{ background: '#ef4444' }} />Opened</span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><span className="im-legend-dot" style={{ background: '#f59e0b' }} />Acknowledged</span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><span className="im-legend-dot" style={{ background: '#16a34a' }} />Resolved</span>
                            </div>
                        </div>
                    )}
                </section>
            </div>

            {/* Bottom Row: Clickable Issues by Module, Clickable Issue Distribution, Quick Actions */}
            <div className="im-bottom-grid">
                <section className="im-card" aria-label="Issues by Module">
                    <div className="im-card-header">
                        <div className="im-card-title-wrap">
                            <span aria-hidden="true">🧩</span>
                            <h2 className="im-card-title">Issues by Module</h2>
                        </div>
                        <span className="im-pill">{RANGE_LABELS[range]}</span>
                    </div>

                    {loading ? (
                        <div className="im-skeleton" style={{ height: '140px' }} />
                    ) : moduleDist.length === 0 ? (
                        <div className="im-empty-box">No module incidents in {RANGE_LABELS[range].toLowerCase()}.</div>
                    ) : (
                        <div className="im-mod-bars">
                            {moduleDist.map(m => {
                                const isActive = moduleFilter === m.moduleKey;
                                return (
                                    <button
                                        key={m.moduleKey}
                                        type="button"
                                        className={`im-mod-bar-btn ${isActive ? 'active' : ''}`}
                                        onClick={() => {
                                            setModuleFilter(prev => (prev === m.moduleKey ? 'all' : m.moduleKey));
                                            setPage(1);
                                            tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                        }}
                                        title={`Filter table by ${m.moduleKey}`}
                                    >
                                        <div className="im-mod-bar-row">
                                            <div className="im-mod-bar-top">
                                                <span>{m.moduleKey}</span>
                                                <strong>{m.count}</strong>
                                            </div>
                                            <div className="im-mod-bar-track">
                                                <div className="im-mod-bar-fill" style={{ width: `${Math.round((m.count / maxModCount) * 100)}%` }} />
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </section>

                <section className="im-card" aria-label="Issue Distribution">
                    <div className="im-card-header">
                        <div className="im-card-title-wrap">
                            <span aria-hidden="true">🍩</span>
                            <h2 className="im-card-title">Issue Distribution</h2>
                        </div>
                        <span className="im-pill">{RANGE_LABELS[range]}</span>
                    </div>

                    {loading ? (
                        <div className="im-skeleton" style={{ height: '140px' }} />
                    ) : (
                        <div className="im-donut-body">
                            <div className="im-donut-wrap">
                                <svg width="128" height="128" viewBox="0 0 128 128" role="img" aria-label={`Issue severity distribution total ${totalSeverity}`}>
                                    <circle cx="64" cy="64" r="46" fill="transparent" stroke="#e2e8f0" strokeWidth="16" />
                                    {donutArcs.map(arc => (
                                        <circle
                                            key={arc.severity}
                                            cx="64"
                                            cy="64"
                                            r="46"
                                            fill="transparent"
                                            stroke={arc.color}
                                            strokeWidth="16"
                                            strokeDasharray={arc.dashArray}
                                            strokeDashoffset={arc.dashOffset}
                                            transform="rotate(-90 64 64)"
                                        />
                                    ))}
                                </svg>
                                <div className="im-donut-center">
                                    <span className="im-donut-total">{totalSeverity}</span>
                                    <span className="im-donut-sub">Period Total</span>
                                </div>
                            </div>

                            <ul className="im-legend-list">
                                {severityDist.map(item => {
                                    const isActive = severityFilter === item.severity;
                                    return (
                                        <li key={item.severity}>
                                            <button
                                                type="button"
                                                className={`im-sev-filter-btn ${isActive ? 'active' : ''}`}
                                                onClick={() => {
                                                    setSeverityFilter(prev => (prev === item.severity ? 'all' : item.severity));
                                                    setPage(1);
                                                    tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                                }}
                                            >
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                                                    <span className="im-legend-dot" style={{ background: SEVERITY_COLORS[item.severity] || '#64748b' }} />
                                                    <span>{item.severity}</span>
                                                </span>
                                                <strong>{item.count}</strong>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    )}
                </section>

                <section className="im-card" aria-label="Quick Actions">
                    <div className="im-card-header">
                        <div className="im-card-title-wrap">
                            <span aria-hidden="true">⚡</span>
                            <h2 className="im-card-title">Quick Actions</h2>
                        </div>
                    </div>

                    <div className="im-quick-grid">
                        <button
                            type="button"
                            className="im-quick-btn tone-green"
                            disabled={displayedIncidents.length === 0}
                            onClick={() => openInvestigation(displayedIncidents[0]._id)}
                        >
                            <span aria-hidden="true" style={{ fontSize: '18px' }}>🔍</span>
                            <span>
                                <span className="im-quick-label">Investigate Issue</span>
                                <span className="im-quick-hint">Inspect latest incident</span>
                            </span>
                        </button>
                        <button
                            type="button"
                            className="im-quick-btn tone-blue"
                            onClick={() => { fetchOverview(range); fetchIncidents(); }}
                        >
                            <span aria-hidden="true" style={{ fontSize: '18px' }}>🔄</span>
                            <span>
                                <span className="im-quick-label">Refresh Data</span>
                                <span className="im-quick-hint">Reload overview &amp; table</span>
                            </span>
                        </button>
                        <button
                            type="button"
                            className="im-quick-btn tone-amber"
                            disabled={displayedIncidents.length === 0}
                            onClick={handleExportCsv}
                        >
                            <span aria-hidden="true" style={{ fontSize: '18px' }}>📥</span>
                            <span>
                                <span className="im-quick-label">Export Report</span>
                                <span className="im-quick-hint">Download loaded CSV</span>
                            </span>
                        </button>
                        <button
                            type="button"
                            className="im-quick-btn tone-slate"
                            onClick={() => navigate('/admin/system-admin?section=overview')}
                        >
                            <span aria-hidden="true" style={{ fontSize: '18px' }}>🛠️</span>
                            <span>
                                <span className="im-quick-label">Incident Console</span>
                                <span className="im-quick-hint">System Admin view</span>
                            </span>
                        </button>
                    </div>
                </section>
            </div>

            {/* Farm Insights Overview */}
            <section className="im-card" aria-label="Farm Insights Overview">
                <div className="im-card-header">
                    <div className="im-card-title-wrap">
                        <span aria-hidden="true">🌾</span>
                        <h2 className="im-card-title">Farm Insights Overview</h2>
                    </div>
                    <span className="im-pill">Live MongoDB Data</span>
                </div>

                {loading ? (
                    <div className="im-skeleton" style={{ height: '82px' }} />
                ) : (
                    <div className="im-farm-grid">
                        <div className="im-farm-tile">
                            <span className="im-farm-val">{farm.farmers?.totalFarmers ?? 0} Farmers</span>
                            <span className="im-farm-lbl">Farmer Activity (30d)</span>
                            <span className="im-farm-sub">
                                {farm.farmers?.activeFarmers30d ?? 0} Active · {farm.farmers?.inactiveFarmers30d ?? 0} Inactive
                            </span>
                        </div>
                        <div className="im-farm-tile">
                            <span className="im-farm-val">
                                {farm.farmers?.landSize?.totalAcres !== null && farm.farmers?.landSize?.totalAcres !== undefined
                                    ? `${farm.farmers.landSize.totalAcres} Acres`
                                    : 'Unavailable'}
                            </span>
                            <span className="im-farm-lbl">Recorded Farm Land</span>
                            <span className="im-farm-sub">
                                {farm.farmers?.landSize?.recordedCount ?? 0} recorded · {farm.farmers?.landSize?.missingCount ?? 0} missing
                            </span>
                        </div>
                        <div className="im-farm-tile">
                            <span className="im-farm-val">{farm.cropRecommendations?.total ?? 0} Queries</span>
                            <span className="im-farm-lbl">Crop &amp; Fertilizer Advisory</span>
                            <span className="im-farm-sub">
                                {farm.fertilizerRecommendations?.total ?? 0} Fertilizer · {farm.diseaseDetections?.total ?? 0} Detections
                            </span>
                        </div>
                        <div className="im-farm-tile">
                            <span className="im-farm-val">{(farm.marketPrices?.totalRecords ?? 0).toLocaleString('en-IN')}</span>
                            <span className="im-farm-lbl">Market Price Records</span>
                            <span className="im-farm-sub">
                                {farm.marketPrices?.distinctDistrictsCount ?? 0} Districts · {farm.marketPrices?.distinctCommoditiesCount ?? 0} Commodities
                            </span>
                        </div>
                    </div>
                )}
            </section>

            {/* Issue Investigation Modal */}
            {modalState.open && (
                <div
                    className="im-modal-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Issue Investigation Details"
                    onClick={() => setModalState(prev => ({ ...prev, open: false }))}
                >
                    <div className="im-modal-card" onClick={(e) => e.stopPropagation()}>
                        <div className="im-modal-header">
                            <h3 className="im-modal-title">
                                {modalState.incident ? `Investigate: ${modalState.incident.incidentKey}` : 'Incident Investigation'}
                            </h3>
                            <button
                                type="button"
                                className="im-modal-close"
                                aria-label="Close investigation modal"
                                onClick={() => setModalState(prev => ({ ...prev, open: false }))}
                            >
                                ✕
                            </button>
                        </div>

                        <div className="im-modal-body">
                            {modalState.loading ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    <div className="im-skeleton" style={{ height: '56px' }} />
                                    <div className="im-skeleton" style={{ height: '90px' }} />
                                </div>
                            ) : modalState.error ? (
                                <div className="im-error-box" role="alert">{modalState.error}</div>
                            ) : modalState.incident && (
                                <>
                                    <div>
                                        <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                                            {modalState.incident.title}
                                        </div>
                                        {modalState.incident.description && (
                                            <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>
                                                {modalState.incident.description}
                                            </p>
                                        )}
                                    </div>

                                    <div className="im-detail-grid">
                                        <div className="im-detail-box">
                                            <span className="im-detail-lbl">Status</span>
                                            <span className="im-detail-val">{modalState.incident.status}</span>
                                        </div>
                                        <div className="im-detail-box">
                                            <span className="im-detail-lbl">Severity</span>
                                            <span className="im-detail-val">{modalState.incident.severity}</span>
                                        </div>
                                        <div className="im-detail-box">
                                            <span className="im-detail-lbl">Category</span>
                                            <span className="im-detail-val">{modalState.incident.category}</span>
                                        </div>
                                        <div className="im-detail-box">
                                            <span className="im-detail-lbl">Affected Module</span>
                                            <span className="im-detail-val">{modalState.incident.affectedModule || 'unmapped'}</span>
                                        </div>
                                        <div className="im-detail-box">
                                            <span className="im-detail-lbl">Occurrences</span>
                                            <span className="im-detail-val">{modalState.incident.occurrenceCount ?? 1}</span>
                                        </div>
                                        <div className="im-detail-box">
                                            <span className="im-detail-lbl">Reported On</span>
                                            <span className="im-detail-val">{formatDateTime(modalState.incident.createdAt)}</span>
                                        </div>
                                        <div className="im-detail-box">
                                            <span className="im-detail-lbl">Last Updated</span>
                                            <span className="im-detail-val">{formatDateTime(modalState.incident.updatedAt)}</span>
                                        </div>
                                        <div className="im-detail-box">
                                            <span className="im-detail-lbl">Acknowledged At</span>
                                            <span className="im-detail-val">{formatDateTime(modalState.incident.acknowledgedAt, 'Not acknowledged')}</span>
                                        </div>
                                        <div className="im-detail-box">
                                            <span className="im-detail-lbl">Resolved At</span>
                                            <span className="im-detail-val">{formatDateTime(modalState.incident.resolvedAt, 'Not resolved')}</span>
                                        </div>
                                    </div>

                                    {/* Acknowledge / Resolve Actions */}
                                    {(modalState.incident.status === 'Open' || modalState.incident.status === 'Acknowledged') && (
                                        <div className="im-action-panel">
                                            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                                {modalState.incident.status === 'Open' && (
                                                    <button
                                                        type="button"
                                                        className="im-btn-amber"
                                                        disabled={actionBusy}
                                                        onClick={() => setConfirmAction('acknowledge')}
                                                    >
                                                        Acknowledge Incident
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    className="im-btn-primary"
                                                    disabled={actionBusy}
                                                    onClick={() => setConfirmAction('resolve')}
                                                >
                                                    Resolve Incident
                                                </button>
                                            </div>

                                            {confirmAction === 'acknowledge' && (
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                                                    <span style={{ fontSize: '12.5px', color: '#334155' }}>Confirm acknowledging this incident?</span>
                                                    <div style={{ display: 'flex', gap: '8px' }}>
                                                        <button type="button" className="im-btn-outline" disabled={actionBusy} onClick={() => setConfirmAction(null)}>Cancel</button>
                                                        <button type="button" className="im-btn-amber" disabled={actionBusy} onClick={() => executeIncidentAction('acknowledge')}>
                                                            {actionBusy ? 'Submitting...' : 'Confirm Acknowledge'}
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {confirmAction === 'resolve' && (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                    <input
                                                        type="text"
                                                        className="im-note-input"
                                                        placeholder="Enter resolution note (required)..."
                                                        value={resolutionNote}
                                                        onChange={(e) => setResolutionNote(e.target.value)}
                                                    />
                                                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                        <button type="button" className="im-btn-outline" disabled={actionBusy} onClick={() => setConfirmAction(null)}>Cancel</button>
                                                        <button type="button" className="im-btn-primary" disabled={actionBusy || !resolutionNote.trim()} onClick={() => executeIncidentAction('resolve')}>
                                                            {actionBusy ? 'Resolving...' : 'Confirm Resolve'}
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Chronological Event History */}
                                    <div>
                                        <h4 style={{ margin: '0 0 8px', fontSize: '13.5px', color: '#0f172a' }}>
                                            Incident Event History ({modalState.events.length})
                                        </h4>
                                        {modalState.events.length === 0 ? (
                                            <div className="im-empty-box">No lifecycle events recorded for this incident.</div>
                                        ) : (
                                            <ul className="im-events-list">
                                                {modalState.events.map(evt => (
                                                    <li key={evt._id} className="im-event-item">
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', fontWeight: 700, color: '#0f172a' }}>
                                                            <span>{evt.eventType}</span>
                                                            <span style={{ fontWeight: 500, color: '#64748b', fontSize: '11.5px' }}>{formatDateTime(evt.createdAt)}</span>
                                                        </div>
                                                        {(evt.actorName || evt.note) && (
                                                            <div style={{ marginTop: '3px', color: '#475569', fontSize: '12px' }}>
                                                                {evt.actorName ? `By ${evt.actorName}` : ''}
                                                                {evt.actorName && evt.note ? ' — ' : ''}
                                                                {evt.note || ''}
                                                            </div>
                                                        )}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>

                                    {modalState.contributingEvents.length > 0 && (
                                        <div>
                                            <h4 style={{ margin: '0 0 8px', fontSize: '13.5px', color: '#0f172a' }}>
                                                Contributing Security Events ({modalState.contributingEvents.length})
                                            </h4>
                                            <ul className="im-events-list">
                                                {modalState.contributingEvents.map(ce => (
                                                    <li key={ce._id} className="im-event-item">
                                                        <strong>{ce.eventType}</strong> ({ce.severity}) — {formatDateTime(ce.createdAt)}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default IssueMonitoringDashboard;
