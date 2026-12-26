import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';
import './ReportsInsightsDashboard.css';

const RANGE_LABELS = {
    '7d': 'Last 7 Days',
    '30d': 'Last 30 Days',
    '90d': 'Last 90 Days'
};

const formatDateShort = (isoValue) => {
    if (!isoValue) return 'Unavailable';
    const d = new Date(isoValue);
    if (Number.isNaN(d.getTime())) return 'Unavailable';
    return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', timeZone: 'UTC' });
};

const escapeCsvCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
};

const ReportsInsightsDashboard = () => {
    const navigate = useNavigate();
    const requestSeqRef = useRef(0);
    const tableSectionRef = useRef(null);
    const searchInputRef = useRef(null);

    const [range, setRange] = useState('30d');
    const [state, setState] = useState({
        loading: true,
        error: null,
        data: null
    });

    // Step 5 Table Controls
    const [searchTerm, setSearchTerm] = useState('');
    const [moduleFilter, setModuleFilter] = useState('all');
    const [sortField, setSortField] = useState('activityCount');
    const [sortDir, setSortDir] = useState('desc');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(8);

    // Step 5 Engagement Detail, Preview Modal & Export States
    const [selectedEngageTier, setSelectedEngageTier] = useState(null); // null | 'active' | 'inactive'
    const [previewOpen, setPreviewOpen] = useState(false);
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const [exportBusy, setExportBusy] = useState(null); // null | 'csv' | 'xlsx' | 'pdf'
    const [feedback, setFeedback] = useState(null); // { tone: 'success'|'error', message }

    const fetchOverview = useCallback(async (selectedRange, signal) => {
        const seq = ++requestSeqRef.current;
        const token = localStorage.getItem('token');

        if (!token) {
            setState({ loading: false, error: 'Authentication required. Please sign in as Admin.', data: null });
            return;
        }

        setState(prev => ({ ...prev, loading: true, error: null }));

        try {
            const res = await apiFetch(
                `${API_BASE_URL}/api/admin/reports-insights/overview?range=${encodeURIComponent(selectedRange)}`,
                { headers: { Authorization: `Bearer ${token}` }, signal }
            );
            if (signal?.aborted || seq !== requestSeqRef.current) return;
            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }
            const json = await res.json();
            if (!res.ok || !json.success) {
                setState({ loading: false, error: json.message || 'Unable to load reports overview.', data: null });
                return;
            }
            setState({ loading: false, error: null, data: json });
        } catch (err) {
            if (err?.name === 'AbortError' || seq !== requestSeqRef.current) return;
            setState({ loading: false, error: 'Failed to reach reports overview API.', data: null });
        }
    }, [navigate]);

    useEffect(() => {
        const controller = new AbortController();
        Promise.resolve().then(() => {
            if (!controller.signal.aborted) fetchOverview(range, controller.signal);
        });
        return () => controller.abort();
    }, [range, fetchOverview]);

    const { loading, error, data } = state;
    const ov = data?.overview || {};
    const engage = data?.userEngagement || {};
    const dom = useMemo(() => data?.domainDistribution || {}, [data]);
    const moduleSummary = useMemo(() => (Array.isArray(data?.moduleSummary) ? data.moduleSummary : []), [data]);
    const reportTrend = useMemo(() => (Array.isArray(data?.reportTrend) ? data.reportTrend : []), [data]);
    const topModules = useMemo(() => (Array.isArray(data?.topModules) ? data.topModules : []), [data]);

    // Step 5: Filter, Search & Sort Module Summary
    const processedModules = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        const filtered = moduleSummary.filter(mod => {
            if (moduleFilter !== 'all' && mod.moduleKey !== moduleFilter) return false;
            if (q && !(mod.moduleName || '').toLowerCase().includes(q) && !(mod.moduleKey || '').toLowerCase().includes(q)) {
                return false;
            }
            return true;
        });

        return [...filtered].sort((a, b) => {
            if (sortField === 'moduleName') {
                const cmp = (a.moduleName || '').localeCompare(b.moduleName || '');
                return sortDir === 'asc' ? cmp : -cmp;
            }
            const va = Number(a[sortField]) || 0;
            const vb = Number(b[sortField]) || 0;
            return sortDir === 'asc' ? va - vb : vb - va;
        });
    }, [moduleSummary, searchTerm, moduleFilter, sortField, sortDir]);

    const totalPages = Math.max(1, Math.ceil(processedModules.length / pageSize));
    const safePage = Math.min(page, totalPages);
    const pagedModules = useMemo(() => {
        const start = (safePage - 1) * pageSize;
        return processedModules.slice(start, start + pageSize);
    }, [processedModules, safePage, pageSize]);

    const hasActiveFilters = searchTerm.trim() !== '' || moduleFilter !== 'all' || sortField !== 'activityCount' || sortDir !== 'desc';

    const resetFilters = () => {
        setSearchTerm('');
        setModuleFilter('all');
        setSortField('activityCount');
        setSortDir('desc');
        setPage(1);
    };

    // User-wise Donut
    const totalFarmers = engage.totalFarmers || 0;
    const activeFarmers = engage.activeFarmers30d || 0;
    const inactiveFarmers = engage.inactiveFarmers30d || 0;
    const donutRadius = 48;
    const donutCirc = 2 * Math.PI * donutRadius;
    const activeDash = totalFarmers > 0 ? (activeFarmers / totalFarmers) * donutCirc : 0;
    const inactiveDash = totalFarmers > 0 ? (inactiveFarmers / totalFarmers) * donutCirc : 0;

    // Report Trend Bar + Line SVG
    const trendSvg = useMemo(() => {
        if (reportTrend.length === 0) return null;
        const w = 340;
        const h = 148;
        const padX = 12;
        const padY = 14;
        const barAreaW = w - padX * 2;
        const barW = Math.max(3, (barAreaW / reportTrend.length) * 0.56);
        const maxAct = Math.max(1, ...reportTrend.map(d => d.userActivities || 0));

        const bars = reportTrend.map((d, idx) => {
            const step = reportTrend.length > 1 ? barAreaW / reportTrend.length : barAreaW;
            const x = padX + idx * step + (step - barW) / 2;
            const barH = ((d.userActivities || 0) / maxAct) * (h - padY * 2);
            const y = h - padY - barH;
            return { x, y, barH, cx: x + barW / 2, ...d };
        });

        const linePath = bars
            .map((b, idx) => `${idx === 0 ? 'M' : 'L'} ${b.cx.toFixed(1)} ${b.y.toFixed(1)}`)
            .join(' ');

        return { w, h, barW, bars, linePath };
    }, [reportTrend]);

    const maxTopAct = Math.max(1, ...topModules.map(m => m.activityCount || 0));
    const highestActivityMod = topModules[0] || null;
    const activeFarmerPct = totalFarmers > 0 ? ((activeFarmers / totalFarmers) * 100).toFixed(1) : null;
    const dominantAdvisory = useMemo(() => {
        const items = [
            { label: 'Crop Recommendations', count: dom.cropRecommendations?.total ?? 0 },
            { label: 'Fertilizer Recommendations', count: dom.fertilizerRecommendations?.total ?? 0 },
            { label: 'Disease Detections', count: dom.diseaseDetections?.total ?? 0 },
            { label: 'AI Assistant Chats', count: dom.aiChats?.total ?? 0 }
        ].sort((a, b) => b.count - a.count);
        return items[0]?.count > 0 ? items[0] : null;
    }, [dom]);

    // Step 5: Export Helpers (CSV, ExcelJS, html2pdf.js)
    const getReportFilename = (ext) => {
        const days = data?.days || (range === '7d' ? 7 : range === '90d' ? 90 : 30);
        const dateTag = new Date().toISOString().slice(0, 10);
        return `Agricultural_Report_${days}_Days_${dateTag}.${ext}`;
    };

    const canExport = Boolean(data && !loading && !error);

    const handleExportCsv = () => {
        if (!canExport) {
            setFeedback({ tone: 'error', message: 'Cannot export: valid report data is not loaded.' });
            return;
        }
        setExportBusy('csv');
        try {
            const lines = [];
            lines.push(['Section', 'Metric / Module', 'Value 1', 'Value 2', 'Value 3', 'Value 4'].map(escapeCsvCell).join(','));
            lines.push(['Overview', 'Report Period', RANGE_LABELS[range], `${formatDateShort(data?.dateRange?.startDate)} - ${formatDateShort(data?.dateRange?.endDate)}`, '', ''].map(escapeCsvCell).join(','));
            lines.push(['Overview', 'Total Users', ov.totalUsers ?? 0, 'Total Modules', ov.totalModules ?? 0, ''].map(escapeCsvCell).join(','));
            lines.push(['Overview', 'Saved Reports', ov.savedReports ?? 0, 'User-wise Activities', ov.userWiseActivityReports ?? 0, ov.moduleWiseActivityReports ?? 0].map(escapeCsvCell).join(','));
            lines.push(['User Engagement', 'Farmers (30d)', `Total: ${totalFarmers}`, `Active: ${activeFarmers}`, `Inactive: ${inactiveFarmers}`, `New 30d: ${engage.newFarmers30d ?? 0}`].map(escapeCsvCell).join(','));

            lines.push('');
            lines.push(['Module Summary', 'Module Key', 'Active Users', 'Activities', 'API Requests', 'Share (%)'].map(escapeCsvCell).join(','));
            for (const m of processedModules) {
                lines.push([m.moduleName, m.moduleKey, m.distinctActiveUsers ?? 0, m.activityCount ?? 0, m.apiRequestCount ?? 0, m.usagePercentage ?? 0].map(escapeCsvCell).join(','));
            }

            lines.push('');
            lines.push(['Top Modules', 'Module Key', 'Activities', 'API Requests', 'Share (%)', ''].map(escapeCsvCell).join(','));
            for (const m of topModules) {
                lines.push([m.moduleName, m.moduleKey, m.activityCount ?? 0, m.apiRequestCount ?? 0, m.usagePercentage ?? 0, ''].map(escapeCsvCell).join(','));
            }

            lines.push('');
            lines.push(['Report Trend Date', 'User Activities', 'Saved Reports', 'Crop Recs', 'Fert Recs', 'API Requests'].map(escapeCsvCell).join(','));
            for (const t of reportTrend) {
                lines.push([t.date, t.userActivities, t.savedReports, t.cropRecommendations, t.fertilizerRecommendations, t.apiRequests].map(escapeCsvCell).join(','));
            }

            const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = getReportFilename('csv');
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            setFeedback({ tone: 'success', message: `Exported CSV (${getReportFilename('csv')}).` });
        } catch {
            setFeedback({ tone: 'error', message: 'Failed to generate CSV report.' });
        } finally {
            setExportBusy(null);
        }
    };

    const handleExportExcel = async () => {
        if (!canExport) {
            setFeedback({ tone: 'error', message: 'Cannot export: valid report data is not loaded.' });
            return;
        }
        setExportBusy('xlsx');
        try {
            const [{ default: ExcelJS }, { saveAs }] = await Promise.all([
                import('exceljs'),
                import('file-saver')
            ]);
            const wb = new ExcelJS.Workbook();
            wb.creator = 'Web-Based Agricultural Intelligence System';
            wb.created = new Date();

            // 1. Overview
            const wsOv = wb.addWorksheet('Overview');
            wsOv.addRow(['Agricultural Reports & Insights - Overview']);
            wsOv.addRow(['Report Period', RANGE_LABELS[range]]);
            wsOv.addRow(['Date Range', `${formatDateShort(data?.dateRange?.startDate)} - ${formatDateShort(data?.dateRange?.endDate)}`]);
            wsOv.addRow(['Total Users', ov.totalUsers ?? 0]);
            wsOv.addRow(['Total Modules', ov.totalModules ?? 0]);
            wsOv.addRow(['Saved Reports (reports collection)', ov.savedReports ?? 0]);
            wsOv.addRow(['User-wise Activity Reports', ov.userWiseActivityReports ?? 0]);
            wsOv.addRow(['Module-wise Activity Reports', ov.moduleWiseActivityReports ?? 0]);

            // 2. Module Summary
            const wsMod = wb.addWorksheet('Module Summary');
            wsMod.addRow(['Module Name', 'Module Key', 'Active Users', 'Activities', 'API Requests', 'API Success (%)', 'Share (%)']);
            for (const m of processedModules) {
                wsMod.addRow([
                    m.moduleName,
                    m.moduleKey,
                    m.distinctActiveUsers ?? 0,
                    m.activityCount ?? 0,
                    m.apiRequestCount ?? 0,
                    m.apiSuccessRate !== null && m.apiSuccessRate !== undefined ? m.apiSuccessRate : 'No data',
                    m.usagePercentage ?? 0
                ]);
            }

            // 3. User Engagement
            const wsUser = wb.addWorksheet('User Engagement');
            wsUser.addRow(['Metric', 'Count']);
            wsUser.addRow(['Total Farmers', totalFarmers]);
            wsUser.addRow(['Active Farmers (30d)', activeFarmers]);
            wsUser.addRow(['Inactive Farmers (30d)', inactiveFarmers]);
            wsUser.addRow(['New Farmers (30d)', engage.newFarmers30d ?? 0]);
            wsUser.addRow(['Missing District Farmers', engage.missingDistrictFarmers ?? 0]);
            wsUser.addRow(['Logged Activities in Period', engage.totalActivitiesInPeriod ?? 0]);

            // 4. Report Trends
            const wsTrend = wb.addWorksheet('Report Trends');
            wsTrend.addRow(['Date', 'User Activities', 'Saved Reports', 'Crop Recs', 'Fertilizer Recs', 'Detections', 'AI Chats', 'API Requests']);
            for (const t of reportTrend) {
                wsTrend.addRow([
                    t.date,
                    t.userActivities,
                    t.savedReports,
                    t.cropRecommendations,
                    t.fertilizerRecommendations,
                    t.diseaseDetections,
                    t.aiChats,
                    t.apiRequests
                ]);
            }

            // 5. Top Modules
            const wsTop = wb.addWorksheet('Top Modules');
            wsTop.addRow(['Module Name', 'Module Key', 'Activities', 'API Requests', 'Share (%)']);
            for (const m of topModules) {
                wsTop.addRow([m.moduleName, m.moduleKey, m.activityCount ?? 0, m.apiRequestCount ?? 0, m.usagePercentage ?? 0]);
            }

            const buffer = await wb.xlsx.writeBuffer();
            const filename = getReportFilename('xlsx');
            saveAs(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filename);
            setFeedback({ tone: 'success', message: `Exported Excel workbook (${filename}).` });
        } catch {
            setFeedback({ tone: 'error', message: 'Failed to generate Excel workbook.' });
        } finally {
            setExportBusy(null);
        }
    };

    const handleExportPdf = async () => {
        if (!canExport) {
            setFeedback({ tone: 'error', message: 'Cannot export: valid report data is not loaded.' });
            return;
        }
        setExportBusy('pdf');
        try {
            const { default: html2pdf } = await import('html2pdf.js');
            const wrapper = document.createElement('div');
            wrapper.style.padding = '20px';
            wrapper.style.fontFamily = 'Arial, sans-serif';
            wrapper.style.color = '#0f172a';
            const rowsHtml = processedModules
                .map(m => `<tr><td style="padding:6px;border:1px solid #cbd5e1;">${m.moduleName}</td><td style="padding:6px;border:1px solid #cbd5e1;">${m.distinctActiveUsers ?? 0}</td><td style="padding:6px;border:1px solid #cbd5e1;">${m.activityCount ?? 0}</td><td style="padding:6px;border:1px solid #cbd5e1;">${m.apiRequestCount ?? 0}</td><td style="padding:6px;border:1px solid #cbd5e1;">${m.usagePercentage ?? 0}%</td></tr>`)
                .join('');

            wrapper.innerHTML = `
                <h1 style="margin:0 0 6px;color:#0b3d1e;font-size:20px;">Agricultural Reports &amp; Insights</h1>
                <p style="margin:0 0 14px;color:#475569;font-size:12px;">Period: ${RANGE_LABELS[range]} (${formatDateShort(data?.dateRange?.startDate)} - ${formatDateShort(data?.dateRange?.endDate)}) · Generated: ${new Date().toLocaleString('en-IN')}</p>
                <div style="display:flex;gap:12px;margin-bottom:16px;font-size:12px;">
                    <div style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;"><strong>Total Users:</strong> ${ov.totalUsers ?? 0}</div>
                    <div style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;"><strong>Total Modules:</strong> ${ov.totalModules ?? 0}</div>
                    <div style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;"><strong>Saved Reports:</strong> ${ov.savedReports ?? 0}</div>
                    <div style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;"><strong>Activities:</strong> ${ov.moduleWiseActivityReports ?? 0}</div>
                </div>
                <h3 style="margin:12px 0 6px;font-size:14px;">User Engagement (30d)</h3>
                <p style="margin:0 0 12px;font-size:12px;">Total Farmers: ${totalFarmers} · Active Farmers: ${activeFarmers} · Inactive Farmers: ${inactiveFarmers} · Logged Activities: ${engage.totalActivitiesInPeriod ?? 0}</p>
                <h3 style="margin:12px 0 6px;font-size:14px;">Module-wise Report Summary</h3>
                <table style="width:100%;border-collapse:collapse;font-size:11px;page-break-inside:auto;">
                    <thead><tr style="background:#f1f5f9;"><th style="padding:6px;border:1px solid #cbd5e1;text-align:left;">Module</th><th style="padding:6px;border:1px solid #cbd5e1;text-align:left;">Active Users</th><th style="padding:6px;border:1px solid #cbd5e1;text-align:left;">Activities</th><th style="padding:6px;border:1px solid #cbd5e1;text-align:left;">API Reqs</th><th style="padding:6px;border:1px solid #cbd5e1;text-align:left;">Share</th></tr></thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            `;

            const filename = getReportFilename('pdf');
            await html2pdf()
                .set({
                    margin: 10,
                    filename,
                    html2canvas: { scale: 2 },
                    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
                })
                .from(wrapper)
                .save();
            setFeedback({ tone: 'success', message: `Exported PDF (${filename}).` });
        } catch {
            setFeedback({ tone: 'error', message: 'Failed to generate PDF report.' });
        } finally {
            setExportBusy(null);
        }
    };

    return (
        <div className="ri-dashboard">
            {/* Hero Banner */}
            <section className="ri-hero" aria-label="Reports and Insights Banner">
                <div className="ri-hero-content">
                    <div className="ri-hero-badge" aria-hidden="true">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="16" y1="13" x2="8" y2="13" />
                            <line x1="16" y1="17" x2="8" y2="17" />
                        </svg>
                    </div>
                    <div>
                        <h1 className="ri-hero-title">Reports &amp; Insights</h1>
                        <p className="ri-hero-subtitle">Generate module-wise and user-wise reports</p>
                        <p className="ri-hero-desc">
                            Comprehensive reports, usage insights, and performance analytics.
                        </p>
                    </div>
                </div>
                <div className="ri-hero-controls">
                    <div className="ri-range-pills" role="group" aria-label="Report period selector">
                        {(['7d', '30d', '90d']).map(r => (
                            <button
                                key={r}
                                type="button"
                                className={`ri-range-tab ${range === r ? 'active' : ''}`}
                                aria-pressed={range === r}
                                onClick={() => setRange(r)}
                            >
                                {r === '7d' ? 'Last 7 Days' : r === '30d' ? 'Last 30 Days' : 'Last 90 Days'}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="ri-hero-bg-art" aria-hidden="true" />
            </section>

            {feedback && (
                <div className={`ri-feedback tone-${feedback.tone}`} role="status">
                    <span>{feedback.message}</span>
                    <button type="button" className="ri-modal-close" aria-label="Dismiss feedback" onClick={() => setFeedback(null)}>✕</button>
                </div>
            )}

            {error && (
                <div className="ri-error-box" role="alert">
                    <span>{error}</span>
                    <button type="button" className="ri-retry-btn" onClick={() => fetchOverview(range)}>Retry</button>
                </div>
            )}

            {/* Six KPI Cards */}
            <section className="ri-kpi-grid" aria-label="Reports Overview KPIs">
                <div className="ri-kpi-card tone-green">
                    <div className="ri-kpi-icon" aria-hidden="true">👥</div>
                    <div className="ri-kpi-body">
                        <span className="ri-kpi-label">Total Users</span>
                        {loading ? <div className="ri-skeleton" style={{ width: '48px', height: '24px', marginTop: '6px' }} /> : <span className="ri-kpi-value">{ov.totalUsers ?? 0}</span>}
                        <span className="ri-kpi-sub">{loading ? '...' : `${engage.totalFarmers ?? 0} Farmers`}</span>
                    </div>
                </div>

                <div className="ri-kpi-card tone-blue">
                    <div className="ri-kpi-icon" aria-hidden="true">🧩</div>
                    <div className="ri-kpi-body">
                        <span className="ri-kpi-label">Total Modules</span>
                        {loading ? <div className="ri-skeleton" style={{ width: '48px', height: '24px', marginTop: '6px' }} /> : <span className="ri-kpi-value">{ov.totalModules ?? 0}</span>}
                        <span className="ri-kpi-sub">{loading ? '...' : `${ov.activeModules ?? 0} Active`}</span>
                    </div>
                </div>

                <div className="ri-kpi-card tone-purple">
                    <div className="ri-kpi-icon" aria-hidden="true">📑</div>
                    <div className="ri-kpi-body">
                        <span className="ri-kpi-label">Saved Reports</span>
                        {loading ? <div className="ri-skeleton" style={{ width: '48px', height: '24px', marginTop: '6px' }} /> : <span className="ri-kpi-value">{ov.savedReports ?? 0}</span>}
                        <span className="ri-kpi-sub">{loading ? '...' : `${ov.savedReportsInPeriod ?? 0} in period`}</span>
                    </div>
                </div>

                <div className="ri-kpi-card tone-amber">
                    <div className="ri-kpi-icon" aria-hidden="true">👤</div>
                    <div className="ri-kpi-body">
                        <span className="ri-kpi-label">User-wise Reports</span>
                        {loading ? <div className="ri-skeleton" style={{ width: '56px', height: '24px', marginTop: '6px' }} /> : <span className="ri-kpi-value">{(ov.userWiseActivityReports ?? 0).toLocaleString('en-IN')}</span>}
                        <span className="ri-kpi-sub">{loading ? '...' : `${ov.distinctActiveUsersInPeriod ?? 0} active users`}</span>
                    </div>
                </div>

                <div className="ri-kpi-card tone-rose">
                    <div className="ri-kpi-icon" aria-hidden="true">📊</div>
                    <div className="ri-kpi-body">
                        <span className="ri-kpi-label">Module-wise Reports</span>
                        {loading ? <div className="ri-skeleton" style={{ width: '56px', height: '24px', marginTop: '6px' }} /> : <span className="ri-kpi-value">{(ov.moduleWiseActivityReports ?? 0).toLocaleString('en-IN')}</span>}
                        <span className="ri-kpi-sub">{loading ? '...' : `${(ov.totalPeriodApiRequests ?? 0).toLocaleString('en-IN')} API reqs`}</span>
                    </div>
                </div>

                <div className="ri-kpi-card tone-emerald">
                    <div className="ri-kpi-icon" aria-hidden="true">📅</div>
                    <div className="ri-kpi-body">
                        <span className="ri-kpi-label">Report Period</span>
                        {loading ? <div className="ri-skeleton" style={{ width: '80px', height: '24px', marginTop: '6px' }} /> : (
                            <span className="ri-kpi-value" style={{ fontSize: '16px' }}>{ov.selectedReportPeriod || RANGE_LABELS[range]}</span>
                        )}
                        <span className="ri-kpi-sub">
                            {loading ? '...' : `${formatDateShort(data?.dateRange?.startDate)} – ${formatDateShort(data?.dateRange?.endDate)}`}
                        </span>
                    </div>
                </div>
            </section>

            {/* Middle 3-Column Section */}
            <div className="ri-middle-grid">
                {/* C. Interactive Module-wise Report Summary */}
                <section ref={tableSectionRef} className="ri-card ri-table-card" aria-label="Module-wise Report Summary">
                    <div className="ri-card-header">
                        <div className="ri-card-title-wrap">
                            <span aria-hidden="true">📋</span>
                            <h2 className="ri-card-title">Module-wise Report Summary</h2>
                        </div>
                        <span className="ri-pill">{processedModules.length} Matching</span>
                    </div>

                    {/* Search, Filter & Sort Toolbar */}
                    <div className="ri-toolbar">
                        <div className="ri-search-wrap">
                            <span className="ri-search-icon" aria-hidden="true">🔍</span>
                            <input
                                ref={searchInputRef}
                                type="text"
                                className="ri-search-input"
                                placeholder="Search modules..."
                                aria-label="Search modules by name"
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                            />
                            {searchTerm && (
                                <button type="button" className="ri-search-clear" aria-label="Clear search" onClick={() => { setSearchTerm(''); setPage(1); }}>
                                    ✕
                                </button>
                            )}
                        </div>

                        <select className="ri-select" aria-label="Filter by module" value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }}>
                            <option value="all">All Modules</option>
                            {moduleSummary.map(m => (
                                <option key={m.moduleKey} value={m.moduleKey}>{m.moduleName}</option>
                            ))}
                        </select>

                        <select className="ri-select" aria-label="Sort modules by" value={sortField} onChange={(e) => { setSortField(e.target.value); setPage(1); }}>
                            <option value="activityCount">Sort: Activity Count</option>
                            <option value="distinctActiveUsers">Sort: Active Users</option>
                            <option value="apiRequestCount">Sort: API Requests</option>
                            <option value="usagePercentage">Sort: Usage %</option>
                            <option value="moduleName">Sort: Module Name</option>
                        </select>

                        <button type="button" className="ri-btn-outline" onClick={() => setSortDir(d => (d === 'desc' ? 'asc' : 'desc'))}>
                            {sortDir === 'desc' ? '↓ Desc' : '↑ Asc'}
                        </button>

                        {hasActiveFilters && (
                            <button type="button" className="ri-btn-outline" onClick={resetFilters}>Reset</button>
                        )}
                    </div>

                    {loading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <div className="ri-skeleton" style={{ height: '36px' }} />
                            <div className="ri-skeleton" style={{ height: '36px' }} />
                            <div className="ri-skeleton" style={{ height: '36px' }} />
                        </div>
                    ) : processedModules.length === 0 ? (
                        <div className="ri-empty-box">
                            No modules match the active search or filter criteria.
                            {hasActiveFilters && (
                                <div style={{ marginTop: '10px' }}>
                                    <button type="button" className="ri-btn-outline" onClick={resetFilters}>Reset Filters</button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="ri-table-scroll">
                                <table className="ri-table">
                                    <thead>
                                        <tr>
                                            <th>Module</th>
                                            <th>Active Users</th>
                                            <th>Activities</th>
                                            <th>API Reqs</th>
                                            <th>API Success</th>
                                            <th>Share %</th>
                                            <th>Trend</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pagedModules.map((mod) => {
                                            const vals = Array.isArray(mod.dailyTrend) ? mod.dailyTrend : [];
                                            const maxV = Math.max(1, ...vals);
                                            const sparkPts = vals.length > 1
                                                ? vals.map((v, i) => `${((i / (vals.length - 1)) * 54).toFixed(1)},${(18 - (v / maxV) * 14).toFixed(1)}`).join(' ')
                                                : '0,16 54,16';
                                            return (
                                                <tr key={mod.moduleKey}>
                                                    <td style={{ fontWeight: 700 }}>{mod.icon} {mod.moduleName}</td>
                                                    <td>{mod.distinctActiveUsers ?? 0}</td>
                                                    <td>{(mod.activityCount ?? 0).toLocaleString('en-IN')}</td>
                                                    <td>{(mod.apiRequestCount ?? 0).toLocaleString('en-IN')}</td>
                                                    <td>{mod.apiSuccessRate !== null && mod.apiSuccessRate !== undefined ? `${mod.apiSuccessRate}%` : 'No data'}</td>
                                                    <td style={{ minWidth: '72px' }}>
                                                        <span>{mod.usagePercentage ?? 0}%</span>
                                                        <div className="ri-share-bar">
                                                            <div className="ri-share-fill" style={{ width: `${Math.min(100, mod.usagePercentage || 0)}%` }} />
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <svg width="56" height="20" viewBox="0 0 56 20" aria-hidden="true">
                                                            <polyline fill="none" stroke="#16a34a" strokeWidth="1.8" points={sparkPts} />
                                                        </svg>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <div className="ri-pagination">
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span>Page {safePage} / {totalPages}</span>
                                    <select className="ri-select" aria-label="Rows per page" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
                                        <option value={5}>5 / page</option>
                                        <option value={8}>8 / page</option>
                                        <option value={12}>12 / page</option>
                                    </select>
                                </div>
                                <div className="ri-page-btns">
                                    <button type="button" className="ri-page-btn" disabled={safePage <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Prev</button>
                                    <button type="button" className="ri-page-btn" disabled={safePage >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>Next</button>
                                </div>
                            </div>
                        </>
                    )}
                </section>

                {/* D. Interactive User-wise Summary */}
                <section className="ri-card" aria-label="User-wise Report Summary">
                    <div className="ri-card-header">
                        <div className="ri-card-title-wrap">
                            <span aria-hidden="true">👨‍🌾</span>
                            <h2 className="ri-card-title">User-wise Summary</h2>
                        </div>
                        <span className="ri-pill">30d Engagement</span>
                    </div>

                    {loading ? (
                        <div className="ri-skeleton" style={{ height: '180px' }} />
                    ) : (
                        <>
                            <div className="ri-donut-body">
                                <div className="ri-donut-wrap">
                                    <svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label={`Farmer engagement: ${activeFarmers} active, ${inactiveFarmers} inactive`}>
                                        <circle cx="66" cy="66" r={donutRadius} fill="transparent" stroke="#e2e8f0" strokeWidth="18" />
                                        {activeDash > 0 && (
                                            <circle cx="66" cy="66" r={donutRadius} fill="transparent" stroke="#16a34a" strokeWidth="18" strokeDasharray={`${activeDash} ${donutCirc}`} transform="rotate(-90 66 66)" />
                                        )}
                                        {inactiveDash > 0 && (
                                            <circle cx="66" cy="66" r={donutRadius} fill="transparent" stroke="#ef4444" strokeWidth="18" strokeDasharray={`${inactiveDash} ${donutCirc}`} strokeDashoffset={-activeDash} transform="rotate(-90 66 66)" />
                                        )}
                                    </svg>
                                    <div className="ri-donut-center">
                                        <span className="ri-donut-total">{totalFarmers}</span>
                                        <span className="ri-donut-sub">Farmers</span>
                                    </div>
                                </div>

                                <ul className="ri-legend-list">
                                    <li>
                                        <button
                                            type="button"
                                            className={`ri-legend-btn ${selectedEngageTier === 'active' ? 'active' : ''}`}
                                            onClick={() => setSelectedEngageTier(t => (t === 'active' ? null : 'active'))}
                                        >
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}><span className="ri-legend-dot" style={{ background: '#16a34a' }} />Active Farmers (30d)</span>
                                            <strong>{activeFarmers}</strong>
                                        </button>
                                    </li>
                                    <li>
                                        <button
                                            type="button"
                                            className={`ri-legend-btn ${selectedEngageTier === 'inactive' ? 'active' : ''}`}
                                            onClick={() => setSelectedEngageTier(t => (t === 'inactive' ? null : 'inactive'))}
                                        >
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}><span className="ri-legend-dot" style={{ background: '#ef4444' }} />Inactive Farmers (30d)</span>
                                            <strong>{inactiveFarmers}</strong>
                                        </button>
                                    </li>
                                    <li className="ri-legend-item" style={{ padding: '4px 7px' }}>
                                        <span>New Farmers (30d)</span>
                                        <strong>{engage.newFarmers30d ?? 0}</strong>
                                    </li>
                                    <li className="ri-legend-item" style={{ padding: '4px 7px' }}>
                                        <span>Logged Activities ({RANGE_LABELS[range]})</span>
                                        <strong>{(engage.totalActivitiesInPeriod ?? 0).toLocaleString('en-IN')}</strong>
                                    </li>
                                </ul>
                            </div>

                            {selectedEngageTier && (
                                <div className="ri-engage-detail-box">
                                    <strong>
                                        {selectedEngageTier === 'active'
                                            ? `Active Farmers (30d): ${activeFarmers} of ${totalFarmers}`
                                            : `Inactive Farmers (30d): ${inactiveFarmers} of ${totalFarmers}`}
                                    </strong>
                                    <span>
                                        Derived strictly from <code>User</code> &amp; <code>ActivityLog</code> 30-day activity window.
                                        Advisory records without <code>userId</code> are not attributed to individual users.
                                    </span>
                                </div>
                            )}
                        </>
                    )}
                </section>

                {/* E. Report Generation & Activity Trend */}
                <section className="ri-card" aria-label="Report Generation Trend">
                    <div className="ri-card-header">
                        <div className="ri-card-title-wrap">
                            <span aria-hidden="true">📊</span>
                            <h2 className="ri-card-title">Report &amp; Activity Trend</h2>
                        </div>
                        <span className="ri-pill">{RANGE_LABELS[range]}</span>
                    </div>

                    {loading ? (
                        <div className="ri-skeleton" style={{ height: '180px' }} />
                    ) : !trendSvg ? (
                        <div className="ri-empty-box">No trend records found.</div>
                    ) : (
                        <div>
                            <svg viewBox={`0 0 ${trendSvg.w} ${trendSvg.h}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label={`Daily activity and report trend for ${RANGE_LABELS[range]}`}>
                                {trendSvg.bars.map(b => (
                                    <rect key={b.date} x={b.x} y={b.y} width={trendSvg.barW} height={Math.max(1, b.barH)} rx="2" fill="#bbf7d0">
                                        <title>{`${b.label}: ${b.userActivities} activities, ${b.cropRecommendations} crop recs, ${b.savedReports} saved reports`}</title>
                                    </rect>
                                ))}
                                <path d={trendSvg.linePath} fill="none" stroke="#15803d" strokeWidth="2.2" strokeLinejoin="round" />
                            </svg>
                            <div className="ri-axis-labels">
                                <span>{reportTrend[0]?.label}</span>
                                <span>{reportTrend[Math.floor(reportTrend.length / 2)]?.label}</span>
                                <span>{reportTrend[reportTrend.length - 1]?.label}</span>
                            </div>
                            <div className="ri-trend-cats">
                                <span className="ri-cat-chip">Saved Reports: {dom.savedReports?.inPeriod ?? 0}</span>
                                <span className="ri-cat-chip">Crop Recs: {dom.cropRecommendations?.inPeriod ?? 0}</span>
                                <span className="ri-cat-chip">Fert Recs: {dom.fertilizerRecommendations?.inPeriod ?? 0}</span>
                                <span className="ri-cat-chip">Detections: {dom.diseaseDetections?.inPeriod ?? 0}</span>
                                <span className="ri-cat-chip">AI Chats: {dom.aiChats?.inPeriod ?? 0}</span>
                            </div>
                        </div>
                    )}
                </section>
            </div>

            {/* Bottom 3-Column Section */}
            <div className="ri-bottom-grid">
                {/* F. Top Modules by Report Usage */}
                <section className="ri-card" aria-label="Top Modules by Report Usage">
                    <div className="ri-card-header">
                        <div className="ri-card-title-wrap">
                            <span aria-hidden="true">🏆</span>
                            <h2 className="ri-card-title">Top Modules by Usage</h2>
                        </div>
                    </div>

                    {loading ? (
                        <div className="ri-skeleton" style={{ height: '140px' }} />
                    ) : topModules.length === 0 ? (
                        <div className="ri-empty-box">No module usage recorded.</div>
                    ) : (
                        <div className="ri-bar-list">
                            {topModules.map(m => (
                                <div key={m.moduleKey}>
                                    <div className="ri-bar-top">
                                        <span>{m.icon} {m.moduleName}</span>
                                        <strong>{(m.activityCount ?? 0).toLocaleString('en-IN')}</strong>
                                    </div>
                                    <div className="ri-bar-track">
                                        <div className="ri-bar-fill" style={{ width: `${Math.round(((m.activityCount || 0) / maxTopAct) * 100)}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* G. Key Insights */}
                <section className="ri-card" aria-label="Key Insights">
                    <div className="ri-card-header">
                        <div className="ri-card-title-wrap">
                            <span aria-hidden="true">💡</span>
                            <h2 className="ri-card-title">Key Insights</h2>
                        </div>
                    </div>

                    {loading ? (
                        <div className="ri-skeleton" style={{ height: '140px' }} />
                    ) : (
                        <div className="ri-insights-stack">
                            <div className="ri-insight-box tone-green">
                                <span className="ri-insight-val">{highestActivityMod ? highestActivityMod.moduleName : 'Unavailable'}</span>
                                <span className="ri-insight-lbl">
                                    Highest Activity Module {highestActivityMod ? `(${highestActivityMod.usagePercentage}%)` : ''}
                                </span>
                            </div>
                            <div className="ri-insight-box tone-blue">
                                <span className="ri-insight-val">{activeFarmerPct !== null ? `${activeFarmerPct}%` : 'Unavailable'}</span>
                                <span className="ri-insight-lbl">Active Farmer Share (30d)</span>
                            </div>
                            <div className="ri-insight-box tone-purple">
                                <span className="ri-insight-val">{ov.savedReports ?? 0}</span>
                                <span className="ri-insight-lbl">Saved Smart Reports (All-time)</span>
                            </div>
                            <div className="ri-insight-box tone-amber">
                                <span className="ri-insight-val">{dominantAdvisory ? `${dominantAdvisory.label} (${dominantAdvisory.count})` : 'Unavailable'}</span>
                                <span className="ri-insight-lbl">Dominant Advisory Category</span>
                            </div>
                        </div>
                    )}
                </section>

                {/* H. Interactive Quick Actions */}
                <section className="ri-card" aria-label="Quick Actions">
                    <div className="ri-card-header">
                        <div className="ri-card-title-wrap">
                            <span aria-hidden="true">⚡</span>
                            <h2 className="ri-card-title">Quick Actions</h2>
                        </div>
                    </div>

                    <div className="ri-quick-grid">
                        <button
                            type="button"
                            className="ri-quick-btn tone-green"
                            disabled={!canExport}
                            onClick={() => setPreviewOpen(true)}
                        >
                            <span aria-hidden="true" style={{ fontSize: '18px' }}>📑</span>
                            <span>
                                <span className="ri-quick-lbl">Report Preview</span>
                                <span className="ri-quick-hint">Inspect full summary</span>
                            </span>
                        </button>
                        <button
                            type="button"
                            className="ri-quick-btn tone-purple"
                            onClick={() => {
                                tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                searchInputRef.current?.focus();
                            }}
                        >
                            <span aria-hidden="true" style={{ fontSize: '18px' }}>🔍</span>
                            <span>
                                <span className="ri-quick-lbl">Filter &amp; Analyze</span>
                                <span className="ri-quick-hint">{processedModules.length} matching modules</span>
                            </span>
                        </button>
                        <button
                            type="button"
                            className="ri-quick-btn tone-blue"
                            disabled={!canExport || Boolean(exportBusy)}
                            onClick={() => setExportMenuOpen(o => !o)}
                        >
                            <span aria-hidden="true" style={{ fontSize: '18px' }}>📥</span>
                            <span>
                                <span className="ri-quick-lbl">Export Reports</span>
                                <span className="ri-quick-hint">{exportBusy ? `Exporting ${exportBusy.toUpperCase()}...` : 'CSV / Excel / PDF'}</span>
                            </span>
                        </button>
                        <button
                            type="button"
                            className="ri-quick-btn tone-amber"
                            disabled={loading}
                            onClick={() => fetchOverview(range)}
                        >
                            <span aria-hidden="true" style={{ fontSize: '18px' }}>🔄</span>
                            <span>
                                <span className="ri-quick-lbl">Refresh Reports</span>
                                <span className="ri-quick-hint">{loading ? 'Refreshing...' : 'Reload live API data'}</span>
                            </span>
                        </button>
                    </div>

                    {exportMenuOpen && (
                        <div className="ri-export-bar" role="region" aria-label="Export format options">
                            <button type="button" className="ri-export-btn" disabled={!canExport || Boolean(exportBusy)} onClick={handleExportCsv}>
                                {exportBusy === 'csv' ? 'Exporting...' : '⬇ CSV'}
                            </button>
                            <button type="button" className="ri-export-btn" disabled={!canExport || Boolean(exportBusy)} onClick={handleExportExcel}>
                                {exportBusy === 'xlsx' ? 'Exporting...' : '⬇ Excel (.xlsx)'}
                            </button>
                            <button type="button" className="ri-export-btn" disabled={!canExport || Boolean(exportBusy)} onClick={handleExportPdf}>
                                {exportBusy === 'pdf' ? 'Exporting...' : '⬇ PDF'}
                            </button>
                        </div>
                    )}
                </section>
            </div>

            {/* Report Preview Modal */}
            {previewOpen && data && (
                <div
                    className="ri-modal-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Agricultural Report Preview"
                    onClick={() => setPreviewOpen(false)}
                >
                    <div className="ri-modal-card" onClick={(e) => e.stopPropagation()}>
                        <div className="ri-modal-header">
                            <h3 className="ri-modal-title">Agricultural Reports &amp; Insights — Preview</h3>
                            <button type="button" className="ri-modal-close" aria-label="Close report preview" onClick={() => setPreviewOpen(false)}>✕</button>
                        </div>
                        <div className="ri-modal-body">
                            <div style={{ fontSize: '12.5px', color: '#475569' }}>
                                <strong>Period:</strong> {RANGE_LABELS[range]} ({formatDateShort(data?.dateRange?.startDate)} – {formatDateShort(data?.dateRange?.endDate)}) ·{' '}
                                <strong>Generated:</strong> {new Date().toLocaleString('en-IN')}
                            </div>

                            <div className="ri-preview-kpis">
                                <div className="ri-preview-box">
                                    <span className="ri-preview-val">{ov.totalUsers ?? 0}</span>
                                    <span className="ri-preview-lbl">Total Users</span>
                                </div>
                                <div className="ri-preview-box">
                                    <span className="ri-preview-val">{ov.totalModules ?? 0}</span>
                                    <span className="ri-preview-lbl">Total Modules</span>
                                </div>
                                <div className="ri-preview-box">
                                    <span className="ri-preview-val">{ov.savedReports ?? 0}</span>
                                    <span className="ri-preview-lbl">Saved Reports (reports)</span>
                                </div>
                                <div className="ri-preview-box">
                                    <span className="ri-preview-val">{(ov.userWiseActivityReports ?? 0).toLocaleString('en-IN')}</span>
                                    <span className="ri-preview-lbl">User-wise Activity Logs</span>
                                </div>
                                <div className="ri-preview-box">
                                    <span className="ri-preview-val">{(ov.moduleWiseActivityReports ?? 0).toLocaleString('en-IN')}</span>
                                    <span className="ri-preview-lbl">Module-wise Activity Logs</span>
                                </div>
                                <div className="ri-preview-box">
                                    <span className="ri-preview-val">{activeFarmers} / {totalFarmers}</span>
                                    <span className="ri-preview-lbl">Active Farmers (30d)</span>
                                </div>
                            </div>

                            <div>
                                <h4 style={{ margin: '0 0 8px', fontSize: '13.5px', color: '#0f172a' }}>Top Modules by Activity</h4>
                                {topModules.length === 0 ? (
                                    <div className="ri-empty-box">No data available</div>
                                ) : (
                                    <div className="ri-table-scroll">
                                        <table className="ri-table" style={{ minWidth: '460px' }}>
                                            <thead>
                                                <tr>
                                                    <th>Module</th>
                                                    <th>Active Users</th>
                                                    <th>Activities</th>
                                                    <th>API Reqs</th>
                                                    <th>Share</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {topModules.map(m => (
                                                    <tr key={m.moduleKey}>
                                                        <td>{m.moduleName}</td>
                                                        <td>{m.distinctActiveUsers ?? 0}</td>
                                                        <td>{m.activityCount ?? 0}</td>
                                                        <td>{m.apiRequestCount ?? 0}</td>
                                                        <td>{m.usagePercentage ?? 0}%</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>

                            <div className="ri-engage-detail-box" style={{ marginTop: 0 }}>
                                <strong>Data Availability Notes:</strong>
                                <span>{data?.dataAvailability?.notes || 'No data available'}</span>
                            </div>
                        </div>
                        <div className="ri-modal-footer">
                            <button type="button" className="ri-export-btn" disabled={!canExport || Boolean(exportBusy)} onClick={handleExportCsv}>CSV</button>
                            <button type="button" className="ri-export-btn" disabled={!canExport || Boolean(exportBusy)} onClick={handleExportExcel}>Excel</button>
                            <button type="button" className="ri-export-btn" disabled={!canExport || Boolean(exportBusy)} onClick={handleExportPdf}>PDF</button>
                            <button type="button" className="ri-btn-outline" onClick={() => setPreviewOpen(false)}>Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReportsInsightsDashboard;
