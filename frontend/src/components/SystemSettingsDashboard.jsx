import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';
import './SystemSettingsDashboard.css';

const RANGE_OPTIONS = [
    { value: '7d', label: '7 Days' },
    { value: '30d', label: '30 Days' },
    { value: '90d', label: '90 Days' }
];

const LANGUAGE_OPTIONS = [
    { value: 'en', label: 'English' },
    { value: 'ta', label: 'தமிழ் (Tamil)' },
    { value: 'en-ta', label: 'English / தமிழ்' }
];

const DATE_FORMAT_OPTIONS = [
    'DD MMM YYYY, hh:mm A',
    'YYYY-MM-DD HH:mm',
    'DD/MM/YYYY hh:mm A'
];

const REPORT_FORMAT_OPTIONS = ['PDF', 'CSV', 'XLSX'];

const EDITABLE_FIELDS = [
    'platformName',
    'maintenanceMode',
    'autoMarketSync',
    'notificationBroadcast',
    'dataRetentionDays',
    'emailAlertsEnabled',
    'defaultLanguage',
    'dateTimeFormat',
    'themeMode',
    'systemAlertsEnabled',
    'reportNotificationsEnabled',
    'autoBackupEnabled',
    'defaultReportFormat',
    'analyticsTrackingEnabled',
    'issueEscalationEnabled'
];

const extractEditableSettings = (src = {}) => ({
    platformName: src.platformName || 'Web-Based Agricultural Intelligence System',
    maintenanceMode: Boolean(src.maintenanceMode),
    autoMarketSync: src.autoMarketSync !== undefined ? Boolean(src.autoMarketSync) : true,
    notificationBroadcast: src.notificationBroadcast !== undefined ? Boolean(src.notificationBroadcast) : true,
    dataRetentionDays: Number.isFinite(Number(src.dataRetentionDays)) ? Number(src.dataRetentionDays) : 365,
    emailAlertsEnabled: src.emailAlertsEnabled !== undefined ? Boolean(src.emailAlertsEnabled) : true,
    defaultLanguage: src.defaultLanguage || 'en-ta',
    dateTimeFormat: src.dateTimeFormat || 'DD MMM YYYY, hh:mm A',
    themeMode: src.themeMode || 'Light',
    systemAlertsEnabled: src.systemAlertsEnabled !== undefined ? Boolean(src.systemAlertsEnabled) : true,
    reportNotificationsEnabled: src.reportNotificationsEnabled !== undefined ? Boolean(src.reportNotificationsEnabled) : true,
    autoBackupEnabled: Boolean(src.autoBackupEnabled),
    defaultReportFormat: src.defaultReportFormat || 'PDF',
    analyticsTrackingEnabled: src.analyticsTrackingEnabled !== undefined ? Boolean(src.analyticsTrackingEnabled) : true,
    issueEscalationEnabled: src.issueEscalationEnabled !== undefined ? Boolean(src.issueEscalationEnabled) : true
});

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

const SystemSettingsDashboard = () => {
    const navigate = useNavigate();
    const seqRef = useRef(0);
    const prefSectionRef = useRef(null);

    const [range, setRange] = useState('30d');
    const [state, setState] = useState({
        loading: true,
        error: null,
        data: null,
        lastRefreshedAt: null
    });

    // Interactive Settings Form State
    const [editMode, setEditMode] = useState(false);
    const [draft, setDraft] = useState(() => extractEditableSettings({}));
    const [saving, setSaving] = useState(false);
    const [saveFeedback, setSaveFeedback] = useState(null);
    const [confirmModal, setConfirmModal] = useState(null);

    // Category modal
    const [selectedCategory, setSelectedCategory] = useState(null);

    // Activity search & sort
    const [activityTab, setActivityTab] = useState('all'); // 'all' | 'settings'
    const [activitySearch, setActivitySearch] = useState('');
    const [activitySort, setActivitySort] = useState('newest');

    // CSV export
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
                `${API_BASE_URL}/api/admin/system-settings/overview?range=${encodeURIComponent(selectedRange)}`,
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
                    error: json.message || 'Unable to load system settings overview.'
                }));
                return;
            }
            setState({
                loading: false,
                error: null,
                data: json,
                lastRefreshedAt: json.generatedAt || new Date().toISOString()
            });
            setDraft(extractEditableSettings(json.settings || {}));
        } catch (err) {
            if (err?.name === 'AbortError' || seq !== seqRef.current) return;
            setState(prev => ({
                ...prev,
                loading: false,
                error: 'Failed to reach system settings API.'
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
        if (!selectedCategory && !confirmModal) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setSelectedCategory(null);
                setConfirmModal(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [selectedCategory, confirmModal]);

    const { loading, error, data, lastRefreshedAt } = state;
    const settings = useMemo(() => data?.settings || {}, [data]);
    const savedSnapshot = useMemo(() => extractEditableSettings(settings), [settings]);
    const po = data?.platformOverview || {};
    const access = data?.adminAccess || {};
    const sec = data?.securityAndIncidents || {};
    const notif = data?.notificationsSummary || {};
    const sess = data?.sessionsSummary || {};
    const maint = data?.maintenanceStatus || {};
    const generalAudits = useMemo(
        () => (Array.isArray(data?.recentAdminActivities) ? data.recentAdminActivities : []),
        [data]
    );
    const settingsAudits = useMemo(
        () => (Array.isArray(data?.recentSettingsActivities) ? data.recentSettingsActivities : []),
        [data]
    );
    const matrix = Array.isArray(access.capabilityMatrix) ? access.capabilityMatrix : [];

    const changedPayload = useMemo(() => {
        const diff = {};
        for (const field of EDITABLE_FIELDS) {
            if (draft[field] !== savedSnapshot[field]) {
                diff[field] = draft[field];
            }
        }
        return diff;
    }, [draft, savedSnapshot]);

    const hasChanges = Object.keys(changedPayload).length > 0;

    const validateDraft = () => {
        const name = String(draft.platformName || '').trim();
        if (name.length < 1 || name.length > 120) {
            return 'Platform Name must be between 1 and 120 characters.';
        }
        const retention = Number(draft.dataRetentionDays);
        if (!Number.isInteger(retention) || retention < 30 || retention > 3650) {
            return 'Data Retention Days must be an integer between 30 and 3650.';
        }
        return null;
    };

    const executeSave = async (payloadToSave) => {
        const token = localStorage.getItem('token');
        if (!token) {
            setSaveFeedback({ tone: 'error', text: 'Authentication required.' });
            return;
        }
        setSaving(true);
        setSaveFeedback(null);
        setConfirmModal(null);

        try {
            const normalized = { ...payloadToSave };
            if (Object.prototype.hasOwnProperty.call(normalized, 'platformName')) {
                normalized.platformName = String(normalized.platformName).trim();
            }
            if (Object.prototype.hasOwnProperty.call(normalized, 'dataRetentionDays')) {
                normalized.dataRetentionDays = Number(normalized.dataRetentionDays);
            }

            const res = await apiFetch(`${API_BASE_URL}/api/admin/system-settings`, {
                method: 'PUT',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(normalized)
            });
            if (res.status === 401) {
                navigate('/admin-login');
                return;
            }
            const json = await res.json();
            if (!res.ok || !json.success) {
                setSaveFeedback({ tone: 'error', text: json.message || 'Failed to save system settings.' });
                setSaving(false);
                return;
            }

            const savedCount = Array.isArray(json.changedFields) ? json.changedFields.length : Object.keys(normalized).length;
            setEditMode(false);
            await fetchOverview(range);
            setSaveFeedback({
                tone: 'ok',
                text: `Settings saved to MongoDB (${savedCount} field${savedCount === 1 ? '' : 's'} updated).`
            });
        } catch {
            setSaveFeedback({ tone: 'error', text: 'Network error while saving system settings.' });
        } finally {
            setSaving(false);
        }
    };

    const handleSaveClick = () => {
        if (!hasChanges) {
            setSaveFeedback({ tone: 'warn', text: 'No setting changes detected.' });
            return;
        }
        const validationError = validateDraft();
        if (validationError) {
            setSaveFeedback({ tone: 'error', text: validationError });
            return;
        }

        const enablingMaintenance = changedPayload.maintenanceMode === true;
        const loweringRetention =
            Object.prototype.hasOwnProperty.call(changedPayload, 'dataRetentionDays') &&
            Number(changedPayload.dataRetentionDays) < Number(savedSnapshot.dataRetentionDays);

        if (enablingMaintenance || loweringRetention) {
            const reasons = [];
            if (enablingMaintenance) reasons.push('Enabling Maintenance Mode affects platform availability.');
            if (loweringRetention) reasons.push(`Reducing Data Retention Days from ${savedSnapshot.dataRetentionDays} to ${changedPayload.dataRetentionDays}.`);
            setConfirmModal({
                title: 'Confirm Sensitive Configuration Change',
                message: reasons.join(' '),
                payload: changedPayload
            });
            return;
        }

        executeSave(changedPayload);
    };

    const handleReset = () => {
        setDraft(savedSnapshot);
        setSaveFeedback({ tone: 'warn', text: 'Unsaved edits reset to last saved MongoDB values.' });
    };

    const jumpToEdit = () => {
        setSelectedCategory(null);
        setEditMode(true);
        if (prefSectionRef.current) {
            prefSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const activeAuditSource = activityTab === 'settings' ? settingsAudits : generalAudits;

    const filteredActivities = useMemo(() => {
        const q = activitySearch.trim().toLowerCase();
        const list = q
            ? activeAuditSource.filter(a =>
                [a.action, a.actorName, a.actorRole, a.targetType, a.targetName]
                    .filter(Boolean)
                    .some(v => String(v).toLowerCase().includes(q))
            )
            : [...activeAuditSource];

        list.sort((a, b) => {
            if (activitySort === 'oldest') {
                return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
            }
            if (activitySort === 'action') {
                return String(a.action || '').localeCompare(String(b.action || ''));
            }
            if (activitySort === 'actor') {
                return String(a.actorName || '').localeCompare(String(b.actorName || ''));
            }
            return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        });
        return list;
    }, [activeAuditSource, activitySearch, activitySort]);

    const triggerCsvDownload = (datasetKey, headers, rows) => {
        if (!rows || rows.length === 0) {
            setExportFeedback({ tone: 'warn', text: 'No records available to export for this dataset.' });
            setExportMenuOpen(false);
            return;
        }
        const csv = buildCsvString(headers, rows);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const dateStamp = new Date().toISOString().slice(0, 10);
        const filename = `settings-${datasetKey}-${range}-${dateStamp}.csv`;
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
            setExportFeedback({ tone: 'warn', text: 'Wait for system settings data to finish loading.' });
            return;
        }

        if (datasetKey === 'system-settings-summary') {
            const headers = ['Setting Field', 'Current Value', 'Scope'];
            const rows = EDITABLE_FIELDS.map(f => [f, String(savedSnapshot[f]), 'Persisted Configuration']);
            rows.push(['updatedAt', settings.updatedAt || '', 'Last Saved Timestamp']);
            rows.push(['updatedByName', settings.updatedByName || '', 'Last Editor']);
            triggerCsvDownload(datasetKey, headers, rows);
            return;
        }

        if (datasetKey === 'recent-admin-activities') {
            if (filteredActivities.length === 0) {
                setExportFeedback({ tone: 'warn', text: 'No matching admin activity records available to export.' });
                setExportMenuOpen(false);
                return;
            }
            const headers = ['Timestamp', 'Action', 'Actor Name', 'Actor Role', 'Target Type', 'Target Name', 'Scope Note'];
            const rows = filteredActivities.map(a => [
                a.createdAt || '',
                a.action || '',
                a.actorName || '',
                a.actorRole || '',
                a.targetType || '',
                a.targetName || '',
                `Partial snapshot in ${range}`
            ]);
            triggerCsvDownload(datasetKey, headers, rows);
            return;
        }

        if (datasetKey === 'security-events-summary') {
            const sevEntries = Object.entries(sec.severityDistribution || {});
            const headers = ['Security Metric', 'Count', 'Scope'];
            const rows = [
                [`Security Events (${range})`, sec.securityEventsInRange ?? 0, `Range (${range})`],
                ...sevEntries.map(([sev, cnt]) => [`Severity: ${sev}`, cnt ?? 0, `Range (${range})`]),
                ['Open Incidents', sec.openIncidents ?? 0, 'Current Snapshot'],
                ['Acknowledged Incidents', sec.acknowledgedIncidents ?? 0, 'Current Snapshot'],
                ['Critical Open Incidents', sec.criticalOpenIncidents ?? 0, 'Current Snapshot'],
                ['Resolved Incidents', sec.resolvedIncidents ?? 0, 'Current Snapshot']
            ];
            triggerCsvDownload(datasetKey, headers, rows);
            return;
        }

        if (datasetKey === 'notifications-summary') {
            const headers = ['Notification Metric', 'Count', 'Scope'];
            const rows = [
                [`Notifications Created (${range})`, notif.notificationsInRange ?? 0, `Range (${range})`],
                ['Total Notifications', notif.totalNotifications ?? 0, 'All-Time Snapshot']
            ];
            triggerCsvDownload(datasetKey, headers, rows);
            return;
        }

        if (datasetKey === 'market-sync-summary') {
            const ms = maint.marketSync || {};
            if (!ms.available) {
                setExportFeedback({ tone: 'warn', text: 'No market synchronization logs available to export.' });
                setExportMenuOpen(false);
                return;
            }
            const headers = ['Sync Type', 'Status', 'Records Synced', 'Source', 'Synced At', 'Duration (ms)'];
            const rows = [[
                ms.syncType || '',
                ms.status || '',
                ms.recordsSynced ?? 0,
                ms.source || '',
                ms.syncedAt || '',
                ms.syncDurationMs ?? ''
            ]];
            triggerCsvDownload(datasetKey, headers, rows);
        }
    };

    const capabilities = [
        { key: 'dashboard', title: 'Dashboard', desc: 'System overview', icon: '📊', tone: 'tone-green', path: '/admin' },
        { key: 'modules', title: 'Farmer Modules', desc: 'Access all modules', icon: '🧩', tone: 'tone-blue', path: '/admin/farmer-modules' },
        { key: 'control', title: 'Module Control', desc: 'Activate / Freeze / Unfreeze / Delete', icon: '⚙️', tone: 'tone-amber', path: '/admin/module-control' },
        { key: 'users', title: 'User Management', desc: 'Manage farmer accounts', icon: '👥', tone: 'tone-slate', path: '/admin/user-management' },
        { key: 'analytics', title: 'Analytics', desc: 'Module usage & performance', icon: '📈', tone: 'tone-teal', path: '/admin/analytics' },
        { key: 'issues', title: 'Issue Monitoring', desc: 'Identify & investigate errors', icon: '⚠️', tone: 'tone-rose', path: '/admin/issue-monitoring' },
        { key: 'reports', title: 'Reports', desc: 'Generate detailed reports', icon: '📑', tone: 'tone-purple', path: '/admin/reports-insights' },
        { key: 'system', title: 'System Administration', desc: 'Manage system operations', icon: '🖥️', tone: 'tone-mint', path: '/admin/system-admin' }
    ];

    const categories = [
        {
            key: 'general',
            title: 'General Settings',
            desc: 'System details, platform name, language, and retention',
            icon: '⚙️',
            tone: 'tone-green',
            editable: true,
            rows: [
                { label: 'Platform Name', value: settings.platformName || 'Unavailable' },
                { label: 'Default Language', value: LANGUAGE_OPTIONS.find(o => o.value === settings.defaultLanguage)?.label || settings.defaultLanguage || 'Unavailable' },
                { label: 'Data Retention (Days)', value: String(settings.dataRetentionDays ?? 'Unavailable') },
                { label: 'Last Updated', value: formatDateTime(settings.updatedAt) }
            ]
        },
        {
            key: 'module-settings',
            title: 'Module Settings',
            desc: 'Manage farmer modules, visibility, and access',
            icon: '🧩',
            tone: 'tone-blue',
            navPath: '/admin/module-control',
            navLabel: 'Open Module Control',
            rows: [
                { label: 'Total Modules', value: String(po.totalModules ?? 0) },
                { label: 'Active Modules', value: String(po.activeModules ?? 0) },
                { label: 'Inactive Modules', value: String(po.inactiveModules ?? 0) }
            ]
        },
        {
            key: 'user-access',
            title: 'User & Access Settings',
            desc: 'Roles, permissions, and account policies',
            icon: '👥',
            tone: 'tone-slate',
            navPath: '/admin/user-management',
            navLabel: 'Open User Management',
            rows: [
                { label: 'Total Users', value: String(access.totalUsers ?? 0) },
                { label: 'Farmers', value: String(access.farmers ?? 0) },
                { label: 'Administrators', value: String(access.admins ?? 0) },
                { label: 'Active Sessions', value: String(sess.active ?? 0) }
            ]
        },
        {
            key: 'feature-control',
            title: 'Feature Control',
            desc: 'Enable or disable platform features',
            icon: '🎚️',
            tone: 'tone-emerald',
            editable: true,
            rows: [
                { label: 'Maintenance Mode', value: settings.maintenanceMode ? 'Enabled' : 'Disabled' },
                { label: 'Auto Market Sync', value: settings.autoMarketSync ? 'Enabled' : 'Disabled' },
                { label: 'Notification Broadcast', value: settings.notificationBroadcast ? 'Enabled' : 'Disabled' }
            ]
        },
        {
            key: 'report-settings',
            title: 'Report Settings',
            desc: 'Report formats, schedule, and export options',
            icon: '📄',
            tone: 'tone-purple',
            editable: true,
            rows: [
                { label: 'Default Report Format', value: settings.defaultReportFormat || 'PDF' },
                { label: 'Report Notifications', value: settings.reportNotificationsEnabled ? 'Enabled' : 'Disabled' },
                { label: `Notifications (${range})`, value: String(notif.notificationsInRange ?? 0) }
            ]
        },
        {
            key: 'analytics-settings',
            title: 'Analytics Settings',
            desc: 'Usage tracking, performance metrics, and thresholds',
            icon: '📊',
            tone: 'tone-teal',
            editable: true,
            rows: [
                { label: 'Analytics Tracking', value: settings.analyticsTrackingEnabled ? 'Enabled' : 'Disabled' },
                { label: `${range} API Success Rate`, value: po.apiSuccessRate !== null && po.apiSuccessRate !== undefined ? `${po.apiSuccessRate}%` : 'No data' },
                { label: `${range} Mean Latency`, value: po.avgLatencyMs !== null && po.avgLatencyMs !== undefined ? `${po.avgLatencyMs} ms` : 'No data' }
            ]
        },
        {
            key: 'issue-management',
            title: 'Issue Management',
            desc: 'Error categories, alerts, and escalation rules',
            icon: '⚠️',
            tone: 'tone-amber',
            editable: true,
            rows: [
                { label: 'Issue Escalation', value: settings.issueEscalationEnabled ? 'Enabled' : 'Disabled' },
                { label: 'Open Incidents', value: String(sec.openIncidents ?? 0) },
                { label: 'Acknowledged Incidents', value: String(sec.acknowledgedIncidents ?? 0) },
                { label: 'Critical Open Incidents', value: String(sec.criticalOpenIncidents ?? 0) }
            ]
        },
        {
            key: 'system-admin',
            title: 'System Administration',
            desc: 'System operations, services, and maintenance',
            icon: '🗄️',
            tone: 'tone-mint',
            navPath: '/admin/system-admin',
            navLabel: 'Open System Administration',
            rows: [
                { label: 'MongoDB Status', value: maint.mongoStatus || 'Unknown' },
                { label: 'Process Uptime', value: po.processUptimeFormatted || 'Unavailable' },
                { label: 'Process Heap Used', value: `${maint.heapUsedMb ?? 0} / ${maint.heapTotalMb ?? 0} MB` },
                { label: 'Market Sync', value: maint.marketSync?.available ? `${maint.marketSync.status} (${formatDateTime(maint.marketSync.syncedAt)})` : 'No logs' }
            ]
        },
        {
            key: 'security-audit',
            title: 'Security & Audit',
            desc: 'Authentication, data security, and activity logs',
            icon: '🛡️',
            tone: 'tone-rose',
            navPath: '/admin/system-admin?section=security',
            navLabel: 'Open Security Logs',
            rows: [
                { label: `Security Events (${range})`, value: String(sec.securityEventsInRange ?? 0) },
                { label: `Settings Audit Records (${range})`, value: String(settingsAudits.length) },
                { label: 'Latest Settings Update', value: settingsAudits[0] ? formatDateTime(settingsAudits[0].createdAt) : `None in ${range}` }
            ]
        }
    ];

    const maintenanceItems = [
        { key: 'backup', title: 'Backup Now', status: maint.backupSchedulerConfigured ? 'Ready' : 'Unconfigured', tone: 'tone-green', disabled: true },
        { key: 'cache', title: 'Clear Cache', status: maint.cacheClearSupported ? 'Ready' : 'Unavailable', tone: 'tone-blue', disabled: true },
        { key: 'restart', title: 'Restart Services', status: maint.serviceRestartSupported ? 'Ready' : 'Unavailable', tone: 'tone-amber', disabled: true },
        { key: 'update', title: 'Update System', status: maint.systemUpdateSupported ? 'Ready' : 'Unavailable', tone: 'tone-purple', disabled: true },
        { key: 'logs', title: 'View System Logs', status: 'Open Audit Logs', tone: 'tone-rose', disabled: false, onClick: () => navigate('/admin/system-admin?section=analytics') }
    ];

    const periodText = data?.dateRange
        ? `${formatDateShort(data.dateRange.startDate)} – ${formatDateShort(data.dateRange.endDate)}`
        : `${range}`;

    return (
        <div className="ss-dashboard">
            {/* 1. Hero Banner */}
            <section className="ss-hero" aria-label="System Settings Banner">
                <div className="ss-hero-content">
                    <div className="ss-hero-badge" aria-hidden="true">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="3" />
                            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                        </svg>
                    </div>
                    <div>
                        <h1 className="ss-hero-title">Settings</h1>
                        <p className="ss-hero-subtitle">System Configuration &amp; Admin Controls</p>
                        <p className="ss-hero-desc">
                            Manage platform features, access, modules, users, reports, and system operations.
                        </p>
                    </div>
                </div>
                <div className="ss-hero-actions">
                    <div className="ss-range-group" role="group" aria-label="Historical reporting date range">
                        {RANGE_OPTIONS.map(opt => (
                            <button
                                key={opt.value}
                                type="button"
                                className={`ss-range-btn ${range === opt.value ? 'active' : ''}`}
                                disabled={loading || saving}
                                aria-pressed={range === opt.value}
                                onClick={() => setRange(opt.value)}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>

                    <div className="ss-export-wrap">
                        <button
                            type="button"
                            className="ss-refresh-btn"
                            disabled={loading || !data}
                            aria-expanded={exportMenuOpen}
                            aria-haspopup="menu"
                            onClick={() => setExportMenuOpen(prev => !prev)}
                        >
                            ⬇ Export CSV
                        </button>
                        {exportMenuOpen && (
                            <div className="ss-export-menu" role="menu" aria-label="CSV Export Datasets">
                                <button type="button" role="menuitem" onClick={() => handleExport('system-settings-summary')}>
                                    System Settings Summary
                                </button>
                                <button type="button" role="menuitem" onClick={() => handleExport('recent-admin-activities')}>
                                    Recent Admin Activities
                                </button>
                                <button type="button" role="menuitem" onClick={() => handleExport('security-events-summary')}>
                                    Security Events Summary
                                </button>
                                <button type="button" role="menuitem" onClick={() => handleExport('notifications-summary')}>
                                    Notifications Summary
                                </button>
                                <button type="button" role="menuitem" onClick={() => handleExport('market-sync-summary')}>
                                    Market Sync History
                                </button>
                            </div>
                        )}
                    </div>

                    <button type="button" className="ss-refresh-btn" disabled={loading || saving} onClick={() => fetchOverview(range)}>
                        {loading ? 'Refreshing...' : '🔄 Refresh'}
                    </button>
                </div>
                <div className="ss-hero-bg-art" aria-hidden="true" />
            </section>

            <div className="ss-meta-bar" aria-live="polite">
                <span>
                    <strong>Historical Window:</strong> {periodText} ({range}) ·{' '}
                    <span className="ss-meta-muted">Activities, security events, notifications &amp; telemetry use this window; settings &amp; roles are current snapshots.</span>
                </span>
                <span>
                    <strong>Last Refreshed:</strong> {lastRefreshedAt ? formatDateTime(lastRefreshedAt) : (loading ? 'Loading...' : 'Unavailable')}
                </span>
            </div>

            {exportFeedback && (
                <div className={`ss-feedback-box ${exportFeedback.tone}`} role="status">
                    <span>{exportFeedback.text}</span>
                    <button type="button" className="ss-link-btn" onClick={() => setExportFeedback(null)}>Dismiss</button>
                </div>
            )}

            {saveFeedback && (
                <div className={`ss-feedback-box ${saveFeedback.tone}`} role="status">
                    <span>{saveFeedback.text}</span>
                    <button type="button" className="ss-link-btn" onClick={() => setSaveFeedback(null)}>Dismiss</button>
                </div>
            )}

            {error && (
                <div className="ss-error-box" role="alert">
                    <span>{error}</span>
                    <button type="button" className="ss-refresh-btn" onClick={() => fetchOverview(range)}>Retry</button>
                </div>
            )}

            {/* 2. Admin Capabilities Strip */}
            <section className="ss-cap-strip" aria-label="Admin Capabilities">
                <div className="ss-cap-lead">
                    <span aria-hidden="true" style={{ fontSize: '18px' }}>👑</span>
                    <div>
                        <strong>Admin Capabilities</strong>
                        <span>(All Controls)</span>
                    </div>
                </div>
                {capabilities.map(cap => (
                    <button
                        key={cap.key}
                        type="button"
                        className={`ss-cap-tile ${cap.tone}`}
                        onClick={() => navigate(cap.path)}
                    >
                        <span className="ss-cap-icon" aria-hidden="true">{cap.icon}</span>
                        <span className="ss-cap-title">{cap.title}</span>
                        <span className="ss-cap-desc">{cap.desc}</span>
                    </button>
                ))}
            </section>

            {/* Middle 2-Column Section */}
            <div className="ss-main-grid">
                {/* Left: 9 Category Cards + Activity History */}
                <div className="ss-left-col">
                    <section className="ss-card" aria-label="System Settings Categories">
                        <div className="ss-card-header">
                            <div className="ss-card-title-wrap">
                                <span aria-hidden="true">⚙️</span>
                                <div>
                                    <h2 className="ss-card-title">System Settings</h2>
                                    <p className="ss-card-sub">Select any category to inspect live configuration &amp; metrics</p>
                                </div>
                            </div>
                            <span className="ss-pill">9 Categories</span>
                        </div>

                        {loading ? (
                            <div className="ss-cat-grid">
                                {Array.from({ length: 9 }).map((_, idx) => (
                                    <div key={idx} className="ss-skeleton" style={{ height: '84px' }} />
                                ))}
                            </div>
                        ) : (
                            <div className="ss-cat-grid">
                                {categories.map(cat => (
                                    <button
                                        key={cat.key}
                                        type="button"
                                        className={`ss-cat-card ${cat.tone} ${selectedCategory?.key === cat.key ? 'active' : ''}`}
                                        onClick={() => setSelectedCategory(cat)}
                                    >
                                        <div className="ss-cat-icon" aria-hidden="true">{cat.icon}</div>
                                        <div className="ss-cat-body">
                                            <span className="ss-cat-title">{cat.title}</span>
                                            <span className="ss-cat-desc">{cat.desc}</span>
                                        </div>
                                        <span className="ss-cat-chevron" aria-hidden="true">›</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Recent Activities Panel with Search & Sort */}
                    <section className="ss-card" aria-label="Recent Admin and Settings Activities">
                        <div className="ss-card-header">
                            <div className="ss-card-title-wrap">
                                <span aria-hidden="true">🕒</span>
                                <div>
                                    <h2 className="ss-card-title">Recent Activity History</h2>
                                    <p className="ss-card-sub">
                                        {activityTab === 'settings'
                                            ? `Latest ${settingsAudits.length} settings audit entries in ${range} (max 10)`
                                            : `Latest ${generalAudits.length} admin activities in ${range} (max 8)`}
                                    </p>
                                </div>
                            </div>
                            <div className="ss-tab-pills">
                                <button
                                    type="button"
                                    className={`ss-tab-pill ${activityTab === 'all' ? 'active' : ''}`}
                                    onClick={() => setActivityTab('all')}
                                >
                                    All Admin ({generalAudits.length})
                                </button>
                                <button
                                    type="button"
                                    className={`ss-tab-pill ${activityTab === 'settings' ? 'active' : ''}`}
                                    onClick={() => setActivityTab('settings')}
                                >
                                    Settings Audits ({settingsAudits.length})
                                </button>
                            </div>
                        </div>

                        <div className="ss-activity-controls">
                            <input
                                type="search"
                                className="ss-search-input"
                                aria-label="Search activities"
                                placeholder="Search action, actor, or target..."
                                value={activitySearch}
                                onChange={(e) => setActivitySearch(e.target.value)}
                            />
                            <select
                                className="ss-sort-select"
                                aria-label="Sort activities"
                                value={activitySort}
                                onChange={(e) => setActivitySort(e.target.value)}
                            >
                                <option value="newest">Newest first</option>
                                <option value="oldest">Oldest first</option>
                                <option value="action">Action (A–Z)</option>
                                <option value="actor">Actor (A–Z)</option>
                            </select>
                        </div>

                        {loading ? (
                            <div className="ss-skeleton" style={{ height: '120px' }} />
                        ) : activeAuditSource.length === 0 ? (
                            <div className="ss-empty-box">No genuine audit records found in {range}.</div>
                        ) : filteredActivities.length === 0 ? (
                            <div className="ss-empty-box">
                                <div>No activities match &ldquo;{activitySearch}&rdquo;.</div>
                                <button type="button" className="ss-link-btn" onClick={() => setActivitySearch('')}>Clear search</button>
                            </div>
                        ) : (
                            <ul className="ss-activity-list">
                                {filteredActivities.map(a => (
                                    <li key={a._id} className="ss-activity-item">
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
                </div>

                {/* Right Column: Admin Access & Permissions + Editable System Preferences */}
                <div className="ss-right-col">
                    {/* 4. Admin Access & Permissions */}
                    <section className="ss-card" aria-label="Admin Access and Permissions">
                        <div className="ss-card-header">
                            <div className="ss-card-title-wrap">
                                <span aria-hidden="true">🛡️</span>
                                <div>
                                    <h2 className="ss-card-title">Admin Access &amp; Permissions</h2>
                                    <p className="ss-card-sub">Roles registered in MongoDB ({access.distinctDbRoles?.join(', ') || 'Loading...'})</p>
                                </div>
                            </div>
                            <button type="button" className="ss-outline-btn" onClick={() => navigate('/admin/user-management')}>
                                👥 Manage Roles
                            </button>
                        </div>

                        {loading ? (
                            <div className="ss-skeleton" style={{ height: '110px' }} />
                        ) : matrix.length === 0 ? (
                            <div className="ss-empty-box">No role capability records available.</div>
                        ) : (
                            <>
                                <div className="ss-table-wrap">
                                    <table className="ss-role-table">
                                        <thead>
                                            <tr>
                                                <th>Role</th>
                                                <th>Users</th>
                                                <th>Dashboard</th>
                                                <th>Modules</th>
                                                <th>Control</th>
                                                <th>Users</th>
                                                <th>Analytics</th>
                                                <th>Issues</th>
                                                <th>Reports</th>
                                                <th>System</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {matrix.map(row => (
                                                <tr key={row.role}>
                                                    <td><strong>{row.role}</strong></td>
                                                    <td>{row.userCount ?? 0}</td>
                                                    {['dashboard', 'modules', 'control', 'users', 'analytics', 'issues', 'reports', 'system'].map(capKey => (
                                                        <td key={capKey} className="ss-center">
                                                            {row.capabilities?.[capKey] ? (
                                                                <span className="ss-check" aria-label="Allowed">✓</span>
                                                            ) : (
                                                                <span className="ss-dash" aria-label="Denied">—</span>
                                                            )}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <p className="ss-note">
                                    Only database-verified roles (Admin, Farmer) are shown.
                                </p>
                            </>
                        )}
                    </section>

                    {/* 5. Editable System Preferences & Platform Controls */}
                    <section ref={prefSectionRef} className="ss-card" aria-label="System Preferences and Configuration">
                        <div className="ss-card-header">
                            <div className="ss-card-title-wrap">
                                <span aria-hidden="true">🎛️</span>
                                <div>
                                    <h2 className="ss-card-title">System Preferences &amp; Controls</h2>
                                    <p className="ss-card-sub">
                                        {settings.updatedAt
                                            ? `Last saved ${formatDateTime(settings.updatedAt)} by ${settings.updatedByName || 'Admin'}`
                                            : 'Persisted in MongoDB systemsettings'}
                                    </p>
                                </div>
                            </div>
                            <div className="ss-pref-actions">
                                {!editMode ? (
                                    <button
                                        type="button"
                                        className="ss-outline-btn"
                                        disabled={loading || !data}
                                        onClick={() => {
                                            setDraft(savedSnapshot);
                                            setEditMode(true);
                                            setSaveFeedback(null);
                                        }}
                                    >
                                        ✏️ Edit Settings
                                    </button>
                                ) : (
                                    <>
                                        <button type="button" className="ss-outline-btn" disabled={saving} onClick={handleReset}>
                                            ↺ Reset
                                        </button>
                                        <button
                                            type="button"
                                            className="ss-outline-btn"
                                            disabled={saving}
                                            onClick={() => {
                                                setDraft(savedSnapshot);
                                                setEditMode(false);
                                            }}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            className="ss-save-btn"
                                            disabled={saving || !hasChanges}
                                            onClick={handleSaveClick}
                                        >
                                            {saving ? 'Saving...' : '💾 Save Changes'}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>

                        {loading ? (
                            <div className="ss-skeleton" style={{ height: '240px' }} />
                        ) : (
                            <div className="ss-form-grid">
                                <label className="ss-field">
                                    <span>Platform Name</span>
                                    <input
                                        type="text"
                                        maxLength={120}
                                        disabled={!editMode || saving}
                                        value={draft.platformName}
                                        onChange={(e) => setDraft(prev => ({ ...prev, platformName: e.target.value }))}
                                    />
                                </label>

                                <div className="ss-field-row-2">
                                    <label className="ss-field">
                                        <span>Default Language</span>
                                        <select
                                            disabled={!editMode || saving}
                                            value={draft.defaultLanguage}
                                            onChange={(e) => setDraft(prev => ({ ...prev, defaultLanguage: e.target.value }))}
                                        >
                                            {LANGUAGE_OPTIONS.map(o => (
                                                <option key={o.value} value={o.value}>{o.label}</option>
                                            ))}
                                        </select>
                                    </label>

                                    <label className="ss-field">
                                        <span>Date &amp; Time Format</span>
                                        <select
                                            disabled={!editMode || saving}
                                            value={draft.dateTimeFormat}
                                            onChange={(e) => setDraft(prev => ({ ...prev, dateTimeFormat: e.target.value }))}
                                        >
                                            {DATE_FORMAT_OPTIONS.map(fmt => (
                                                <option key={fmt} value={fmt}>{fmt}</option>
                                            ))}
                                        </select>
                                    </label>
                                </div>

                                <div className="ss-field-row-2">
                                    <label className="ss-field">
                                        <span>Data Retention (30–3650 Days)</span>
                                        <input
                                            type="number"
                                            min={30}
                                            max={3650}
                                            step={1}
                                            disabled={!editMode || saving}
                                            value={draft.dataRetentionDays}
                                            onChange={(e) => setDraft(prev => ({ ...prev, dataRetentionDays: e.target.value === '' ? '' : Number(e.target.value) }))}
                                        />
                                    </label>

                                    <label className="ss-field">
                                        <span>Default Report Format</span>
                                        <select
                                            disabled={!editMode || saving}
                                            value={draft.defaultReportFormat}
                                            onChange={(e) => setDraft(prev => ({ ...prev, defaultReportFormat: e.target.value }))}
                                        >
                                            {REPORT_FORMAT_OPTIONS.map(fmt => (
                                                <option key={fmt} value={fmt}>{fmt}</option>
                                            ))}
                                        </select>
                                    </label>
                                </div>

                                <div className="ss-field">
                                    <span>Theme Mode</span>
                                    <div className="ss-theme-pills">
                                        {['Light', 'Dark', 'Auto'].map(mode => (
                                            <button
                                                key={mode}
                                                type="button"
                                                disabled={!editMode || saving}
                                                className={`ss-theme-pill ${draft.themeMode === mode ? 'active' : ''}`}
                                                onClick={() => setDraft(prev => ({ ...prev, themeMode: mode }))}
                                            >
                                                {mode}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="ss-toggles-grid">
                                    {[
                                        { key: 'maintenanceMode', label: 'Maintenance Mode' },
                                        { key: 'autoMarketSync', label: 'Auto Market Sync' },
                                        { key: 'notificationBroadcast', label: 'Notification Broadcast' },
                                        { key: 'emailAlertsEnabled', label: 'Email Alerts' },
                                        { key: 'systemAlertsEnabled', label: 'System Alerts' },
                                        { key: 'reportNotificationsEnabled', label: 'Report Notifications' },
                                        { key: 'autoBackupEnabled', label: 'Auto Backup Flag' },
                                        { key: 'analyticsTrackingEnabled', label: 'Analytics Tracking' },
                                        { key: 'issueEscalationEnabled', label: 'Issue Escalation' }
                                    ].map(t => (
                                        <label key={t.key} className={`ss-toggle-item ${!editMode ? 'readonly' : ''}`}>
                                            <span>{t.label}</span>
                                            <input
                                                type="checkbox"
                                                disabled={!editMode || saving}
                                                checked={Boolean(draft[t.key])}
                                                onChange={(e) => setDraft(prev => ({ ...prev, [t.key]: e.target.checked }))}
                                            />
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>
                </div>
            </div>

            {/* Bottom 2-Column Section */}
            <div className="ss-bottom-grid">
                {/* 6. Platform Overview (5 KPI Cards) */}
                <section className="ss-card" aria-label="Platform Overview">
                    <div className="ss-card-header">
                        <div className="ss-card-title-wrap">
                            <span aria-hidden="true">🧱</span>
                            <div>
                                <h2 className="ss-card-title">Platform Overview</h2>
                                <p className="ss-card-sub">Snapshots &amp; {range} API telemetry</p>
                            </div>
                        </div>
                    </div>

                    <div className="ss-kpi-grid">
                        <div className="ss-kpi-card tone-green">
                            <span className="ss-kpi-icon" aria-hidden="true">🧩</span>
                            <strong className="ss-kpi-val">{loading ? '—' : (po.activeModules ?? 0)}</strong>
                            <span className="ss-kpi-lbl">Active Modules</span>
                        </div>
                        <div className="ss-kpi-card tone-blue">
                            <span className="ss-kpi-icon" aria-hidden="true">👥</span>
                            <strong className="ss-kpi-val">{loading ? '—' : (po.totalUsers ?? 0)}</strong>
                            <span className="ss-kpi-lbl">Total Users</span>
                        </div>
                        <div className="ss-kpi-card tone-amber">
                            <span className="ss-kpi-icon" aria-hidden="true">📈</span>
                            <strong className="ss-kpi-val">
                                {loading ? '—' : (po.apiSuccessRate !== null && po.apiSuccessRate !== undefined ? `${po.apiSuccessRate}%` : 'No data')}
                            </strong>
                            <span className="ss-kpi-lbl">Performance ({range})</span>
                        </div>
                        <div className="ss-kpi-card tone-purple">
                            <span className="ss-kpi-icon" aria-hidden="true">⏱️</span>
                            <strong className="ss-kpi-val" style={{ fontSize: '15px' }}>
                                {loading ? '—' : (po.processUptimeFormatted || 'Unavailable')}
                            </strong>
                            <span className="ss-kpi-lbl">Process Uptime</span>
                        </div>
                        <div className="ss-kpi-card tone-emerald">
                            <span className="ss-kpi-icon" aria-hidden="true">🛡️</span>
                            <strong className="ss-kpi-val">{loading ? '—' : (po.systemStatus || 'Unknown')}</strong>
                            <span className="ss-kpi-lbl">System Status</span>
                        </div>
                    </div>
                </section>

                {/* 7. System Maintenance & Operations */}
                <section className="ss-card" aria-label="System Maintenance and Operations">
                    <div className="ss-card-header">
                        <div className="ss-card-title-wrap">
                            <span aria-hidden="true">🔧</span>
                            <div>
                                <h2 className="ss-card-title">System Maintenance &amp; Operations</h2>
                                <p className="ss-card-sub">
                                    Market Sync: {maint.marketSync?.available ? `${maint.marketSync.status} (${formatDateTime(maint.marketSync.syncedAt)})` : 'No logs'}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="ss-maint-grid">
                        {maintenanceItems.map(item => (
                            <button
                                key={item.key}
                                type="button"
                                className={`ss-maint-tile ${item.tone}`}
                                disabled={item.disabled}
                                onClick={item.onClick}
                            >
                                <span className="ss-maint-title">{item.title}</span>
                                <span className="ss-maint-status">{item.status}</span>
                            </button>
                        ))}
                    </div>
                </section>
            </div>

            {/* Category Detail Modal */}
            {selectedCategory && (
                <div
                    className="ss-modal-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="ss-cat-modal-title"
                    onClick={(e) => { if (e.target === e.currentTarget) setSelectedCategory(null); }}
                >
                    <div className="ss-modal">
                        <div className="ss-modal-header">
                            <div>
                                <h3 id="ss-cat-modal-title" className="ss-modal-title">{selectedCategory.title}</h3>
                                <p className="ss-modal-sub">{selectedCategory.desc}</p>
                            </div>
                            <button type="button" className="ss-close-btn" aria-label="Close" onClick={() => setSelectedCategory(null)}>✕</button>
                        </div>

                        <ul className="ss-summary-list single">
                            {selectedCategory.rows.map((r, i) => (
                                <li key={i} className="ss-summary-row">
                                    <span>{r.label}</span>
                                    <strong>{r.value}</strong>
                                </li>
                            ))}
                        </ul>

                        <div className="ss-modal-footer">
                            {selectedCategory.editable && (
                                <button type="button" className="ss-save-btn" onClick={jumpToEdit}>
                                    Edit in Preferences
                                </button>
                            )}
                            {selectedCategory.navPath && (
                                <button
                                    type="button"
                                    className="ss-save-btn"
                                    onClick={() => {
                                        const target = selectedCategory.navPath;
                                        setSelectedCategory(null);
                                        navigate(target);
                                    }}
                                >
                                    {selectedCategory.navLabel}
                                </button>
                            )}
                            <button type="button" className="ss-outline-btn" onClick={() => setSelectedCategory(null)}>Close</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirmation Modal for Sensitive Changes */}
            {confirmModal && (
                <div
                    className="ss-modal-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="ss-confirm-title"
                    onClick={(e) => { if (e.target === e.currentTarget) setConfirmModal(null); }}
                >
                    <div className="ss-modal">
                        <div className="ss-modal-header">
                            <h3 id="ss-confirm-title" className="ss-modal-title">{confirmModal.title}</h3>
                            <button type="button" className="ss-close-btn" aria-label="Close" onClick={() => setConfirmModal(null)}>✕</button>
                        </div>
                        <p style={{ fontSize: '13px', color: '#334155', margin: '0 0 14px', lineHeight: 1.5 }}>
                            {confirmModal.message}
                        </p>
                        <div className="ss-modal-footer">
                            <button type="button" className="ss-outline-btn" onClick={() => setConfirmModal(null)}>Cancel</button>
                            <button type="button" className="ss-save-btn" disabled={saving} onClick={() => executeSave(confirmModal.payload)}>
                                {saving ? 'Saving...' : 'Confirm & Save'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SystemSettingsDashboard;
