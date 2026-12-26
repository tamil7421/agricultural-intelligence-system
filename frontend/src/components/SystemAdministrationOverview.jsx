import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';
import './SystemAdministrationOverview.css';

const RANGE_OPTIONS = [
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: '90d', label: 'Last 90 Days' }
];

const formatDateTime = (isoValue) => {
    if (!isoValue) return 'Unavailable';
    const d = new Date(isoValue);
    if (Number.isNaN(d.getTime())) return 'Unavailable';
    return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

const formatDateShort = (isoValue) => {
    if (!isoValue) return 'Unavailable';
    const d = new Date(isoValue);
    if (Number.isNaN(d.getTime())) return 'Unavailable';
    return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
};

// Escape CSV cells and neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
const escapeCsvCell = (val) => {
    if (val === null || val === undefined) return '""';
    let str = String(val);
    if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
};

const buildCsvString = (headers, rows) => {
    const lines = [headers.map(escapeCsvCell).join(',')];
    for (const row of rows) {
        lines.push(row.map(escapeCsvCell).join(','));
    }
    return lines.join('\r\n');
};

const SystemAdministrationOverview = ({ onSelectSection }) => {
    const navigate = useNavigate();
    const seqRef = useRef(0);

    const [range, setRange] = useState('30d');
    const [state, setState] = useState({
        loading: true,
        error: null,
        data: null,
        lastRefreshedAt: null
    });

    // Activity search & sort
    const [activitySearch, setActivitySearch] = useState('');
    const [activitySort, setActivitySort] = useState('newest');

    // Detail modal state
    const [detailModal, setDetailModal] = useState(null);

    // Export menu & feedback
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const [exportFeedback, setExportFeedback] = useState(null);

    const fetchOverview = useCallback(async (selectedRange, signal) => {
        const seq = ++seqRef.current;
        const token = localStorage.getItem('token');
        if (!token) {
            setState(prev => ({ ...prev, loading: false, error: 'Authentication required.' }));
            return;
        }

        setState(prev => ({ ...prev, loading: true, error: null }));

        try {
            const res = await apiFetch(
                `${API_BASE_URL}/api/admin/system-administration/overview?range=${encodeURIComponent(selectedRange)}`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                    signal
                }
            );
            if (signal?.aborted || seq !== seqRef.current) return;
            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }
            const json = await res.json();
            if (!res.ok || !json.success) {
                setState(prev => ({
                    ...prev,
                    loading: false,
                    error: json.message || 'Unable to load system overview.'
                }));
                return;
            }
            setState({
                loading: false,
                error: null,
                data: json,
                lastRefreshedAt: json.generatedAt || new Date().toISOString()
            });
        } catch (err) {
            if (err?.name === 'AbortError' || seq !== seqRef.current) return;
            setState(prev => ({
                ...prev,
                loading: false,
                error: 'Failed to reach system administration API. Previous snapshot (if any) is preserved.'
            }));
        }
    }, [navigate]);

    useEffect(() => {
        const controller = new AbortController();
        Promise.resolve().then(() => {
            if (!controller.signal.aborted) fetchOverview(range, controller.signal);
        });
        return () => controller.abort();
    }, [fetchOverview, range]);

    useEffect(() => {
        if (!detailModal) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setDetailModal(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [detailModal]);

    const { loading, error, data, lastRefreshedAt } = state;
    const ov = data?.overview || {};
    const roles = data?.userRoles || {};
    const modules = data?.modules || {};
    const health = data?.systemHealth || {};
    const sec = data?.securitySummary || {};
    const incidents = data?.incidents || {};
    const sessions = data?.sessions || {};
    const sync = data?.marketSync || {};
    const auditScope = data?.auditHistoryScope || {};
    const rawAudits = useMemo(
        () => (Array.isArray(data?.recentAdminActivities) ? data.recentAdminActivities : []),
        [data]
    );

    const filteredAudits = useMemo(() => {
        const q = activitySearch.trim().toLowerCase();
        const list = q
            ? rawAudits.filter(a =>
                [a.action, a.actorName, a.actorRole, a.targetType, a.targetName]
                    .filter(Boolean)
                    .some(v => String(v).toLowerCase().includes(q))
            )
            : [...rawAudits];

        list.sort((a, b) => {
            const ta = new Date(a.createdAt || 0).getTime();
            const tb = new Date(b.createdAt || 0).getTime();
            return activitySort === 'oldest' ? ta - tb : tb - ta;
        });
        return list;
    }, [rawAudits, activitySearch, activitySort]);

    const heapPct = health.heapTotalMb > 0 ? Math.min(100, Math.round((health.heapUsedMb / health.heapTotalMb) * 100)) : 0;

    const triggerCsvDownload = (datasetKey, headers, rows) => {
        if (!rows || rows.length === 0) {
            setExportFeedback({ tone: 'warn', text: 'No exportable records available for the selected dataset.' });
            setExportMenuOpen(false);
            return;
        }
        const csv = buildCsvString(headers, rows);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const dateStamp = new Date().toISOString().slice(0, 10);
        const filename = `sysadmin-${datasetKey}-${range}-${dateStamp}.csv`;
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setExportFeedback({ tone: 'ok', text: `Exported ${filename} (${rows.length} row${rows.length === 1 ? '' : 's'}).` });
        setExportMenuOpen(false);
    };

    const handleExport = (datasetKey) => {
        if (!data || loading) {
            setExportFeedback({ tone: 'warn', text: 'Wait for system data to finish loading before exporting.' });
            return;
        }

        if (datasetKey === 'recent-admin-activities') {
            if (rawAudits.length === 0) {
                setExportFeedback({ tone: 'warn', text: 'No recent admin activity records available to export in this range.' });
                setExportMenuOpen(false);
                return;
            }
            const headers = ['Timestamp', 'Action', 'Actor Name', 'Actor Role', 'Target Type', 'Target Name', 'Scope Note'];
            const rows = filteredAudits.map(a => [
                a.createdAt || '',
                a.action || '',
                a.actorName || '',
                a.actorRole || '',
                a.targetType || '',
                a.targetName || '',
                `Latest ${auditScope.limit || 8} in ${range} (partial snapshot)`
            ]);
            triggerCsvDownload(datasetKey, headers, rows);
            return;
        }

        if (datasetKey === 'user-roles') {
            const breakdown = Array.isArray(roles.breakdown) && roles.breakdown.length > 0
                ? roles.breakdown
                : [
                    { role: 'Farmer', count: roles.farmers ?? 0 },
                    { role: 'Admin', count: roles.admins ?? 0 },
                    { role: 'Other', count: roles.otherRoles ?? 0 }
                ];
            const headers = ['Role', 'User Count', 'Metric Scope'];
            const rows = breakdown.map(r => [r.role, r.count ?? 0, 'Current Snapshot']);
            triggerCsvDownload(datasetKey, headers, rows);
            return;
        }

        if (datasetKey === 'module-status') {
            const dist = modules.statusDistribution || {};
            const entries = Object.entries(dist);
            const headers = ['Module Status', 'Count', 'Metric Scope'];
            const rows = entries.map(([status, count]) => [status, count ?? 0, 'Current Snapshot']);
            triggerCsvDownload(datasetKey, headers, rows);
            return;
        }

        if (datasetKey === 'security-summary') {
            const sevDist = sec.severityDistribution || {};
            const headers = ['Metric / Severity', 'Count', 'Scope'];
            const rows = [
                ['Total Security Events', sec.totalSecurityEvents ?? 0, `Range (${range})`],
                ...Object.entries(sevDist).map(([sev, cnt]) => [`Severity: ${sev}`, cnt ?? 0, `Range (${range})`]),
                ['Open Incidents', incidents.open ?? 0, 'Current Snapshot'],
                ['Acknowledged Incidents', incidents.acknowledged ?? 0, 'Current Snapshot'],
                ['Critical Open Incidents', incidents.criticalOpen ?? 0, 'Current Snapshot'],
                ['Resolved Incidents', incidents.resolved ?? 0, 'Current Snapshot']
            ];
            triggerCsvDownload(datasetKey, headers, rows);
            return;
        }

        if (datasetKey === 'session-summary') {
            const headers = ['Session Metric', 'Count', 'Scope'];
            const rows = [
                ['Active Sessions', sessions.active ?? 0, 'Current Snapshot'],
                ['Inactive or Expired Sessions', sessions.inactiveOrExpired ?? 0, 'Current Snapshot'],
                ['Total Recorded Sessions', sessions.total ?? 0, 'Current Snapshot']
            ];
            triggerCsvDownload(datasetKey, headers, rows);
        }
    };

    const openKpiDetail = (key) => {
        if (!data) return;
        if (key === 'users') {
            const breakdown = Array.isArray(roles.breakdown) && roles.breakdown.length > 0
                ? roles.breakdown
                : [
                    { role: 'Farmers', count: roles.farmers ?? 0 },
                    { role: 'Administrators', count: roles.admins ?? 0 },
                    { role: 'Other Roles', count: roles.otherRoles ?? 0 }
                ];
            setDetailModal({
                title: 'User Role Distribution',
                scope: 'Current Snapshot (MongoDB User collection)',
                rows: [
                    { label: 'Total Registered Users', value: String(ov.totalUsers ?? 0) },
                    ...breakdown.map(b => ({ label: b.role, value: String(b.count ?? 0) }))
                ],
                note: 'Role counts reflect the current database state rather than a date-range filter.'
            });
        } else if (key === 'modules') {
            const dist = modules.statusDistribution || {};
            setDetailModal({
                title: 'Module Status Distribution',
                scope: 'Current Snapshot (SystemModule registry)',
                rows: [
                    { label: 'Total Modules', value: String(modules.totalModules ?? ov.totalModules ?? 0) },
                    { label: 'Active Modules', value: String(modules.activeModules ?? ov.activeModules ?? 0) },
                    { label: 'Inactive Modules', value: String(modules.inactiveModules ?? 0) },
                    ...Object.entries(dist).map(([k, v]) => ({ label: `Status: ${k}`, value: String(v ?? 0) }))
                ],
                note: 'Module states reflect the current operational configuration.'
            });
        } else if (key === 'uptime') {
            setDetailModal({
                title: 'Process Uptime Details',
                scope: 'Live Node.js Runtime Snapshot',
                rows: [
                    { label: 'Formatted Uptime', value: ov.processUptimeFormatted || 'Unavailable' },
                    { label: 'Uptime (Seconds)', value: String(ov.processUptimeSeconds ?? 0) },
                    { label: 'MongoDB Status', value: health.mongoStatus || 'Unknown' }
                ],
                note: 'This measures continuous Node.js server process uptime since the last restart, not multi-month historical SLA uptime.'
            });
        } else if (key === 'performance') {
            setDetailModal({
                title: `System Performance (${RANGE_OPTIONS.find(r => r.value === range)?.label || range})`,
                scope: `Date-Range Filtered (${formatDateShort(data?.dateRange?.startDate)} – ${formatDateShort(data?.dateRange?.endDate)})`,
                rows: [
                    { label: 'API Success Rate', value: health.apiSuccessRate !== null && health.apiSuccessRate !== undefined ? `${health.apiSuccessRate}%` : 'No data' },
                    { label: 'Mean Latency', value: health.avgLatencyMs !== null && health.avgLatencyMs !== undefined ? `${health.avgLatencyMs} ms` : 'No data' },
                    { label: 'Recorded API Requests', value: String(health.telemetryRequestsInRange ?? 0) },
                    { label: 'Telemetry Collector', value: health.telemetryActive ? 'Active' : 'Inactive' }
                ],
                note: 'Derived from ApiMetricBucket records within the selected reporting window.'
            });
        } else if (key === 'security') {
            const sevEntries = Object.entries(sec.severityDistribution || {});
            setDetailModal({
                title: `Security Status (${RANGE_OPTIONS.find(r => r.value === range)?.label || range})`,
                scope: 'Events: Date-Range Filtered · Incidents: Current Snapshot',
                rows: [
                    { label: `Security Events (${range})`, value: String(sec.totalSecurityEvents ?? 0) },
                    ...sevEntries.map(([sev, cnt]) => ({ label: `Severity (${sev})`, value: String(cnt ?? 0) })),
                    { label: 'Open Incidents', value: String(incidents.open ?? 0) },
                    { label: 'Acknowledged Incidents', value: String(incidents.acknowledged ?? 0) },
                    { label: 'Critical Open Incidents', value: String(incidents.criticalOpen ?? 0) },
                    { label: 'Resolved Incidents', value: String(incidents.resolved ?? 0) }
                ],
                note: 'Open and acknowledged incidents remain visible across all date ranges so active operational risks are never hidden.'
            });
        } else if (key === 'sessions') {
            setDetailModal({
                title: 'Session Summary',
                scope: 'Current Snapshot (UserSession collection)',
                rows: [
                    { label: 'Active Unrevoked Sessions', value: String(sessions.active ?? 0) },
                    { label: 'Expired or Inactive Sessions', value: String(sessions.inactiveOrExpired ?? 0) },
                    { label: 'Total Recorded Sessions', value: String(sessions.total ?? 0) }
                ],
                note: 'Session counts reflect current token/session validity at the time of refresh.'
            });
        }
    };

    const openHealthDetail = (key) => {
        if (!data) return;
        if (key === 'mongo') {
            setDetailModal({
                title: 'MongoDB Connection',
                scope: 'Runtime Database Check',
                rows: [
                    { label: 'Connection Status', value: health.mongoStatus || 'Unknown' },
                    { label: 'DB Connected', value: health.dbConnected ? 'Yes' : 'No' },
                    { label: 'Checked At', value: formatDateTime(data.generatedAt) }
                ],
                note: 'Reflects Mongoose connection readyState at the time of this API response; does not test full cluster replication or disk capacity.'
            });
        } else if (key === 'telemetry') {
            setDetailModal({
                title: 'API Telemetry Collector',
                scope: `Date-Range Filtered (${range})`,
                rows: [
                    { label: 'Collector Status', value: health.telemetryActive ? 'Active' : 'Inactive' },
                    { label: `Requests (${range})`, value: String(health.telemetryRequestsInRange ?? 0) },
                    { label: 'Success Rate', value: health.apiSuccessRate !== null && health.apiSuccessRate !== undefined ? `${health.apiSuccessRate}%` : 'No data' },
                    { label: 'Mean Latency', value: health.avgLatencyMs !== null && health.avgLatencyMs !== undefined ? `${health.avgLatencyMs} ms` : 'No data' }
                ],
                note: 'Aggregated from recorded ApiMetricBucket documents.'
            });
        } else if (key === 'memory') {
            setDetailModal({
                title: 'Process Memory Utilization',
                scope: 'Live Node.js Process Memory',
                rows: [
                    { label: 'Heap Used', value: `${health.heapUsedMb ?? 0} MB` },
                    { label: 'Heap Total', value: `${health.heapTotalMb ?? 0} MB (${heapPct}%)` },
                    { label: 'RSS Memory', value: `${health.rssMb ?? 0} MB` }
                ],
                note: data?.dataAvailability?.notes || 'Host CPU %, disk storage GB, and network throughput are unavailable in this runtime.'
            });
        } else if (key === 'incidents') {
            setDetailModal({
                title: 'System Incidents Snapshot',
                scope: 'Current Snapshot (SystemIncident collection)',
                rows: [
                    { label: 'Open Incidents', value: String(incidents.open ?? 0) },
                    { label: 'Acknowledged Incidents', value: String(incidents.acknowledged ?? 0) },
                    { label: 'Critical Open / Acknowledged', value: String(incidents.criticalOpen ?? 0) },
                    { label: 'Resolved Incidents', value: String(incidents.resolved ?? 0) },
                    { label: 'Total Incidents', value: String(incidents.total ?? 0) }
                ],
                note: 'For full incident management and resolution actions, open Issue Monitoring or System Control Center.'
            });
        } else if (key === 'sync') {
            setDetailModal({
                title: 'Market Synchronization Status',
                scope: 'Latest MarketSyncLog Record',
                rows: sync.available
                    ? [
                        { label: 'Status', value: sync.status || 'Unknown' },
                        { label: 'Sync Type', value: sync.syncType || 'Unavailable' },
                        { label: 'Source', value: sync.source || 'Unavailable' },
                        { label: 'Records Synced', value: String(sync.recordsSynced ?? 0) },
                        { label: 'Duration', value: sync.syncDurationMs !== null && sync.syncDurationMs !== undefined ? `${sync.syncDurationMs} ms` : 'Unavailable' },
                        { label: 'Synced At', value: formatDateTime(sync.syncedAt) }
                    ]
                    : [{ label: 'Status', value: 'No market synchronization logs available.' }],
                note: 'Displays the most recent recorded market price synchronization job.'
            });
        }
    };

    const periodText = data?.dateRange
        ? `${formatDateShort(data.dateRange.startDate)} – ${formatDateShort(data.dateRange.endDate)}`
        : RANGE_OPTIONS.find(r => r.value === range)?.label;

    return (
        <div className="sa-overview">
            {/* A. Hero Banner */}
            <section className="sa-hero" aria-label="System Administration Banner">
                <div className="sa-hero-content">
                    <div className="sa-hero-badge" aria-hidden="true">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="3" />
                            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                        </svg>
                    </div>
                    <div>
                        <h1 className="sa-hero-title">System Administration</h1>
                        <p className="sa-hero-subtitle">Full administrative controls</p>
                        <p className="sa-hero-desc">
                            Manage system configuration, users, modules, security, and overall operations.
                        </p>
                    </div>
                </div>
                <div className="sa-hero-actions">
                    <div className="sa-range-group" role="group" aria-label="Reporting date range">
                        {RANGE_OPTIONS.map(opt => (
                            <button
                                key={opt.value}
                                type="button"
                                className={`sa-range-btn ${range === opt.value ? 'active' : ''}`}
                                disabled={loading}
                                aria-pressed={range === opt.value}
                                onClick={() => setRange(opt.value)}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>

                    <div className="sa-export-wrap">
                        <button
                            type="button"
                            className="sa-refresh-btn"
                            disabled={loading || !data}
                            aria-expanded={exportMenuOpen}
                            aria-haspopup="menu"
                            onClick={() => setExportMenuOpen(prev => !prev)}
                        >
                            ⬇ Export CSV
                        </button>
                        {exportMenuOpen && (
                            <div className="sa-export-menu" role="menu" aria-label="CSV Export Datasets">
                                <button type="button" role="menuitem" onClick={() => handleExport('recent-admin-activities')}>
                                    Recent Admin Activities (Latest 8)
                                </button>
                                <button type="button" role="menuitem" onClick={() => handleExport('user-roles')}>
                                    User Role Distribution
                                </button>
                                <button type="button" role="menuitem" onClick={() => handleExport('module-status')}>
                                    Module Status Distribution
                                </button>
                                <button type="button" role="menuitem" onClick={() => handleExport('security-summary')}>
                                    Security Summary
                                </button>
                                <button type="button" role="menuitem" onClick={() => handleExport('session-summary')}>
                                    Session Summary
                                </button>
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        className="sa-refresh-btn"
                        disabled={loading}
                        onClick={() => fetchOverview(range)}
                    >
                        {loading ? 'Refreshing...' : '🔄 Refresh Overview'}
                    </button>
                </div>
                <div className="sa-hero-bg-art" aria-hidden="true" />
            </section>

            {/* Reporting Period & Refresh Timestamp Strip */}
            <div className="sa-meta-bar" aria-live="polite">
                <span>
                    <strong>Reporting Window:</strong> {periodText} ({range}) ·{' '}
                    <span className="sa-meta-muted">Telemetry, security events &amp; recent activities use this window; users, modules, sessions &amp; incidents are current snapshots.</span>
                </span>
                <span>
                    <strong>Last Refreshed:</strong> {lastRefreshedAt ? formatDateTime(lastRefreshedAt) : (loading ? 'Loading...' : 'Unavailable')}
                </span>
            </div>

            {exportFeedback && (
                <div className={`sa-feedback-box ${exportFeedback.tone}`} role="status">
                    <span>{exportFeedback.text}</span>
                    <button type="button" className="sa-link-btn" onClick={() => setExportFeedback(null)}>Dismiss</button>
                </div>
            )}

            {error && (
                <div className="sa-error-box" role="alert">
                    <span>{error}</span>
                    <button type="button" className="sa-refresh-btn" disabled={loading} onClick={() => fetchOverview(range)}>Retry</button>
                </div>
            )}

            {/* B. Six Interactive KPI Cards */}
            <section className="sa-kpi-grid" aria-label="System Administration KPIs">
                <button type="button" className="sa-kpi-card tone-green sa-kpi-btn" onClick={() => openKpiDetail('users')}>
                    <div className="sa-kpi-icon" aria-hidden="true">👥</div>
                    <div className="sa-kpi-body">
                        <span className="sa-kpi-label">Total Users</span>
                        {loading ? <div className="sa-skeleton" style={{ width: '48px', height: '24px', marginTop: '6px' }} /> : <span className="sa-kpi-value">{ov.totalUsers ?? 0}</span>}
                        <span className="sa-kpi-sub">{loading ? '...' : `${roles.farmers ?? 0} Farmers · ${roles.admins ?? 0} Admins`}</span>
                    </div>
                </button>

                <button type="button" className="sa-kpi-card tone-blue sa-kpi-btn" onClick={() => openKpiDetail('modules')}>
                    <div className="sa-kpi-icon" aria-hidden="true">🧩</div>
                    <div className="sa-kpi-body">
                        <span className="sa-kpi-label">Total Modules</span>
                        {loading ? <div className="sa-skeleton" style={{ width: '48px', height: '24px', marginTop: '6px' }} /> : <span className="sa-kpi-value">{ov.totalModules ?? 0}</span>}
                        <span className="sa-kpi-sub">{loading ? '...' : `${ov.activeModules ?? 0} Active`}</span>
                    </div>
                </button>

                <button type="button" className="sa-kpi-card tone-purple sa-kpi-btn" onClick={() => openKpiDetail('uptime')}>
                    <div className="sa-kpi-icon" aria-hidden="true">⏱️</div>
                    <div className="sa-kpi-body">
                        <span className="sa-kpi-label">System Uptime</span>
                        {loading ? <div className="sa-skeleton" style={{ width: '74px', height: '24px', marginTop: '6px' }} /> : <span className="sa-kpi-value" style={{ fontSize: '17px' }}>{ov.processUptimeFormatted || 'Unavailable'}</span>}
                        <span className="sa-kpi-sub">Node.js process uptime</span>
                    </div>
                </button>

                <button type="button" className="sa-kpi-card tone-amber sa-kpi-btn" onClick={() => openKpiDetail('performance')}>
                    <div className="sa-kpi-icon" aria-hidden="true">📈</div>
                    <div className="sa-kpi-body">
                        <span className="sa-kpi-label">System Performance</span>
                        {loading ? <div className="sa-skeleton" style={{ width: '60px', height: '24px', marginTop: '6px' }} /> : (
                            <span className="sa-kpi-value">
                                {ov.apiSuccessRate !== null && ov.apiSuccessRate !== undefined ? `${ov.apiSuccessRate}%` : 'No data'}
                            </span>
                        )}
                        <span className="sa-kpi-sub">{range} API success rate</span>
                    </div>
                </button>

                <button type="button" className="sa-kpi-card tone-emerald sa-kpi-btn" onClick={() => openKpiDetail('security')}>
                    <div className="sa-kpi-icon" aria-hidden="true">🛡️</div>
                    <div className="sa-kpi-body">
                        <span className="sa-kpi-label">Security Status</span>
                        {loading ? <div className="sa-skeleton" style={{ width: '60px', height: '24px', marginTop: '6px' }} /> : (
                            <span className="sa-kpi-value" style={{ fontSize: '17px' }}>
                                {(sec.criticalOpenIncidents ?? 0) > 0 ? 'Attention' : 'Monitored'}
                            </span>
                        )}
                        <span className="sa-kpi-sub">{loading ? '...' : `${ov.securityEventCount ?? 0} events (${range}) · ${ov.openIncidentCount ?? 0} open`}</span>
                    </div>
                </button>

                <button type="button" className="sa-kpi-card tone-slate sa-kpi-btn" onClick={() => openKpiDetail('sessions')}>
                    <div className="sa-kpi-icon" aria-hidden="true">🔑</div>
                    <div className="sa-kpi-body">
                        <span className="sa-kpi-label">Active Sessions</span>
                        {loading ? <div className="sa-skeleton" style={{ width: '48px', height: '24px', marginTop: '6px' }} /> : <span className="sa-kpi-value">{ov.activeSessionCount ?? 0}</span>}
                        <span className="sa-kpi-sub">{loading ? '...' : `${sessions.total ?? 0} total recorded`}</span>
                    </div>
                </button>
            </section>

            {/* Middle 3-Column Row */}
            <div className="sa-middle-grid">
                {/* C. System Control Center */}
                <section className="sa-card" aria-label="System Control Center">
                    <div className="sa-card-header">
                        <div className="sa-card-title-wrap">
                            <span aria-hidden="true">⚙️</span>
                            <h2 className="sa-card-title">System Control Center</h2>
                        </div>
                    </div>

                    <div className="sa-control-grid">
                        <button type="button" className="sa-control-tile tone-green" onClick={() => navigate('/admin/user-management')}>
                            <span className="sa-tile-title">👥 User Management</span>
                            <span className="sa-tile-desc">Manage farmers &amp; admin roles</span>
                        </button>
                        <button type="button" className="sa-control-tile tone-blue" onClick={() => navigate('/admin/module-control')}>
                            <span className="sa-tile-title">🧩 Module Control</span>
                            <span className="sa-tile-desc">Activate, freeze &amp; configure</span>
                        </button>
                        <button type="button" className="sa-control-tile tone-amber" onClick={() => navigate('/admin/settings')}>
                            <span className="sa-tile-title">🔧 System Settings</span>
                            <span className="sa-tile-desc">Configure system parameters</span>
                        </button>
                        <button type="button" className="sa-control-tile tone-rose" onClick={() => navigate('/admin/issue-monitoring')}>
                            <span className="sa-tile-title">⚠️ Issue Monitoring</span>
                            <span className="sa-tile-desc">Investigate &amp; resolve alerts</span>
                        </button>
                        <button type="button" className="sa-control-tile tone-purple" onClick={() => onSelectSection && onSelectSection('security')}>
                            <span className="sa-tile-title">🛡️ Security</span>
                            <span className="sa-tile-desc">Security events &amp; audit logs</span>
                        </button>
                        <button type="button" className="sa-control-tile tone-teal" onClick={() => navigate('/admin/reports-insights')}>
                            <span className="sa-tile-title">📑 Reports &amp; Insights</span>
                            <span className="sa-tile-desc">Module &amp; user reports</span>
                        </button>
                    </div>
                </section>

                {/* D. Recent Admin Activities with Search & Sort */}
                <section className="sa-card" aria-label="Recent Admin Activities">
                    <div className="sa-card-header">
                        <div className="sa-card-title-wrap">
                            <span aria-hidden="true">🕒</span>
                            <h2 className="sa-card-title">Recent Admin Activities</h2>
                        </div>
                        <span className="sa-pill">Showing {filteredAudits.length} of {rawAudits.length} (Max 8)</span>
                    </div>

                    <div className="sa-activity-controls">
                        <input
                            type="search"
                            className="sa-search-input"
                            aria-label="Search recent admin activities"
                            placeholder="Search action, actor, or target..."
                            value={activitySearch}
                            onChange={(e) => setActivitySearch(e.target.value)}
                        />
                        <select
                            className="sa-sort-select"
                            aria-label="Sort recent admin activities"
                            value={activitySort}
                            onChange={(e) => setActivitySort(e.target.value)}
                        >
                            <option value="newest">Newest first</option>
                            <option value="oldest">Oldest first</option>
                        </select>
                    </div>

                    <p className="sa-scope-note">
                        Shows up to the latest 8 genuine audit entries in {range} (partial snapshot, not full audit history).
                    </p>

                    {loading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div className="sa-skeleton" style={{ height: '32px' }} />
                            <div className="sa-skeleton" style={{ height: '32px' }} />
                            <div className="sa-skeleton" style={{ height: '32px' }} />
                        </div>
                    ) : rawAudits.length === 0 ? (
                        <div className="sa-empty-box">No genuine administrative audit records found in {range}.</div>
                    ) : filteredAudits.length === 0 ? (
                        <div className="sa-empty-box">
                            <div>No activities match &ldquo;{activitySearch}&rdquo;.</div>
                            <button type="button" className="sa-link-btn" onClick={() => setActivitySearch('')}>Clear search</button>
                        </div>
                    ) : (
                        <ul className="sa-activity-list">
                            {filteredAudits.map(a => (
                                <li key={a._id} className="sa-activity-item">
                                    <div>
                                        <strong style={{ color: '#0f172a' }}>{a.action}</strong>
                                        <div style={{ color: '#64748b', fontSize: '11px' }}>
                                            {a.targetName || a.targetType} · {a.actorName || a.actorRole || 'Admin'}
                                        </div>
                                    </div>
                                    <span style={{ color: '#64748b', fontSize: '11px', whiteSpace: 'nowrap' }}>
                                        {formatDateTime(a.createdAt)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                {/* E. System Health (Clickable Detail Rows) */}
                <section className="sa-card" aria-label="System Health">
                    <div className="sa-card-header">
                        <div className="sa-card-title-wrap">
                            <span aria-hidden="true">💓</span>
                            <h2 className="sa-card-title">System Health</h2>
                        </div>
                        <span className="sa-pill">{health.dbConnected ? 'DB Connected' : 'DB Disconnected'}</span>
                    </div>

                    {loading ? (
                        <div className="sa-skeleton" style={{ height: '160px' }} />
                    ) : (
                        <ul className="sa-health-list">
                            <li>
                                <button type="button" className="sa-health-btn" onClick={() => openHealthDetail('mongo')}>
                                    <span>MongoDB Connection</span>
                                    <strong>{health.mongoStatus || 'Unknown'} ▸</strong>
                                </button>
                            </li>
                            <li>
                                <button type="button" className="sa-health-btn" onClick={() => openHealthDetail('telemetry')}>
                                    <span>API Telemetry Collector</span>
                                    <strong>{health.telemetryActive ? 'Active' : 'Inactive'} ▸</strong>
                                </button>
                            </li>
                            <li>
                                <button type="button" className="sa-health-btn" onClick={() => openHealthDetail('telemetry')}>
                                    <span>{range} API Success Rate</span>
                                    <strong>{health.apiSuccessRate !== null && health.apiSuccessRate !== undefined ? `${health.apiSuccessRate}%` : 'No data'} ▸</strong>
                                </button>
                            </li>
                            <li>
                                <button type="button" className="sa-health-btn" onClick={() => openHealthDetail('telemetry')}>
                                    <span>{range} Mean Latency</span>
                                    <strong>{health.avgLatencyMs !== null && health.avgLatencyMs !== undefined ? `${health.avgLatencyMs} ms` : 'No data'} ▸</strong>
                                </button>
                            </li>
                            <li>
                                <button type="button" className="sa-health-btn" onClick={() => openHealthDetail('memory')}>
                                    <span>Process Heap Used</span>
                                    <strong>{health.heapUsedMb ?? 0} MB / {health.heapTotalMb ?? 0} MB ▸</strong>
                                </button>
                            </li>
                        </ul>
                    )}
                </section>
            </div>

            {/* Bottom 4-Column Row */}
            <div className="sa-bottom-grid">
                {/* F. Resource Utilization */}
                <section className="sa-card" aria-label="Resource Utilization">
                    <div className="sa-card-header">
                        <div className="sa-card-title-wrap">
                            <span aria-hidden="true">📊</span>
                            <h2 className="sa-card-title">Resource Utilization</h2>
                        </div>
                        <button type="button" className="sa-link-btn" disabled={!data} onClick={() => openHealthDetail('memory')}>Details</button>
                    </div>

                    {loading ? (
                        <div className="sa-skeleton" style={{ height: '110px' }} />
                    ) : (
                        <div>
                            <div className="sa-mem-row">
                                <div className="sa-mem-top">
                                    <span>Heap Used / Total</span>
                                    <strong>{health.heapUsedMb ?? 0} / {health.heapTotalMb ?? 0} MB ({heapPct}%)</strong>
                                </div>
                                <div className="sa-mem-track">
                                    <div className="sa-mem-fill" style={{ width: `${heapPct}%` }} />
                                </div>
                            </div>
                            <div className="sa-mem-row">
                                <div className="sa-mem-top">
                                    <span>RSS Memory</span>
                                    <strong>{health.rssMb ?? 0} MB</strong>
                                </div>
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                                Host CPU %, disk GB, and network I/O are unavailable in this runtime.
                            </div>
                        </div>
                    )}
                </section>

                {/* G. User Roles & Access */}
                <section className="sa-card" aria-label="User Roles and Access">
                    <div className="sa-card-header">
                        <div className="sa-card-title-wrap">
                            <span aria-hidden="true">🔐</span>
                            <h2 className="sa-card-title">User Roles &amp; Access</h2>
                        </div>
                        <button type="button" className="sa-link-btn" disabled={!data} onClick={() => openKpiDetail('users')}>Details</button>
                    </div>

                    {loading ? (
                        <div className="sa-skeleton" style={{ height: '110px' }} />
                    ) : (
                        <ul className="sa-role-list">
                            <li className="sa-role-item">
                                <span>Farmers</span>
                                <strong>{roles.farmers ?? 0}</strong>
                            </li>
                            <li className="sa-role-item">
                                <span>Administrators</span>
                                <strong>{roles.admins ?? 0}</strong>
                            </li>
                            <li className="sa-role-item">
                                <span>Other Roles</span>
                                <strong>{roles.otherRoles ?? 0}</strong>
                            </li>
                        </ul>
                    )}
                </section>

                {/* H. Backup & Maintenance + Market Sync */}
                <section className="sa-card" aria-label="Backup and Maintenance">
                    <div className="sa-card-header">
                        <div className="sa-card-title-wrap">
                            <span aria-hidden="true">🗄️</span>
                            <h2 className="sa-card-title">Backup &amp; Maintenance</h2>
                        </div>
                        <button type="button" className="sa-link-btn" disabled={!data} onClick={() => openHealthDetail('sync')}>Sync Info</button>
                    </div>

                    <div className="sa-sync-box" style={{ marginBottom: '10px' }}>
                        <strong>Backup scheduler is not configured.</strong>
                        <span style={{ fontSize: '11px', color: '#64748b' }}>No automated backup or restart scheduler exists.</span>
                    </div>

                    {sync.available ? (
                        <button type="button" className="sa-sync-btn" onClick={() => openHealthDetail('sync')}>
                            <strong>Market Synchronization: {sync.status}</strong>
                            <span style={{ fontSize: '11px', color: '#475569' }}>
                                {sync.recordsSynced ?? 0} records · {formatDateTime(sync.syncedAt)}
                            </span>
                        </button>
                    ) : (
                        <div className="sa-empty-box">No market synchronization logs available.</div>
                    )}
                </section>

                {/* Sessions & Incidents */}
                <section className="sa-card" aria-label="Sessions and Incidents">
                    <div className="sa-card-header">
                        <div className="sa-card-title-wrap">
                            <span aria-hidden="true">📡</span>
                            <h2 className="sa-card-title">Sessions &amp; Incidents</h2>
                        </div>
                        <button type="button" className="sa-link-btn" disabled={!data} onClick={() => openHealthDetail('incidents')}>Incidents</button>
                    </div>

                    {loading ? (
                        <div className="sa-skeleton" style={{ height: '110px' }} />
                    ) : (
                        <ul className="sa-role-list">
                            <li className="sa-role-item">
                                <span>Active Sessions</span>
                                <strong>{sessions.active ?? 0}</strong>
                            </li>
                            <li className="sa-role-item">
                                <span>Expired / Inactive</span>
                                <strong>{sessions.inactiveOrExpired ?? 0}</strong>
                            </li>
                            <li>
                                <button type="button" className="sa-health-btn" onClick={() => openHealthDetail('incidents')}>
                                    <span>Open Incidents</span>
                                    <strong>{ov.openIncidentCount ?? 0} ▸</strong>
                                </button>
                            </li>
                        </ul>
                    )}
                </section>
            </div>

            {/* Detail Modal */}
            {detailModal && (
                <div
                    className="sa-modal-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="sa-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setDetailModal(null);
                    }}
                >
                    <div className="sa-modal">
                        <div className="sa-modal-header">
                            <div>
                                <h3 id="sa-modal-title" className="sa-modal-title">{detailModal.title}</h3>
                                <p className="sa-modal-scope">{detailModal.scope}</p>
                            </div>
                            <button
                                type="button"
                                className="sa-modal-close"
                                aria-label="Close detail view"
                                onClick={() => setDetailModal(null)}
                            >
                                ✕
                            </button>
                        </div>

                        <ul className="sa-modal-list">
                            {detailModal.rows.map((r, idx) => (
                                <li key={`${r.label}-${idx}`} className="sa-modal-row">
                                    <span>{r.label}</span>
                                    <strong>{r.value}</strong>
                                </li>
                            ))}
                        </ul>

                        {detailModal.note && (
                            <p className="sa-modal-note">{detailModal.note}</p>
                        )}

                        <div className="sa-modal-footer">
                            <button type="button" className="sa-refresh-btn" onClick={() => setDetailModal(null)}>
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SystemAdministrationOverview;
