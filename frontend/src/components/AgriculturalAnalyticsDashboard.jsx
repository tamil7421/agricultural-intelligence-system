import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';
import './AgriculturalAnalyticsDashboard.css';

const DONUT_COLORS = ['#16a34a', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b'];

const RANGE_LABELS = {
    '7d': 'Last 7 Days',
    '30d': 'Last 30 Days',
    '90d': 'Last 90 Days'
};

const PAGE_SIZE = 6;

const getPerformanceCategory = (mod) => {
    if (!mod || mod.totalRequests === 0 || mod.successRate === null || mod.successRate === undefined) {
        return { key: 'noData', label: 'No data', className: 'tier-nodata' };
    }
    if (mod.successRate > 95) {
        return { key: 'above95', label: 'Above 95%', className: 'tier-above95' };
    }
    if (mod.successRate >= 90) {
        return { key: 'between90And95', label: '90% to 95%', className: 'tier-between' };
    }
    return { key: 'below90', label: 'Below 90%', className: 'tier-below90' };
};

const escapeCsvCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
};

const AgriculturalAnalyticsDashboard = () => {
    const navigate = useNavigate();
    const requestSeqRef = useRef(0);

    const [range, setRange] = useState('30d');
    const [analyticsState, setAnalyticsState] = useState({
        loading: true,
        error: null,
        data: null
    });

    // Step 5 Table Controls
    const [searchTerm, setSearchTerm] = useState('');
    const [perfFilter, setPerfFilter] = useState('all');
    const [sortField, setSortField] = useState('totalRequests'); // 'totalRequests' | 'successRate' | 'averageResponseTime'
    const [sortDir, setSortDir] = useState('desc'); // 'asc' | 'desc'
    const [page, setPage] = useState(1);

    // Step 5 Chart Interactions & Drill-Down
    const [hiddenSlices, setHiddenSlices] = useState([]);
    const [hoveredSlice, setHoveredSlice] = useState(null);
    const [hoveredTrendPoint, setHoveredTrendPoint] = useState(null);
    const [drillDownKey, setDrillDownKey] = useState(null);

    const fetchOverview = useCallback(async (selectedRange, signal) => {
        const seq = ++requestSeqRef.current;
        const token = localStorage.getItem('token');

        if (!token) {
            setAnalyticsState({
                loading: false,
                error: 'Authentication required. Please sign in as Admin.',
                data: null
            });
            return;
        }

        setAnalyticsState(prev => ({ ...prev, loading: true, error: null }));

        try {
            const res = await apiFetch(
                `${API_BASE_URL}/api/admin/analytics/overview?range=${encodeURIComponent(selectedRange)}`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                    signal
                }
            );

            if (signal?.aborted || seq !== requestSeqRef.current) return;

            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }

            const json = await res.json();
            if (!res.ok || !json.success) {
                setAnalyticsState({
                    loading: false,
                    error: json.message || 'Unable to load agricultural analytics.',
                    data: null
                });
                return;
            }

            setAnalyticsState({
                loading: false,
                error: null,
                data: json
            });
        } catch (err) {
            if (err?.name === 'AbortError' || seq !== requestSeqRef.current) return;
            setAnalyticsState({
                loading: false,
                error: 'Failed to reach analytics API.',
                data: null
            });
        }
    }, [navigate]);

    useEffect(() => {
        const controller = new AbortController();
        Promise.resolve().then(() => {
            if (!controller.signal.aborted) {
                fetchOverview(range, controller.signal);
            }
        });
        return () => controller.abort();
    }, [range, fetchOverview]);

    const { loading, error, data } = analyticsState;
    const kpi = data?.kpiSummary || {};
    const comp = kpi.comparison || {};
    const perf = data?.performanceOverview || {};
    const engage = data?.userEngagement || {};
    const moduleAnalytics = useMemo(() => (Array.isArray(data?.moduleAnalytics) ? data.moduleAnalytics : []), [data]);
    const usageTrend = useMemo(() => (Array.isArray(data?.usageTrend) ? data.usageTrend : []), [data]);
    const distItems = useMemo(() => (Array.isArray(data?.usageDistribution?.items) ? data.usageDistribution.items : []), [data]);
    const totalRegisteredRequests = data?.usageDistribution?.totalRegisteredRequests || 0;

    // Step 5: Filter & Sort Module Analytics
    const processedModules = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        const filtered = moduleAnalytics.filter(mod => {
            if (q && !(mod.moduleName || '').toLowerCase().includes(q) && !(mod.moduleKey || '').toLowerCase().includes(q)) {
                return false;
            }
            if (perfFilter !== 'all') {
                const cat = getPerformanceCategory(mod).key;
                if (cat !== perfFilter) return false;
            }
            return true;
        });

        const sorted = [...filtered].sort((a, b) => {
            const valA = a[sortField];
            const valB = b[sortField];

            // Keep null metrics (no-data modules) at the bottom regardless of asc/desc
            const aNull = valA === null || valA === undefined;
            const bNull = valB === null || valB === undefined;
            if (aNull && bNull) return (a.moduleName || '').localeCompare(b.moduleName || '');
            if (aNull) return 1;
            if (bNull) return -1;

            return sortDir === 'asc' ? valA - valB : valB - valA;
        });

        return sorted;
    }, [moduleAnalytics, searchTerm, perfFilter, sortField, sortDir]);

    const totalPages = Math.max(1, Math.ceil(processedModules.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const pagedModules = useMemo(() => {
        const start = (safePage - 1) * PAGE_SIZE;
        return processedModules.slice(start, start + PAGE_SIZE);
    }, [processedModules, safePage]);

    const hasActiveFilters = searchTerm.trim() !== '' || perfFilter !== 'all' || sortField !== 'totalRequests' || sortDir !== 'desc';

    const handleResetFilters = () => {
        setSearchTerm('');
        setPerfFilter('all');
        setSortField('totalRequests');
        setSortDir('desc');
        setPage(1);
    };

    const handleRangeChange = (nextRange) => {
        if (nextRange === range) return;
        setRange(nextRange);
        setHoveredTrendPoint(null);
        setHoveredSlice(null);
    };

    // Top module with actual requests for Key Insights
    const topModule = useMemo(() => {
        const withUsage = moduleAnalytics.filter(m => m.totalRequests > 0);
        return withUsage.length > 0 ? withUsage[0] : null;
    }, [moduleAnalytics]);

    // Active Drill-Down Module (stays synced across range changes)
    const drillDownModule = useMemo(() => {
        if (!drillDownKey) return null;
        return moduleAnalytics.find(m => m.moduleKey === drillDownKey) || null;
    }, [drillDownKey, moduleAnalytics]);

    // Interactive Donut Chart with Clickable Legend
    const visibleDistTotal = useMemo(() => {
        return distItems
            .filter(item => !hiddenSlices.includes(item.moduleKey))
            .reduce((sum, item) => sum + (item.requests || 0), 0);
    }, [distItems, hiddenSlices]);

    const donutArcs = useMemo(() => {
        if (visibleDistTotal <= 0 || distItems.length === 0) return [];
        const radius = 50;
        const circumference = 2 * Math.PI * radius;
        let cumulative = 0;
        return distItems
            .map((item, idx) => ({ ...item, color: DONUT_COLORS[idx % DONUT_COLORS.length] }))
            .filter(item => !hiddenSlices.includes(item.moduleKey))
            .map((item) => {
                const ratio = item.requests / visibleDistTotal;
                const dashLength = ratio * circumference;
                const dashOffset = -cumulative * circumference;
                cumulative += ratio;
                return {
                    ...item,
                    dashArray: `${dashLength} ${circumference}`,
                    dashOffset
                };
            });
    }, [distItems, hiddenSlices, visibleDistTotal]);

    const toggleSliceVisibility = (moduleKey) => {
        setHiddenSlices(prev =>
            prev.includes(moduleKey) ? prev.filter(k => k !== moduleKey) : [...prev, moduleKey]
        );
    };

    // Daily Usage Trend SVG coordinates
    const trendChart = useMemo(() => {
        if (usageTrend.length === 0) return null;
        const width = 340;
        const height = 138;
        const padX = 10;
        const padY = 14;
        const maxVal = Math.max(1, ...usageTrend.map(d => d.totalRequests || 0));
        const stepX = usageTrend.length > 1 ? (width - padX * 2) / (usageTrend.length - 1) : 0;

        const points = usageTrend.map((d, idx) => {
            const x = usageTrend.length > 1 ? padX + idx * stepX : width / 2;
            const y = height - padY - ((d.totalRequests || 0) / maxVal) * (height - padY * 2);
            return { ...d, x, y };
        });

        const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${points[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;

        return { width, height, points, linePath, areaPath, maxVal };
    }, [usageTrend]);

    // CSV Export
    const handleExportCsv = () => {
        if (processedModules.length === 0) return;
        const headers = [
            'Module Name',
            'Module Key',
            'Total Requests',
            'Usage Percentage (%)',
            'Success Rate (%)',
            'Avg Response Time (ms)',
            'Performance Category',
            'Date Range'
        ];
        const rows = processedModules.map(mod => {
            const cat = getPerformanceCategory(mod).label;
            return [
                escapeCsvCell(mod.moduleName),
                escapeCsvCell(mod.moduleKey),
                escapeCsvCell(mod.totalRequests ?? 0),
                escapeCsvCell(mod.usagePercentage ?? 0),
                escapeCsvCell(mod.successRate !== null && mod.successRate !== undefined ? mod.successRate : 'No data'),
                escapeCsvCell(mod.averageResponseTime !== null && mod.averageResponseTime !== undefined ? mod.averageResponseTime : 'No data'),
                escapeCsvCell(cat),
                escapeCsvCell(RANGE_LABELS[range])
            ].join(',');
        });
        const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const dateTag = new Date().toISOString().slice(0, 10);
        link.href = url;
        link.download = `agricultural-analytics-${range}-${dateTag}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    // Semi-circular Performance Gauge math
    const gaugeRadius = 56;
    const gaugeArcLen = Math.PI * gaugeRadius;
    const overallPct = perf.overallSuccessRate;
    const gaugeFillLen = overallPct !== null && overallPct !== undefined ? (Math.min(100, Math.max(0, overallPct)) / 100) * gaugeArcLen : 0;

    return (
        <div className="aa-dashboard">
            {/* Hero Banner */}
            <section className="aa-hero" aria-label="Agricultural Analytics Banner">
                <div className="aa-hero-content">
                    <div className="aa-hero-badge" aria-hidden="true">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="20" x2="18" y2="10" />
                            <line x1="12" y1="20" x2="12" y2="4" />
                            <line x1="6" y1="20" x2="6" y2="14" />
                        </svg>
                    </div>
                    <div>
                        <div className="aa-hero-title-row">
                            <h1 className="aa-hero-title">Agricultural Analytics</h1>
                            <span aria-hidden="true" style={{ fontSize: '20px' }}>🌿</span>
                        </div>
                        <p className="aa-hero-subtitle">Module-wise Usage &amp; Performance</p>
                        <p className="aa-hero-desc">
                            Track module usage, user engagement, and overall system performance.
                        </p>
                    </div>
                </div>
                <div className="aa-hero-controls">
                    <div className="aa-range-pills" role="group" aria-label="Analytics date range">
                        {(['7d', '30d', '90d']).map(r => (
                            <button
                                key={r}
                                type="button"
                                className={`aa-range-tab ${range === r ? 'active' : ''}`}
                                aria-pressed={range === r}
                                onClick={() => handleRangeChange(r)}
                            >
                                {r === '7d' ? '7 Days' : r === '30d' ? '30 Days' : '90 Days'}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="aa-hero-bg-art" aria-hidden="true" />
            </section>

            {/* Error State */}
            {error && (
                <div className="aa-error-box" role="alert">
                    <span>{error}</span>
                    <button type="button" className="aa-retry-btn" onClick={() => fetchOverview(range)}>
                        Retry
                    </button>
                </div>
            )}

            {/* Six Live KPI Cards */}
            <section className="aa-kpi-grid" aria-label="Analytics KPI Summary">
                <div className="aa-kpi-card tone-green">
                    <div className="aa-kpi-icon" aria-hidden="true">👥</div>
                    <div className="aa-kpi-body">
                        <span className="aa-kpi-label">Total Users</span>
                        {loading ? (
                            <div className="aa-skeleton" style={{ width: '52px', height: '24px', marginTop: '6px' }} />
                        ) : (
                            <span className="aa-kpi-value">{(kpi.totalUsers ?? 0).toLocaleString('en-IN')}</span>
                        )}
                        <span className="aa-kpi-sub">Registered accounts</span>
                    </div>
                </div>

                <div className="aa-kpi-card tone-blue">
                    <div className="aa-kpi-icon" aria-hidden="true">🧩</div>
                    <div className="aa-kpi-body">
                        <span className="aa-kpi-label">Total Modules</span>
                        {loading ? (
                            <div className="aa-skeleton" style={{ width: '52px', height: '24px', marginTop: '6px' }} />
                        ) : (
                            <span className="aa-kpi-value">{(kpi.totalModules ?? 0).toLocaleString('en-IN')}</span>
                        )}
                        <span className="aa-kpi-sub">{loading ? '...' : `${kpi.activeModules ?? 0} Active`}</span>
                    </div>
                </div>

                <div className="aa-kpi-card tone-purple">
                    <div className="aa-kpi-icon" aria-hidden="true">📊</div>
                    <div className="aa-kpi-body">
                        <span className="aa-kpi-label">Total Usage</span>
                        {loading ? (
                            <div className="aa-skeleton" style={{ width: '64px', height: '24px', marginTop: '6px' }} />
                        ) : (
                            <span className="aa-kpi-value">{(kpi.totalUsage ?? 0).toLocaleString('en-IN')}</span>
                        )}
                        <span className="aa-kpi-sub">
                            {loading
                                ? '...'
                                : comp.hasPriorData && comp.usageChangePercent !== null
                                    ? `${comp.usageChangePercent >= 0 ? '+' : ''}${comp.usageChangePercent}% vs prior ${data?.days}d`
                                    : `${RANGE_LABELS[range]} requests`}
                        </span>
                    </div>
                </div>

                <div className="aa-kpi-card tone-amber">
                    <div className="aa-kpi-icon" aria-hidden="true">📈</div>
                    <div className="aa-kpi-body">
                        <span className="aa-kpi-label">Average Performance</span>
                        {loading ? (
                            <div className="aa-skeleton" style={{ width: '60px', height: '24px', marginTop: '6px' }} />
                        ) : (
                            <span className="aa-kpi-value">
                                {kpi.averagePerformance !== null && kpi.averagePerformance !== undefined
                                    ? `${kpi.averagePerformance}%`
                                    : 'No data'}
                            </span>
                        )}
                        <span className="aa-kpi-sub">
                            {loading
                                ? '...'
                                : comp.hasPriorData && comp.successRateDiff !== null
                                    ? `${comp.successRateDiff >= 0 ? '+' : ''}${comp.successRateDiff}% vs prior ${data?.days}d`
                                    : 'API success rate'}
                        </span>
                    </div>
                </div>

                <div className="aa-kpi-card tone-rose">
                    <div className="aa-kpi-icon" aria-hidden="true">⏱️</div>
                    <div className="aa-kpi-body">
                        <span className="aa-kpi-label">Average Response Time</span>
                        {loading ? (
                            <div className="aa-skeleton" style={{ width: '68px', height: '24px', marginTop: '6px' }} />
                        ) : (
                            <span className="aa-kpi-value">
                                {kpi.averageResponseTimeMs !== null && kpi.averageResponseTimeMs !== undefined
                                    ? `${kpi.averageResponseTimeMs} ms`
                                    : 'No data'}
                            </span>
                        )}
                        <span className="aa-kpi-sub">
                            {loading
                                ? '...'
                                : comp.hasPriorData && comp.responseTimeDiffMs !== null
                                    ? `${comp.responseTimeDiffMs >= 0 ? '+' : ''}${comp.responseTimeDiffMs} ms vs prior ${data?.days}d`
                                    : 'Mean latency'}
                        </span>
                    </div>
                </div>

                <div className="aa-kpi-card tone-emerald">
                    <div className="aa-kpi-icon" aria-hidden="true">🛡️</div>
                    <div className="aa-kpi-body">
                        <span className="aa-kpi-label">System Status</span>
                        {loading ? (
                            <div className="aa-skeleton" style={{ width: '78px', height: '24px', marginTop: '6px' }} />
                        ) : (
                            <span className="aa-kpi-value" style={{ fontSize: '19px' }}>
                                {kpi.systemStatus?.status || 'Unavailable'}
                            </span>
                        )}
                        <span className="aa-kpi-sub">
                            {loading ? '...' : `${kpi.systemStatus?.openIncidents ?? 0} Open Incidents`}
                        </span>
                    </div>
                </div>
            </section>

            {/* Middle 3-Column Analytics Panels */}
            <div className="aa-middle-grid">
                {/* Panel A: Module-wise Usage & Performance */}
                <section className="aa-card aa-table-panel" aria-label="Module-wise Usage and Performance">
                    <div className="aa-card-header">
                        <div className="aa-card-title-wrap">
                            <span aria-hidden="true">📋</span>
                            <h2 className="aa-card-title">Module-wise Usage &amp; Performance</h2>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span className="aa-range-pill">{RANGE_LABELS[range]}</span>
                            <button
                                type="button"
                                className="aa-btn-export"
                                disabled={loading || processedModules.length === 0}
                                onClick={handleExportCsv}
                                aria-label="Export displayed module analytics to CSV"
                            >
                                ⬇ Export CSV
                            </button>
                        </div>
                    </div>

                    {/* Search, Filter & Sort Toolbar */}
                    <div className="aa-toolbar">
                        <div className="aa-search-wrap">
                            <span className="aa-search-icon" aria-hidden="true">🔍</span>
                            <input
                                type="text"
                                className="aa-search-input"
                                placeholder="Search modules..."
                                aria-label="Search modules by name"
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    className="aa-search-clear"
                                    aria-label="Clear module search"
                                    onClick={() => { setSearchTerm(''); setPage(1); }}
                                >
                                    ✕
                                </button>
                            )}
                        </div>

                        <select
                            className="aa-select"
                            aria-label="Filter by performance category"
                            value={perfFilter}
                            onChange={(e) => { setPerfFilter(e.target.value); setPage(1); }}
                        >
                            <option value="all">All Performance Tiers</option>
                            <option value="above95">Above 95%</option>
                            <option value="between90And95">90% to 95%</option>
                            <option value="below90">Below 90%</option>
                            <option value="noData">No data</option>
                        </select>

                        <select
                            className="aa-select"
                            aria-label="Sort modules by metric"
                            value={sortField}
                            onChange={(e) => { setSortField(e.target.value); setPage(1); }}
                        >
                            <option value="totalRequests">Sort: Requests</option>
                            <option value="successRate">Sort: Success Rate</option>
                            <option value="averageResponseTime">Sort: Response Time</option>
                        </select>

                        <button
                            type="button"
                            className="aa-btn-outline"
                            aria-label={`Toggle sort order (currently ${sortDir === 'desc' ? 'descending' : 'ascending'})`}
                            onClick={() => setSortDir(prev => (prev === 'desc' ? 'asc' : 'desc'))}
                        >
                            {sortDir === 'desc' ? '↓ Desc' : '↑ Asc'}
                        </button>

                        {hasActiveFilters && (
                            <button type="button" className="aa-btn-outline" onClick={handleResetFilters}>
                                Reset
                            </button>
                        )}
                    </div>

                    {loading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <div className="aa-skeleton" style={{ height: '38px', width: '100%' }} />
                            <div className="aa-skeleton" style={{ height: '38px', width: '100%' }} />
                            <div className="aa-skeleton" style={{ height: '38px', width: '100%' }} />
                            <div className="aa-skeleton" style={{ height: '38px', width: '100%' }} />
                        </div>
                    ) : processedModules.length === 0 ? (
                        <div className="aa-empty-box">
                            No modules match the active search or filter criteria.
                            {hasActiveFilters && (
                                <div style={{ marginTop: '10px' }}>
                                    <button type="button" className="aa-btn-outline" onClick={handleResetFilters}>
                                        Reset Filters
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="aa-table-scroll">
                                <table className="aa-table">
                                    <thead>
                                        <tr>
                                            <th>Module</th>
                                            <th>Requests</th>
                                            <th>Usage Share</th>
                                            <th>Success Rate</th>
                                            <th>Avg. Response</th>
                                            <th>Tier</th>
                                            <th>Details</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pagedModules.map((mod) => {
                                            const tier = getPerformanceCategory(mod);
                                            return (
                                                <tr
                                                    key={mod.moduleKey}
                                                    className="aa-row-clickable"
                                                    onClick={() => setDrillDownKey(mod.moduleKey)}
                                                >
                                                    <td>
                                                        <div className="aa-mod-name-cell">
                                                            <span aria-hidden="true">{mod.icon || '📦'}</span>
                                                            <span className="aa-mod-name">{mod.moduleName}</span>
                                                        </div>
                                                    </td>
                                                    <td>{(mod.totalRequests || 0).toLocaleString('en-IN')}</td>
                                                    <td>
                                                        <div className="aa-share-wrap">
                                                            <span>{mod.usagePercentage ?? 0}%</span>
                                                            <div className="aa-share-bar">
                                                                <div
                                                                    className="aa-share-fill"
                                                                    style={{ width: `${Math.min(100, mod.usagePercentage || 0)}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        {mod.successRate !== null && mod.successRate !== undefined ? (
                                                            <strong>{mod.successRate}%</strong>
                                                        ) : (
                                                            <span className="aa-nodata-pill">No data</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        {mod.averageResponseTime !== null && mod.averageResponseTime !== undefined ? (
                                                            <span>{mod.averageResponseTime} ms</span>
                                                        ) : (
                                                            <span className="aa-nodata-pill">No data</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <span className={`aa-tier-pill ${tier.className}`}>{tier.label}</span>
                                                    </td>
                                                    <td>
                                                        <button
                                                            type="button"
                                                            className="aa-inspect-btn"
                                                            aria-label={`View details for ${mod.moduleName}`}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setDrillDownKey(mod.moduleKey);
                                                            }}
                                                        >
                                                            Inspect
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {totalPages > 1 && (
                                <div className="aa-pagination">
                                    <span>
                                        Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, processedModules.length)} of {processedModules.length} modules
                                    </span>
                                    <div className="aa-page-btns">
                                        <button
                                            type="button"
                                            className="aa-page-btn"
                                            disabled={safePage <= 1}
                                            onClick={() => setPage(p => Math.max(1, p - 1))}
                                        >
                                            Prev
                                        </button>
                                        <span>Page {safePage} / {totalPages}</span>
                                        <button
                                            type="button"
                                            className="aa-page-btn"
                                            disabled={safePage >= totalPages}
                                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                        >
                                            Next
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </section>

                {/* Panel B: Module Usage Distribution (Clickable Legend + Hover Readout) */}
                <section className="aa-card" aria-label="Module Usage Distribution">
                    <div className="aa-card-header">
                        <div className="aa-card-title-wrap">
                            <span aria-hidden="true">🍩</span>
                            <h2 className="aa-card-title">Module Usage Distribution</h2>
                        </div>
                    </div>

                    {loading ? (
                        <div className="aa-skeleton" style={{ height: '140px', width: '100%' }} />
                    ) : totalRegisteredRequests === 0 || distItems.length === 0 ? (
                        <div className="aa-empty-box">No telemetry requests recorded in {RANGE_LABELS[range].toLowerCase()}.</div>
                    ) : (
                        <>
                            <div className="aa-donut-body">
                                <div className="aa-donut-wrap">
                                    <svg
                                        width="136"
                                        height="136"
                                        viewBox="0 0 136 136"
                                        role="img"
                                        aria-label={`Module Usage Distribution across ${visibleDistTotal} visible requests`}
                                    >
                                        <title>Module Usage Distribution</title>
                                        <circle cx="68" cy="68" r="50" fill="transparent" stroke="#e2e8f0" strokeWidth="18" />
                                        {donutArcs.map(arc => (
                                            <circle
                                                key={arc.moduleKey}
                                                cx="68"
                                                cy="68"
                                                r="50"
                                                fill="transparent"
                                                stroke={arc.color}
                                                strokeWidth="18"
                                                strokeDasharray={arc.dashArray}
                                                strokeDashoffset={arc.dashOffset}
                                                transform="rotate(-90 68 68)"
                                                style={{ cursor: 'pointer' }}
                                                onMouseEnter={() => setHoveredSlice(arc)}
                                                onMouseLeave={() => setHoveredSlice(null)}
                                            >
                                                <title>{`${arc.name}: ${arc.requests.toLocaleString('en-IN')} requests (${arc.percentage}%)`}</title>
                                            </circle>
                                        ))}
                                    </svg>
                                    <div className="aa-donut-center">
                                        <span className="aa-donut-total">{visibleDistTotal.toLocaleString('en-IN')}</span>
                                        <span className="aa-donut-sub">Visible Req.</span>
                                    </div>
                                </div>

                                <ul className="aa-legend-list">
                                    {distItems.map((item, idx) => {
                                        const isHidden = hiddenSlices.includes(item.moduleKey);
                                        const color = DONUT_COLORS[idx % DONUT_COLORS.length];
                                        return (
                                            <li key={item.moduleKey}>
                                                <button
                                                    type="button"
                                                    className={`aa-legend-btn ${isHidden ? 'hidden-slice' : ''}`}
                                                    aria-pressed={!isHidden}
                                                    title={isHidden ? `Show ${item.name}` : `Hide ${item.name}`}
                                                    onClick={() => toggleSliceVisibility(item.moduleKey)}
                                                    onMouseEnter={() => setHoveredSlice(item)}
                                                    onMouseLeave={() => setHoveredSlice(null)}
                                                >
                                                    <span className="aa-legend-left">
                                                        <span className="aa-legend-dot" style={{ background: color }} aria-hidden="true" />
                                                        <span className="aa-legend-name">{item.name}</span>
                                                    </span>
                                                    <span className="aa-legend-val">{item.percentage}%</span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>

                            {hoveredSlice && (
                                <div className="aa-chart-tooltip">
                                    <strong>{hoveredSlice.name}</strong>
                                    <span>{hoveredSlice.requests.toLocaleString('en-IN')} requests ({hoveredSlice.percentage}%)</span>
                                </div>
                            )}
                        </>
                    )}
                </section>

                {/* Panel C: Usage Trend (All Modules) with Interactive Hover Readout */}
                <section className="aa-card" aria-label="Daily Usage Trend">
                    <div className="aa-card-header">
                        <div className="aa-card-title-wrap">
                            <span aria-hidden="true">📈</span>
                            <h2 className="aa-card-title">Usage Trend (All Modules)</h2>
                        </div>
                        <span className="aa-range-pill">{RANGE_LABELS[range]}</span>
                    </div>

                    {loading ? (
                        <div className="aa-skeleton" style={{ height: '148px', width: '100%' }} />
                    ) : !trendChart || totalRegisteredRequests === 0 ? (
                        <div className="aa-empty-box">No daily usage trend data available for {RANGE_LABELS[range].toLowerCase()}.</div>
                    ) : (
                        <div className="aa-trend-svg-wrap">
                            <svg
                                viewBox={`0 0 ${trendChart.width} ${trendChart.height}`}
                                style={{ width: '100%', height: 'auto', display: 'block' }}
                                role="img"
                                aria-label={`Daily usage trend for ${RANGE_LABELS[range]}`}
                            >
                                <defs>
                                    <linearGradient id="aaTrendGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#16a34a" stopOpacity="0.32" />
                                        <stop offset="100%" stopColor="#16a34a" stopOpacity="0.02" />
                                    </linearGradient>
                                </defs>
                                <path d={trendChart.areaPath} fill="url(#aaTrendGrad)" />
                                <path d={trendChart.linePath} fill="none" stroke="#16a34a" strokeWidth="2.4" strokeLinejoin="round" />
                                {trendChart.points.map(pt => (
                                    <circle
                                        key={pt.date}
                                        cx={pt.x}
                                        cy={pt.y}
                                        r={hoveredTrendPoint?.date === pt.date ? '5' : '3.4'}
                                        fill="#15803d"
                                        stroke="#ffffff"
                                        strokeWidth="1.4"
                                        style={{ cursor: 'pointer' }}
                                        onMouseEnter={() => setHoveredTrendPoint(pt)}
                                        onMouseLeave={() => setHoveredTrendPoint(null)}
                                    >
                                        <title>{`${pt.date}: ${pt.totalRequests} total, ${pt.successfulRequests} ok, ${pt.failedRequests} failed`}</title>
                                    </circle>
                                ))}
                            </svg>
                            <div className="aa-trend-axis-labels">
                                <span>{usageTrend[0]?.label}</span>
                                <span>{usageTrend[Math.floor(usageTrend.length / 2)]?.label}</span>
                                <span>{usageTrend[usageTrend.length - 1]?.label}</span>
                            </div>
                            <div className="aa-trend-legend">
                                <span className="aa-trend-legend-item"><span className="aa-legend-dot" style={{ background: '#16a34a' }} />Total Requests</span>
                                <span className="aa-trend-legend-item"><span className="aa-legend-dot" style={{ background: '#15803d' }} />Successful</span>
                                <span className="aa-trend-legend-item"><span className="aa-legend-dot" style={{ background: '#ef4444' }} />Failed</span>
                            </div>
                            {hoveredTrendPoint && (
                                <div className="aa-chart-tooltip">
                                    <strong>{hoveredTrendPoint.date}</strong>
                                    <span>
                                        Total: {hoveredTrendPoint.totalRequests} · Ok: {hoveredTrendPoint.successfulRequests} · Failed: {hoveredTrendPoint.failedRequests}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}
                </section>

                {/* Panel D: Performance Overview */}
                <section className="aa-card" aria-label="Performance Overview">
                    <div className="aa-card-header">
                        <div className="aa-card-title-wrap">
                            <span aria-hidden="true">🎯</span>
                            <h2 className="aa-card-title">Performance Overview</h2>
                        </div>
                    </div>

                    {loading ? (
                        <div className="aa-skeleton" style={{ height: '105px', width: '100%' }} />
                    ) : (
                        <div className="aa-perf-body">
                            <div className="aa-gauge-wrap">
                                <svg
                                    width="150"
                                    height="92"
                                    viewBox="0 0 150 92"
                                    role="img"
                                    aria-label={`Overall Performance: ${overallPct !== null && overallPct !== undefined ? `${overallPct}%` : 'No data'}`}
                                >
                                    <path
                                        d={`M ${75 - gaugeRadius} 78 A ${gaugeRadius} ${gaugeRadius} 0 0 1 ${75 + gaugeRadius} 78`}
                                        fill="none"
                                        stroke="#e2e8f0"
                                        strokeWidth="14"
                                        strokeLinecap="round"
                                    />
                                    {overallPct !== null && overallPct !== undefined && (
                                        <path
                                            d={`M ${75 - gaugeRadius} 78 A ${gaugeRadius} ${gaugeRadius} 0 0 1 ${75 + gaugeRadius} 78`}
                                            fill="none"
                                            stroke="#16a34a"
                                            strokeWidth="14"
                                            strokeLinecap="round"
                                            strokeDasharray={`${gaugeFillLen} ${gaugeArcLen}`}
                                        />
                                    )}
                                </svg>
                                <div className="aa-gauge-center">
                                    <span className="aa-gauge-value">
                                        {overallPct !== null && overallPct !== undefined ? `${overallPct}%` : 'No data'}
                                    </span>
                                    <span className="aa-gauge-sub">Overall Success</span>
                                </div>
                            </div>

                            <ul className="aa-tier-list">
                                <li className="aa-tier-item">
                                    <span className="aa-tier-badge"><span className="aa-legend-dot" style={{ background: '#16a34a' }} />Above 95%</span>
                                    <strong>{perf.above95 ?? 0} Modules</strong>
                                </li>
                                <li className="aa-tier-item">
                                    <span className="aa-tier-badge"><span className="aa-legend-dot" style={{ background: '#f59e0b' }} />90% to 95%</span>
                                    <strong>{perf.between90And95 ?? 0} Modules</strong>
                                </li>
                                <li className="aa-tier-item">
                                    <span className="aa-tier-badge"><span className="aa-legend-dot" style={{ background: '#ef4444' }} />Below 90%</span>
                                    <strong>{perf.below90 ?? 0} Modules</strong>
                                </li>
                                <li className="aa-tier-item">
                                    <span className="aa-tier-badge"><span className="aa-legend-dot" style={{ background: '#94a3b8' }} />No data</span>
                                    <strong>{perf.noDataCount ?? 0} Modules</strong>
                                </li>
                            </ul>
                        </div>
                    )}
                </section>

                {/* Panel E: User Engagement */}
                <section className="aa-card" aria-label="User Engagement">
                    <div className="aa-card-header">
                        <div className="aa-card-title-wrap">
                            <span aria-hidden="true">👨‍🌾</span>
                            <h2 className="aa-card-title">User Engagement</h2>
                        </div>
                        <span className="aa-range-pill">Last 30 Days</span>
                    </div>

                    {loading ? (
                        <div className="aa-skeleton" style={{ height: '98px', width: '100%' }} />
                    ) : (
                        <div className="aa-engage-grid">
                            <div className="aa-engage-card tone-active">
                                <span className="aa-engage-val">{engage.activeFarmers30d ?? 0}</span>
                                <span className="aa-engage-label">Active Farmers</span>
                                <span className="aa-engage-sub">30-day activity</span>
                            </div>
                            <div className="aa-engage-card tone-new">
                                <span className="aa-engage-val">{engage.newRegistrations30d ?? 0}</span>
                                <span className="aa-engage-label">New Registrations</span>
                                <span className="aa-engage-sub">Last 30 days</span>
                            </div>
                            <div className="aa-engage-card tone-inactive">
                                <span className="aa-engage-val">{engage.inactiveFarmers30d ?? 0}</span>
                                <span className="aa-engage-label">Inactive Farmers</span>
                                <span className="aa-engage-sub">No recent activity</span>
                            </div>
                        </div>
                    )}
                </section>
            </div>

            {/* Key Insights Strip */}
            <section className="aa-card aa-insights-card" aria-label="Key Insights">
                <div className="aa-card-title-wrap" style={{ minWidth: '130px' }}>
                    <span aria-hidden="true" style={{ fontSize: '20px' }}>💡</span>
                    <h2 className="aa-card-title">Key Insights</h2>
                </div>

                {loading ? (
                    <div className="aa-insights-grid">
                        <div className="aa-skeleton" style={{ height: '62px' }} />
                        <div className="aa-skeleton" style={{ height: '62px' }} />
                        <div className="aa-skeleton" style={{ height: '62px' }} />
                        <div className="aa-skeleton" style={{ height: '62px' }} />
                    </div>
                ) : (
                    <div className="aa-insights-grid">
                        <div className="aa-insight-tile tone-green">
                            <span className="aa-insight-val">
                                {(kpi.totalUsage ?? 0).toLocaleString('en-IN')} requests
                            </span>
                            <span className="aa-insight-label">Overall Usage ({RANGE_LABELS[range]})</span>
                        </div>

                        <div className="aa-insight-tile tone-blue">
                            <span className="aa-insight-val">
                                {kpi.averagePerformance !== null && kpi.averagePerformance !== undefined
                                    ? `${kpi.averagePerformance}%`
                                    : 'Unavailable'}
                            </span>
                            <span className="aa-insight-label">Average Performance</span>
                        </div>

                        <div className="aa-insight-tile tone-purple">
                            <span className="aa-insight-val">
                                {topModule ? `${topModule.moduleName} (${topModule.usagePercentage}%)` : 'Unavailable'}
                            </span>
                            <span className="aa-insight-label">Top Module</span>
                        </div>

                        <div className="aa-insight-tile tone-amber">
                            <span className="aa-insight-val">
                                {kpi.averageResponseTimeMs !== null && kpi.averageResponseTimeMs !== undefined
                                    ? `${kpi.averageResponseTimeMs} ms`
                                    : 'Unavailable'}
                            </span>
                            <span className="aa-insight-label">Average Response Time</span>
                        </div>
                    </div>
                )}
            </section>

            {/* Module-Level Drill-Down Modal */}
            {drillDownModule && (
                <div
                    className="aa-modal-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Analytics details for ${drillDownModule.moduleName}`}
                    onClick={() => setDrillDownKey(null)}
                >
                    <div className="aa-modal-card" onClick={(e) => e.stopPropagation()}>
                        <div className="aa-modal-header">
                            <h3 className="aa-modal-title">
                                {drillDownModule.icon || '📦'} {drillDownModule.moduleName}
                            </h3>
                            <button
                                type="button"
                                className="aa-modal-close"
                                aria-label="Close module details"
                                onClick={() => setDrillDownKey(null)}
                            >
                                ✕
                            </button>
                        </div>
                        <div className="aa-modal-body">
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '12px', color: '#475569' }}>
                                <span className="aa-range-pill">{drillDownModule.category}</span>
                                <span className="aa-range-pill">Key: {drillDownModule.moduleKey}</span>
                                <span className="aa-range-pill">{RANGE_LABELS[range]}</span>
                            </div>

                            <div className="aa-drill-metrics">
                                <div className="aa-drill-box">
                                    <span className="aa-drill-val">{(drillDownModule.totalRequests || 0).toLocaleString('en-IN')}</span>
                                    <span className="aa-drill-lbl">Total Requests</span>
                                </div>
                                <div className="aa-drill-box">
                                    <span className="aa-drill-val">{drillDownModule.usagePercentage ?? 0}%</span>
                                    <span className="aa-drill-lbl">Usage Share</span>
                                </div>
                                <div className="aa-drill-box">
                                    <span className="aa-drill-val">
                                        {drillDownModule.successRate !== null && drillDownModule.successRate !== undefined
                                            ? `${drillDownModule.successRate}%`
                                            : 'No data'}
                                    </span>
                                    <span className="aa-drill-lbl">Success Rate</span>
                                </div>
                                <div className="aa-drill-box">
                                    <span className="aa-drill-val">
                                        {drillDownModule.averageResponseTime !== null && drillDownModule.averageResponseTime !== undefined
                                            ? `${drillDownModule.averageResponseTime} ms`
                                            : 'No data'}
                                    </span>
                                    <span className="aa-drill-lbl">Avg. Response Time</span>
                                </div>
                                <div className="aa-drill-box">
                                    <span className="aa-drill-val">{(drillDownModule.successfulRequests || 0).toLocaleString('en-IN')}</span>
                                    <span className="aa-drill-lbl">Successful Requests</span>
                                </div>
                                <div className="aa-drill-box">
                                    <span className="aa-drill-val">{(drillDownModule.errorCount || 0).toLocaleString('en-IN')}</span>
                                    <span className="aa-drill-lbl">Failed Requests</span>
                                </div>
                            </div>

                            {/* Daily Usage Trend Sparkline for Selected Module */}
                            <div>
                                <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                                    Daily Request Trend ({RANGE_LABELS[range]})
                                </div>
                                {Array.isArray(drillDownModule.dailyUsageTrend) && drillDownModule.dailyUsageTrend.some(v => v > 0) ? (
                                    (() => {
                                        const vals = drillDownModule.dailyUsageTrend;
                                        const maxV = Math.max(1, ...vals);
                                        const w = 540;
                                        const h = 76;
                                        const step = vals.length > 1 ? (w - 16) / (vals.length - 1) : 0;
                                        const dPath = vals
                                            .map((v, i) => `${i === 0 ? 'M' : 'L'} ${(8 + i * step).toFixed(1)} ${(h - 10 - (v / maxV) * (h - 20)).toFixed(1)}`)
                                            .join(' ');
                                        return (
                                            <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                                                <path d={dPath} fill="none" stroke="#16a34a" strokeWidth="2.4" strokeLinejoin="round" />
                                            </svg>
                                        );
                                    })()
                                ) : (
                                    <div className="aa-empty-box">No daily request activity recorded for this module in {RANGE_LABELS[range].toLowerCase()}.</div>
                                )}
                            </div>

                            <p className="aa-drill-note">
                                Note: Module telemetry is aggregated from <code>ApiMetricBucket</code> request buckets and represents API request volume rather than distinct user counts.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AgriculturalAnalyticsDashboard;
