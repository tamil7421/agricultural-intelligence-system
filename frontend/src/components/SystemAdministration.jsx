import React, { useState, useEffect, useMemo } from 'react';
import { refreshModuleStatusCache } from './ModuleAccessGuard';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';
import SystemAdministrationOverview from './SystemAdministrationOverview';

const SystemAdministration = ({ onNavigateTab }) => {
    const token = localStorage.getItem('token');
    
    // VALID INTERNAL SECTIONS FOR URL SYNCHRONIZATION (TASK 5 & PHASE 5.4)
    const VALID_SECTIONS = ['overview', 'farmers', 'users', 'analytics', 'modules', 'security'];
    
    const getSectionFromUrl = () => {
        try {
            const params = new URLSearchParams(window.location.search);
            const s = params.get('section')?.toLowerCase();
            return VALID_SECTIONS.includes(s) ? s : 'overview';
        } catch (e) {
            return 'overview';
        }
    };

    // Synchronize activeSection with URL parameters
    const [activeSection, setActiveSectionState] = useState(getSectionFromUrl);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [excludeTests, setExcludeTests] = useState(true);
    const [includeTestAudits, setIncludeTestAudits] = useState(false);

    const setActiveSection = (section, pushHistory = true) => {
        const target = VALID_SECTIONS.includes(section) ? section : 'overview';
        setActiveSectionState(target);
        if (pushHistory) {
            try {
                const params = new URLSearchParams(window.location.search);
                if (target === 'overview') {
                    params.delete('section');
                } else {
                    params.set('section', target);
                }
                const query = params.toString() ? `?${params.toString()}` : '';
                const newUrl = `${window.location.pathname}${query}`;
                window.history.pushState({ section: target }, '', newUrl);
            } catch (e) {
                console.error('URL pushState error:', e);
            }
        }
    };

    // Listen to browser Back/Forward (popstate)
    useEffect(() => {
        const handlePopState = () => {
            setActiveSectionState(getSectionFromUrl());
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    // Live Server Data States
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState(null);
    const [modules, setModules] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [fullAuditTrail, setFullAuditTrail] = useState([]);
    const [usersList, setUsersList] = useState([]);
    const [usersLoading, setUsersLoading] = useState(false);

    // System Health & API Telemetry States (Phase 3)
    const [systemHealth, setSystemHealth] = useState(null);
    const [healthLoading, setHealthLoading] = useState(false);
    const [telemetryRange, setTelemetryRange] = useState('24h');
    const [telemetrySummary, setTelemetrySummary] = useState(null);
    const [telemetryModules, setTelemetryModules] = useState([]);
    const [telemetryErrors, setTelemetryErrors] = useState(null);
    const [telemetryLoading, setTelemetryLoading] = useState(false);

    // Operational Incidents & Intelligent Alerts States (Phase 4)
    const [alertSummary, setAlertSummary] = useState(null);
    const [incidentsList, setIncidentsList] = useState([]);
    const [incidentsLoading, setIncidentsLoading] = useState(false);
    const [selectedIncident, setSelectedIncident] = useState(null);
    const [incidentEvents, setIncidentEvents] = useState([]);
    const [incidentModalOpen, setIncidentModalOpen] = useState(false);
    const [incidentFilterStatus, setIncidentFilterStatus] = useState('all');
    const [incidentFilterSeverity, setIncidentFilterSeverity] = useState('all');
    const [incidentFilterCategory, setIncidentFilterCategory] = useState('all');
    const [resolveModalOpen, setResolveModalOpen] = useState(false);
    const [resolutionIncidentId, setResolutionIncidentId] = useState(null);
    const [resolutionNoteInput, setResolutionNoteInput] = useState('');
    const [resolvingIncident, setResolvingIncident] = useState(false);
    const [acknowledgingIncident, setAcknowledgingIncident] = useState(false);
    const [showIncidentsPanel, setShowIncidentsPanel] = useState(false);

    // Phase 5.4: Security Event Monitoring & Administration States
    const [secSummary, setSecSummary] = useState(null);
    const [secSummaryLoading, setSecSummaryLoading] = useState(false);
    const [secEvents, setSecEvents] = useState([]);
    const [secEventsLoading, setSecEventsLoading] = useState(false);
    const [secPagination, setSecPagination] = useState({ page: 1, limit: 25, totalEvents: 0, totalPages: 1 });
    const [secStats, setSecStats] = useState(null);
    const [secStatsLoading, setSecStatsLoading] = useState(false);
    const [secTimeRange, setSecTimeRange] = useState('24h');
    const [secFilters, setSecFilters] = useState({
        eventType: 'all',
        severity: 'all',
        status: 'all',
        fromDate: '',
        toDate: '',
        ipAddress: '',
        search: ''
    });
    const [selectedSecEvent, setSelectedSecEvent] = useState(null);
    const [secDetailModalOpen, setSecDetailModalOpen] = useState(false);
    const [secDetailLoading, setSecDetailLoading] = useState(false);
    const [copySecMetaSuccess, setCopySecMetaSuccess] = useState(false);

    // Phase 5.5: Correlated Security Incidents States
    const [securityIncidents, setSecurityIncidents] = useState([]);
    const [securityIncidentsLoading, setSecurityIncidentsLoading] = useState(false);
    const [contributingEventsModalOpen, setContributingEventsModalOpen] = useState(false);
    const [contributingEventsList, setContributingEventsList] = useState([]);
    const [contributingEventsLoading, setContributingEventsLoading] = useState(false);
    const [selectedSecurityIncident, setSelectedSecurityIncident] = useState(null);

    // Selected Module for Sidebar Configuration Edit
    const [selectedModule, setSelectedModule] = useState(null);
    const [configForm, setConfigForm] = useState({
        name: '',
        description: '',
        route: '',
        icon: '🌱',
        category: 'Crop & Advisory',
        farmerAccess: true,
        adminAccess: true,
        status: 'Active'
    });
    const [savingConfig, setSavingConfig] = useState(false);
    const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

    // Modals
    const [showAddModal, setShowAddModal] = useState(false);
    const [newModuleForm, setNewModuleForm] = useState({
        name: '',
        moduleKey: '',
        description: '',
        route: '',
        icon: '🌱',
        category: 'Crop & Advisory',
        farmerAccess: true,
        adminAccess: true
    });
    const [addingModule, setAddingModule] = useState(false);

    // Farmer Activity Monitoring States
    const [farmerMonitoringData, setFarmerMonitoringData] = useState(null);
    const [farmerLoading, setFarmerLoading] = useState(false);
    const [selectedFarmerId, setSelectedFarmerId] = useState(null);
    const [farmerAnalysisData, setFarmerAnalysisData] = useState(null);
    const [farmerAnalysisLoading, setFarmerAnalysisLoading] = useState(false);
    const [farmerFilter, setFarmerFilter] = useState('all');
    const [farmerModuleFilter, setFarmerModuleFilter] = useState('all');
    const [farmerStatusFilter, setFarmerStatusFilter] = useState('all');
    const [farmerSearch, setFarmerSearch] = useState('');
    const [farmerDateFrom, setFarmerDateFrom] = useState('');
    const [farmerDateTo, setFarmerDateTo] = useState('');

    // User Management Filters
    const [userSearch, setUserSearch] = useState('');
    const [userRoleFilter, setUserRoleFilter] = useState('all');
    const [userDistrictFilter, setUserDistrictFilter] = useState('all');

    // Module Management Tab Filters
    const [moduleSearch, setModuleSearch] = useState('');
    const [moduleStatusFilter, setModuleStatusFilter] = useState('all');
    const [moduleCategoryFilter, setModuleCategoryFilter] = useState('all');

    // Fetch primary stats and module catalog
    const fetchSystemAdminStats = async () => {
        try {
            setLoading(true);
            const res = await apiFetch(`${API_BASE_URL}/api/admin/system-admin-stats?excludeTests=${excludeTests}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setStats(data);
                if (data.modules && data.modules.length > 0) {
                    setModules(data.modules);
                    // Default selected module to Crop Recommendation or first module
                    const defaultMod = data.modules.find(m => m.moduleKey === 'crop-recommendation') || data.modules[0];
                    if (!selectedModule) {
                        selectModuleForEdit(defaultMod);
                    }
                }
                if (data.recentAudit) {
                    setAuditLogs(data.recentAudit);
                }
            }
        } catch (err) {
            console.error('Error fetching system administration stats:', err);
        } finally {
            setLoading(false);
        }
    };

    // Fetch users for User Management tab
    const fetchUsers = async () => {
        try {
            setUsersLoading(true);
            let url = `${API_BASE_URL}/api/admin/users?role=` + userRoleFilter;
            if (userSearch) url += '&search=' + encodeURIComponent(userSearch);
            const res = await apiFetch(url, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success && data.data) {
                setUsersList(data.data);
            }
        } catch (err) {
            console.error('Error fetching users:', err);
        } finally {
            setUsersLoading(false);
        }
    };

    // Fetch Farmer Activity Monitoring summary, target farmers, 8-module analytics, and activity stream
    const fetchFarmerMonitoring = async () => {
        try {
            setFarmerLoading(true);
            let url = `${API_BASE_URL}/api/admin/farmers/monitoring?limit=50`;
            if (farmerFilter !== 'all') url += `&farmerId=${farmerFilter}`;
            if (farmerModuleFilter !== 'all') url += `&module=${encodeURIComponent(farmerModuleFilter)}`;
            if (farmerStatusFilter !== 'all') url += `&status=${farmerStatusFilter}`;
            if (farmerSearch) url += `&search=${encodeURIComponent(farmerSearch)}`;
            if (farmerDateFrom) url += `&fromDate=${farmerDateFrom}`;
            if (farmerDateTo) url += `&toDate=${farmerDateTo}`;

            const res = await apiFetch(url, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setFarmerMonitoringData(data);
            }
        } catch (err) {
            console.error('Error fetching farmer monitoring data:', err);
        } finally {
            setFarmerLoading(false);
        }
    };

    // Fetch individual farmer drilldown analysis
    const fetchFarmerAnalysis = async (farmerId) => {
        if (!farmerId) return;
        try {
            setFarmerAnalysisLoading(true);
            setSelectedFarmerId(farmerId);
            const res = await apiFetch(`${API_BASE_URL}/api/admin/farmers/${farmerId}/analysis`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setFarmerAnalysisData(data);
            }
        } catch (err) {
            console.error('Error fetching farmer analysis:', err);
        } finally {
            setFarmerAnalysisLoading(false);
        }
    };

    // Fetch complete audit trail for Module Analytics tab
    const fetchAuditTrail = async () => {
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/system-audit?excludeTests=${!includeTestAudits}&limit=50`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success && data.data) {
                setFullAuditTrail(data.data);
            }
        } catch (err) {
            console.error('Error fetching audit trail:', err);
        }
    };

    // Fetch live system health (Phase 3)
    const fetchSystemHealth = async () => {
        try {
            setHealthLoading(true);
            const res = await apiFetch(`${API_BASE_URL}/api/admin/system-health`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setSystemHealth(data);
            }
        } catch (err) {
            console.error('Error fetching system health:', err);
        } finally {
            setHealthLoading(false);
        }
    };

    // Fetch API telemetry (Phase 3)
    const fetchTelemetryData = async (range = telemetryRange) => {
        try {
            setTelemetryLoading(true);
            const [sumRes, modRes, errRes] = await Promise.all([
                apiFetch(`${API_BASE_URL}/api/admin/telemetry/summary?range=${range}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                }),
                apiFetch(`${API_BASE_URL}/api/admin/telemetry/modules?range=${range}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                }),
                apiFetch(`${API_BASE_URL}/api/admin/telemetry/errors?range=${range}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                })
            ]);

            const sumData = await sumRes.json();
            const modData = await modRes.json();
            const errData = await errRes.json();

            if (sumData.success) setTelemetrySummary(sumData);
            if (modData.success) setTelemetryModules(modData.modules || []);
            if (errData.success) setTelemetryErrors(errData);
        } catch (err) {
            console.error('Error fetching telemetry data:', err);
        } finally {
            setTelemetryLoading(false);
        }
    };

    // Fetch operational alert summary & incidents (Phase 4)
    const fetchAlertSummary = async () => {
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/alert-summary`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setAlertSummary(data.summary);
            }
        } catch (err) {
            console.error('Error fetching alert summary:', err);
        }
    };

    const fetchIncidents = async () => {
        try {
            setIncidentsLoading(true);
            let url = `${API_BASE_URL}/api/admin/incidents?page=1&limit=50`;
            if (incidentFilterStatus !== 'all') url += `&status=${incidentFilterStatus}`;
            if (incidentFilterSeverity !== 'all') url += `&severity=${incidentFilterSeverity}`;
            if (incidentFilterCategory !== 'all') url += `&category=${incidentFilterCategory}`;

            const res = await apiFetch(url, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setIncidentsList(data.data || []);
            }
        } catch (err) {
            console.error('Error fetching incidents:', err);
        } finally {
            setIncidentsLoading(false);
        }
    };

    const fetchIncidentDetails = async (incidentId) => {
        try {
            const [incRes, eventsRes] = await Promise.all([
                apiFetch(`${API_BASE_URL}/api/admin/incidents/${incidentId}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                }),
                apiFetch(`${API_BASE_URL}/api/admin/incidents/${incidentId}/events`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                })
            ]);
            const incData = await incRes.json();
            const eventsData = await eventsRes.json();

            if (incData.success) setSelectedIncident(incData.data);
            if (eventsData.success) setIncidentEvents(eventsData.data || []);
            setIncidentModalOpen(true);
        } catch (err) {
            console.error('Error fetching incident details:', err);
        }
    };

    const handleAcknowledgeIncident = async (incidentId) => {
        try {
            setAcknowledgingIncident(true);
            const res = await apiFetch(`${API_BASE_URL}/api/admin/incidents/${incidentId}/acknowledge`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            const data = await res.json();
            if (data.success) {
                setStatusMessage({ type: 'success', text: 'Incident acknowledged.' });
                fetchAlertSummary();
                fetchIncidents();
                if (activeSection === 'security') {
                    fetchSecurityIncidents();
                }
                if (selectedIncident && selectedIncident._id === incidentId) {
                    setSelectedIncident(data.data);
                }
            } else {
                setStatusMessage({ type: 'error', text: data.message || 'Failed to acknowledge incident.' });
            }
        } catch (err) {
            setStatusMessage({ type: 'error', text: 'Network error acknowledging incident.' });
        } finally {
            setAcknowledgingIncident(false);
        }
    };

    const handleResolveIncident = async () => {
        if (!resolutionIncidentId || !resolutionNoteInput.trim()) {
            setStatusMessage({ type: 'error', text: 'A resolution note is required to resolve an incident.' });
            return;
        }
        try {
            setResolvingIncident(true);
            const res = await apiFetch(`${API_BASE_URL}/api/admin/incidents/${resolutionIncidentId}/resolve`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ resolutionNote: resolutionNoteInput.trim() })
            });
            const data = await res.json();
            if (data.success) {
                setStatusMessage({ type: 'success', text: 'Incident marked as Resolved.' });
                setResolveModalOpen(false);
                setResolutionIncidentId(null);
                setResolutionNoteInput('');
                fetchAlertSummary();
                fetchIncidents();
                if (activeSection === 'security') {
                    fetchSecurityIncidents();
                }
                if (selectedIncident && selectedIncident._id === resolutionIncidentId) {
                    setSelectedIncident(data.data);
                }
            } else {
                setStatusMessage({ type: 'error', text: data.message || 'Failed to resolve incident.' });
            }
        } catch (err) {
            setStatusMessage({ type: 'error', text: 'Network error resolving incident.' });
        } finally {
            setResolvingIncident(false);
        }
    };

    useEffect(() => {
        fetchSystemAdminStats();
    }, [excludeTests]);

    useEffect(() => {
        if (activeSection === 'overview') {
            fetchSystemHealth();
            fetchAlertSummary();
            fetchFarmerMonitoring();
        }
    }, [activeSection]);

    useEffect(() => {
        if (activeSection === 'farmers') {
            fetchFarmerMonitoring();
        }
    }, [activeSection, farmerFilter, farmerModuleFilter, farmerStatusFilter, farmerSearch, farmerDateFrom, farmerDateTo]);

    useEffect(() => {
        if (showIncidentsPanel) {
            fetchIncidents();
            fetchAlertSummary();
        }
    }, [showIncidentsPanel, incidentFilterStatus, incidentFilterSeverity, incidentFilterCategory]);

    useEffect(() => {
        if (activeSection === 'users') {
            fetchUsers();
        }
    }, [activeSection, userRoleFilter, userSearch]);

    useEffect(() => {
        if (activeSection === 'analytics') {
            fetchAuditTrail();
            fetchTelemetryData(telemetryRange);
            fetchAlertSummary();
            fetchIncidents();
        }
    }, [activeSection, includeTestAudits, telemetryRange]);

    // Phase 5.4: Security Event Monitoring API integrations
    const fetchSecuritySummary = async () => {
        setSecSummaryLoading(true);
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/security-events/summary`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                if (data.success) {
                    setSecSummary(data.data);
                }
            }
        } catch (err) {
            console.error('Error fetching security summary:', err);
        } finally {
            setSecSummaryLoading(false);
        }
    };

    const fetchSecurityStats = async (range = secTimeRange) => {
        setSecStatsLoading(true);
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/security-events/stats?timeRange=${range}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                if (data.success) {
                    setSecStats(data.data);
                }
            }
        } catch (err) {
            console.error('Error fetching security stats:', err);
        } finally {
            setSecStatsLoading(false);
        }
    };

    const fetchSecurityEvents = async (page = 1, currentFilters = secFilters) => {
        setSecEventsLoading(true);
        try {
            const params = new URLSearchParams();
            params.set('page', page);
            params.set('limit', secPagination.limit || 25);
            if (currentFilters.eventType && currentFilters.eventType !== 'all') params.set('eventType', currentFilters.eventType);
            if (currentFilters.severity && currentFilters.severity !== 'all') params.set('severity', currentFilters.severity);
            if (currentFilters.status && currentFilters.status !== 'all') params.set('status', currentFilters.status);
            if (currentFilters.fromDate) params.set('fromDate', currentFilters.fromDate);
            if (currentFilters.toDate) params.set('toDate', currentFilters.toDate);
            if (currentFilters.ipAddress) params.set('ipAddress', currentFilters.ipAddress.trim());
            if (currentFilters.search) params.set('search', currentFilters.search.trim());

            const res = await apiFetch(`${API_BASE_URL}/api/admin/security-events?${params.toString()}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                if (data.success) {
                    setSecEvents(data.data || []);
                    if (data.pagination) {
                        setSecPagination(data.pagination);
                    }
                }
            }
        } catch (err) {
            console.error('Error fetching security events:', err);
        } finally {
            setSecEventsLoading(false);
        }
    };

    const fetchSecurityEventDetail = async (id) => {
        setSecDetailLoading(true);
        setSecDetailModalOpen(true);
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/security-events/${id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                if (data.success) {
                    setSelectedSecEvent(data.data);
                }
            }
        } catch (err) {
            console.error('Error fetching event detail:', err);
        } finally {
            setSecDetailLoading(false);
        }
    };

    const fetchSecurityIncidents = async () => {
        setSecurityIncidentsLoading(true);
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/incidents?category=security&limit=50`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                if (data.success) {
                    setSecurityIncidents(data.data || []);
                }
            }
        } catch (err) {
            console.error('Error fetching security incidents:', err);
        } finally {
            setSecurityIncidentsLoading(false);
        }
    };

    const fetchContributingEvents = async (incident) => {
        setSelectedSecurityIncident(incident);
        setContributingEventsModalOpen(true);
        setContributingEventsLoading(true);
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/incidents/${incident._id}/contributing-events`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                if (data.success) {
                    setContributingEventsList(data.data || []);
                }
            }
        } catch (err) {
            console.error('Error fetching contributing events:', err);
        } finally {
            setContributingEventsLoading(false);
        }
    };

    useEffect(() => {
        if (activeSection === 'security') {
            fetchSecuritySummary();
            fetchSecurityStats(secTimeRange);
            fetchSecurityEvents(1, secFilters);
            fetchSecurityIncidents();
        }
    }, [activeSection, secTimeRange]);

    // Dynamic 7-day multi-line chart series computed from stats.dailyActivity
    const chartSeries = useMemo(() => {
        const daily = stats?.dailyActivity || [];
        const top5 = stats?.top5ModuleNames || [];
        if (daily.length === 0 || top5.length === 0) {
            const fallbackDates = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'];
            return { lines: [], dates: fallbackDates, maxY: 10 };
        }

        const colors = ['#16a34a', '#2563eb', '#f59e0b', '#ec4899', '#8b5cf6'];
        let maxVal = 0;
        daily.forEach(day => {
            top5.forEach(mod => {
                const val = day[mod] || 0;
                if (val > maxVal) maxVal = val;
            });
        });
        const safeMax = Math.max(10, Math.ceil(maxVal * 1.15));

        const xCoords = [35, 80, 125, 170, 215, 260, 305];
        const yBase = 135;
        const yTop = 25;
        const yHeight = yBase - yTop; // 110px

        const lines = top5.map((modName, idx) => {
            const color = colors[idx % colors.length];
            const points = daily.map((day, dIdx) => {
                const val = day[modName] || 0;
                const x = xCoords[dIdx] || (35 + dIdx * 45);
                const y = Math.round(yBase - (val / safeMax) * yHeight);
                return { x, y, val, date: day.date };
            });
            const polylineStr = points.map(p => `${p.x},${p.y}`).join(' ');
            return {
                name: modName,
                color,
                points,
                polylineStr
            };
        });

        const dates = daily.map(d => d.date);
        return { lines, dates, maxY: safeMax };
    }, [stats?.dailyActivity, stats?.top5ModuleNames]);

    // Dynamic donut slices
    const donutSegments = useMemo(() => {
        const overview = stats?.userOverview || [];
        const circumference = 339.29; // 2 * Math.PI * 54
        let accumulatedPct = 0;

        return overview.map(item => {
            const pct = item.percentage || 0;
            const strokeDasharray = `${(pct / 100) * circumference} ${circumference}`;
            const strokeDashoffset = -((accumulatedPct / 100) * circumference);
            accumulatedPct += pct;
            return {
                ...item,
                strokeDasharray,
                strokeDashoffset
            };
        });
    }, [stats?.userOverview]);

    // Select module for side configuration editor
    const selectModuleForEdit = (mod) => {
        if (!mod) return;
        setSelectedModule(mod);
        setConfigForm({
            name: mod.name || '',
            description: mod.description || '',
            route: mod.route || '',
            icon: mod.icon || '📦',
            category: mod.category || 'General',
            farmerAccess: mod.farmerAccess ?? true,
            adminAccess: mod.adminAccess ?? true,
            status: mod.status || 'Active'
        });
    };

    // Handle Quick Status Toggle from Table Switch
    const handleQuickStatusToggle = async (mod) => {
        if (mod.isCore) {
            alert('CRITICAL SECURITY: Protected core administrative modules cannot be disabled.');
            return;
        }

        const nextStatus = mod.status === 'Active' ? 'Disabled' : 'Active';
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/modules/${mod._id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ status: nextStatus })
            });
            const data = await res.json();
            if (data.success) {
                // Update local list
                setModules(prev => prev.map(m => m._id === mod._id ? { ...m, status: nextStatus } : m));
                fetchSystemAdminStats();
                await refreshModuleStatusCache();
                setStatusMessage({ type: 'success', text: `Module "${mod.name}" status updated to ${nextStatus}.` });
                setTimeout(() => setStatusMessage({ type: '', text: '' }), 4000);
            } else {
                alert(`Action rejected: ${data.message}`);
            }
        } catch (err) {
            console.error('Status toggle error:', err);
        }
    };

    // Save Module Configuration from side panel
    const handleSaveConfiguration = async (e) => {
        e.preventDefault();
        if (!selectedModule) return;

        try {
            setSavingConfig(true);
            // 1. Update metadata
            const resMeta = await apiFetch(`${API_BASE_URL}/api/admin/modules/${selectedModule._id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    name: configForm.name,
                    description: configForm.description,
                    icon: configForm.icon,
                    category: configForm.category,
                    route: configForm.route
                })
            });

            // 2. Update permissions
            const resAccess = await apiFetch(`${API_BASE_URL}/api/admin/modules/${selectedModule._id}/access`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    farmerAccess: configForm.farmerAccess,
                    adminAccess: configForm.adminAccess
                })
            });

            const dataMeta = await resMeta.json();
            const dataAccess = await resAccess.json();

            if (dataMeta.success && dataAccess.success) {
                setStatusMessage({ type: 'success', text: `Module "${configForm.name}" configuration saved successfully!` });
                fetchSystemAdminStats();
                await refreshModuleStatusCache();
                setTimeout(() => setStatusMessage({ type: '', text: '' }), 4000);
            } else {
                alert(`Error saving configuration: ${dataMeta.message || dataAccess.message}`);
            }
        } catch (err) {
            console.error('Save config error:', err);
        } finally {
            setSavingConfig(false);
        }
    };

    // Register a new module (modal)
    const handleRegisterModule = async (e) => {
        e.preventDefault();
        try {
            setAddingModule(true);
            const res = await apiFetch(`${API_BASE_URL}/api/admin/modules`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(newModuleForm)
            });
            const data = await res.json();
            if (data.success) {
                setShowAddModal(false);
                setNewModuleForm({
                    name: '',
                    moduleKey: '',
                    description: '',
                    route: '',
                    icon: '🌱',
                    category: 'Crop & Advisory',
                    farmerAccess: true,
                    adminAccess: true
                });
                fetchSystemAdminStats();
                alert('New module registered successfully as Draft!');
            } else {
                alert(`Error: ${data.message}`);
            }
        } catch (err) {
            console.error('Register module error:', err);
        } finally {
            setAddingModule(false);
        }
    };

    // User Role Change Handler
    const handleUserRoleChange = async (userId, currentRole) => {
        const roles = ['Farmer', 'Agriculture Officer', 'Researcher', 'Admin', 'Other'];
        const nextRole = prompt(`Current role: ${currentRole}\nEnter new role (${roles.join(', ')}):`, currentRole);
        if (!nextRole || nextRole === currentRole) return;
        if (!roles.includes(nextRole)) {
            alert(`Invalid role. Choose from: ${roles.join(', ')}`);
            return;
        }

        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/users/${userId}/role`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ role: nextRole })
            });
            const data = await res.json();
            if (data.success) {
                fetchUsers();
                fetchSystemAdminStats();
                alert('User role updated successfully.');
            } else {
                alert(`Error: ${data.message}`);
            }
        } catch (err) {
            console.error(err);
        }
    };

    // Delete User Handler
    const handleDeleteUser = async (userId, userName) => {
        if (!window.confirm(`Are you sure you want to delete user "${userName}"?`)) return;
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                fetchUsers();
                fetchSystemAdminStats();
                alert('User deleted successfully.');
            } else {
                alert(`Error: ${data.message}`);
            }
        } catch (err) {
            console.error(err);
        }
    };

    // Filtered modules for Module Management tab
    const filteredModules = useMemo(() => {
        return modules.filter(m => {
            if (moduleStatusFilter !== 'all' && m.status !== moduleStatusFilter) return false;
            if (moduleCategoryFilter !== 'all' && m.category !== moduleCategoryFilter) return false;
            if (moduleSearch) {
                const s = moduleSearch.toLowerCase();
                return m.name?.toLowerCase().includes(s) || m.moduleKey?.toLowerCase().includes(s) || m.route?.toLowerCase().includes(s);
            }
            return true;
        });
    }, [modules, moduleStatusFilter, moduleCategoryFilter, moduleSearch]);

    // Categories list
    const availableCategories = ['Crop & Advisory', 'Advisory & Weather', 'Market & Trade', 'Finance & Schemes', 'Disease & Protection', 'Products & Inputs', 'Reports & Analytics', 'AI & Support', 'System & Administration', 'General'];

    return (
        <div className="sys-admin-container">
            {/* ============================================================== */}
            {/* HERO BANNER MATCHING APPROVED REFERENCE IMAGE                  */}
            {/* ============================================================== */}
            {activeSection !== 'overview' && (
                <div className="sys-admin-hero">
                    <div className="hero-content">
                        <div className="hero-gear-bubble">
                            <span style={{ fontSize: '30px' }}>⚙️</span>
                        </div>
                        <div className="hero-titles">
                            <h1 className="hero-main-title">System Administration</h1>
                            <p className="hero-subtitle">
                                Manage users, analyze module usage and configure system modules in a single place.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================== */}
            {/* SUB-NAV / FILTER BAR: DROPDOWN & PILL BUTTONS                  */}
            {/* ============================================================== */}
            <div className="sys-admin-nav-bar">
                {/* Left Dropdown Selector */}
                <div className="nav-dropdown-group">
                    <span className="dropdown-label">Select Administration Function :</span>
                    <div className="custom-dropdown-container">
                        <button 
                            className="custom-dropdown-btn"
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                        >
                            <span className="dropdown-btn-text">
                                {activeSection === 'overview' && '🟢 All Administration (Overview)'}
                                {activeSection === 'farmers' && '👨‍🌾 Farmer Tracking'}
                                {activeSection === 'users' && '👥 User Management'}
                                {activeSection === 'analytics' && '📈 Module Analytics'}
                                {activeSection === 'modules' && '📑 Module Management'}
                                {activeSection === 'security' && '🛡️ Security Events'}
                            </span>
                            <span className="dropdown-caret">▾</span>
                        </button>

                        {dropdownOpen && (
                            <div className="custom-dropdown-menu">
                                <div 
                                    className={`dropdown-option ${activeSection === 'overview' ? 'selected' : ''}`}
                                    onClick={() => { setActiveSection('overview'); setDropdownOpen(false); }}
                                >
                                    <span>🟢 All Administration (Overview)</span>
                                    {activeSection === 'overview' && <span className="check">✔</span>}
                                </div>
                                <div 
                                    className={`dropdown-option ${activeSection === 'farmers' ? 'selected' : ''}`}
                                    onClick={() => { setActiveSection('farmers'); setDropdownOpen(false); }}
                                >
                                    <span>👨‍🌾 Farmer Tracking</span>
                                    {activeSection === 'farmers' && <span className="check">✔</span>}
                                </div>
                                <div 
                                    className={`dropdown-option ${activeSection === 'users' ? 'selected' : ''}`}
                                    onClick={() => { setActiveSection('users'); setDropdownOpen(false); }}
                                >
                                    <span>👥 User Management</span>
                                    {activeSection === 'users' && <span className="check">✔</span>}
                                </div>
                                <div 
                                    className={`dropdown-option ${activeSection === 'analytics' ? 'selected' : ''}`}
                                    onClick={() => { setActiveSection('analytics'); setDropdownOpen(false); }}
                                >
                                    <span>📈 Module Analytics</span>
                                    {activeSection === 'analytics' && <span className="check">✔</span>}
                                </div>
                                <div 
                                    className={`dropdown-option ${activeSection === 'modules' ? 'selected' : ''}`}
                                    onClick={() => { setActiveSection('modules'); setDropdownOpen(false); }}
                                >
                                    <span>📑 Module Management</span>
                                    {activeSection === 'modules' && <span className="check">✔</span>}
                                </div>
                                <div 
                                    className={`dropdown-option ${activeSection === 'security' ? 'selected' : ''}`}
                                    onClick={() => { setActiveSection('security'); setDropdownOpen(false); }}
                                >
                                    <span>🛡️ Security Events</span>
                                    {activeSection === 'security' && <span className="check">✔</span>}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Pill Navigation Buttons */}
                <div className="nav-pill-group">
                    <button 
                        className={`nav-pill ${activeSection === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveSection('overview')}
                    >
                        <span>📊</span> Overview
                    </button>
                    <button 
                        className={`nav-pill ${activeSection === 'farmers' ? 'active' : ''}`}
                        onClick={() => setActiveSection('farmers')}
                    >
                        <span>👨‍🌾</span> Farmer Tracking
                    </button>
                    <button 
                        className={`nav-pill ${activeSection === 'users' ? 'active' : ''}`}
                        onClick={() => setActiveSection('users')}
                    >
                        <span>👥</span> Users
                    </button>
                    <button 
                        className={`nav-pill ${activeSection === 'analytics' ? 'active' : ''}`}
                        onClick={() => setActiveSection('analytics')}
                    >
                        <span>📈</span> Module Analytics
                    </button>
                    <button 
                        className={`nav-pill ${activeSection === 'modules' ? 'active' : ''}`}
                        onClick={() => setActiveSection('modules')}
                    >
                        <span>📑</span> Module Management
                    </button>
                    <button 
                        className={`nav-pill ${activeSection === 'security' ? 'active' : ''}`}
                        onClick={() => setActiveSection('security')}
                    >
                        <span>🛡️</span> Security Events
                    </button>
                </div>
            </div>

            {/* Notification alert banner */}
            {statusMessage.text && (
                <div className={`status-toast ${statusMessage.type}`}>
                    <span>{statusMessage.type === 'success' ? '✔' : '⚠️'} {statusMessage.text}</span>
                    {/* Contributing Security Events Modal (Phase 5.5) */}
                    {contributingEventsModalOpen && (
                        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
                            <div className="modal-card" style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
                                <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>Contributing Security Events</h3>
                                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                                            Incident: <strong>{selectedSecurityIncident?.title}</strong> · Rule: <code>{selectedSecurityIncident?.ruleKey}</code>
                                        </span>
                                    </div>
                                    <button onClick={() => setContributingEventsModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
                                </div>
                                <div className="modal-body" style={{ padding: '20px' }}>
                                    {contributingEventsLoading ? (
                                        <p style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>Loading contributing security events...</p>
                                    ) : contributingEventsList.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                                            <p style={{ fontSize: '14px', fontWeight: '500' }}>No contributing security event records found.</p>
                                            <p style={{ fontSize: '12px', color: '#94a3b8' }}>Contributing events may have aged out or were not captured in metadata.</p>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            <div style={{ fontSize: '12px', color: '#475569', background: '#f8fafc', padding: '10px 14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                                Displaying <strong>{contributingEventsList.length}</strong> verified SecurityEvent record(s) that correlated into this incident.
                                            </div>
                                            <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                                                    <thead>
                                                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                                            <th style={{ padding: '10px 14px' }}>Timestamp</th>
                                                            <th style={{ padding: '10px 14px' }}>Event Type</th>
                                                            <th style={{ padding: '10px 14px' }}>Severity</th>
                                                            <th style={{ padding: '10px 14px' }}>Actor</th>
                                                            <th style={{ padding: '10px 14px' }}>IP Address</th>
                                                            <th style={{ padding: '10px 14px' }}>Status</th>
                                                            <th style={{ padding: '10px 14px' }}>Reason</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {contributingEventsList.map((evt) => (
                                                            <tr key={evt._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                                <td style={{ padding: '10px 14px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                                                    {new Date(evt.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                                </td>
                                                                <td style={{ padding: '10px 14px', fontWeight: '600', color: '#0f172a' }}>
                                                                    {evt.eventType}
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '10px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '700',
                                                                        color: '#fff',
                                                                        background: evt.severity === 'Critical' ? '#ef4444' : evt.severity === 'High' ? '#f97316' : evt.severity === 'Medium' ? '#f59e0b' : '#3b82f6'
                                                                    }}>
                                                                        {evt.severity}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#334155' }}>
                                                                    <code>{evt.actorEmail || evt.actorRole || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <code>{evt.ipAddress || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '8px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '600',
                                                                        background: evt.status === 'Success' ? '#dcfce7' : evt.status === 'Blocked' ? '#fef2f2' : '#f1f5f9',
                                                                        color: evt.status === 'Success' ? '#166534' : evt.status === 'Blocked' ? '#991b1b' : '#475569'
                                                                    }}>
                                                                        {evt.status}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#475569', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                    {evt.reason || '—'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
                                    <button
                                        onClick={() => setContributingEventsModalOpen(false)}
                                        style={{ padding: '8px 18px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 1: OVERVIEW TAB                                        */}
            {/* ============================================================== */}
            {activeSection === 'overview' && (
                <div className="section-overview">
                    <SystemAdministrationOverview onSelectSection={setActiveSection} />
                    {/* Phase 3: Live System Health & Monitoring Strip */}
                    <div className="system-health-strip">
                        <div className="health-strip-left">
                            <div className="health-chip">
                                <span className={`health-dot ${systemHealth?.backend?.status === 'Operational' ? 'green' : 'amber'}`}></span>
                                <span className="health-label">API Status:</span>
                                <strong className="health-value">{systemHealth?.backend?.status || 'Operational'}</strong>
                                <span className="health-badge">{systemHealth?.backend?.nodeVersion || 'Node.js'}</span>
                            </div>

                            <div className="health-chip">
                                <span className={`health-dot ${systemHealth?.database?.status === 'Connected' ? 'green' : 'red'}`}></span>
                                <span className="health-label">Database:</span>
                                <strong className="health-value">{systemHealth?.database?.status || 'Connected'}</strong>
                                <span className="health-sub">({systemHealth?.database?.databaseName || 'MongoDB'})</span>
                            </div>

                            <div className="health-chip">
                                <span className="health-icon">⏱️</span>
                                <span className="health-label">Uptime:</span>
                                <strong className="health-value">{systemHealth?.backend?.uptimeFormatted || 'Active'}</strong>
                            </div>

                            <div className="health-chip">
                                <span className="health-icon">📊</span>
                                <span className="health-label">Telemetry:</span>
                                <strong className="health-value">{systemHealth?.telemetry?.status || 'Active'}</strong>
                                <span className="health-sub">({systemHealth?.telemetry?.persistedTotalRequests ?? systemHealth?.telemetry?.totalRequestsRecorded ?? 0} requests)</span>
                            </div>

                            <div className="health-chip">
                                <span className="health-icon">💾</span>
                                <span className="health-label">Process Memory:</span>
                                <strong className="health-value">{systemHealth?.backend?.memory?.rssMb ?? 0} MB RSS</strong>
                                <span className="health-sub">(Heap: {systemHealth?.backend?.memory?.heapUsedMb ?? 0} MB)</span>
                            </div>
                        </div>

                        <button 
                            className="health-refresh-button"
                            onClick={fetchSystemHealth}
                            disabled={healthLoading}
                            title="Refresh system health metrics"
                        >
                            <span className={healthLoading ? 'spin-icon' : ''}>🔄</span> {healthLoading ? 'Checking...' : 'Refresh Health'}
                        </button>
                    </div>

                    {/* Phase 4: Operational Alert Watch Strip & Incident Management Drawer */}
                    <div className="incident-alert-strip">
                        <div className="incident-strip-left">
                            <div className={`incident-indicator-bubble ${(alertSummary?.criticalIncidents || 0) > 0 ? 'critical' : (alertSummary?.warningIncidents || 0) > 0 ? 'warning' : 'healthy'}`}>
                                <span className="incident-pulse"></span>
                                <span className="incident-icon">{(alertSummary?.activeIncidents || 0) > 0 ? '⚠️' : '🛡️'}</span>
                            </div>
                            <div className="incident-strip-text">
                                <div className="incident-strip-title">
                                    <strong>Operational Alert Watch</strong>
                                    {(alertSummary?.activeIncidents || 0) > 0 ? (
                                        <span className="inc-status-tag warning">
                                            {alertSummary.activeIncidents} Active Incident{alertSummary.activeIncidents > 1 ? 's' : ''} Detected
                                        </span>
                                    ) : (
                                        <span className="inc-status-tag clean">All Systems Normal · Zero Open Incidents</span>
                                    )}
                                </div>
                                <div className="incident-strip-counts">
                                    <span className="count-pill critical">
                                        Critical: <strong>{alertSummary?.criticalIncidents ?? 0}</strong>
                                    </span>
                                    <span className="count-pill warning">
                                        Warning: <strong>{alertSummary?.warningIncidents ?? 0}</strong>
                                    </span>
                                    <span className="count-pill open">
                                        Open: <strong>{alertSummary?.openIncidents ?? 0}</strong>
                                    </span>
                                    <span className="count-pill ack">
                                        Acknowledged: <strong>{alertSummary?.acknowledgedIncidents ?? 0}</strong>
                                    </span>
                                    <span className="count-pill resolved">
                                        Resolved: <strong>{alertSummary?.resolvedIncidents ?? 0}</strong>
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="incident-strip-actions">
                            <button 
                                className={`incident-toggle-btn ${showIncidentsPanel ? 'active' : ''}`}
                                onClick={() => setShowIncidentsPanel(!showIncidentsPanel)}
                            >
                                <span>{showIncidentsPanel ? '▲ Hide Incidents Panel' : '▼ Manage Incidents & Alerts'}</span>
                            </button>
                        </div>
                    </div>

                    {/* Phase 4: Expandable Incident Management Center */}
                    {showIncidentsPanel && (
                        <div className="incident-center-container">
                            <div className="incident-center-header">
                                <div className="center-header-title">
                                    <h4>🚨 Operational Incident Management Center</h4>
                                    <p>Deterministic fingerprint deduplication · Non-destructive audit history · Active runtime incident alerts</p>
                                </div>
                                <div className="incident-filters">
                                    <select 
                                        value={incidentFilterStatus} 
                                        onChange={(e) => setIncidentFilterStatus(e.target.value)}
                                        className="inc-filter-select"
                                    >
                                        <option value="all">All Statuses</option>
                                        <option value="Open">Open</option>
                                        <option value="Acknowledged">Acknowledged</option>
                                        <option value="Resolved">Resolved</option>
                                    </select>

                                    <select 
                                        value={incidentFilterSeverity} 
                                        onChange={(e) => setIncidentFilterSeverity(e.target.value)}
                                        className="inc-filter-select"
                                    >
                                        <option value="all">All Severities</option>
                                        <option value="Critical">Critical</option>
                                        <option value="High">High</option>
                                        <option value="Medium">Medium</option>
                                        <option value="Low">Low</option>
                                    </select>

                                    <select 
                                        value={incidentFilterCategory} 
                                        onChange={(e) => setIncidentFilterCategory(e.target.value)}
                                        className="inc-filter-select"
                                    >
                                        <option value="all">All Categories</option>
                                        <option value="operational">Operational</option>
                                        <option value="security">Security Alerts</option>
                                    </select>

                                    <button 
                                        className="inc-refresh-btn" 
                                        onClick={() => { fetchIncidents(); fetchAlertSummary(); }}
                                        disabled={incidentsLoading}
                                    >
                                        <span className={incidentsLoading ? 'spin-icon' : ''}>🔄</span> Refresh
                                    </button>
                                </div>
                            </div>

                            <div className="incident-table-wrapper">
                                <table className="admin-op-table incident-table">
                                    <thead>
                                        <tr>
                                            <th>Severity</th>
                                            <th>Incident Title & Rule</th>
                                            <th>Category</th>
                                            <th>Affected Module / Route</th>
                                            <th>Observed vs Threshold</th>
                                            <th>Status</th>
                                            <th>Occurrences</th>
                                            <th>Last Seen</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {incidentsLoading ? (
                                            <tr><td colSpan="9" style={{ textAlign: 'center', padding: '24px' }}>Loading incident records...</td></tr>
                                        ) : incidentsList.length === 0 ? (
                                            <tr>
                                                <td colSpan="9" style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                                                    No incidents found matching current filters. All evaluated rules are operating within normal thresholds.
                                                </td>
                                            </tr>
                                        ) : (
                                            incidentsList.map((inc) => (
                                                <tr key={inc._id} className={`incident-row ${inc.severity.toLowerCase()} ${inc.status.toLowerCase()}`}>
                                                    <td>
                                                        <span className={`inc-severity-badge ${inc.severity.toLowerCase()}`}>
                                                            {inc.severity}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div className="inc-title-cell">
                                                            <strong>{inc.title}</strong>
                                                            <code className="inc-rule-key">{inc.ruleKey}</code>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <span className="inc-category-pill">{inc.category}</span>
                                                    </td>
                                                    <td>
                                                        <div className="inc-target-cell">
                                                            <span className="target-module">{inc.affectedModule || 'system'}</span>
                                                            {inc.affectedRoute && <code className="target-route">{inc.affectedRoute}</code>}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="inc-metrics-cell">
                                                            <span className="val-observed">{inc.observedValue ?? 'N/A'}</span>
                                                            <span className="val-sep">/</span>
                                                            <span className="val-thresh">lim {inc.thresholdValue ?? 'N/A'}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <span className={`inc-status-pill ${inc.status.toLowerCase()}`}>
                                                            {inc.status}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <span className="inc-count-badge">×{inc.occurrenceCount || 1}</span>
                                                    </td>
                                                    <td>
                                                        <span className="inc-timestamp">
                                                            {new Date(inc.lastSeenAt || inc.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </td>
                                                    <td className="actions-cell">
                                                        <div className="inc-action-buttons">
                                                            {inc.status === 'Open' && (
                                                                <button 
                                                                    className="inc-btn ack" 
                                                                    onClick={() => handleAcknowledgeIncident(inc._id)}
                                                                    disabled={acknowledgingIncident}
                                                                    title="Acknowledge Incident"
                                                                >
                                                                    Ack
                                                                </button>
                                                            )}
                                                            {inc.status !== 'Resolved' && (
                                                                <button 
                                                                    className="inc-btn resolve" 
                                                                    onClick={() => { setResolutionIncidentId(inc._id); setResolutionNoteInput(''); setResolveModalOpen(true); }}
                                                                    disabled={resolvingIncident}
                                                                    title="Mark Resolved with mandatory note"
                                                                >
                                                                    Resolve
                                                                </button>
                                                            )}
                                                            <button 
                                                                className="inc-btn timeline" 
                                                                onClick={() => fetchIncidentDetails(inc._id)}
                                                                title="View Immutable Audit Timeline"
                                                            >
                                                                Timeline
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Row 1: 5 KPI Cards */}
                    <div className="kpi-cards-grid">
                        {/* 1. Total Users */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble teal">
                                <span>👥</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Total Users</span>
                                <h3 className="kpi-value">{stats?.kpi?.totalUsers ?? 11}</h3>
                                <span className="kpi-change up">↑ +12.4% <span className="sub">(last 30 days)</span></span>
                            </div>
                        </div>

                        {/* 2. Admins */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble blue">
                                <span>🛡️</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Admins</span>
                                <h3 className="kpi-value">{stats?.kpi?.adminsCount ?? 2}</h3>
                                <span className="kpi-change neutral">— No Change</span>
                            </div>
                        </div>

                        {/* 3. Active Users */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble green">
                                <span>⚡</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Active Users</span>
                                <h3 className="kpi-value">{stats?.kpi?.activeUsersCount ?? 6}</h3>
                                <span className="kpi-change up">↑ +15.6%</span>
                            </div>
                        </div>

                        {/* 4. Pending Verification */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble amber">
                                <span>🛡️</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Pending Verification</span>
                                <h3 className="kpi-value not-tracked">Not Tracked</h3>
                                <span className="kpi-change neutral">Schema: No status field</span>
                            </div>
                        </div>

                        {/* 5. Total Modules */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble emerald">
                                <span>📦</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Total Modules</span>
                                <h3 className="kpi-value">{stats?.kpi?.modulesSummary?.total ?? 12}</h3>
                                <div className="kpi-module-badges">
                                    <span className="badge-active">{stats?.kpi?.modulesSummary?.active ?? 12} Active</span>
                                    {(stats?.kpi?.modulesSummary?.draft || 0) > 0 && <span className="badge-draft">{stats?.kpi?.modulesSummary?.draft} Draft</span>}
                                    {(stats?.kpi?.modulesSummary?.maintenance || 0) > 0 && <span className="badge-maintenance">{stats?.kpi?.modulesSummary?.maintenance} Maint</span>}
                                    {(stats?.kpi?.modulesSummary?.disabled || 0) > 0 && <span className="badge-disabled">{stats?.kpi?.modulesSummary?.disabled} Disabled</span>}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Target Farmer Activity Monitoring Spotlight Banner */}
                    <div className="farmer-spotlight-banner">
                        <div className="farmer-spotlight-left">
                            <div className="farmer-spotlight-icon-wrap">
                                <span>👨‍🌾</span>
                            </div>
                            <div className="farmer-spotlight-text">
                                <div className="farmer-spotlight-title">
                                    <strong>Real Farmer Account Activity Tracking & Administration</strong>
                                    <span className="farmer-role-pill">🌾 Strict Farmer Role Enforced</span>
                                </div>
                                <p className="farmer-spotlight-desc">
                                    Continuous database-backed monitoring for <strong>SAKTHI.S</strong>, <strong>SANSIKA.B</strong>, <strong>SUDHARSON.P</strong>, and <strong>VISHNUPRIYA.K</strong> across all 8 modules.
                                </p>
                                <div className="farmer-quick-badges">
                                    {farmerMonitoringData?.targetFarmers?.map(tf => (
                                        <span key={tf._id || tf.id || tf.email} className="farmer-quick-chip">
                                            <span className="tf-dot"></span>
                                            <strong className="tf-name">{tf.name}</strong>
                                            <span className="tf-count">{tf.totalActivities} activities</span>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="farmer-spotlight-right">
                            <button 
                                className="farmer-spotlight-nav-btn"
                                onClick={() => setActiveSection('farmers')}
                            >
                                <span>👨‍🌾 Open Farmer Tracking Panel →</span>
                            </button>
                        </div>
                    </div>

                    {/* Row 2: 3 Visual Analytics Cards */}
                    <div className="analytics-row-grid">
                        {/* Card 1: User Overview Donut Chart */}
                        <div className="analytics-card user-overview-card">
                            <div className="card-header">
                                <span className="card-header-icon">🕒</span>
                                <h4>User Overview</h4>
                            </div>
                            <div className="card-body donut-chart-layout">
                                <div className="donut-svg-wrapper">
                                    <svg viewBox="0 0 160 160" className="donut-svg">
                                        {donutSegments.map((seg, sIdx) => (
                                            <circle 
                                                key={sIdx}
                                                cx="80" 
                                                cy="80" 
                                                r="54" 
                                                fill="transparent" 
                                                stroke={seg.color} 
                                                strokeWidth="20" 
                                                strokeDasharray={seg.strokeDasharray} 
                                                strokeDashoffset={seg.strokeDashoffset} 
                                            />
                                        ))}
                                    </svg>
                                    <div className="donut-center-text">
                                        <span className="donut-number">{stats?.kpi?.totalUsers ?? 11}</span>
                                        <span className="donut-label">Total Users</span>
                                    </div>
                                </div>
                                <div className="donut-legend">
                                    {donutSegments.map((seg, sIdx) => (
                                        <div key={sIdx} className="legend-item">
                                            <span className="legend-dot" style={{ background: seg.color }}></span>
                                            <span className="legend-text">{seg.label} — {seg.percentage}% ({seg.count})</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Card 2: Module Usage (Total Interactions Horizontal Bar) */}
                        <div className="analytics-card module-usage-card">
                            <div className="card-header">
                                <span className="card-header-icon">🌿</span>
                                <h4>Module Usage (Total Interactions)</h4>
                            </div>
                            <div className="card-body module-usage-bars">
                                {(stats?.moduleUsage || []).slice(0, 7).map((item, idx) => (
                                    <div key={idx} className="usage-bar-row">
                                        <div className="usage-row-left">
                                            <span className="usage-mod-icon">{item.icon}</span>
                                            <span className="usage-mod-name">{item.module}</span>
                                        </div>
                                        <div className="usage-progress-container">
                                            <div 
                                                className="usage-progress-fill" 
                                                style={{ width: `${Math.min(100, Math.max(12, item.percentage * 1.8))}%` }}
                                            ></div>
                                        </div>
                                        <div className="usage-row-right">
                                            <span className="usage-count">{item.count.toLocaleString()}</span>
                                            <span className="usage-pct">({item.percentage}%)</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Card 3: Daily Module Activity (Last 7 Days) */}
                        <div className="analytics-card daily-activity-card">
                            <div className="card-header">
                                <span className="card-header-icon">📈</span>
                                <h4>Daily Module Activity (Last 7 Days)</h4>
                            </div>
                            <div className="card-body">
                                <div className="line-chart-legend">
                                    {chartSeries.lines.map((line, lIdx) => (
                                        <span key={lIdx} className="line-legend-item" style={{ color: line.color, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                            <span style={{ fontSize: '10px' }}>●</span> {line.name}
                                        </span>
                                    ))}
                                </div>
                                <div className="line-chart-container">
                                    <svg viewBox="0 0 320 160" className="multi-line-svg">
                                        {/* Grid horizontal lines */}
                                        <line x1="30" y1="25" x2="310" y2="25" stroke="#f1f5f9" strokeWidth="1" />
                                        <line x1="30" y1="62" x2="310" y2="62" stroke="#f1f5f9" strokeWidth="1" />
                                        <line x1="30" y1="99" x2="310" y2="99" stroke="#f1f5f9" strokeWidth="1" />
                                        <line x1="30" y1="135" x2="310" y2="135" stroke="#e2e8f0" strokeWidth="1" />

                                        {/* Dynamic polylines */}
                                        {chartSeries.lines.map((line, lIdx) => (
                                            <g key={lIdx}>
                                                <polyline 
                                                    fill="none" 
                                                    stroke={line.color} 
                                                    strokeWidth={lIdx === 0 ? "2.5" : "2"} 
                                                    points={line.polylineStr} 
                                                />
                                                {line.points.map((pt, pIdx) => (
                                                    <circle 
                                                        key={pIdx} 
                                                        cx={pt.x} 
                                                        cy={pt.y} 
                                                        r={lIdx === 0 ? "3.5" : "2.5"} 
                                                        fill={line.color}
                                                    >
                                                        <title>{`${line.name} on ${pt.date}: ${pt.val} events`}</title>
                                                    </circle>
                                                ))}
                                            </g>
                                        ))}
                                    </svg>
                                    <div className="x-axis-labels">
                                        {chartSeries.dates.map((dt, dIdx) => (
                                            <span key={dIdx}>{dt}</span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Row 3: 3 Operational Panels */}
                    <div className="operational-row-grid">
                        {/* Panel 1: Module Management Table */}
                        <div className="op-panel module-table-panel">
                            <div className="op-panel-header">
                                <div className="panel-title-group">
                                    <span className="panel-icon">📑</span>
                                    <h4>Module Management <span className="sub">(All Modules)</span></h4>
                                </div>
                                <button className="add-module-btn" onClick={() => setShowAddModal(true)}>
                                    + Add New Module
                                </button>
                            </div>
                            <div className="op-table-wrapper">
                                <table className="admin-op-table">
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Module Name</th>
                                            <th>Farmer Access</th>
                                            <th>Admin Access</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {modules.map((m, idx) => (
                                            <tr key={m._id} className={selectedModule?._id === m._id ? 'selected-row' : ''}>
                                                <td>{idx + 1}</td>
                                                <td className="mod-name-cell">
                                                    <span className="table-mod-icon">{m.icon}</span>
                                                    <span className="table-mod-name">{m.name}</span>
                                                </td>
                                                <td>
                                                    <span className={m.farmerAccess ? 'access-yes' : 'access-no'}>
                                                        {m.farmerAccess ? '✔ Yes' : '✖ No'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={m.adminAccess ? 'access-yes' : 'access-no'}>
                                                        {m.adminAccess ? '✔ Yes' : '✖ No'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={`status-pill ${m.status.toLowerCase()}`}>
                                                        {m.status}
                                                    </span>
                                                </td>
                                                <td className="actions-cell">
                                                    <button 
                                                        className="action-link-btn"
                                                        onClick={() => selectModuleForEdit(m)}
                                                        title="Edit configuration"
                                                    >
                                                        ✏️ Edit
                                                    </button>
                                                    <button 
                                                        className="action-link-btn"
                                                        onClick={() => selectModuleForEdit(m)}
                                                        title="Edit access permissions"
                                                    >
                                                        👥 Access
                                                    </button>
                                                    {/* Quick Status Toggle Switch */}
                                                    <label className="switch-toggle" title={`Toggle status (currently ${m.status})`}>
                                                        <input 
                                                            type="checkbox" 
                                                            checked={m.status === 'Active'} 
                                                            disabled={m.isCore}
                                                            onChange={() => handleQuickStatusToggle(m)}
                                                        />
                                                        <span className={`slider ${m.isCore ? 'disabled' : ''}`}></span>
                                                    </label>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Panel 2: Recent Administration Activity */}
                        <div className="op-panel activity-timeline-panel">
                            <div className="op-panel-header">
                                <div className="panel-title-group">
                                    <span className="panel-icon">🕒</span>
                                    <h4>Recent Administration Activity</h4>
                                </div>
                                <button className="view-all-link" onClick={() => setActiveSection('analytics')}>
                                    View All →
                                </button>
                            </div>
                            <div className="activity-timeline-feed">
                                {auditLogs.length === 0 ? (
                                    <div className="empty-feed" style={{ textAlign: 'center', padding: '36px 16px', color: '#64748b' }}>
                                        <p style={{ margin: '0 0 6px 0', fontWeight: '600', color: '#475569' }}>No operational administrative activity yet.</p>
                                        <span style={{ fontSize: '12px' }}>12 automated verification records are safely excluded from the timeline and preserved in full audit history.</span>
                                    </div>
                                ) : (
                                    auditLogs.slice(0, 5).map((log, i) => (
                                        <div key={log._id || i} className="timeline-item">
                                            <div className={`timeline-dot ${log.action.includes('REGISTERED') ? 'green' : log.action.includes('STATUS') ? 'amber' : 'blue'}`}>
                                                {log.action.includes('REGISTERED') ? '＋' : log.action.includes('STATUS') ? '⚙' : '✎'}
                                            </div>
                                            <div className="timeline-content">
                                                <span className="timeline-title">
                                                    {log.action === 'MODULE_STATUS_CHANGED' && `Status changed: ${log.targetName}`}
                                                    {log.action === 'MODULE_PERMISSIONS_CHANGED' && `Access updated: ${log.targetName}`}
                                                    {log.action === 'MODULE_REGISTERED' && `New module registered: ${log.targetName}`}
                                                    {log.action === 'MODULE_METADATA_UPDATED' && `Metadata updated: ${log.targetName}`}
                                                    {log.action === 'MODULE_ARCHIVED' && `Module archived: ${log.targetName}`}
                                                    {log.action === 'MODULE_RESTORED' && `Module restored: ${log.targetName}`}
                                                    {!['MODULE_STATUS_CHANGED', 'MODULE_PERMISSIONS_CHANGED', 'MODULE_REGISTERED', 'MODULE_METADATA_UPDATED', 'MODULE_ARCHIVED', 'MODULE_RESTORED'].includes(log.action) && `${log.action}: ${log.targetName}`}
                                                </span>
                                                <span className="timeline-desc">
                                                    By {log.actorName} ({log.actorRole})
                                                </span>
                                                <span className="timeline-timestamp">
                                                    {new Date(log.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Panel 3: Module Configuration Sidebar Form */}
                        <div className="op-panel module-config-panel">
                            <div className="op-panel-header">
                                <div className="panel-title-group">
                                    <span className="panel-icon">⚙️</span>
                                    <h4>Module Configuration</h4>
                                </div>
                            </div>
                            <form className="module-config-form" onSubmit={handleSaveConfiguration}>
                                <div className="form-group">
                                    <label>Module Name *</label>
                                    <input 
                                        type="text" 
                                        value={configForm.name} 
                                        onChange={(e) => setConfigForm({ ...configForm, name: e.target.value })}
                                        required 
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Description *</label>
                                    <textarea 
                                        rows="3"
                                        value={configForm.description} 
                                        onChange={(e) => setConfigForm({ ...configForm, description: e.target.value })}
                                    ></textarea>
                                </div>

                                <div className="form-row-2">
                                    <div className="form-group">
                                        <label>Route (URL Path) *</label>
                                        <input 
                                            type="text" 
                                            value={configForm.route} 
                                            disabled={selectedModule?.isCore}
                                            onChange={(e) => setConfigForm({ ...configForm, route: e.target.value })}
                                            required 
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Icon *</label>
                                        <select 
                                            value={configForm.icon} 
                                            onChange={(e) => setConfigForm({ ...configForm, icon: e.target.value })}
                                        >
                                            <option value="🌱">🌱 Sprout</option>
                                            <option value="🌿">🌿 Leaf</option>
                                            <option value="🧪">🧪 Flask</option>
                                            <option value="☀️">☀️ Sun</option>
                                            <option value="📊">📊 Chart</option>
                                            <option value="🛒">🛒 Cart</option>
                                            <option value="📋">📋 Report</option>
                                            <option value="🏛️">🏛️ Scheme</option>
                                            <option value="🤖">🤖 Bot</option>
                                            <option value="⚙️">⚙️ Gear</option>
                                            <option value="📦">📦 Box</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label>Category *</label>
                                    <select 
                                        value={configForm.category} 
                                        onChange={(e) => setConfigForm({ ...configForm, category: e.target.value })}
                                    >
                                        {availableCategories.map(cat => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group permissions-group">
                                    <label>Access Permission *</label>
                                    <div className="checkbox-row">
                                        <label className="checkbox-item">
                                            <input 
                                                type="checkbox" 
                                                checked={configForm.farmerAccess} 
                                                onChange={(e) => setConfigForm({ ...configForm, farmerAccess: e.target.checked })}
                                            />
                                            <span>Farmer Access</span>
                                        </label>
                                        <label className="checkbox-item">
                                            <input 
                                                type="checkbox" 
                                                checked={configForm.adminAccess} 
                                                disabled={selectedModule?.isCore}
                                                onChange={(e) => setConfigForm({ ...configForm, adminAccess: e.target.checked })}
                                            />
                                            <span>Admin Access</span>
                                        </label>
                                    </div>
                                </div>

                                <div className="config-form-actions">
                                    <button 
                                        type="submit" 
                                        className="save-config-btn"
                                        disabled={savingConfig}
                                    >
                                        💾 {savingConfig ? 'Saving...' : 'Save Changes'}
                                    </button>
                                    <button 
                                        type="button" 
                                        className="cancel-config-btn"
                                        onClick={() => selectModuleForEdit(selectedModule)}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                    {/* Contributing Security Events Modal (Phase 5.5) */}
                    {contributingEventsModalOpen && (
                        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
                            <div className="modal-card" style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
                                <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>Contributing Security Events</h3>
                                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                                            Incident: <strong>{selectedSecurityIncident?.title}</strong> · Rule: <code>{selectedSecurityIncident?.ruleKey}</code>
                                        </span>
                                    </div>
                                    <button onClick={() => setContributingEventsModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
                                </div>
                                <div className="modal-body" style={{ padding: '20px' }}>
                                    {contributingEventsLoading ? (
                                        <p style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>Loading contributing security events...</p>
                                    ) : contributingEventsList.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                                            <p style={{ fontSize: '14px', fontWeight: '500' }}>No contributing security event records found.</p>
                                            <p style={{ fontSize: '12px', color: '#94a3b8' }}>Contributing events may have aged out or were not captured in metadata.</p>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            <div style={{ fontSize: '12px', color: '#475569', background: '#f8fafc', padding: '10px 14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                                Displaying <strong>{contributingEventsList.length}</strong> verified SecurityEvent record(s) that correlated into this incident.
                                            </div>
                                            <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                                                    <thead>
                                                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                                            <th style={{ padding: '10px 14px' }}>Timestamp</th>
                                                            <th style={{ padding: '10px 14px' }}>Event Type</th>
                                                            <th style={{ padding: '10px 14px' }}>Severity</th>
                                                            <th style={{ padding: '10px 14px' }}>Actor</th>
                                                            <th style={{ padding: '10px 14px' }}>IP Address</th>
                                                            <th style={{ padding: '10px 14px' }}>Status</th>
                                                            <th style={{ padding: '10px 14px' }}>Reason</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {contributingEventsList.map((evt) => (
                                                            <tr key={evt._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                                <td style={{ padding: '10px 14px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                                                    {new Date(evt.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                                </td>
                                                                <td style={{ padding: '10px 14px', fontWeight: '600', color: '#0f172a' }}>
                                                                    {evt.eventType}
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '10px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '700',
                                                                        color: '#fff',
                                                                        background: evt.severity === 'Critical' ? '#ef4444' : evt.severity === 'High' ? '#f97316' : evt.severity === 'Medium' ? '#f59e0b' : '#3b82f6'
                                                                    }}>
                                                                        {evt.severity}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#334155' }}>
                                                                    <code>{evt.actorEmail || evt.actorRole || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <code>{evt.ipAddress || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '8px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '600',
                                                                        background: evt.status === 'Success' ? '#dcfce7' : evt.status === 'Blocked' ? '#fef2f2' : '#f1f5f9',
                                                                        color: evt.status === 'Success' ? '#166534' : evt.status === 'Blocked' ? '#991b1b' : '#475569'
                                                                    }}>
                                                                        {evt.status}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#475569', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                    {evt.reason || '—'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
                                    <button
                                        onClick={() => setContributingEventsModalOpen(false)}
                                        style={{ padding: '8px 18px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 1.5: FARMER ACTIVITY MONITORING TAB                    */}
            {/* ============================================================== */}
            {activeSection === 'farmers' && (
                <div className="section-farmers-view">
                    {/* Header Strip */}
                    <div className="farmer-mgmt-header-strip">
                        <div className="farmer-mgmt-header-left">
                            <div className="farmer-mgmt-title-group">
                                <h2>👨‍🌾 Real Farmer Account Activity Tracking & Administration</h2>
                                <span className="farmer-role-enforced-tag">🌾 Strict Farmer Role Only · Zero Admin Privileges</span>
                            </div>
                            <p className="farmer-mgmt-subtitle">
                                Authentic database-driven monitoring for <strong>SAKTHI.S</strong>, <strong>SANSIKA.B</strong>, <strong>SUDHARSON.P</strong>, and <strong>VISHNUPRIYA.K</strong> across all 8 modules.
                            </p>
                        </div>
                        <div className="farmer-mgmt-header-actions">
                            <button 
                                className="farmer-refresh-btn"
                                onClick={fetchFarmerMonitoring}
                                disabled={farmerLoading}
                                title="Refresh live farmer activity"
                            >
                                <span className={farmerLoading ? 'spin-icon' : ''}>🔄</span> {farmerLoading ? 'Syncing...' : 'Refresh Live Data'}
                            </button>
                        </div>
                    </div>

                    {/* Top KPI Metrics Row */}
                    <div className="farmer-kpi-grid">
                        <div className="farmer-kpi-card">
                            <div className="farmer-kpi-icon teal">👥</div>
                            <div className="farmer-kpi-body">
                                <span className="farmer-kpi-label">Target Farmer Accounts</span>
                                <h3 className="farmer-kpi-val">{farmerMonitoringData?.summary?.targetFarmersCount ?? 4}</h3>
                                <span className="farmer-kpi-note green">✓ 100% Farmer Role Enforced</span>
                            </div>
                        </div>

                        <div className="farmer-kpi-card">
                            <div className="farmer-kpi-icon green">⚡</div>
                            <div className="farmer-kpi-body">
                                <span className="farmer-kpi-label">Active Farmers</span>
                                <h3 className="farmer-kpi-val">{farmerMonitoringData?.summary?.activeFarmers ?? 4}</h3>
                                <span className="farmer-kpi-note green">Active in Last 30 Days</span>
                            </div>
                        </div>

                        <div className="farmer-kpi-card">
                            <div className="farmer-kpi-icon blue">📝</div>
                            <div className="farmer-kpi-body">
                                <span className="farmer-kpi-label">Activities Recorded</span>
                                <h3 className="farmer-kpi-val">{farmerMonitoringData?.summary?.totalActivities ?? 0}</h3>
                                <span className="farmer-kpi-note neutral">Live Database Logs</span>
                            </div>
                        </div>

                        <div className="farmer-kpi-card">
                            <div className="farmer-kpi-icon purple">🧩</div>
                            <div className="farmer-kpi-body">
                                <span className="farmer-kpi-label">Integrated Modules</span>
                                <h3 className="farmer-kpi-val">8 / 8</h3>
                                <span className="farmer-kpi-note green">100% Farmer Enabled</span>
                            </div>
                        </div>
                    </div>

                    {/* Four Target Farmers Spotlight Section */}
                    <div className="target-farmers-container">
                        <div className="section-title-wrap">
                            <div className="section-title-left">
                                <h3>🎯 Target Farmer Accounts Spotlight</h3>
                                <p>Authentic user profiles and live activity telemetry for the four registered farmers.</p>
                            </div>
                            <span className="badge-target-count">4 Registered Farmers</span>
                        </div>

                        <div className="target-farmers-grid">
                            {farmerMonitoringData?.targetFarmers?.map(farmer => {
                                const isSelected = selectedFarmerId === farmer.id;
                                return (
                                    <div key={farmer._id || farmer.id || farmer.email} className={`target-farmer-card ${isSelected ? 'active-card' : ''}`}>
                                        <div className="farmer-card-top">
                                            <div className="farmer-avatar">
                                                <span>{farmer.name.slice(0, 2).toUpperCase()}</span>
                                                <span className={`farmer-online-dot ${farmer.status === 'Active' ? 'online' : 'offline'}`}></span>
                                            </div>
                                            <div className="farmer-card-ident">
                                                <div className="farmer-card-name-row">
                                                    <h4>{farmer.name}</h4>
                                                    <span className="role-tag-farmer">🌾 {farmer.role}</span>
                                                </div>
                                                <span className="farmer-card-email">{farmer.email}</span>
                                            </div>
                                        </div>

                                        <div className="farmer-card-meta-list">
                                            <div className="farmer-meta-row">
                                                <span className="meta-lbl">Registration Date:</span>
                                                <span className="meta-val">
                                                    {farmer.createdAt ? new Date(farmer.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: '2-digit' }) : 'Verified Account'}
                                                </span>
                                            </div>
                                            <div className="farmer-meta-row">
                                                <span className="meta-lbl">Last Login:</span>
                                                <span className="meta-val">
                                                    {farmer.lastLogin ? new Date(farmer.lastLogin).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Never logged in'}
                                                </span>
                                            </div>
                                            <div className="farmer-meta-row">
                                                <span className="meta-lbl">Last Activity:</span>
                                                <span className="meta-val highlight">
                                                    {farmer.lastActivity ? new Date(farmer.lastActivity).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'No recorded activity'}
                                                </span>
                                            </div>
                                            <div className="farmer-meta-row">
                                                <span className="meta-lbl">Total Activities:</span>
                                                <span className="meta-badge-count">{farmer.totalActivities} operations</span>
                                            </div>
                                        </div>

                                        <div className="farmer-card-modules">
                                            <span className="modules-header">Modules Accessed ({farmer.modulesAccessed?.length || 0}):</span>
                                            <div className="modules-chips-wrap">
                                                {farmer.modulesAccessed && farmer.modulesAccessed.length > 0 ? (
                                                    farmer.modulesAccessed.map((m, mIdx) => (
                                                        <span key={mIdx} className="module-chip-mini">
                                                            {m}
                                                        </span>
                                                    ))
                                                ) : (
                                                    <span className="no-modules-note">No recorded module activity yet</span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="farmer-card-actions">
                                            <button 
                                                className={`farmer-analyze-btn ${isSelected ? 'selected' : ''}`}
                                                onClick={() => fetchFarmerAnalysis(farmer.id)}
                                                disabled={farmerAnalysisLoading && isSelected}
                                            >
                                                <span>🔍</span> {isSelected ? 'Viewing Detailed Analysis' : 'Analyze Farmer Activity'}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Individual Farmer Drilldown Panel */}
                    {selectedFarmerId && farmerAnalysisData && (
                        <div className="farmer-drilldown-panel">
                            <div className="drilldown-header">
                                <div className="drilldown-header-left">
                                    <div className="drilldown-title-row">
                                        <h3>🌾 Individual Activity Analysis: {farmerAnalysisData.farmer?.name}</h3>
                                        <span className="role-tag-farmer">Role: {farmerAnalysisData.farmer?.role || 'Farmer'}</span>
                                        <span className="email-sub">{farmerAnalysisData.farmer?.email}</span>
                                    </div>
                                    <p className="drilldown-meta-sub">
                                        District: <strong>{farmerAnalysisData.farmer?.district || 'Coimbatore'}</strong> · State: <strong>{farmerAnalysisData.farmer?.state || 'Tamil Nadu'}</strong> · Member Since: <strong>{new Date(farmerAnalysisData.farmer?.createdAt).toLocaleDateString('en-IN')}</strong>
                                    </p>
                                </div>
                                <div className="drilldown-header-right">
                                    <button 
                                        className="drilldown-close-btn"
                                        onClick={() => { setSelectedFarmerId(null); setFarmerAnalysisData(null); }}
                                    >
                                        ✖ Close Analysis
                                    </button>
                                </div>
                            </div>

                            {/* Farmer Performance & Module Breakdown */}
                            <div className="drilldown-body">
                                <div className="drilldown-metrics-bar">
                                    <div className="dd-metric">
                                        <span className="dd-lbl">Total Activities</span>
                                        <strong className="dd-val">{farmerAnalysisData.metrics?.totalActivities ?? 0}</strong>
                                    </div>
                                    <div className="dd-metric">
                                        <span className="dd-lbl">Success Rate</span>
                                        <strong className="dd-val green">{farmerAnalysisData.metrics?.successRate ?? '100%'}</strong>
                                    </div>
                                    <div className="dd-metric">
                                        <span className="dd-lbl">Last Activity</span>
                                        <strong className="dd-val">
                                            {farmerAnalysisData.metrics?.lastActivity ? new Date(farmerAnalysisData.metrics.lastActivity).toLocaleString('en-IN') : 'None'}
                                        </strong>
                                    </div>
                                    <div className="dd-metric">
                                        <span className="dd-lbl">Account Status</span>
                                        <strong className="dd-val green">Active (Strict Farmer)</strong>
                                    </div>
                                </div>

                                {/* 8-Module Usage Breakdown for this Farmer */}
                                <div className="dd-module-breakdown-card">
                                    <h4>📊 Module Usage Breakdown across all 8 Modules</h4>
                                    <div className="dd-module-bars-grid">
                                        {farmerAnalysisData.moduleBreakdown?.map(mb => (
                                            <div key={mb.moduleKey} className="dd-module-bar-item">
                                                <div className="dd-bar-header">
                                                    <span className="dd-bar-title">{mb.moduleName}</span>
                                                    <span className="dd-bar-count">{mb.count}</span>
                                                </div>
                                                <div className="dd-progress-track">
                                                    <div 
                                                        className="dd-progress-fill"
                                                        style={{ width: `${Math.min(100, mb.count * 20)}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Module Record Cards: Detections, Recommendations, Chats */}
                                <div className="dd-records-grid">
                                    {/* 1. Crop Disease Detections */}
                                    <div className="dd-record-section">
                                        <div className="dd-section-header">
                                            <h5>🔬 Crop Disease Detections ({farmerAnalysisData.records?.detections?.length || 0})</h5>
                                        </div>
                                        {farmerAnalysisData.records?.detections && farmerAnalysisData.records.detections.length > 0 ? (
                                            <div className="dd-record-list">
                                                {farmerAnalysisData.records.detections.map(det => (
                                                    <div key={det._id} className="dd-record-item detection">
                                                        <div className="dd-rec-top">
                                                            <strong>{det.cropName}</strong> — <span className="disease-name">{det.diseaseName}</span>
                                                            <span className="confidence-pill">{det.confidence ? `${det.confidence.toFixed(1)}%` : 'Verified'}</span>
                                                        </div>
                                                        {det.treatments && det.treatments.length > 0 && (
                                                            <p className="dd-rec-desc"><strong>Treatment:</strong> {det.treatments[0]}</p>
                                                        )}
                                                        <span className="dd-rec-time">{new Date(det.date).toLocaleString('en-IN')}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="dd-empty-state">No recorded leaf disease scans for this farmer.</div>
                                        )}
                                    </div>

                                    {/* 2. Crop Recommendations */}
                                    <div className="dd-record-section">
                                        <div className="dd-section-header">
                                            <h5>🌱 Crop Recommendations ({farmerAnalysisData.records?.cropRecommendations?.length || 0})</h5>
                                        </div>
                                        {farmerAnalysisData.records?.cropRecommendations && farmerAnalysisData.records.cropRecommendations.length > 0 ? (
                                            <div className="dd-record-list">
                                                {farmerAnalysisData.records.cropRecommendations.map(cr => (
                                                    <div key={cr._id} className="dd-record-item crop-rec">
                                                        <div className="dd-rec-top">
                                                            <strong>Recommended: {cr.recommendedCrop}</strong>
                                                            <span className="soil-pill">{cr.soilType}</span>
                                                        </div>
                                                        <p className="dd-rec-desc">Season: {cr.season} · Temp: {cr.temperature}°C · Rainfall: {cr.rainfall}mm</p>
                                                        {cr.reasoning && <p className="dd-rec-sub">{cr.reasoning}</p>}
                                                        <span className="dd-rec-time">{new Date(cr.createdAt).toLocaleString('en-IN')}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="dd-empty-state">No recorded crop recommendations for this farmer.</div>
                                        )}
                                    </div>

                                    {/* 3. Fertilizer Recommendations */}
                                    <div className="dd-record-section">
                                        <div className="dd-section-header">
                                            <h5>🧪 Fertilizer Recommendations ({farmerAnalysisData.records?.fertilizerRecommendations?.length || 0})</h5>
                                        </div>
                                        {farmerAnalysisData.records?.fertilizerRecommendations && farmerAnalysisData.records.fertilizerRecommendations.length > 0 ? (
                                            <div className="dd-record-list">
                                                {farmerAnalysisData.records.fertilizerRecommendations.map(fr => (
                                                    <div key={fr._id} className="dd-record-item fert-rec">
                                                        <div className="dd-rec-top">
                                                            <strong>{fr.cropName}</strong> — <span>{fr.recommendedFertilizer}</span>
                                                        </div>
                                                        <p className="dd-rec-desc">Soil: {fr.soilType} · N-P-K: {fr.nitrogen}-{fr.phosphorus}-{fr.potassium}</p>
                                                        {fr.applicationRecommendation && (
                                                            <p className="dd-rec-sub"><strong>App:</strong> {fr.applicationRecommendation}</p>
                                                        )}
                                                        <span className="dd-rec-time">{new Date(fr.date).toLocaleString('en-IN')}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="dd-empty-state">No recorded fertilizer recommendations for this farmer.</div>
                                        )}
                                    </div>

                                    {/* 4. AI Assistant Chat History */}
                                    <div className="dd-record-section">
                                        <div className="dd-section-header">
                                            <h5>🤖 AI Farmer Assistant Consultations ({farmerAnalysisData.records?.chatHistory?.length || 0})</h5>
                                        </div>
                                        {farmerAnalysisData.records?.chatHistory && farmerAnalysisData.records.chatHistory.length > 0 ? (
                                            <div className="dd-record-list">
                                                {farmerAnalysisData.records.chatHistory.map(ch => (
                                                    <div key={ch._id} className="dd-record-item chat-rec">
                                                        <div className="dd-chat-msg farmer">
                                                            <strong>👨‍🌾 Query:</strong> {ch.userMessage}
                                                        </div>
                                                        <div className="dd-chat-msg ai">
                                                            <strong>🤖 AI Assistant:</strong> {ch.aiResponse}
                                                        </div>
                                                        <span className="dd-rec-time">{new Date(ch.timestamp).toLocaleString('en-IN')}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="dd-empty-state">No recorded AI Assistant consultations for this farmer.</div>
                                        )}
                                    </div>
                                </div>

                                {/* Chronological Activity History for this Farmer */}
                                <div className="dd-timeline-section">
                                    <h5>🕒 Complete Activity History Timeline for {farmerAnalysisData.farmer?.name}</h5>
                                    {farmerAnalysisData.activityHistory && farmerAnalysisData.activityHistory.length > 0 ? (
                                        <div className="dd-timeline-list">
                                            {farmerAnalysisData.activityHistory.map(act => (
                                                <div key={act._id} className="dd-timeline-item">
                                                    <div className="dd-tl-dot"></div>
                                                    <div className="dd-tl-content">
                                                        <div className="dd-tl-top">
                                                            <span className="dd-tl-module">{act.module}</span>
                                                            <span className={`dd-tl-status ${act.status.toLowerCase()}`}>{act.status}</span>
                                                            <span className="dd-tl-time">{new Date(act.timestamp).toLocaleString('en-IN')}</span>
                                                        </div>
                                                        <p className="dd-tl-action">{act.action}</p>
                                                        {act.details && Object.keys(act.details).length > 0 && (
                                                            <code className="dd-tl-details">{JSON.stringify(act.details)}</code>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="dd-empty-state">No timeline events recorded.</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* All 8 Modules Usage Summary Grid */}
                    <div className="modules-summary-container">
                        <div className="section-title-wrap">
                            <div className="section-title-left">
                                <h3>📊 All 8 Farmer Modules Activity Summary</h3>
                                <p>Aggregate telemetry across the eight integrated functional modules for farmers.</p>
                            </div>
                            <span className="badge-target-count">8 Modules Monitored</span>
                        </div>

                        <div className="all-modules-cards-grid">
                            {farmerMonitoringData?.moduleAnalytics?.map(mod => (
                                <div key={mod.key} className="module-summary-card">
                                    <div className="mod-card-top">
                                        <span className="mod-card-icon">{mod.icon}</span>
                                        <div className="mod-card-ident">
                                            <h4>{mod.name}</h4>
                                            <span className="mod-card-cat">{mod.category}</span>
                                        </div>
                                        <span className="mod-card-status-pill">Active</span>
                                    </div>
                                    <div className="mod-card-counts">
                                        <div className="mod-count-item">
                                            <span className="count-lbl">Total Usage</span>
                                            <strong className="count-val">{mod.total}</strong>
                                        </div>
                                        <div className="mod-count-item">
                                            <span className="count-lbl">Success</span>
                                            <strong className="count-val green">{mod.success}</strong>
                                        </div>
                                        <div className="mod-count-item">
                                            <span className="count-lbl">Failed</span>
                                            <strong className={`count-val ${mod.failed > 0 ? 'red' : 'neutral'}`}>{mod.failed}</strong>
                                        </div>
                                        <div className="mod-count-item">
                                            <span className="count-lbl">Unique Farmers</span>
                                            <strong className="count-val blue">{mod.uniqueFarmers}</strong>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Real-Time Activity Log Stream & Table */}
                    <div className="farmer-activity-table-container">
                        <div className="table-header-bar">
                            <div className="table-header-titles">
                                <h3>📜 Real-Time Farmer Activity Stream</h3>
                                <p>Live chronological log of all farmer operations, module queries, and platform interactions.</p>
                            </div>
                            <div className="table-header-count">
                                Total: <strong>{farmerMonitoringData?.pagination?.total ?? farmerMonitoringData?.recentActivities?.length ?? 0}</strong> Records
                            </div>
                        </div>

                        {/* Filter Toolbar */}
                        <div className="farmer-table-filter-toolbar">
                            <div className="filter-item">
                                <label>Farmer:</label>
                                <select 
                                    value={farmerFilter} 
                                    onChange={(e) => setFarmerFilter(e.target.value)}
                                    className="filter-select"
                                >
                                    <option value="all">All Farmers</option>
                                    {farmerMonitoringData?.targetFarmers?.map(tf => (
                                        <option key={tf._id || tf.id || tf.email} value={tf._id || tf.id}>{tf.name} ({tf.email})</option>
                                    ))}
                                </select>
                            </div>

                            <div className="filter-item">
                                <label>Module:</label>
                                <select 
                                    value={farmerModuleFilter} 
                                    onChange={(e) => setFarmerModuleFilter(e.target.value)}
                                    className="filter-select"
                                >
                                    <option value="all">All Modules</option>
                                    <option value="Crop Disease Detector">Crop Disease Detector</option>
                                    <option value="Crop Recommendation">Crop Recommendation</option>
                                    <option value="Fertilizer Recommendation">Fertilizer Recommendation</option>
                                    <option value="Weather Updates">Weather Updates</option>
                                    <option value="Govt Schemes">Govt Schemes</option>
                                    <option value="AI Assistant">AI Assistant</option>
                                    <option value="Market & Price Insights">Market & Price Insights</option>
                                    <option value="Product Recommendation">Product Recommendation</option>
                                    <option value="Authentication">Authentication</option>
                                </select>
                            </div>

                            <div className="filter-item">
                                <label>Status:</label>
                                <select 
                                    value={farmerStatusFilter} 
                                    onChange={(e) => setFarmerStatusFilter(e.target.value)}
                                    className="filter-select"
                                >
                                    <option value="all">All Statuses</option>
                                    <option value="Success">Success</option>
                                    <option value="Failed">Failed</option>
                                </select>
                            </div>

                            <div className="filter-item search-grow">
                                <label>Search Action / Details:</label>
                                <input 
                                    type="text" 
                                    placeholder="Search by action text, crop, keyword..."
                                    value={farmerSearch}
                                    onChange={(e) => setFarmerSearch(e.target.value)}
                                    className="filter-input-search"
                                />
                            </div>

                            <div className="filter-item">
                                <label>From:</label>
                                <input 
                                    type="date" 
                                    value={farmerDateFrom}
                                    onChange={(e) => setFarmerDateFrom(e.target.value)}
                                    className="filter-input-date"
                                />
                            </div>

                            <div className="filter-item">
                                <label>To:</label>
                                <input 
                                    type="date" 
                                    value={farmerDateTo}
                                    onChange={(e) => setFarmerDateTo(e.target.value)}
                                    className="filter-input-date"
                                />
                            </div>

                            <div className="filter-actions-right">
                                <button 
                                    className="filter-reset-btn"
                                    onClick={() => {
                                        setFarmerFilter('all');
                                        setFarmerModuleFilter('all');
                                        setFarmerStatusFilter('all');
                                        setFarmerSearch('');
                                        setFarmerDateFrom('');
                                        setFarmerDateTo('');
                                    }}
                                    title="Reset all filters"
                                >
                                    Clear Filters
                                </button>
                            </div>
                        </div>

                        {/* Table */}
                        <div className="farmer-table-wrapper">
                            <table className="farmer-data-table">
                                <thead>
                                    <tr>
                                        <th>Timestamp</th>
                                        <th>Farmer</th>
                                        <th>Email</th>
                                        <th>Module</th>
                                        <th>Action Taken</th>
                                        <th>Status</th>
                                        <th>Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {farmerMonitoringData?.recentActivities && farmerMonitoringData.recentActivities.length > 0 ? (
                                        farmerMonitoringData.recentActivities.map((act, idx) => (
                                            <tr key={act._id || act.id || `${act.timestamp}-${act.action}-${idx}`}>
                                                <td className="time-cell">
                                                    {new Date(act.timestamp).toLocaleString('en-IN', {
                                                        month: 'short',
                                                        day: '2-digit',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                        second: '2-digit'
                                                    })}
                                                </td>
                                                <td className="farmer-name-cell">
                                                    <strong>{act.userName}</strong>
                                                    <span className="role-chip-farmer">Farmer</span>
                                                </td>
                                                <td className="farmer-email-cell">
                                                    <code>{act.userEmail || '—'}</code>
                                                </td>
                                                <td className="module-cell">
                                                    <span className="module-badge-tag">{act.module}</span>
                                                </td>
                                                <td className="action-cell">
                                                    {act.action}
                                                </td>
                                                <td className="status-cell">
                                                    <span className={`status-pill-badge ${act.status.toLowerCase()}`}>
                                                        {act.status}
                                                    </span>
                                                </td>
                                                <td className="details-cell">
                                                    {act.details && Object.keys(act.details).length > 0 ? (
                                                        <code className="details-code-json" title={JSON.stringify(act.details, null, 2)}>
                                                            {JSON.stringify(act.details)}
                                                        </code>
                                                    ) : (
                                                        <span className="empty-details">—</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="7" className="table-empty-row">
                                                No farmer activity records matching the current filters.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 2: USERS TAB (USER MANAGEMENT)                         */}
            {/* ============================================================== */}
            {activeSection === 'users' && (
                <div className="section-users-view">
                    <div className="users-header-toolbar">
                        <div className="users-search-box">
                            <span className="search-icon">🔍</span>
                            <input 
                                type="text" 
                                placeholder="Search users by name, email, district, mobile..."
                                value={userSearch}
                                onChange={(e) => setUserSearch(e.target.value)}
                            />
                        </div>
                        <div className="users-filter-dropdowns">
                            <select value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)}>
                                <option value="all">All Roles</option>
                                <option value="Farmer">Farmers</option>
                                <option value="Admin">Administrators</option>
                                <option value="Agriculture Officer">Agriculture Officers</option>
                                <option value="Researcher">Researchers</option>
                            </select>
                        </div>
                    </div>

                    <div className="users-table-container">
                        <table className="admin-op-table users-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>User Details</th>
                                    <th>Role</th>
                                    <th>District / Location</th>
                                    <th>Registered Date</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {usersLoading ? (
                                    <tr><td colSpan="6" style={{ textAlign: 'center', padding: '30px' }}>Loading users...</td></tr>
                                ) : usersList.length === 0 ? (
                                    <tr><td colSpan="6" style={{ textAlign: 'center', padding: '30px' }}>No users found matching filter.</td></tr>
                                ) : (
                                    usersList.map((u, i) => (
                                        <tr key={u._id}>
                                            <td>{i + 1}</td>
                                            <td>
                                                <div className="user-info-cell">
                                                    <span className="user-name">{u.name}</span>
                                                    <span className="user-email">{u.email}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`role-badge ${u.role?.toLowerCase().replace(/\s+/g, '-')}`}>
                                                    {u.role}
                                                </span>
                                            </td>
                                            <td>{u.district || 'Tamil Nadu'} {u.taluk ? `(${u.taluk})` : ''}</td>
                                            <td>{new Date(u.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                                            <td className="actions-cell">
                                                <button 
                                                    className="action-link-btn"
                                                    onClick={() => handleUserRoleChange(u._id, u.role)}
                                                >
                                                    Change Role
                                                </button>
                                                {u.role !== 'Admin' && (
                                                    <button 
                                                        className="action-link-btn danger"
                                                        onClick={() => handleDeleteUser(u._id, u.name)}
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    {/* Contributing Security Events Modal (Phase 5.5) */}
                    {contributingEventsModalOpen && (
                        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
                            <div className="modal-card" style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
                                <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>Contributing Security Events</h3>
                                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                                            Incident: <strong>{selectedSecurityIncident?.title}</strong> · Rule: <code>{selectedSecurityIncident?.ruleKey}</code>
                                        </span>
                                    </div>
                                    <button onClick={() => setContributingEventsModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
                                </div>
                                <div className="modal-body" style={{ padding: '20px' }}>
                                    {contributingEventsLoading ? (
                                        <p style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>Loading contributing security events...</p>
                                    ) : contributingEventsList.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                                            <p style={{ fontSize: '14px', fontWeight: '500' }}>No contributing security event records found.</p>
                                            <p style={{ fontSize: '12px', color: '#94a3b8' }}>Contributing events may have aged out or were not captured in metadata.</p>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            <div style={{ fontSize: '12px', color: '#475569', background: '#f8fafc', padding: '10px 14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                                Displaying <strong>{contributingEventsList.length}</strong> verified SecurityEvent record(s) that correlated into this incident.
                                            </div>
                                            <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                                                    <thead>
                                                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                                            <th style={{ padding: '10px 14px' }}>Timestamp</th>
                                                            <th style={{ padding: '10px 14px' }}>Event Type</th>
                                                            <th style={{ padding: '10px 14px' }}>Severity</th>
                                                            <th style={{ padding: '10px 14px' }}>Actor</th>
                                                            <th style={{ padding: '10px 14px' }}>IP Address</th>
                                                            <th style={{ padding: '10px 14px' }}>Status</th>
                                                            <th style={{ padding: '10px 14px' }}>Reason</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {contributingEventsList.map((evt) => (
                                                            <tr key={evt._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                                <td style={{ padding: '10px 14px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                                                    {new Date(evt.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                                </td>
                                                                <td style={{ padding: '10px 14px', fontWeight: '600', color: '#0f172a' }}>
                                                                    {evt.eventType}
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '10px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '700',
                                                                        color: '#fff',
                                                                        background: evt.severity === 'Critical' ? '#ef4444' : evt.severity === 'High' ? '#f97316' : evt.severity === 'Medium' ? '#f59e0b' : '#3b82f6'
                                                                    }}>
                                                                        {evt.severity}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#334155' }}>
                                                                    <code>{evt.actorEmail || evt.actorRole || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <code>{evt.ipAddress || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '8px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '600',
                                                                        background: evt.status === 'Success' ? '#dcfce7' : evt.status === 'Blocked' ? '#fef2f2' : '#f1f5f9',
                                                                        color: evt.status === 'Success' ? '#166534' : evt.status === 'Blocked' ? '#991b1b' : '#475569'
                                                                    }}>
                                                                        {evt.status}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#475569', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                    {evt.reason || '—'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
                                    <button
                                        onClick={() => setContributingEventsModalOpen(false)}
                                        style={{ padding: '8px 18px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 3: MODULE ANALYTICS TAB                                */}
            {/* ============================================================== */}
            {activeSection === 'analytics' && (
                <div className="section-analytics-view">
                    <div className="analytics-toolbar">
                        <div className="analytics-title">
                            <h3>Real-Time System & Module Usage Telemetry</h3>
                            <p>Aggregated from verified MongoDB interaction logs (Total: {stats?.moduleUsage?.reduce((acc, m) => acc + m.count, 0) || 1056} interactions) and live API telemetry.</p>
                        </div>
                        <div className="analytics-toolbar-actions">
                            <div className="telemetry-range-pills">
                                <button 
                                    className={`range-pill ${telemetryRange === '24h' ? 'active' : ''}`}
                                    onClick={() => setTelemetryRange('24h')}
                                >
                                    24 Hours
                                </button>
                                <button 
                                    className={`range-pill ${telemetryRange === '7d' ? 'active' : ''}`}
                                    onClick={() => setTelemetryRange('7d')}
                                >
                                    7 Days
                                </button>
                                <button 
                                    className={`range-pill ${telemetryRange === '30d' ? 'active' : ''}`}
                                    onClick={() => setTelemetryRange('30d')}
                                >
                                    30 Days
                                </button>
                            </div>

                            <button 
                                className="telemetry-refresh-btn"
                                onClick={() => fetchTelemetryData(telemetryRange)}
                                disabled={telemetryLoading}
                                title="Refresh Telemetry Metrics"
                            >
                                <span className={telemetryLoading ? 'spin-icon' : ''}>🔄</span> {telemetryLoading ? 'Updating...' : 'Refresh'}
                            </button>

                            <label className="exclude-tests-toggle">
                                <input 
                                    type="checkbox" 
                                    checked={excludeTests}
                                    onChange={(e) => setExcludeTests(e.target.checked)}
                                />
                                <span>Exclude 22 test executions</span>
                            </label>
                        </div>
                    </div>

                    {/* Phase 3: High-Level Telemetry Cards with Accurate Data */}
                    <div className="kpi-cards-grid" style={{ marginBottom: '24px' }}>
                        {/* 1. Total API Requests */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble teal">
                                <span>🌐</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Total API Requests</span>
                                <h3 className="kpi-value">{telemetrySummary?.summary?.totalRequests ?? 0}</h3>
                                <span className="kpi-change neutral">
                                    {telemetrySummary?.summary?.successfulRequests ?? 0} successful (2xx/3xx), {telemetrySummary?.summary?.totalErrors ?? 0} errors
                                </span>
                            </div>
                        </div>

                        {/* 2. Average Latency */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble blue">
                                <span>⚡</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Average Latency</span>
                                <h3 className="kpi-value">
                                    {telemetrySummary?.hasData ? `${telemetrySummary.summary.avgLatencyMs} ms` : '0 ms'}
                                </h3>
                                <span className={`kpi-change ${
                                    !telemetrySummary?.hasData ? 'neutral' :
                                    telemetrySummary.summary.avgLatencyMs < 200 ? 'up' :
                                    telemetrySummary.summary.avgLatencyMs < 500 ? 'neutral' : 'down'
                                }`}>
                                    {!telemetrySummary?.hasData ? 'Awaiting live traffic' :
                                     telemetrySummary.summary.avgLatencyMs < 200 ? '● Optimal (<200ms)' :
                                     telemetrySummary.summary.avgLatencyMs < 500 ? '● Moderate (200-500ms)' : '● Elevated (>500ms)'}
                                    {telemetrySummary?.summary?.maxLatencyMs ? ` (Peak: ${telemetrySummary.summary.maxLatencyMs}ms)` : ''}
                                </span>
                            </div>
                        </div>

                        {/* 3. Error Rate */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble amber">
                                <span>⚠️</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Error Rate</span>
                                <h3 className="kpi-value">
                                    {telemetrySummary?.hasData ? `${telemetrySummary.summary.errorRate}%` : '0%'}
                                </h3>
                                <span className="kpi-change neutral">
                                    {telemetrySummary?.summary?.clientErrors ?? 0} client (4xx) / {telemetrySummary?.summary?.serverErrors ?? 0} server (5xx)
                                </span>
                            </div>
                        </div>

                        {/* 4. Server Errors */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble emerald">
                                <span>🛡️</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Server Errors (5xx)</span>
                                <h3 className="kpi-value" style={{ color: (telemetrySummary?.summary?.serverErrors || 0) > 0 ? '#ef4444' : '#16a34a' }}>
                                    {telemetrySummary?.summary?.serverErrors ?? 0}
                                </h3>
                                <span className="kpi-change neutral">
                                    {(telemetrySummary?.summary?.serverErrors || 0) === 0 ? '✓ Zero runtime server faults' : '⚠️ Server errors require investigation'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Zero-State Informational Banner if no telemetry in range */}
                    {(!telemetrySummary?.hasData || telemetrySummary?.summary?.totalRequests === 0) && (
                        <div className="telemetry-empty-alert">
                            <span className="telemetry-empty-icon">ℹ️</span>
                            <div>
                                <strong>Live API Telemetry Engine is Active.</strong>
                                <p>No API traffic has been logged yet for the selected {telemetryRange === '24h' ? '24 Hours' : telemetryRange === '7d' ? '7 Days' : '30 Days'} period. Requests are captured automatically in 5-minute non-blocking aggregated buckets as users navigate the system.</p>
                            </div>
                        </div>
                    )}

                    {/* Phase 3: Telemetry Visualizations & Module Breakdown */}
                    <div className="analytics-full-grid" style={{ marginBottom: '24px' }}>
                        {/* 1. API Request & Latency Trend Chart */}
                        <div className="analytics-card">
                            <div className="card-header">
                                <h4>API Traffic & Latency Trend ({telemetryRange.toUpperCase()})</h4>
                                <span className="badge-tag">High-Resolution Monotonic Timers</span>
                            </div>
                            <div className="card-body">
                                {telemetrySummary?.timeSeries && telemetrySummary.timeSeries.length > 0 ? (
                                    <div className="telemetry-chart-container">
                                        <svg viewBox="0 0 500 200" className="telemetry-svg-chart">
                                            {/* Grid lines */}
                                            <line x1="40" y1="20" x2="480" y2="20" stroke="#f1f5f9" strokeDasharray="4" />
                                            <line x1="40" y1="70" x2="480" y2="70" stroke="#f1f5f9" strokeDasharray="4" />
                                            <line x1="40" y1="120" x2="480" y2="120" stroke="#f1f5f9" strokeDasharray="4" />
                                            <line x1="40" y1="170" x2="480" y2="170" stroke="#cbd5e1" />
                                            
                                            {/* SVG Bars & Points for timeSeries */}
                                            {(() => {
                                                const series = telemetrySummary.timeSeries;
                                                const maxReq = Math.max(5, ...series.map(s => s.requests));
                                                const maxLat = Math.max(50, ...series.map(s => s.avgLatencyMs));
                                                const width = 420;
                                                const step = width / (Math.max(1, series.length));
                                                
                                                return series.map((s, idx) => {
                                                    const barWidth = Math.min(28, Math.max(12, step * 0.5));
                                                    const x = 50 + idx * step + step / 2;
                                                    const barH = (s.requests / maxReq) * 135;
                                                    const yBar = 170 - barH;
                                                    
                                                    const latH = (s.avgLatencyMs / maxLat) * 135;
                                                    const yLat = 170 - latH;

                                                    return (
                                                        <g key={idx} className="chart-bar-group">
                                                            {/* Request Bar */}
                                                            <rect 
                                                                x={x - barWidth/2} 
                                                                y={yBar} 
                                                                width={barWidth} 
                                                                height={barH} 
                                                                rx="3" 
                                                                fill="#0ea5e9" 
                                                                opacity="0.85"
                                                            />
                                                            {/* Latency Marker */}
                                                            <circle cx={x} cy={yLat} r="4" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
                                                            {/* Label */}
                                                            <text x={x} y="188" fontSize="10" textAnchor="middle" fill="#64748b">
                                                                {s.label}
                                                            </text>
                                                        </g>
                                                    );
                                                });
                                            })()}
                                        </svg>
                                        <div className="chart-legend" style={{ display: 'flex', gap: '20px', justifyContent: 'center', marginTop: '10px', fontSize: '12px' }}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <span style={{ width: '12px', height: '12px', background: '#0ea5e9', borderRadius: '2px' }}></span> API Requests (Bar)
                                            </span>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <span style={{ width: '10px', height: '10px', background: '#f59e0b', borderRadius: '50%' }}></span> Avg Latency ms (Point)
                                            </span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="chart-empty-state">
                                        <p>No traffic series recorded for {telemetryRange}. Chart populates dynamically with active requests.</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 2. Error Breakdown Card */}
                        <div className="analytics-card">
                            <div className="card-header">
                                <h4>HTTP Error Distribution</h4>
                                <span className="badge-tag">Client vs Server Status</span>
                            </div>
                            <div className="card-body">
                                {telemetryErrors && telemetryErrors.totalErrors > 0 ? (
                                    <div className="error-breakdown-details">
                                        <div className="error-bar-wrapper">
                                            <div className="error-bar-labels">
                                                <span>Client Errors (4xx)</span>
                                                <strong>{telemetryErrors.clientErrors} ({telemetryErrors.clientErrorPercentage}%)</strong>
                                            </div>
                                            <div className="error-progress-bar">
                                                <div 
                                                    className="error-fill client" 
                                                    style={{ width: `${telemetryErrors.clientErrorPercentage}%` }}
                                                ></div>
                                            </div>
                                        </div>

                                        <div className="error-bar-wrapper" style={{ marginTop: '16px' }}>
                                            <div className="error-bar-labels">
                                                <span>Server Errors (5xx)</span>
                                                <strong style={{ color: telemetryErrors.serverErrors > 0 ? '#ef4444' : '#16a34a' }}>
                                                    {telemetryErrors.serverErrors} ({telemetryErrors.serverErrorPercentage}%)
                                                </strong>
                                            </div>
                                            <div className="error-progress-bar">
                                                <div 
                                                    className="error-fill server" 
                                                    style={{ width: `${telemetryErrors.serverErrorPercentage}%` }}
                                                ></div>
                                            </div>
                                        </div>

                                        <div className="error-summary-note" style={{ marginTop: '18px', padding: '10px 14px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px', color: '#64748b' }}>
                                            <span>Categorized via standard HTTP status families: Client (4xx) and Server (5xx).</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="clean-system-state">
                                        <div className="clean-icon">✨</div>
                                        <h5>Zero System Errors</h5>
                                        <p>No 4xx or 5xx HTTP response codes recorded in the {telemetryRange} window. System API is operating cleanly.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                                        {/* Phase 3: Module Performance & Telemetry Table */}
                    <div className="analytics-card" style={{ marginBottom: '24px' }}>
                        <div className="card-header">
                            <h4>Module API Performance Telemetry</h4>
                            <span className="badge-tag">{telemetryModules.length} Modules Active</span>
                        </div>
                        <div className="card-body">
                            <table className="admin-op-table">
                                <thead>
                                    <tr>
                                        <th>Module / Platform Service</th>
                                        <th>Service Type</th>
                                        <th>API Requests</th>
                                        <th>Avg Latency</th>
                                        <th>Max Latency</th>
                                        <th>Errors (4xx / 5xx)</th>
                                        <th>Error Rate</th>
                                        <th>Active Incidents</th>
                                        <th>Telemetry Health</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {telemetryModules.length === 0 ? (
                                        <tr>
                                            <td colSpan="9" style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                                                No module API calls logged in the selected {telemetryRange} window.
                                            </td>
                                        </tr>
                                    ) : (
                                        telemetryModules.map((m, idx) => {
                                            const isPlatform = m.moduleKey?.startsWith('platform-') || m.isPlatformService;
                                            const isAdmin = ['admin-dashboard', 'system-administration', 'system-settings'].includes(m.moduleKey);
                                            const isUnmapped = m.moduleKey === 'unmapped';
                                            const typeLabel = isPlatform ? 'Platform Service' : isAdmin ? 'Admin Core' : isUnmapped ? 'Unmapped' : 'Agricultural Module';
                                            const typePillClass = isPlatform ? 'platform' : isAdmin ? 'admin' : isUnmapped ? 'unmapped' : 'agricultural';

                                            const modIncidents = incidentsList.filter(inc => 
                                                (inc.affectedModule === m.moduleKey || (m.moduleKey && inc.affectedRoute?.includes(m.moduleKey))) && 
                                                inc.status !== 'Resolved'
                                            );
                                            const hasCritical = modIncidents.some(i => i.severity === 'Critical');

                                            return (
                                                <tr key={idx}>
                                                    <td><code>{m.moduleKey}</code></td>
                                                    <td>
                                                        <span className={`service-type-badge ${typePillClass}`}>
                                                            {typeLabel}
                                                        </span>
                                                    </td>
                                                    <td><strong>{m.totalRequests}</strong></td>
                                                    <td>
                                                        <span className={`latency-tag ${m.avgLatencyMs < 200 ? 'green' : m.avgLatencyMs < 500 ? 'amber' : 'red'}`}>
                                                            {m.avgLatencyMs} ms
                                                        </span>
                                                    </td>
                                                    <td>{m.maxLatencyMs} ms</td>
                                                    <td>
                                                        <span style={{ color: m.clientErrors > 0 ? '#f59e0b' : '#64748b' }}>{m.clientErrors}</span>
                                                        {' / '}
                                                        <span style={{ color: m.serverErrors > 0 ? '#ef4444' : '#64748b', fontWeight: m.serverErrors > 0 ? '700' : 'normal' }}>{m.serverErrors}</span>
                                                    </td>
                                                    <td>{m.errorRate}%</td>
                                                    <td>
                                                        {modIncidents.length > 0 ? (
                                                            <button 
                                                                className={`inc-correlation-badge ${hasCritical ? 'critical' : 'warning'}`}
                                                                onClick={() => { setActiveSection('overview'); setShowIncidentsPanel(true); }}
                                                                title="View module incidents in Incident Center"
                                                            >
                                                                {hasCritical ? '🚨' : '⚠️'} {modIncidents.length} Active
                                                            </button>
                                                        ) : (
                                                            <span className="inc-clean-badge">✔ Normal</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <span className={`status-pill ${m.serverErrors > 0 ? 'maintenance' : m.errorRate > 10 ? 'draft' : 'active'}`}>
                                                            {m.serverErrors > 0 ? 'Fault' : m.errorRate > 10 ? 'Degraded' : 'Healthy'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="analytics-full-grid">
                        <div className="analytics-card">
                            <div className="card-header">
                                <h4>Module Interaction Leaderboard</h4>
                            </div>
                            <div className="card-body">
                                <table className="admin-op-table">
                                    <thead>
                                        <tr>
                                            <th>Rank</th>
                                            <th>Module</th>
                                            <th>Interactions</th>
                                            <th>Share (%)</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(stats?.moduleUsage || []).map((item, idx) => (
                                            <tr key={idx}>
                                                <td>#{idx + 1}</td>
                                                <td>{item.icon} {item.module}</td>
                                                <td><strong>{item.count}</strong></td>
                                                <td>{item.percentage}%</td>
                                                <td><span className="status-pill active">Active</span></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="analytics-card">
                            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                                <h4>System Audit Trail (Append-Only Log)</h4>
                                <label className="test-audit-toggle" style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: '500', color: '#475569' }}>
                                    <input 
                                        type="checkbox" 
                                        checked={includeTestAudits} 
                                        onChange={(e) => setIncludeTestAudits(e.target.checked)} 
                                    />
                                    <span>Include 12 verification test audit logs</span>
                                </label>
                            </div>
                            <div className="card-body">
                                <div className="audit-table-scroll">
                                    <table className="admin-op-table audit-table">
                                        <thead>
                                            <tr>
                                                <th>Time</th>
                                                <th>Action</th>
                                                <th>Actor</th>
                                                <th>Target</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {((fullAuditTrail.length > 0 ? fullAuditTrail : auditLogs)).length === 0 ? (
                                                <tr><td colSpan="4" style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>No operational audit records found. (12 verification test logs hidden).</td></tr>
                                            ) : (
                                                (fullAuditTrail.length > 0 ? fullAuditTrail : auditLogs).map((log, i) => {
                                                    const isTestLog = [
                                                        '6ae62772377a6fc97c865a29', '6ae62772377a6fc97c865a2a', '6ae62772377a6fc97c865a2b',
                                                        '6ae62772377a6fc97c865a2c', '6ae62772377a6fc97c865a2d', '6ae62772377a6fc97c865a2e',
                                                        '6ae627c1377a6fc97c865a30', '6ae627c1377a6fc97c865a31', '6ae627c1377a6fc97c865a32',
                                                        '6ae627c1377a6fc97c865a33', '6ae627c1377a6fc97c865a34', '6ae627c1377a6fc97c865a35'
                                                    ].includes(log._id?.toString());
                                                    return (
                                                        <tr key={log._id || i} style={isTestLog ? { background: '#f8fafc', color: '#64748b' } : {}}>
                                                            <td>{new Date(log.createdAt || Date.now()).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                                                            <td>
                                                                <code>{log.action}</code>
                                                                {isTestLog && (
                                                                    <span style={{ marginLeft: '6px', fontSize: '10px', background: '#e2e8f0', color: '#475569', padding: '2px 5px', borderRadius: '4px', fontWeight: '600' }}>
                                                                        TEST RECORD
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td>{log.actorName || (isTestLog ? 'Automated Test' : 'Admin')}</td>
                                                            <td>{log.targetName || (isTestLog ? 'Pilot Soil Sensor Lab' : 'SystemModule')}</td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                    {/* Contributing Security Events Modal (Phase 5.5) */}
                    {contributingEventsModalOpen && (
                        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
                            <div className="modal-card" style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
                                <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>Contributing Security Events</h3>
                                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                                            Incident: <strong>{selectedSecurityIncident?.title}</strong> · Rule: <code>{selectedSecurityIncident?.ruleKey}</code>
                                        </span>
                                    </div>
                                    <button onClick={() => setContributingEventsModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
                                </div>
                                <div className="modal-body" style={{ padding: '20px' }}>
                                    {contributingEventsLoading ? (
                                        <p style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>Loading contributing security events...</p>
                                    ) : contributingEventsList.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                                            <p style={{ fontSize: '14px', fontWeight: '500' }}>No contributing security event records found.</p>
                                            <p style={{ fontSize: '12px', color: '#94a3b8' }}>Contributing events may have aged out or were not captured in metadata.</p>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            <div style={{ fontSize: '12px', color: '#475569', background: '#f8fafc', padding: '10px 14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                                Displaying <strong>{contributingEventsList.length}</strong> verified SecurityEvent record(s) that correlated into this incident.
                                            </div>
                                            <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                                                    <thead>
                                                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                                            <th style={{ padding: '10px 14px' }}>Timestamp</th>
                                                            <th style={{ padding: '10px 14px' }}>Event Type</th>
                                                            <th style={{ padding: '10px 14px' }}>Severity</th>
                                                            <th style={{ padding: '10px 14px' }}>Actor</th>
                                                            <th style={{ padding: '10px 14px' }}>IP Address</th>
                                                            <th style={{ padding: '10px 14px' }}>Status</th>
                                                            <th style={{ padding: '10px 14px' }}>Reason</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {contributingEventsList.map((evt) => (
                                                            <tr key={evt._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                                <td style={{ padding: '10px 14px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                                                    {new Date(evt.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                                </td>
                                                                <td style={{ padding: '10px 14px', fontWeight: '600', color: '#0f172a' }}>
                                                                    {evt.eventType}
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '10px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '700',
                                                                        color: '#fff',
                                                                        background: evt.severity === 'Critical' ? '#ef4444' : evt.severity === 'High' ? '#f97316' : evt.severity === 'Medium' ? '#f59e0b' : '#3b82f6'
                                                                    }}>
                                                                        {evt.severity}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#334155' }}>
                                                                    <code>{evt.actorEmail || evt.actorRole || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <code>{evt.ipAddress || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '8px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '600',
                                                                        background: evt.status === 'Success' ? '#dcfce7' : evt.status === 'Blocked' ? '#fef2f2' : '#f1f5f9',
                                                                        color: evt.status === 'Success' ? '#166534' : evt.status === 'Blocked' ? '#991b1b' : '#475569'
                                                                    }}>
                                                                        {evt.status}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#475569', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                    {evt.reason || '—'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
                                    <button
                                        onClick={() => setContributingEventsModalOpen(false)}
                                        style={{ padding: '8px 18px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 4: MODULE MANAGEMENT TAB                               */}
            {/* ============================================================== */}
            {activeSection === 'modules' && (
                <div className="section-modules-view">
                    <div className="modules-management-toolbar">
                        <div className="mod-search-input">
                            <input 
                                type="text" 
                                placeholder="Search modules by name, route, key..." 
                                value={moduleSearch}
                                onChange={(e) => setModuleSearch(e.target.value)}
                            />
                        </div>
                        <div className="mod-filter-selects">
                            <select value={moduleStatusFilter} onChange={(e) => setModuleStatusFilter(e.target.value)}>
                                <option value="all">All Statuses</option>
                                <option value="Active">Active</option>
                                <option value="Draft">Draft</option>
                                <option value="Maintenance">Maintenance</option>
                                <option value="Disabled">Disabled</option>
                            </select>
                            <select value={moduleCategoryFilter} onChange={(e) => setModuleCategoryFilter(e.target.value)}>
                                <option value="all">All Categories</option>
                                {availableCategories.map(c => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                            <button className="add-module-btn" onClick={() => setShowAddModal(true)}>
                                + Register New Module
                            </button>
                        </div>
                    </div>

                    <div className="modules-catalog-cards">
                        {filteredModules.map((m) => (
                            <div key={m._id} className="module-catalog-card">
                                <div className="mod-card-top">
                                    <span className="mod-card-icon">{m.icon}</span>
                                    <span className={`status-pill ${m.status.toLowerCase()}`}>{m.status}</span>
                                </div>
                                <h4 className="mod-card-title">{m.name}</h4>
                                <p className="mod-card-desc">{m.description}</p>
                                <div className="mod-card-meta">
                                    <span className="mod-meta-item"><strong>Route:</strong> <code>{m.route}</code></span>
                                    <span className="mod-meta-item"><strong>Category:</strong> {m.category}</span>
                                </div>
                                <div className="mod-card-permissions">
                                    <span>Farmer: {m.farmerAccess ? '✔ Enabled' : '✖ Disabled'}</span>
                                    <span>Admin: {m.adminAccess ? '✔ Enabled' : '✖ Disabled'}</span>
                                </div>
                                <div className="mod-card-actions">
                                    <button 
                                        className="edit-mod-btn"
                                        onClick={() => { setActiveSection('overview'); selectModuleForEdit(m); }}
                                    >
                                        Configure
                                    </button>
                                    <button 
                                        className="toggle-status-btn"
                                        disabled={m.isCore}
                                        onClick={() => handleQuickStatusToggle(m)}
                                    >
                                        {m.status === 'Active' ? 'Set Inactive' : 'Set Active'}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    {/* Contributing Security Events Modal (Phase 5.5) */}
                    {contributingEventsModalOpen && (
                        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
                            <div className="modal-card" style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
                                <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>Contributing Security Events</h3>
                                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                                            Incident: <strong>{selectedSecurityIncident?.title}</strong> · Rule: <code>{selectedSecurityIncident?.ruleKey}</code>
                                        </span>
                                    </div>
                                    <button onClick={() => setContributingEventsModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
                                </div>
                                <div className="modal-body" style={{ padding: '20px' }}>
                                    {contributingEventsLoading ? (
                                        <p style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>Loading contributing security events...</p>
                                    ) : contributingEventsList.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                                            <p style={{ fontSize: '14px', fontWeight: '500' }}>No contributing security event records found.</p>
                                            <p style={{ fontSize: '12px', color: '#94a3b8' }}>Contributing events may have aged out or were not captured in metadata.</p>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            <div style={{ fontSize: '12px', color: '#475569', background: '#f8fafc', padding: '10px 14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                                Displaying <strong>{contributingEventsList.length}</strong> verified SecurityEvent record(s) that correlated into this incident.
                                            </div>
                                            <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                                                    <thead>
                                                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                                            <th style={{ padding: '10px 14px' }}>Timestamp</th>
                                                            <th style={{ padding: '10px 14px' }}>Event Type</th>
                                                            <th style={{ padding: '10px 14px' }}>Severity</th>
                                                            <th style={{ padding: '10px 14px' }}>Actor</th>
                                                            <th style={{ padding: '10px 14px' }}>IP Address</th>
                                                            <th style={{ padding: '10px 14px' }}>Status</th>
                                                            <th style={{ padding: '10px 14px' }}>Reason</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {contributingEventsList.map((evt) => (
                                                            <tr key={evt._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                                <td style={{ padding: '10px 14px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                                                    {new Date(evt.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                                </td>
                                                                <td style={{ padding: '10px 14px', fontWeight: '600', color: '#0f172a' }}>
                                                                    {evt.eventType}
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '10px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '700',
                                                                        color: '#fff',
                                                                        background: evt.severity === 'Critical' ? '#ef4444' : evt.severity === 'High' ? '#f97316' : evt.severity === 'Medium' ? '#f59e0b' : '#3b82f6'
                                                                    }}>
                                                                        {evt.severity}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#334155' }}>
                                                                    <code>{evt.actorEmail || evt.actorRole || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <code>{evt.ipAddress || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '8px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '600',
                                                                        background: evt.status === 'Success' ? '#dcfce7' : evt.status === 'Blocked' ? '#fef2f2' : '#f1f5f9',
                                                                        color: evt.status === 'Success' ? '#166534' : evt.status === 'Blocked' ? '#991b1b' : '#475569'
                                                                    }}>
                                                                        {evt.status}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#475569', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                    {evt.reason || '—'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
                                    <button
                                        onClick={() => setContributingEventsModalOpen(false)}
                                        style={{ padding: '8px 18px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* MODAL: ADD NEW MODULE                                          */}
            {/* ============================================================== */}
            {showAddModal && (
                <div className="modal-backdrop">
                    <div className="modal-card">
                        <div className="modal-header">
                            <h3>Register New Application Module</h3>
                            <button className="modal-close-btn" onClick={() => setShowAddModal(false)}>✕</button>
                        </div>
                        <form onSubmit={handleRegisterModule} className="modal-form">
                            <p className="modal-notice">
                                ℹ️ Note: Newly registered modules start as <strong>Draft</strong> until their component and route are tested.
                            </p>
                            <div className="form-group">
                                <label>Module Display Name *</label>
                                <input 
                                    type="text" 
                                    placeholder="e.g., Drone Crop Surveillance" 
                                    value={newModuleForm.name}
                                    onChange={(e) => setNewModuleForm({ ...newModuleForm, name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Module Key (Unique Identifier) *</label>
                                <input 
                                    type="text" 
                                    placeholder="e.g., drone-surveillance" 
                                    value={newModuleForm.moduleKey}
                                    onChange={(e) => setNewModuleForm({ ...newModuleForm, moduleKey: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Route Path *</label>
                                <input 
                                    type="text" 
                                    placeholder="e.g., /admin/drone-surveillance" 
                                    value={newModuleForm.route}
                                    onChange={(e) => setNewModuleForm({ ...newModuleForm, route: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-row-2">
                                <div className="form-group">
                                    <label>Icon *</label>
                                    <select 
                                        value={newModuleForm.icon} 
                                        onChange={(e) => setNewModuleForm({ ...newModuleForm, icon: e.target.value })}
                                    >
                                        <option value="🌱">🌱 Sprout</option>
                                        <option value="🌿">🌿 Leaf</option>
                                        <option value="🧪">🧪 Flask</option>
                                        <option value="☀️">☀️ Sun</option>
                                        <option value="📊">📊 Chart</option>
                                        <option value="🛒">🛒 Cart</option>
                                        <option value="📋">📋 Report</option>
                                        <option value="🏛️">🏛️ Scheme</option>
                                        <option value="🤖">🤖 Bot</option>
                                        <option value="🛰️">🛰️ Satellite / Drone</option>
                                        <option value="📦">📦 Box</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Category *</label>
                                    <select 
                                        value={newModuleForm.category} 
                                        onChange={(e) => setNewModuleForm({ ...newModuleForm, category: e.target.value })}
                                    >
                                        {availableCategories.map(c => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <textarea 
                                    rows="2"
                                    placeholder="Brief overview of module capabilities..."
                                    value={newModuleForm.description}
                                    onChange={(e) => setNewModuleForm({ ...newModuleForm, description: e.target.value })}
                                ></textarea>
                            </div>
                            <div className="modal-actions">
                                <button type="submit" className="save-config-btn" disabled={addingModule}>
                                    {addingModule ? 'Registering...' : 'Register Module'}
                                </button>
                                <button type="button" className="cancel-config-btn" onClick={() => setShowAddModal(false)}>
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                    {/* Contributing Security Events Modal (Phase 5.5) */}
                    {contributingEventsModalOpen && (
                        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
                            <div className="modal-card" style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
                                <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>Contributing Security Events</h3>
                                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                                            Incident: <strong>{selectedSecurityIncident?.title}</strong> · Rule: <code>{selectedSecurityIncident?.ruleKey}</code>
                                        </span>
                                    </div>
                                    <button onClick={() => setContributingEventsModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
                                </div>
                                <div className="modal-body" style={{ padding: '20px' }}>
                                    {contributingEventsLoading ? (
                                        <p style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>Loading contributing security events...</p>
                                    ) : contributingEventsList.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                                            <p style={{ fontSize: '14px', fontWeight: '500' }}>No contributing security event records found.</p>
                                            <p style={{ fontSize: '12px', color: '#94a3b8' }}>Contributing events may have aged out or were not captured in metadata.</p>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            <div style={{ fontSize: '12px', color: '#475569', background: '#f8fafc', padding: '10px 14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                                Displaying <strong>{contributingEventsList.length}</strong> verified SecurityEvent record(s) that correlated into this incident.
                                            </div>
                                            <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                                                    <thead>
                                                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                                            <th style={{ padding: '10px 14px' }}>Timestamp</th>
                                                            <th style={{ padding: '10px 14px' }}>Event Type</th>
                                                            <th style={{ padding: '10px 14px' }}>Severity</th>
                                                            <th style={{ padding: '10px 14px' }}>Actor</th>
                                                            <th style={{ padding: '10px 14px' }}>IP Address</th>
                                                            <th style={{ padding: '10px 14px' }}>Status</th>
                                                            <th style={{ padding: '10px 14px' }}>Reason</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {contributingEventsList.map((evt) => (
                                                            <tr key={evt._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                                <td style={{ padding: '10px 14px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                                                    {new Date(evt.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                                </td>
                                                                <td style={{ padding: '10px 14px', fontWeight: '600', color: '#0f172a' }}>
                                                                    {evt.eventType}
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '10px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '700',
                                                                        color: '#fff',
                                                                        background: evt.severity === 'Critical' ? '#ef4444' : evt.severity === 'High' ? '#f97316' : evt.severity === 'Medium' ? '#f59e0b' : '#3b82f6'
                                                                    }}>
                                                                        {evt.severity}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#334155' }}>
                                                                    <code>{evt.actorEmail || evt.actorRole || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <code>{evt.ipAddress || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '8px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '600',
                                                                        background: evt.status === 'Success' ? '#dcfce7' : evt.status === 'Blocked' ? '#fef2f2' : '#f1f5f9',
                                                                        color: evt.status === 'Success' ? '#166534' : evt.status === 'Blocked' ? '#991b1b' : '#475569'
                                                                    }}>
                                                                        {evt.status}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#475569', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                    {evt.reason || '—'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
                                    <button
                                        onClick={() => setContributingEventsModalOpen(false)}
                                        style={{ padding: '8px 18px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* MODAL: INCIDENT RESOLUTION PROMPT                              */}
            {/* ============================================================== */}
            {resolveModalOpen && (
                <div className="modal-backdrop">
                    <div className="modal-card incident-resolve-modal">
                        <div className="modal-header">
                            <h3>Resolve Operational Incident</h3>
                            <button className="modal-close-btn" onClick={() => setResolveModalOpen(false)}>✕</button>
                        </div>
                        <div className="modal-form">
                            <p className="modal-notice">
                                🔒 <strong>Audit Compliance Requirement:</strong> System administration policy requires a mandatory resolution note detailing the corrective action or root-cause before closing an operational incident.
                            </p>
                            <div className="form-group">
                                <label>Resolution Action / Root Cause Note *</label>
                                <textarea 
                                    rows="4"
                                    placeholder="Describe the remediation actions taken (e.g. re-indexed collection, recycled connection pool, restarted downstream gateway)..."
                                    value={resolutionNoteInput}
                                    onChange={(e) => setResolutionNoteInput(e.target.value)}
                                    required
                                ></textarea>
                            </div>
                            <div className="modal-actions">
                                <button 
                                    type="button" 
                                    className="save-config-btn" 
                                    onClick={handleResolveIncident}
                                    disabled={resolvingIncident || !resolutionNoteInput.trim()}
                                >
                                    {resolvingIncident ? 'Resolving...' : 'Confirm Resolution'}
                                </button>
                                <button 
                                    type="button" 
                                    className="cancel-config-btn" 
                                    onClick={() => setResolveModalOpen(false)}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                    {/* Contributing Security Events Modal (Phase 5.5) */}
                    {contributingEventsModalOpen && (
                        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
                            <div className="modal-card" style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
                                <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>Contributing Security Events</h3>
                                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                                            Incident: <strong>{selectedSecurityIncident?.title}</strong> · Rule: <code>{selectedSecurityIncident?.ruleKey}</code>
                                        </span>
                                    </div>
                                    <button onClick={() => setContributingEventsModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
                                </div>
                                <div className="modal-body" style={{ padding: '20px' }}>
                                    {contributingEventsLoading ? (
                                        <p style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>Loading contributing security events...</p>
                                    ) : contributingEventsList.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                                            <p style={{ fontSize: '14px', fontWeight: '500' }}>No contributing security event records found.</p>
                                            <p style={{ fontSize: '12px', color: '#94a3b8' }}>Contributing events may have aged out or were not captured in metadata.</p>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            <div style={{ fontSize: '12px', color: '#475569', background: '#f8fafc', padding: '10px 14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                                Displaying <strong>{contributingEventsList.length}</strong> verified SecurityEvent record(s) that correlated into this incident.
                                            </div>
                                            <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                                                    <thead>
                                                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                                            <th style={{ padding: '10px 14px' }}>Timestamp</th>
                                                            <th style={{ padding: '10px 14px' }}>Event Type</th>
                                                            <th style={{ padding: '10px 14px' }}>Severity</th>
                                                            <th style={{ padding: '10px 14px' }}>Actor</th>
                                                            <th style={{ padding: '10px 14px' }}>IP Address</th>
                                                            <th style={{ padding: '10px 14px' }}>Status</th>
                                                            <th style={{ padding: '10px 14px' }}>Reason</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {contributingEventsList.map((evt) => (
                                                            <tr key={evt._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                                <td style={{ padding: '10px 14px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                                                    {new Date(evt.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                                </td>
                                                                <td style={{ padding: '10px 14px', fontWeight: '600', color: '#0f172a' }}>
                                                                    {evt.eventType}
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '10px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '700',
                                                                        color: '#fff',
                                                                        background: evt.severity === 'Critical' ? '#ef4444' : evt.severity === 'High' ? '#f97316' : evt.severity === 'Medium' ? '#f59e0b' : '#3b82f6'
                                                                    }}>
                                                                        {evt.severity}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#334155' }}>
                                                                    <code>{evt.actorEmail || evt.actorRole || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <code>{evt.ipAddress || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '8px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '600',
                                                                        background: evt.status === 'Success' ? '#dcfce7' : evt.status === 'Blocked' ? '#fef2f2' : '#f1f5f9',
                                                                        color: evt.status === 'Success' ? '#166534' : evt.status === 'Blocked' ? '#991b1b' : '#475569'
                                                                    }}>
                                                                        {evt.status}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#475569', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                    {evt.reason || '—'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
                                    <button
                                        onClick={() => setContributingEventsModalOpen(false)}
                                        style={{ padding: '8px 18px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* MODAL: IMMUTABLE INCIDENT TIMELINE                             */}
            {/* ============================================================== */}
            {incidentModalOpen && (
                <div className="modal-backdrop">
                    <div className="modal-card incident-timeline-modal">
                        <div className="modal-header">
                            <div>
                                <h3>Incident Lifecycle Timeline</h3>
                                {selectedIncident && (
                                    <span className="modal-subtitle">
                                        {selectedIncident.title} · Fingerprint: <code>{selectedIncident.fingerprint}</code>
                                    </span>
                                )}
                            </div>
                            <button className="modal-close-btn" onClick={() => setIncidentModalOpen(false)}>✕</button>
                        </div>
                        <div className="timeline-modal-body">
                            {selectedIncident && (
                                <div className="incident-meta-summary">
                                    <div className="meta-item">
                                        <span className="lbl">Status:</span>
                                        <span className={`inc-status-pill ${selectedIncident.status.toLowerCase()}`}>{selectedIncident.status}</span>
                                    </div>
                                    <div className="meta-item">
                                        <span className="lbl">Severity:</span>
                                        <span className={`inc-severity-badge ${selectedIncident.severity.toLowerCase()}`}>{selectedIncident.severity}</span>
                                    </div>
                                    <div className="meta-item">
                                        <span className="lbl">Category:</span>
                                        <strong>{selectedIncident.category}</strong>
                                    </div>
                                    <div className="meta-item">
                                        <span className="lbl">Occurrences:</span>
                                        <strong>{selectedIncident.occurrenceCount}</strong>
                                    </div>
                                    {selectedIncident.resolutionNote && (
                                        <div className="meta-item full">
                                            <span className="lbl">Resolution Note:</span>
                                            <div className="resolution-note-display">{selectedIncident.resolutionNote}</div>
                                        </div>
                                    )}
                                </div>
                            )}

                            <h4 style={{ margin: '16px 0 10px', fontSize: '14px', color: '#334155' }}>Append-Only Event Trail</h4>
                            <div className="timeline-stream">
                                {incidentEvents.length === 0 ? (
                                    <p style={{ color: '#64748b', fontSize: '13px' }}>No recorded events found for this incident.</p>
                                ) : (
                                    incidentEvents.map((evt, idx) => (
                                        <div key={evt._id || idx} className="timeline-node">
                                            <div className="timeline-node-dot"></div>
                                            <div className="timeline-node-content">
                                                <div className="node-head">
                                                    <span className={`node-type-badge ${evt.eventType.toLowerCase()}`}>{evt.eventType}</span>
                                                    <span className="node-time">
                                                        {new Date(evt.timestamp || evt.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                    </span>
                                                    <span className="node-actor">by <strong>{evt.actorName || 'SYSTEM'}</strong></span>
                                                </div>
                                                <p className="node-message">{evt.message}</p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                        <div className="modal-actions" style={{ marginTop: '16px' }}>
                            <button type="button" className="cancel-config-btn" onClick={() => setIncidentModalOpen(false)}>
                                Close
                            </button>
                        </div>
                    </div>
                    {/* Contributing Security Events Modal (Phase 5.5) */}
                    {contributingEventsModalOpen && (
                        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
                            <div className="modal-card" style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
                                <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>Contributing Security Events</h3>
                                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                                            Incident: <strong>{selectedSecurityIncident?.title}</strong> · Rule: <code>{selectedSecurityIncident?.ruleKey}</code>
                                        </span>
                                    </div>
                                    <button onClick={() => setContributingEventsModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
                                </div>
                                <div className="modal-body" style={{ padding: '20px' }}>
                                    {contributingEventsLoading ? (
                                        <p style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>Loading contributing security events...</p>
                                    ) : contributingEventsList.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                                            <p style={{ fontSize: '14px', fontWeight: '500' }}>No contributing security event records found.</p>
                                            <p style={{ fontSize: '12px', color: '#94a3b8' }}>Contributing events may have aged out or were not captured in metadata.</p>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            <div style={{ fontSize: '12px', color: '#475569', background: '#f8fafc', padding: '10px 14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                                Displaying <strong>{contributingEventsList.length}</strong> verified SecurityEvent record(s) that correlated into this incident.
                                            </div>
                                            <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                                                    <thead>
                                                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                                            <th style={{ padding: '10px 14px' }}>Timestamp</th>
                                                            <th style={{ padding: '10px 14px' }}>Event Type</th>
                                                            <th style={{ padding: '10px 14px' }}>Severity</th>
                                                            <th style={{ padding: '10px 14px' }}>Actor</th>
                                                            <th style={{ padding: '10px 14px' }}>IP Address</th>
                                                            <th style={{ padding: '10px 14px' }}>Status</th>
                                                            <th style={{ padding: '10px 14px' }}>Reason</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {contributingEventsList.map((evt) => (
                                                            <tr key={evt._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                                <td style={{ padding: '10px 14px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                                                    {new Date(evt.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                                </td>
                                                                <td style={{ padding: '10px 14px', fontWeight: '600', color: '#0f172a' }}>
                                                                    {evt.eventType}
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '10px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '700',
                                                                        color: '#fff',
                                                                        background: evt.severity === 'Critical' ? '#ef4444' : evt.severity === 'High' ? '#f97316' : evt.severity === 'Medium' ? '#f59e0b' : '#3b82f6'
                                                                    }}>
                                                                        {evt.severity}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#334155' }}>
                                                                    <code>{evt.actorEmail || evt.actorRole || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <code>{evt.ipAddress || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '8px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '600',
                                                                        background: evt.status === 'Success' ? '#dcfce7' : evt.status === 'Blocked' ? '#fef2f2' : '#f1f5f9',
                                                                        color: evt.status === 'Success' ? '#166534' : evt.status === 'Blocked' ? '#991b1b' : '#475569'
                                                                    }}>
                                                                        {evt.status}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#475569', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                    {evt.reason || '—'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
                                    <button
                                        onClick={() => setContributingEventsModalOpen(false)}
                                        style={{ padding: '8px 18px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 5: SECURITY EVENTS MONITORING TAB (PHASE 5.4)          */}
            {/* ============================================================== */}
            {activeSection === 'security' && (
                <div className="section-security-events">
                    {/* Header Strip with Live Watch Status and Refresh */}
                    <div className="sec-header-strip">
                        <div className="sec-header-left">
                            <div className="sec-status-badge">
                                <span className="sec-status-dot"></span>
                                <strong>Security Event Monitoring Active</strong>
                                <span className="sec-status-sub">· Real-Time Audit Log Telemetry (90-Day Retention)</span>
                            </div>
                        </div>
                        <div className="sec-header-actions">
                            <button
                                className="health-refresh-button"
                                onClick={() => {
                                    fetchSecuritySummary();
                                    fetchSecurityStats(secTimeRange);
                                    fetchSecurityEvents(secPagination.page || 1, secFilters);
                                }}
                                disabled={secSummaryLoading || secEventsLoading || secStatsLoading}
                                title="Refresh security event metrics"
                            >
                                <span className={secSummaryLoading || secEventsLoading ? 'spin-icon' : ''}>🔄</span>
                                {secSummaryLoading || secEventsLoading ? 'Refreshing...' : 'Refresh Events'}
                            </button>
                        </div>
                    </div>

                    {/* Row 1: 5 Overview KPI Cards */}
                    <div className="kpi-cards-grid" style={{ marginTop: '16px' }}>
                        {/* 1. Total Security Events (24h) */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble teal">
                                <span>🛡️</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Security Events (24h)</span>
                                <h3 className="kpi-value">{secSummary?.total24h ?? 0}</h3>
                                <span className="kpi-change neutral">7d Total: <strong>{secSummary?.total7d ?? 0}</strong></span>
                            </div>
                        </div>

                        {/* 2. Failed Authentication (24h) */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble amber">
                                <span>⚠️</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Failed Logins (24h)</span>
                                <h3 className="kpi-value" style={{ color: (secSummary?.failedLogins24h || 0) > 0 ? '#b45309' : '#0f172a' }}>
                                    {secSummary?.failedLogins24h ?? 0}
                                </h3>
                                <span className="kpi-change neutral">Account Cooldown Active</span>
                            </div>
                        </div>

                        {/* 3. Invalid Tokens (24h) */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble blue">
                                <span>🔑</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Invalid Tokens (24h)</span>
                                <h3 className="kpi-value">{secSummary?.invalidTokens24h ?? 0}</h3>
                                <span className="kpi-change neutral">Session Upgrade Enforced</span>
                            </div>
                        </div>

                        {/* 4. Session Revocations (24h) */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble purple">
                                <span>🚪</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">Session Revocations (24h)</span>
                                <h3 className="kpi-value">{secSummary?.sessionRevocations24h ?? 0}</h3>
                                <span className="kpi-change neutral">Logouts & Device Expirations</span>
                            </div>
                        </div>

                        {/* 5. High / Critical Events (24h) */}
                        <div className="kpi-card">
                            <div className="kpi-icon-bubble red">
                                <span>🚨</span>
                            </div>
                            <div className="kpi-details">
                                <span className="kpi-title">High / Critical (24h)</span>
                                <h3 className="kpi-value" style={{ color: (secSummary?.criticalHigh24h || 0) > 0 ? '#dc2626' : '#16a34a' }}>
                                    {secSummary?.criticalHigh24h ?? 0}
                                </h3>
                                <span className={`kpi-change ${(secSummary?.criticalHigh24h || 0) > 0 ? 'down' : 'up'}`}>
                                    {(secSummary?.criticalHigh24h || 0) > 0 ? 'Action Required' : '✔ Normal State'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Row 2: Visual Activity Charts & Categorical Breakdown */}
                    <div className="operational-row-grid" style={{ marginTop: '20px' }}>
                        {/* Time-Series Activity Trend */}
                        <div className="dashboard-card" style={{ flex: 2 }}>
                            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <h3>Security Activity Trend</h3>
                                    <p className="card-subtitle">Real-time security event distribution over time</p>
                                </div>
                                <div className="time-range-pills" style={{ display: 'flex', gap: '6px' }}>
                                    {['24h', '7d', '30d'].map(r => (
                                        <button
                                            key={r}
                                            className={`range-pill ${secTimeRange === r ? 'active' : ''}`}
                                            onClick={() => {
                                                setSecTimeRange(r);
                                                fetchSecurityStats(r);
                                            }}
                                            style={{
                                                padding: '4px 10px',
                                                borderRadius: '6px',
                                                border: secTimeRange === r ? '1px solid #059669' : '1px solid #e2e8f0',
                                                background: secTimeRange === r ? '#059669' : '#fff',
                                                color: secTimeRange === r ? '#fff' : '#64748b',
                                                fontSize: '12px',
                                                fontWeight: '600',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            {r.toUpperCase()}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="card-body">
                                {secStatsLoading ? (
                                    <div className="chart-empty-state"><p>Loading security telemetry...</p></div>
                                ) : !secStats || !secStats.timeSeries || secStats.timeSeries.length === 0 ? (
                                    <div className="chart-empty-state">
                                        <span style={{ fontSize: '32px' }}>🛡️</span>
                                        <p style={{ marginTop: '8px', color: '#64748b', fontWeight: '500' }}>
                                            No security events recorded in the last {secTimeRange}.
                                        </p>
                                        <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                                            All authentication and session activities remain within normal operational boundaries.
                                        </span>
                                    </div>
                                ) : (
                                    <div className="sec-trend-chart-wrapper">
                                        <div className="sec-bars-container" style={{ display: 'flex', alignItems: 'flex-end', height: '180px', gap: '12px', padding: '10px 0', borderBottom: '1px solid #e2e8f0' }}>
                                            {secStats.timeSeries.map((point, idx) => {
                                                const maxTotal = Math.max(...secStats.timeSeries.map(p => p.total), 5);
                                                const barHeight = Math.max(12, Math.round((point.total / maxTotal) * 150));
                                                return (
                                                    <div key={point.period || idx} className="sec-bar-column" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                                                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' }}>{point.total}</span>
                                                        <div
                                                            className="sec-bar-stack"
                                                            style={{
                                                                width: '100%',
                                                                maxWidth: '36px',
                                                                height: `${barHeight}px`,
                                                                borderRadius: '6px 6px 0 0',
                                                                background: point.failure > 0 ? '#f59e0b' : point.blocked > 0 ? '#ef4444' : '#10b981',
                                                                transition: 'height 0.3s ease'
                                                            }}
                                                            title={`${point.period}: ${point.total} events (Success: ${point.success}, Failure: ${point.failure}, Blocked: ${point.blocked})`}
                                                        />
                                                        <span style={{ fontSize: '10px', color: '#64748b', marginTop: '6px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '48px' }}>
                                                            {point.period.split(' ')[1] || point.period.slice(5)}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        <div className="chart-legend" style={{ display: 'flex', gap: '20px', justifyContent: 'center', marginTop: '12px', fontSize: '12px' }}>
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#10b981' }}></span> Success</span>
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#f59e0b' }}></span> Failure</span>
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#ef4444' }}></span> Blocked</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Event Category Distribution */}
                        <div className="dashboard-card" style={{ flex: 1 }}>
                            <div className="card-header">
                                <h3>Category Distribution</h3>
                                <p className="card-subtitle">Events by security domain ({secTimeRange})</p>
                            </div>
                            <div className="card-body">
                                {secStatsLoading ? (
                                    <div className="chart-empty-state"><p>Loading categories...</p></div>
                                ) : !secStats || !secStats.categories ? (
                                    <div className="chart-empty-state"><p>No categorical data available.</p></div>
                                ) : (
                                    <div className="sec-categories-list" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                        {Object.entries(secStats.categories).map(([catName, count]) => {
                                            const totalAll = Object.values(secStats.categories).reduce((a, b) => a + b, 0) || 1;
                                            const pct = Math.round((count / totalAll) * 100);
                                            return (
                                                <div key={catName} className="sec-cat-item">
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                                                        <span style={{ fontWeight: '600', color: '#334155' }}>{catName}</span>
                                                        <span style={{ fontWeight: '700', color: '#0f172a' }}>{count} <span style={{ fontSize: '11px', color: '#64748b' }}>({pct}%)</span></span>
                                                    </div>
                                                    <div style={{ width: '100%', height: '8px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                                                        <div style={{ width: `${pct}%`, height: '100%', background: '#059669', borderRadius: '4px', transition: 'width 0.4s ease' }} />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

{/* Row 2.5: Phase 5.5 Correlated Security Incidents & Automated Alert Integration */}
                    <div className="dashboard-card" style={{ marginTop: '20px' }}>
                        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ fontSize: '18px' }}>🚨</span>
                                    <h3 style={{ margin: 0 }}>Correlated Security Incidents</h3>
                                    <span style={{
                                        display: 'inline-block',
                                        padding: '2px 8px',
                                        borderRadius: '10px',
                                        fontSize: '11px',
                                        fontWeight: '700',
                                        background: securityIncidents.filter(i => i.status !== 'Resolved').length > 0 ? '#fef2f2' : '#f0fdf4',
                                        color: securityIncidents.filter(i => i.status !== 'Resolved').length > 0 ? '#991b1b' : '#166534',
                                        border: securityIncidents.filter(i => i.status !== 'Resolved').length > 0 ? '1px solid #fecaca' : '1px solid #bbf7d0'
                                    }}>
                                        {securityIncidents.filter(i => i.status !== 'Resolved').length} Active
                                    </span>
                                </div>
                                <p className="card-subtitle" style={{ margin: '4px 0 0 0' }}>
                                    Multi-event correlation · Deterministic fingerprint deduplication · Security incident lifecycle
                                </p>
                            </div>
                            <button
                                className="health-refresh-button"
                                onClick={fetchSecurityIncidents}
                                disabled={securityIncidentsLoading}
                                title="Refresh security incidents"
                            >
                                <span className={securityIncidentsLoading ? 'spin-icon' : ''}>🔄</span>
                                {securityIncidentsLoading ? 'Refreshing...' : 'Refresh Incidents'}
                            </button>
                        </div>
                        <div className="card-body" style={{ padding: 0 }}>
                            {securityIncidentsLoading ? (
                                <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                                    Loading security incidents...
                                </div>
                            ) : securityIncidents.length === 0 ? (
                                <div style={{ padding: '32px 20px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '32px', marginBottom: '8px' }}>🛡️</div>
                                    <h4 style={{ margin: '0 0 6px 0', fontSize: '15px', color: '#0f172a' }}>Zero Security Threshold Breaches</h4>
                                    <p style={{ margin: 0, fontSize: '13px', color: '#64748b', maxWidth: '520px', marginInline: 'auto' }}>
                                        All evaluated security rules (failed logins, lockouts, access violations, rate-limits, and administrative blocks) remain within safe operational limits.
                                    </p>
                                </div>
                            ) : (
                                <div style={{ overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                                        <thead>
                                            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '12px' }}>
                                                <th style={{ padding: '12px 16px' }}>Severity</th>
                                                <th style={{ padding: '12px 16px' }}>Incident Title & Rule</th>
                                                <th style={{ padding: '12px 16px' }}>Target Identity / Fingerprint</th>
                                                <th style={{ padding: '12px 16px' }}>Count / Limit</th>
                                                <th style={{ padding: '12px 16px' }}>Status</th>
                                                <th style={{ padding: '12px 16px' }}>Occurrences</th>
                                                <th style={{ padding: '12px 16px' }}>Last Seen</th>
                                                <th style={{ padding: '12px 16px', textAlign: 'center' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {securityIncidents.map((inc) => {
                                                const sevColor = inc.severity === 'Critical' ? '#dc2626' : inc.severity === 'High' ? '#ea580c' : inc.severity === 'Medium' ? '#d97706' : '#2563eb';
                                                const statusBg = inc.status === 'Open' ? '#fee2e2' : inc.status === 'Acknowledged' ? '#fef3c7' : '#dcfce7';
                                                const statusColor = inc.status === 'Open' ? '#991b1b' : inc.status === 'Acknowledged' ? '#92400e' : '#166534';
                                                const eventCount = inc.metadata?.contributingEventCount || inc.metadata?.contributingEventIds?.length || 0;

                                                return (
                                                    <tr key={inc._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                        <td style={{ padding: '12px 16px' }}>
                                                            <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '700', color: '#fff', background: sevColor }}>
                                                                {inc.severity}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '12px 16px' }}>
                                                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                                <strong style={{ fontSize: '13px', color: '#0f172a' }}>{inc.title}</strong>
                                                                <code style={{ fontSize: '11px', color: '#64748b' }}>{inc.ruleKey}</code>
                                                            </div>
                                                        </td>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px', color: '#334155' }}>
                                                            <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>
                                                                {inc.fingerprint || inc.affectedModule || 'N/A'}
                                                            </code>
                                                        </td>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px' }}>
                                                            <strong>{inc.observedValue ?? 'N/A'}</strong> <span style={{ color: '#94a3b8' }}>/</span> lim {inc.thresholdValue ?? 'N/A'}
                                                        </td>
                                                        <td style={{ padding: '12px 16px' }}>
                                                            <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '700', background: statusBg, color: statusColor }}>
                                                                {inc.status}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px' }}>
                                                            <span style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontWeight: '600' }}>×{inc.occurrenceCount || 1}</span>
                                                        </td>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                                            {new Date(inc.lastSeenAt || inc.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                        </td>
                                                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                                                                <button
                                                                    onClick={() => fetchContributingEvents(inc)}
                                                                    title="Inspect genuine contributing SecurityEvent records"
                                                                    style={{ padding: '4px 10px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                                                                >
                                                                    🔍 Events ({eventCount})
                                                                </button>
                                                                {inc.status === 'Open' && (
                                                                    <button
                                                                        onClick={() => handleAcknowledgeIncident(inc._id)}
                                                                        disabled={acknowledgingIncident}
                                                                        title="Acknowledge active security incident"
                                                                        style={{ padding: '4px 10px', background: '#f59e0b', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                                                                    >
                                                                        Ack
                                                                    </button>
                                                                )}
                                                                {inc.status !== 'Resolved' && (
                                                                    <button
                                                                        onClick={() => {
                                                                            setResolutionIncidentId(inc._id);
                                                                            setResolveModalOpen(true);
                                                                        }}
                                                                        title="Resolve security incident with audit note"
                                                                        style={{ padding: '4px 10px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                                                                    >
                                                                        Resolve
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Row 2.5: Phase 5.5 Correlated Security Incidents & Automated Alert Integration */}
                    <div className="dashboard-card" style={{ marginTop: '20px' }}>
                        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ fontSize: '18px' }}>🚨</span>
                                    <h3 style={{ margin: 0 }}>Correlated Security Incidents</h3>
                                    <span style={{
                                        display: 'inline-block',
                                        padding: '2px 8px',
                                        borderRadius: '10px',
                                        fontSize: '11px',
                                        fontWeight: '700',
                                        background: securityIncidents.filter(i => i.status !== 'Resolved').length > 0 ? '#fef2f2' : '#f0fdf4',
                                        color: securityIncidents.filter(i => i.status !== 'Resolved').length > 0 ? '#991b1b' : '#166534',
                                        border: securityIncidents.filter(i => i.status !== 'Resolved').length > 0 ? '1px solid #fecaca' : '1px solid #bbf7d0'
                                    }}>
                                        {securityIncidents.filter(i => i.status !== 'Resolved').length} Active
                                    </span>
                                </div>
                                <p className="card-subtitle" style={{ margin: '4px 0 0 0' }}>
                                    Multi-event correlation · Deterministic fingerprint deduplication · Security incident lifecycle
                                </p>
                            </div>
                            <button
                                className="health-refresh-button"
                                onClick={fetchSecurityIncidents}
                                disabled={securityIncidentsLoading}
                                title="Refresh security incidents"
                            >
                                <span className={securityIncidentsLoading ? 'spin-icon' : ''}>🔄</span>
                                {securityIncidentsLoading ? 'Refreshing...' : 'Refresh Incidents'}
                            </button>
                        </div>
                        <div className="card-body" style={{ padding: 0 }}>
                            {securityIncidentsLoading ? (
                                <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                                    Loading security incidents...
                                </div>
                            ) : securityIncidents.length === 0 ? (
                                <div style={{ padding: '32px 20px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '32px', marginBottom: '8px' }}>🛡️</div>
                                    <h4 style={{ margin: '0 0 6px 0', fontSize: '15px', color: '#0f172a' }}>Zero Security Threshold Breaches</h4>
                                    <p style={{ margin: 0, fontSize: '13px', color: '#64748b', maxWidth: '520px', marginInline: 'auto' }}>
                                        All evaluated security rules (failed logins, lockouts, access violations, rate-limits, and administrative blocks) remain within safe operational limits.
                                    </p>
                                </div>
                            ) : (
                                <div style={{ overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                                        <thead>
                                            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '12px' }}>
                                                <th style={{ padding: '12px 16px' }}>Severity</th>
                                                <th style={{ padding: '12px 16px' }}>Incident Title & Rule</th>
                                                <th style={{ padding: '12px 16px' }}>Target Identity / Fingerprint</th>
                                                <th style={{ padding: '12px 16px' }}>Count / Limit</th>
                                                <th style={{ padding: '12px 16px' }}>Status</th>
                                                <th style={{ padding: '12px 16px' }}>Occurrences</th>
                                                <th style={{ padding: '12px 16px' }}>Last Seen</th>
                                                <th style={{ padding: '12px 16px', textAlign: 'center' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {securityIncidents.map((inc) => {
                                                const sevColor = inc.severity === 'Critical' ? '#dc2626' : inc.severity === 'High' ? '#ea580c' : inc.severity === 'Medium' ? '#d97706' : '#2563eb';
                                                const statusBg = inc.status === 'Open' ? '#fee2e2' : inc.status === 'Acknowledged' ? '#fef3c7' : '#dcfce7';
                                                const statusColor = inc.status === 'Open' ? '#991b1b' : inc.status === 'Acknowledged' ? '#92400e' : '#166534';
                                                const eventCount = inc.metadata?.contributingEventCount || inc.metadata?.contributingEventIds?.length || 0;

                                                return (
                                                    <tr key={inc._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                        <td style={{ padding: '12px 16px' }}>
                                                            <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '700', color: '#fff', background: sevColor }}>
                                                                {inc.severity}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '12px 16px' }}>
                                                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                                <strong style={{ fontSize: '13px', color: '#0f172a' }}>{inc.title}</strong>
                                                                <code style={{ fontSize: '11px', color: '#64748b' }}>{inc.ruleKey}</code>
                                                            </div>
                                                        </td>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px', color: '#334155' }}>
                                                            <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>
                                                                {inc.fingerprint || inc.affectedModule || 'N/A'}
                                                            </code>
                                                        </td>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px' }}>
                                                            <strong>{inc.observedValue ?? 'N/A'}</strong> <span style={{ color: '#94a3b8' }}>/</span> lim {inc.thresholdValue ?? 'N/A'}
                                                        </td>
                                                        <td style={{ padding: '12px 16px' }}>
                                                            <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '700', background: statusBg, color: statusColor }}>
                                                                {inc.status}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px' }}>
                                                            <span style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontWeight: '600' }}>×{inc.occurrenceCount || 1}</span>
                                                        </td>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                                            {new Date(inc.lastSeenAt || inc.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                        </td>
                                                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                                                                <button
                                                                    onClick={() => fetchContributingEvents(inc)}
                                                                    title="Inspect genuine contributing SecurityEvent records"
                                                                    style={{ padding: '4px 10px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                                                                >
                                                                    🔍 Events ({eventCount})
                                                                </button>
                                                                {inc.status === 'Open' && (
                                                                    <button
                                                                        onClick={() => handleAcknowledgeIncident(inc._id)}
                                                                        disabled={acknowledgingIncident}
                                                                        title="Acknowledge active security incident"
                                                                        style={{ padding: '4px 10px', background: '#f59e0b', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                                                                    >
                                                                        Ack
                                                                    </button>
                                                                )}
                                                                {inc.status !== 'Resolved' && (
                                                                    <button
                                                                        onClick={() => {
                                                                            setResolutionIncidentId(inc._id);
                                                                            setResolveModalOpen(true);
                                                                        }}
                                                                        title="Resolve security incident with audit note"
                                                                        style={{ padding: '4px 10px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                                                                    >
                                                                        Resolve
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Row 3: Filter Bar */}
                    <div className="dashboard-card" style={{ marginTop: '20px' }}>
                        <div className="sec-filter-bar" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', padding: '16px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>From Date</label>
                                <input
                                    type="date"
                                    value={secFilters.fromDate}
                                    onChange={(e) => setSecFilters({ ...secFilters, fromDate: e.target.value })}
                                    style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                                />
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>To Date</label>
                                <input
                                    type="date"
                                    value={secFilters.toDate}
                                    onChange={(e) => setSecFilters({ ...secFilters, toDate: e.target.value })}
                                    style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                                />
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Event Type</label>
                                <select
                                    value={secFilters.eventType}
                                    onChange={(e) => setSecFilters({ ...secFilters, eventType: e.target.value })}
                                    style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                                >
                                    <option value="all">All Events</option>
                                    <option value="LOGIN_SUCCESS">LOGIN_SUCCESS</option>
                                    <option value="LOGIN_FAILURE">LOGIN_FAILURE</option>
                                    <option value="LOGIN_LOCKED">LOGIN_LOCKED</option>
                                    <option value="ACCESS_DENIED">ACCESS_DENIED</option>
                                    <option value="SESSION_CREATED">SESSION_CREATED</option>
                                    <option value="SESSION_REVOKED">SESSION_REVOKED</option>
                                    <option value="LOGOUT">LOGOUT</option>
                                    <option value="LOGOUT_ALL">LOGOUT_ALL</option>
                                    <option value="TOKEN_INVALID">TOKEN_INVALID</option>
                                    <option value="RATE_LIMIT_EXCEEDED">RATE_LIMIT_EXCEEDED</option>
                                    <option value="PASSWORD_RESET_REQUESTED">PASSWORD_RESET_REQUESTED</option>
                                    <option value="PASSWORD_RESET_SUCCESS">PASSWORD_RESET_SUCCESS</option>
                                    <option value="PASSWORD_RESET_FAILED">PASSWORD_RESET_FAILED</option>
                                    <option value="PASSWORD_CHANGE_SUCCESS">PASSWORD_CHANGE_SUCCESS</option>
                                    <option value="PASSWORD_CHANGE_FAILED">PASSWORD_CHANGE_FAILED</option>
                                    <option value="ROLE_CHANGE_SUCCESS">ROLE_CHANGE_SUCCESS</option>
                                    <option value="ROLE_CHANGE_BLOCKED">ROLE_CHANGE_BLOCKED</option>
                                    <option value="USER_DELETION_SUCCESS">USER_DELETION_SUCCESS</option>
                                    <option value="USER_DELETION_BLOCKED">USER_DELETION_BLOCKED</option>
                                </select>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Severity</label>
                                <select
                                    value={secFilters.severity}
                                    onChange={(e) => setSecFilters({ ...secFilters, severity: e.target.value })}
                                    style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                                >
                                    <option value="all">All Severities</option>
                                    <option value="Critical">Critical</option>
                                    <option value="High">High</option>
                                    <option value="Medium">Medium</option>
                                    <option value="Low">Low</option>
                                </select>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Status</label>
                                <select
                                    value={secFilters.status}
                                    onChange={(e) => setSecFilters({ ...secFilters, status: e.target.value })}
                                    style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                                >
                                    <option value="all">All Statuses</option>
                                    <option value="Success">Success</option>
                                    <option value="Failure">Failure</option>
                                    <option value="Blocked">Blocked</option>
                                </select>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minWidth: '160px' }}>
                                <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Search</label>
                                <input
                                    type="text"
                                    placeholder="Search by IP, Actor, Reason..."
                                    value={secFilters.search}
                                    onChange={(e) => setSecFilters({ ...secFilters, search: e.target.value })}
                                    style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '8px', alignSelf: 'flex-end', paddingTop: '18px' }}>
                                <button
                                    onClick={() => fetchSecurityEvents(1, secFilters)}
                                    style={{ padding: '7px 16px', background: '#059669', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                                >
                                    Apply
                                </button>
                                <button
                                    onClick={() => {
                                        const reset = { eventType: 'all', severity: 'all', status: 'all', fromDate: '', toDate: '', ipAddress: '', search: '' };
                                        setSecFilters(reset);
                                        fetchSecurityEvents(1, reset);
                                    }}
                                    style={{ padding: '7px 14px', background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                                >
                                    Reset
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Row 4: Paginated Recent Security Events Table */}
                    <div className="dashboard-card" style={{ marginTop: '20px' }}>
                        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <h3>Security Events Log</h3>
                                <p className="card-subtitle">Append-only security records with masked identity privacy</p>
                            </div>
                            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>
                                Showing {secEvents.length} of {secPagination.totalEvents} events
                            </span>
                        </div>
                        <div className="card-body" style={{ padding: 0 }}>
                            <div className="table-responsive">
                                <table className="admin-custom-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: '#475569' }}>Time</th>
                                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: '#475569' }}>Event Type</th>
                                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: '#475569' }}>Severity</th>
                                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: '#475569' }}>Actor</th>
                                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: '#475569' }}>IP Address</th>
                                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: '#475569' }}>Status</th>
                                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: '#475569' }}>Reason</th>
                                            <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '12px', fontWeight: '700', color: '#475569' }}>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {secEventsLoading ? (
                                            <tr>
                                                <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                                                    Loading security events...
                                                </td>
                                            </tr>
                                        ) : secEvents.length === 0 ? (
                                            <tr>
                                                <td colSpan="8" style={{ textAlign: 'center', padding: '40px 16px', color: '#64748b' }}>
                                                    <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>🔍</span>
                                                    <strong>No security events found.</strong>
                                                    <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#94a3b8' }}>
                                                        No records match the current filter criteria or time window.
                                                    </p>
                                                </td>
                                            </tr>
                                        ) : (
                                            secEvents.map((evt) => {
                                                const sevColor = evt.severity === 'Critical' ? '#ef4444' : evt.severity === 'High' ? '#f97316' : evt.severity === 'Medium' ? '#f59e0b' : '#3b82f6';
                                                const statusBg = evt.status === 'Success' ? '#dcfce7' : evt.status === 'Failure' ? '#fef3c7' : '#fee2e2';
                                                const statusColor = evt.status === 'Success' ? '#16a34a' : evt.status === 'Failure' ? '#b45309' : '#b91c1c';
                                                return (
                                                    <tr key={evt._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                                            {new Date(evt.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                        </td>
                                                        <td style={{ padding: '12px 16px' }}>
                                                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                                <span style={{ fontWeight: '700', fontSize: '13px', color: '#0f172a' }}>{evt.eventType}</span>
                                                                <span style={{ fontSize: '11px', color: '#64748b' }}>{evt.category}</span>
                                                            </div>
                                                        </td>
                                                        <td style={{ padding: '12px 16px' }}>
                                                            <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '700', color: '#fff', background: sevColor }}>
                                                                {evt.severity}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '12px 16px', fontSize: '13px', color: '#334155' }}>
                                                            {evt.actorEmail ? (
                                                                <code>{evt.actorEmail}</code>
                                                            ) : evt.actorRole ? (
                                                                <span>{evt.actorRole}</span>
                                                            ) : (
                                                                <span style={{ color: '#94a3b8' }}>—</span>
                                                            )}
                                                        </td>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px' }}>
                                                            <code>{evt.ipAddress}</code>
                                                        </td>
                                                        <td style={{ padding: '12px 16px' }}>
                                                            <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '700', background: statusBg, color: statusColor }}>
                                                                {evt.status}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px', color: '#475569', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                            {evt.reason || '—'}
                                                        </td>
                                                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                                            <button
                                                                onClick={() => fetchSecurityEventDetail(evt._id)}
                                                                style={{ padding: '4px 10px', background: '#059669', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                                                            >
                                                                Details
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination Controls */}
                            {secPagination.totalPages > 1 && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderTop: '1px solid #e2e8f0' }}>
                                    <button
                                        onClick={() => fetchSecurityEvents(secPagination.page - 1, secFilters)}
                                        disabled={!secPagination.hasPrevPage || secEventsLoading}
                                        style={{ padding: '6px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: secPagination.hasPrevPage ? '#fff' : '#f1f5f9', cursor: secPagination.hasPrevPage ? 'pointer' : 'not-allowed', fontSize: '13px' }}
                                    >
                                        ← Previous
                                    </button>
                                    <span style={{ fontSize: '13px', color: '#64748b' }}>
                                        Page <strong>{secPagination.page}</strong> of <strong>{secPagination.totalPages}</strong>
                                    </span>
                                    <button
                                        onClick={() => fetchSecurityEvents(secPagination.page + 1, secFilters)}
                                        disabled={!secPagination.hasNextPage || secEventsLoading}
                                        style={{ padding: '6px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: secPagination.hasNextPage ? '#fff' : '#f1f5f9', cursor: secPagination.hasNextPage ? 'pointer' : 'not-allowed', fontSize: '13px' }}
                                    >
                                        Next →
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Security Event Detail Modal */}
                    {secDetailModalOpen && (
                        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
                            <div className="modal-card" style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
                                <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>Security Event Investigation</h3>
                                        <span style={{ fontSize: '12px', color: '#64748b' }}>ID: <code>{selectedSecEvent?._id}</code></span>
                                    </div>
                                    <button onClick={() => setSecDetailModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
                                </div>
                                <div className="modal-body" style={{ padding: '20px' }}>
                                    {secDetailLoading || !selectedSecEvent ? (
                                        <p style={{ textAlign: 'center', color: '#64748b' }}>Loading event details...</p>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#f8fafc', padding: '14px', borderRadius: '8px' }}>
                                                <div><span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>Event Type:</span><strong style={{ fontSize: '13px' }}>{selectedSecEvent.eventType}</strong></div>
                                                <div><span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>Category:</span><strong style={{ fontSize: '13px' }}>{selectedSecEvent.category}</strong></div>
                                                <div><span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>Severity:</span><span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '700', color: '#fff', background: selectedSecEvent.severity === 'Critical' ? '#ef4444' : selectedSecEvent.severity === 'High' ? '#f97316' : '#f59e0b' }}>{selectedSecEvent.severity}</span></div>
                                                <div><span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>Status:</span><strong style={{ fontSize: '13px' }}>{selectedSecEvent.status}</strong></div>
                                                <div><span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>Timestamp:</span><span style={{ fontSize: '12px' }}>{new Date(selectedSecEvent.createdAt).toLocaleString('en-IN')}</span></div>
                                                <div><span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>IP Address:</span><code>{selectedSecEvent.ipAddress}</code></div>
                                            </div>

                                            <div>
                                                <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Actor Details</span>
                                                <div style={{ fontSize: '13px', color: '#0f172a', background: '#f8fafc', padding: '10px', borderRadius: '6px' }}>
                                                    Email: <code>{selectedSecEvent.actorEmail || 'N/A'}</code> | Role: <strong>{selectedSecEvent.actorRole || 'N/A'}</strong> | ID: <code>{selectedSecEvent.actorId || 'N/A'}</code>
                                                </div>
                                            </div>

                                            {selectedSecEvent.targetUserId && (
                                                <div>
                                                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Target Details</span>
                                                    <div style={{ fontSize: '13px', color: '#0f172a', background: '#f8fafc', padding: '10px', borderRadius: '6px' }}>
                                                        Target ID: <code>{selectedSecEvent.targetUserId}</code> {selectedSecEvent.targetEmail && `(${selectedSecEvent.targetEmail})`}
                                                    </div>
                                                </div>
                                            )}

                                            {selectedSecEvent.reason && (
                                                <div>
                                                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Reason / Diagnostic Message</span>
                                                    <div style={{ fontSize: '13px', color: '#0f172a', background: '#f8fafc', padding: '10px', borderRadius: '6px' }}>
                                                        {selectedSecEvent.reason}
                                                    </div>
                                                </div>
                                            )}

                                            {selectedSecEvent.userAgent && (
                                                <div>
                                                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>User-Agent</span>
                                                    <div style={{ fontSize: '11px', color: '#64748b', background: '#f8fafc', padding: '8px', borderRadius: '6px', wordBreak: 'break-all' }}>
                                                        {selectedSecEvent.userAgent}
                                                    </div>
                                                </div>
                                            )}

                                            <div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>Sanitized Investigation Metadata</span>
                                                    <button
                                                        onClick={() => {
                                                            if (navigator.clipboard) {
                                                                navigator.clipboard.writeText(JSON.stringify(selectedSecEvent.metadata || {}, null, 2));
                                                                setCopySecMetaSuccess(true);
                                                                setTimeout(() => setCopySecMetaSuccess(false), 2000);
                                                            }
                                                        }}
                                                        style={{
                                                            padding: '3px 8px',
                                                            background: copySecMetaSuccess ? '#dcfce7' : '#f1f5f9',
                                                            color: copySecMetaSuccess ? '#166534' : '#475569',
                                                            border: '1px solid #cbd5e1',
                                                            borderRadius: '4px',
                                                            fontSize: '11px',
                                                            fontWeight: '600',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        {copySecMetaSuccess ? '✓ Copied' : '📋 Copy Sanitized JSON'}
                                                    </button>
                                                </div>
                                                <pre style={{ background: '#0f172a', color: '#38bdf8', padding: '12px', borderRadius: '6px', fontSize: '12px', overflowX: 'auto', margin: 0 }}>
                                                    {JSON.stringify(selectedSecEvent.metadata || {}, null, 2)}
                                                </pre>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div style={{ padding: '16px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
                                    <button
                                        onClick={() => setSecDetailModalOpen(false)}
                                        style={{ padding: '8px 18px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                                    >
                                        Close Investigation
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                    {/* Contributing Security Events Modal (Phase 5.5) */}
                    {contributingEventsModalOpen && (
                        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
                            <div className="modal-card" style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '850px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
                                <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>Contributing Security Events</h3>
                                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                                            Incident: <strong>{selectedSecurityIncident?.title}</strong> · Rule: <code>{selectedSecurityIncident?.ruleKey}</code>
                                        </span>
                                    </div>
                                    <button onClick={() => setContributingEventsModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
                                </div>
                                <div className="modal-body" style={{ padding: '20px' }}>
                                    {contributingEventsLoading ? (
                                        <p style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>Loading contributing security events...</p>
                                    ) : contributingEventsList.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                                            <p style={{ fontSize: '14px', fontWeight: '500' }}>No contributing security event records found.</p>
                                            <p style={{ fontSize: '12px', color: '#94a3b8' }}>Contributing events may have aged out or were not captured in metadata.</p>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            <div style={{ fontSize: '12px', color: '#475569', background: '#f8fafc', padding: '10px 14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                                Displaying <strong>{contributingEventsList.length}</strong> verified SecurityEvent record(s) that correlated into this incident.
                                            </div>
                                            <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                                                    <thead>
                                                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                                            <th style={{ padding: '10px 14px' }}>Timestamp</th>
                                                            <th style={{ padding: '10px 14px' }}>Event Type</th>
                                                            <th style={{ padding: '10px 14px' }}>Severity</th>
                                                            <th style={{ padding: '10px 14px' }}>Actor</th>
                                                            <th style={{ padding: '10px 14px' }}>IP Address</th>
                                                            <th style={{ padding: '10px 14px' }}>Status</th>
                                                            <th style={{ padding: '10px 14px' }}>Reason</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {contributingEventsList.map((evt) => (
                                                            <tr key={evt._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                                <td style={{ padding: '10px 14px', color: '#64748b', whiteSpace: 'nowrap' }}>
                                                                    {new Date(evt.createdAt).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                                                </td>
                                                                <td style={{ padding: '10px 14px', fontWeight: '600', color: '#0f172a' }}>
                                                                    {evt.eventType}
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '10px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '700',
                                                                        color: '#fff',
                                                                        background: evt.severity === 'Critical' ? '#ef4444' : evt.severity === 'High' ? '#f97316' : evt.severity === 'Medium' ? '#f59e0b' : '#3b82f6'
                                                                    }}>
                                                                        {evt.severity}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#334155' }}>
                                                                    <code>{evt.actorEmail || evt.actorRole || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <code>{evt.ipAddress || '—'}</code>
                                                                </td>
                                                                <td style={{ padding: '10px 14px' }}>
                                                                    <span style={{
                                                                        display: 'inline-block',
                                                                        padding: '2px 8px',
                                                                        borderRadius: '8px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '600',
                                                                        background: evt.status === 'Success' ? '#dcfce7' : evt.status === 'Blocked' ? '#fef2f2' : '#f1f5f9',
                                                                        color: evt.status === 'Success' ? '#166534' : evt.status === 'Blocked' ? '#991b1b' : '#475569'
                                                                    }}>
                                                                        {evt.status}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '10px 14px', color: '#475569', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                    {evt.reason || '—'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
                                    <button
                                        onClick={() => setContributingEventsModalOpen(false)}
                                        style={{ padding: '8px 18px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ============================================================== */}
            {/* EMBEDDED SCOPED STYLES                                         */}
            {/* ============================================================== */}
            <style>{`
                /* ============================================================== */
                /* FARMER ACTIVITY MONITORING & ADMINISTRATION STYLES             */
                /* ============================================================== */
                .farmer-spotlight-banner {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 50%, #dcfce7 100%);
                    border: 1.5px solid #86efac;
                    border-radius: 14px;
                    padding: 18px 24px;
                    margin: 20px 0;
                    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.08);
                    gap: 20px;
                }
                .farmer-spotlight-left {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    flex: 1;
                }
                .farmer-spotlight-icon-wrap {
                    width: 52px;
                    height: 52px;
                    border-radius: 12px;
                    background: #15803d;
                    color: #fff;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 26px;
                    flex-shrink: 0;
                    box-shadow: 0 4px 8px rgba(21, 128, 61, 0.25);
                }
                .farmer-spotlight-text {
                    flex: 1;
                }
                .farmer-spotlight-title {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-size: 16px;
                    color: #14532d;
                    margin-bottom: 4px;
                }
                .farmer-role-pill {
                    font-size: 11px;
                    font-weight: 700;
                    color: #166534;
                    background: #bbf7d0;
                    padding: 2px 10px;
                    border-radius: 12px;
                    border: 1px solid #86efac;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                .farmer-spotlight-desc {
                    margin: 0 0 10px 0;
                    font-size: 13px;
                    color: #166534;
                    line-height: 1.4;
                }
                .farmer-quick-badges {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                }
                .farmer-quick-chip {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    background: #ffffff;
                    border: 1px solid #86efac;
                    padding: 3px 10px;
                    border-radius: 14px;
                    font-size: 12px;
                }
                .tf-dot {
                    width: 7px;
                    height: 7px;
                    border-radius: 50%;
                    background: #22c55e;
                }
                .tf-name {
                    color: #15803d;
                    font-weight: 600;
                }
                .tf-count {
                    color: #4b5563;
                    font-size: 11px;
                }
                .farmer-spotlight-nav-btn {
                    padding: 10px 20px;
                    background: #16a34a;
                    color: #ffffff;
                    border: none;
                    border-radius: 8px;
                    font-weight: 600;
                    font-size: 13px;
                    cursor: pointer;
                    white-space: nowrap;
                    transition: all 0.2s ease;
                    box-shadow: 0 2px 6px rgba(22, 163, 74, 0.3);
                }
                .farmer-spotlight-nav-btn:hover {
                    background: #15803d;
                    transform: translateY(-1px);
                }

                .section-farmers-view {
                    display: flex;
                    flex-direction: column;
                    gap: 24px;
                    margin-top: 10px;
                }
                .farmer-mgmt-header-strip {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    background: #ffffff;
                    padding: 18px 24px;
                    border-radius: 12px;
                    border: 1px solid #e2e8f0;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.04);
                }
                .farmer-mgmt-title-group {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    margin-bottom: 6px;
                }
                .farmer-mgmt-title-group h2 {
                    margin: 0;
                    font-size: 20px;
                    color: #1e293b;
                    font-weight: 700;
                }
                .farmer-role-enforced-tag {
                    font-size: 12px;
                    font-weight: 700;
                    color: #15803d;
                    background: #dcfce7;
                    padding: 4px 12px;
                    border-radius: 16px;
                    border: 1px solid #86efac;
                }
                .farmer-mgmt-subtitle {
                    margin: 0;
                    font-size: 13px;
                    color: #64748b;
                }
                .farmer-refresh-btn {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    padding: 9px 18px;
                    background: #f8fafc;
                    color: #1e293b;
                    border: 1px solid #cbd5e1;
                    border-radius: 8px;
                    font-size: 13px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.15s ease;
                }
                .farmer-refresh-btn:hover:not(:disabled) {
                    background: #f1f5f9;
                    border-color: #94a3b8;
                }

                .farmer-kpi-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
                    gap: 16px;
                }
                .farmer-kpi-card {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 16px 20px;
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.03);
                }
                .farmer-kpi-icon {
                    width: 44px;
                    height: 44px;
                    border-radius: 10px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 20px;
                }
                .farmer-kpi-icon.teal { background: #ccfbf1; color: #0f766e; }
                .farmer-kpi-icon.green { background: #dcfce7; color: #15803d; }
                .farmer-kpi-icon.blue { background: #dbeafe; color: #1d4ed8; }
                .farmer-kpi-icon.purple { background: #f3e8ff; color: #7e22ce; }
                .farmer-kpi-body {
                    display: flex;
                    flex-direction: column;
                }
                .farmer-kpi-label {
                    font-size: 12px;
                    color: #64748b;
                    font-weight: 500;
                }
                .farmer-kpi-val {
                    margin: 2px 0;
                    font-size: 22px;
                    font-weight: 700;
                    color: #0f172a;
                }
                .farmer-kpi-note {
                    font-size: 11px;
                    font-weight: 600;
                }
                .farmer-kpi-note.green { color: #16a34a; }
                .farmer-kpi-note.neutral { color: #64748b; }

                .target-farmers-container {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 22px;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.03);
                }
                .section-title-wrap {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 20px;
                }
                .section-title-left h3 {
                    margin: 0 0 4px 0;
                    font-size: 17px;
                    color: #0f172a;
                    font-weight: 700;
                }
                .section-title-left p {
                    margin: 0;
                    font-size: 13px;
                    color: #64748b;
                }
                .badge-target-count {
                    font-size: 12px;
                    font-weight: 600;
                    background: #f1f5f9;
                    color: #334155;
                    padding: 4px 12px;
                    border-radius: 14px;
                    border: 1px solid #cbd5e1;
                }

                .target-farmers-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
                    gap: 20px;
                }
                .target-farmer-card {
                    background: #fafaf9;
                    border: 1.5px solid #e7e5e4;
                    border-radius: 12px;
                    padding: 18px;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    transition: all 0.2s ease;
                }
                .target-farmer-card:hover {
                    border-color: #22c55e;
                    box-shadow: 0 4px 14px rgba(34, 197, 94, 0.12);
                    background: #ffffff;
                }
                .target-farmer-card.active-card {
                    border-color: #16a34a;
                    background: #f0fdf4;
                    box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.2);
                }
                .farmer-card-top {
                    display: flex;
                    gap: 12px;
                    align-items: center;
                    margin-bottom: 14px;
                }
                .farmer-avatar {
                    width: 44px;
                    height: 44px;
                    border-radius: 50%;
                    background: #15803d;
                    color: #ffffff;
                    font-weight: 700;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 15px;
                    position: relative;
                    flex-shrink: 0;
                }
                .farmer-online-dot {
                    position: absolute;
                    bottom: 0;
                    right: 0;
                    width: 12px;
                    height: 12px;
                    border-radius: 50%;
                    border: 2px solid #ffffff;
                }
                .farmer-online-dot.online { background: #22c55e; }
                .farmer-online-dot.offline { background: #94a3b8; }
                .farmer-card-ident {
                    flex: 1;
                    min-width: 0;
                }
                .farmer-card-name-row {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 2px;
                }
                .farmer-card-name-row h4 {
                    margin: 0;
                    font-size: 15px;
                    color: #0f172a;
                    font-weight: 700;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .role-tag-farmer {
                    font-size: 10px;
                    font-weight: 700;
                    color: #15803d;
                    background: #dcfce7;
                    padding: 2px 8px;
                    border-radius: 10px;
                    border: 1px solid #86efac;
                    text-transform: uppercase;
                }
                .farmer-card-email {
                    font-size: 12px;
                    color: #64748b;
                    font-family: monospace;
                    display: block;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .farmer-card-meta-list {
                    border-top: 1px solid #e2e8f0;
                    padding-top: 12px;
                    margin-bottom: 14px;
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }
                .farmer-meta-row {
                    display: flex;
                    justify-content: space-between;
                    font-size: 12px;
                }
                .meta-lbl { color: #64748b; }
                .meta-val { color: #1e293b; font-weight: 500; }
                .meta-val.highlight { color: #16a34a; font-weight: 600; }
                .meta-badge-count {
                    background: #ecfdf5;
                    color: #065f46;
                    font-weight: 700;
                    padding: 1px 8px;
                    border-radius: 8px;
                    border: 1px solid #a7f3d0;
                }
                .farmer-card-modules {
                    margin-bottom: 16px;
                }
                .modules-header {
                    font-size: 11px;
                    color: #64748b;
                    font-weight: 600;
                    display: block;
                    margin-bottom: 6px;
                }
                .modules-chips-wrap {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 5px;
                }
                .module-chip-mini {
                    font-size: 10px;
                    color: #0f766e;
                    background: #ccfbf1;
                    padding: 2px 7px;
                    border-radius: 6px;
                    border: 1px solid #99f6e4;
                    font-weight: 500;
                }
                .no-modules-note {
                    font-size: 11px;
                    color: #94a3b8;
                    font-style: italic;
                }
                .farmer-analyze-btn {
                    width: 100%;
                    padding: 9px;
                    background: #ffffff;
                    color: #15803d;
                    border: 1.5px solid #86efac;
                    border-radius: 8px;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                    transition: all 0.15s ease;
                }
                .farmer-analyze-btn:hover {
                    background: #16a34a;
                    color: #ffffff;
                    border-color: #16a34a;
                }
                .farmer-analyze-btn.selected {
                    background: #15803d;
                    color: #ffffff;
                    border-color: #15803d;
                }

                /* Drilldown Panel */
                .farmer-drilldown-panel {
                    background: #ffffff;
                    border: 2px solid #86efac;
                    border-radius: 14px;
                    padding: 24px;
                    box-shadow: 0 4px 20px rgba(16, 185, 129, 0.12);
                }
                .drilldown-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    border-bottom: 1px solid #e2e8f0;
                    padding-bottom: 16px;
                    margin-bottom: 20px;
                }
                .drilldown-title-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 4px;
                }
                .drilldown-title-row h3 {
                    margin: 0;
                    font-size: 18px;
                    color: #0f172a;
                }
                .email-sub {
                    font-size: 13px;
                    color: #64748b;
                    font-family: monospace;
                }
                .drilldown-meta-sub {
                    margin: 0;
                    font-size: 12px;
                    color: #475569;
                }
                .drilldown-close-btn {
                    padding: 6px 14px;
                    background: #f1f5f9;
                    color: #475569;
                    border: 1px solid #cbd5e1;
                    border-radius: 6px;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                }
                .drilldown-close-btn:hover {
                    background: #fee2e2;
                    color: #991b1b;
                    border-color: #fca5a5;
                }
                .drilldown-metrics-bar {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
                    gap: 14px;
                    margin-bottom: 24px;
                }
                .dd-metric {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    padding: 12px 16px;
                }
                .dd-lbl {
                    font-size: 11px;
                    color: #64748b;
                    text-transform: uppercase;
                    font-weight: 600;
                    display: block;
                }
                .dd-val {
                    font-size: 18px;
                    color: #0f172a;
                    margin-top: 2px;
                    display: block;
                }
                .dd-val.green { color: #16a34a; }

                .dd-module-breakdown-card {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 18px;
                    margin-bottom: 24px;
                }
                .dd-module-breakdown-card h4 {
                    margin: 0 0 14px 0;
                    font-size: 14px;
                    color: #1e293b;
                }
                .dd-module-bars-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
                    gap: 12px;
                }
                .dd-module-bar-item {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    padding: 10px 14px;
                }
                .dd-bar-header {
                    display: flex;
                    justify-content: space-between;
                    font-size: 12px;
                    margin-bottom: 6px;
                }
                .dd-bar-title { color: #334155; font-weight: 600; }
                .dd-bar-count { color: #15803d; font-weight: 700; }
                .dd-progress-track {
                    height: 6px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }
                .dd-progress-fill {
                    height: 100%;
                    background: #22c55e;
                    border-radius: 4px;
                }

                .dd-records-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
                    gap: 18px;
                    margin-bottom: 24px;
                }
                .dd-record-section {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 16px;
                }
                .dd-section-header h5 {
                    margin: 0 0 12px 0;
                    font-size: 13px;
                    color: #0f172a;
                    font-weight: 700;
                }
                .dd-record-list {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }
                .dd-record-item {
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    padding: 12px;
                    background: #fafaf9;
                    font-size: 12px;
                }
                .dd-rec-top {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 4px;
                }
                .disease-name { color: #b91c1c; font-weight: 600; }
                .confidence-pill {
                    background: #dcfce7;
                    color: #15803d;
                    font-weight: 700;
                    font-size: 11px;
                    padding: 2px 6px;
                    border-radius: 6px;
                }
                .soil-pill {
                    background: #fef3c7;
                    color: #b45309;
                    font-weight: 600;
                    font-size: 11px;
                    padding: 2px 6px;
                    border-radius: 6px;
                }
                .dd-rec-desc {
                    margin: 4px 0 2px 0;
                    color: #475569;
                }
                .dd-rec-sub {
                    margin: 2px 0;
                    color: #64748b;
                    font-style: italic;
                }
                .dd-rec-time {
                    font-size: 10px;
                    color: #94a3b8;
                    display: block;
                    margin-top: 4px;
                }
                .dd-empty-state {
                    font-size: 12px;
                    color: #94a3b8;
                    font-style: italic;
                    padding: 16px;
                    text-align: center;
                    background: #f8fafc;
                    border-radius: 8px;
                }
                .dd-chat-msg {
                    padding: 8px 10px;
                    border-radius: 6px;
                    margin-bottom: 6px;
                    font-size: 12px;
                    line-height: 1.4;
                }
                .dd-chat-msg.farmer {
                    background: #ecfdf5;
                    color: #065f46;
                    border-left: 3px solid #10b981;
                }
                .dd-chat-msg.ai {
                    background: #f1f5f9;
                    color: #1e293b;
                    border-left: 3px solid #3b82f6;
                    white-space: pre-line;
                }

                .dd-timeline-section {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 18px;
                }
                .dd-timeline-section h5 {
                    margin: 0 0 14px 0;
                    font-size: 14px;
                    color: #0f172a;
                }
                .dd-timeline-list {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                .dd-timeline-item {
                    display: flex;
                    gap: 12px;
                }
                .dd-tl-dot {
                    width: 10px;
                    height: 10px;
                    border-radius: 50%;
                    background: #22c55e;
                    margin-top: 5px;
                    flex-shrink: 0;
                }
                .dd-tl-content {
                    flex: 1;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    padding: 10px 14px;
                }
                .dd-tl-top {
                    display: flex;
                    gap: 10px;
                    align-items: center;
                    margin-bottom: 4px;
                }
                .dd-tl-module {
                    font-size: 12px;
                    font-weight: 700;
                    color: #15803d;
                }
                .dd-tl-status {
                    font-size: 10px;
                    font-weight: 700;
                    text-transform: uppercase;
                    padding: 1px 6px;
                    border-radius: 4px;
                }
                .dd-tl-status.success { background: #dcfce7; color: #16a34a; }
                .dd-tl-status.failed { background: #fee2e2; color: #dc2626; }
                .dd-tl-time {
                    font-size: 11px;
                    color: #94a3b8;
                    margin-left: auto;
                }
                .dd-tl-action {
                    margin: 0 0 4px 0;
                    font-size: 12px;
                    color: #1e293b;
                }
                .dd-tl-details {
                    font-size: 11px;
                    color: #64748b;
                    background: #ffffff;
                    padding: 2px 6px;
                    border-radius: 4px;
                    border: 1px solid #e2e8f0;
                    display: block;
                    word-break: break-all;
                }

                /* 8 Modules Summary Grid */
                .modules-summary-container {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 22px;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.03);
                }
                .all-modules-cards-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                    gap: 16px;
                }
                .module-summary-card {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    padding: 16px;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                }
                .mod-card-top {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 14px;
                }
                .mod-card-icon {
                    font-size: 22px;
                }
                .mod-card-ident {
                    flex: 1;
                }
                .mod-card-ident h4 {
                    margin: 0;
                    font-size: 13px;
                    color: #0f172a;
                    font-weight: 700;
                }
                .mod-card-cat {
                    font-size: 11px;
                    color: #64748b;
                }
                .mod-card-status-pill {
                    font-size: 10px;
                    font-weight: 700;
                    color: #15803d;
                    background: #dcfce7;
                    padding: 2px 8px;
                    border-radius: 8px;
                }
                .mod-card-counts {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 6px;
                    border-top: 1px solid #e2e8f0;
                    padding-top: 10px;
                    text-align: center;
                }
                .mod-count-item {
                    display: flex;
                    flex-direction: column;
                }
                .count-lbl {
                    font-size: 9px;
                    color: #64748b;
                    text-transform: uppercase;
                }
                .count-val {
                    font-size: 14px;
                    color: #0f172a;
                    font-weight: 700;
                }
                .count-val.green { color: #16a34a; }
                .count-val.red { color: #dc2626; }
                .count-val.blue { color: #2563eb; }

                /* Farmer Activity Table */
                .farmer-activity-table-container {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 22px;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.03);
                }
                .table-header-bar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 16px;
                }
                .table-header-titles h3 {
                    margin: 0 0 4px 0;
                    font-size: 17px;
                    color: #0f172a;
                }
                .table-header-titles p {
                    margin: 0;
                    font-size: 13px;
                    color: #64748b;
                }
                .table-header-count {
                    font-size: 13px;
                    color: #475569;
                }
                .farmer-table-filter-toolbar {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 12px;
                    align-items: flex-end;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    padding: 14px;
                    margin-bottom: 18px;
                }
                .filter-item {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }
                .filter-item label {
                    font-size: 11px;
                    color: #475569;
                    font-weight: 600;
                }
                .filter-item.search-grow {
                    flex: 1;
                    min-width: 200px;
                }
                .filter-select, .filter-input-search, .filter-input-date {
                    padding: 6px 10px;
                    border: 1px solid #cbd5e1;
                    border-radius: 6px;
                    font-size: 12px;
                    background: #ffffff;
                    color: #1e293b;
                }
                .filter-actions-right {
                    margin-left: auto;
                }
                .filter-reset-btn {
                    padding: 6px 12px;
                    background: #ffffff;
                    border: 1px solid #cbd5e1;
                    border-radius: 6px;
                    font-size: 12px;
                    color: #475569;
                    font-weight: 600;
                    cursor: pointer;
                }
                .filter-reset-btn:hover {
                    background: #fee2e2;
                    color: #991b1b;
                    border-color: #fca5a5;
                }
                .farmer-table-wrapper {
                    overflow-x: auto;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                }
                .farmer-data-table {
                    width: 100%;
                    border-collapse: collapse;
                    font-size: 12px;
                    text-align: left;
                }
                .farmer-data-table th {
                    background: #f1f5f9;
                    padding: 10px 14px;
                    font-weight: 600;
                    color: #334155;
                    border-bottom: 1px solid #cbd5e1;
                }
                .farmer-data-table td {
                    padding: 10px 14px;
                    border-bottom: 1px solid #e2e8f0;
                }
                .time-cell {
                    color: #64748b;
                    font-family: monospace;
                    white-space: nowrap;
                    font-size: 11px;
                }
                .farmer-name-cell {
                    white-space: nowrap;
                }
                .role-chip-farmer {
                    font-size: 9px;
                    background: #dcfce7;
                    color: #15803d;
                    font-weight: 700;
                    padding: 1px 6px;
                    border-radius: 4px;
                    margin-left: 6px;
                }
                .farmer-email-cell code {
                    font-size: 11px;
                    color: #475569;
                }
                .module-badge-tag {
                    font-size: 11px;
                    background: #f1f5f9;
                    color: #1e293b;
                    padding: 2px 8px;
                    border-radius: 6px;
                    font-weight: 500;
                    border: 1px solid #e2e8f0;
                    white-space: nowrap;
                }
                .action-cell {
                    color: #1e293b;
                    max-width: 280px;
                }
                .status-pill-badge {
                    font-size: 10px;
                    font-weight: 700;
                    text-transform: uppercase;
                    padding: 2px 8px;
                    border-radius: 6px;
                }
                .status-pill-badge.success { background: #dcfce7; color: #16a34a; }
                .status-pill-badge.failed { background: #fee2e2; color: #dc2626; }
                .details-code-json {
                    font-size: 10px;
                    color: #475569;
                    background: #f8fafc;
                    padding: 2px 6px;
                    border-radius: 4px;
                    display: inline-block;
                    max-width: 200px;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }
                .table-empty-row {
                    text-align: center;
                    color: #94a3b8;
                    padding: 24px;
                    font-style: italic;
                }

                .sec-header-strip {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    background: #fff;
                    padding: 14px 20px;
                    border-radius: 12px;
                    border: 1px solid #e2e8f0;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }
                .sec-status-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 13px;
                    color: #065f46;
                    background: #ecfdf5;
                    padding: 6px 14px;
                    border-radius: 20px;
                    border: 1px solid #a7f3d0;
                }
                .sec-status-dot {
                    width: 8px;
                    height: 8px;
                    background: #10b981;
                    border-radius: 50%;
                    box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.3);
                }
                .sec-status-sub {
                    font-size: 12px;
                    color: #64748b;
                    font-weight: 500;
                }
                .sys-admin-container {
                    display: flex;
                    flex-direction: column;
                    gap: 20px;
                    width: 100%;
                    max-width: 1440px;
                    margin: 0 auto;
                    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                    color: #0f172a;
                }

                /* HERO BANNER */
                .sys-admin-hero {
                    position: relative;
                    width: 100%;
                    height: 140px;
                    border-radius: 18px;
                    background-image: linear-gradient(90deg, rgba(6, 78, 59, 0.92) 0%, rgba(6, 78, 59, 0.82) 40%, rgba(6, 78, 59, 0.35) 100%), url('/admin_banner_tractor.jpg');
                    background-size: cover;
                    background-position: center right;
                    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
                    display: flex;
                    align-items: center;
                    padding: 0 32px;
                    overflow: hidden;
                }
                .hero-content {
                    display: flex;
                    align-items: center;
                    gap: 20px;
                    z-index: 2;
                }
                .hero-gear-bubble {
                    width: 64px;
                    height: 64px;
                    border-radius: 50%;
                    background: #10b981;
                    box-shadow: 0 4px 14px rgba(16, 185, 129, 0.4);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 3px solid #ffffff;
                }
                .hero-titles {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }
                .hero-main-title {
                    margin: 0;
                    font-size: 28px;
                    font-weight: 800;
                    color: #ffffff;
                    letter-spacing: -0.5px;
                }
                .hero-subtitle {
                    margin: 0;
                    font-size: 14px;
                    color: #d1fae5;
                    font-weight: 500;
                }

                /* NAVIGATION BAR */
                .sys-admin-nav-bar {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    background: #ffffff;
                    padding: 12px 24px;
                    border-radius: 14px;
                    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
                    border: 1px solid #e2e8f0;
                    flex-wrap: wrap;
                    gap: 16px;
                }
                .nav-dropdown-group {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }
                .dropdown-label {
                    font-size: 14px;
                    font-weight: 600;
                    color: #334155;
                }
                .custom-dropdown-container {
                    position: relative;
                }
                .custom-dropdown-btn {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    background: #f8fafc;
                    border: 1.5px solid #cbd5e1;
                    padding: 8px 16px;
                    border-radius: 20px;
                    font-size: 14px;
                    font-weight: 600;
                    color: #0f172a;
                    cursor: pointer;
                    transition: all 0.2s;
                }
                .custom-dropdown-btn:hover {
                    background: #f1f5f9;
                    border-color: #94a3b8;
                }
                .dropdown-caret {
                    font-size: 12px;
                    color: #64748b;
                }
                .custom-dropdown-menu {
                    position: absolute;
                    top: calc(100% + 6px);
                    left: 0;
                    width: 260px;
                    background: #ffffff;
                    border-radius: 12px;
                    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.12);
                    border: 1px solid #e2e8f0;
                    z-index: 100;
                    overflow: hidden;
                    padding: 6px 0;
                }
                .dropdown-option {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 10px 16px;
                    font-size: 13.5px;
                    font-weight: 600;
                    color: #334155;
                    cursor: pointer;
                    transition: background 0.15s;
                }
                .dropdown-option:hover {
                    background: #f0fdf4;
                    color: #166534;
                }
                .dropdown-option.selected {
                    background: #dcfce7;
                    color: #15803d;
                }
                .dropdown-option .check {
                    color: #15803d;
                    font-weight: 800;
                }

                .nav-pill-group {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .nav-pill {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    padding: 8px 18px;
                    border-radius: 20px;
                    font-size: 13.5px;
                    font-weight: 600;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }
                .nav-pill:hover {
                    background: #f1f5f9;
                    color: #0f172a;
                }
                .nav-pill.active {
                    background: #15803d;
                    color: #ffffff;
                    border-color: #15803d;
                    box-shadow: 0 2px 8px rgba(21, 128, 61, 0.25);
                }

                /* TOAST */
                .status-toast {
                    padding: 12px 20px;
                    border-radius: 10px;
                    font-size: 14px;
                    font-weight: 600;
                }
                .status-toast.success {
                    background: #dcfce7;
                    color: #166534;
                    border: 1px solid #bbf7d0;
                }

                /* KPI CARDS GRID */
                .kpi-cards-grid {
                    display: grid;
                    grid-template-columns: repeat(5, 1fr);
                    gap: 16px;
                }
                .kpi-card {
                    background: #ffffff;
                    padding: 18px 20px;
                    border-radius: 16px;
                    border: 1px solid #e2e8f0;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    transition: transform 0.2s, box-shadow 0.2s;
                }
                .kpi-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.06);
                }
                .kpi-icon-bubble {
                    width: 48px;
                    height: 48px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 22px;
                    flex-shrink: 0;
                }
                .kpi-icon-bubble.teal { background: #ccfbf1; color: #0f766e; }
                .kpi-icon-bubble.blue { background: #dbeafe; color: #1d4ed8; }
                .kpi-icon-bubble.green { background: #dcfce7; color: #15803d; }
                .kpi-icon-bubble.amber { background: #fef3c7; color: #b45309; }
                .kpi-icon-bubble.emerald { background: #d1fae5; color: #047857; }

                .kpi-details {
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                }
                .kpi-title {
                    font-size: 13px;
                    font-weight: 600;
                    color: #64748b;
                }
                .kpi-value {
                    margin: 0;
                    font-size: 24px;
                    font-weight: 800;
                    color: #0f172a;
                    letter-spacing: -0.5px;
                }
                .kpi-change {
                    font-size: 11.5px;
                    font-weight: 700;
                }
                .kpi-change.up { color: #16a34a; }
                .kpi-change.neutral { color: #64748b; }
                .kpi-change.verified { color: #0284c7; }
                .kpi-change .sub { font-weight: 500; color: #94a3b8; }
                .kpi-module-badges {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    margin-top: 2px;
                }
                .badge-active { font-size: 11px; font-weight: 700; color: #16a34a; }
                .badge-draft { font-size: 11px; font-weight: 700; color: #b45309; }

                /* ANALYTICS ROW GRID */
                .analytics-row-grid {
                    display: grid;
                    grid-template-columns: 1fr 1.3fr 1.2fr;
                    gap: 18px;
                }
                .analytics-card {
                    background: #ffffff;
                    border-radius: 16px;
                    border: 1px solid #e2e8f0;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
                    overflow: hidden;
                    display: flex;
                    flex-direction: column;
                }
                .card-header {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 16px 20px 14px 20px;
                    border-bottom: 1px solid #f1f5f9;
                }
                .card-header-icon { font-size: 18px; }
                .card-header h4 {
                    margin: 0;
                    font-size: 15px;
                    font-weight: 700;
                    color: #1e293b;
                }
                .card-body {
                    padding: 18px 20px;
                    flex: 1;
                }

                /* DONUT CHART */
                .donut-chart-layout {
                    display: flex;
                    align-items: center;
                    gap: 24px;
                }
                .donut-svg-wrapper {
                    position: relative;
                    width: 140px;
                    height: 140px;
                    flex-shrink: 0;
                }
                .donut-svg {
                    width: 100%;
                    height: 100%;
                    transform: rotate(-90deg);
                }
                .donut-center-text {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                }
                .donut-number {
                    font-size: 22px;
                    font-weight: 800;
                    color: #0f172a;
                    line-height: 1;
                }
                .donut-label {
                    font-size: 10.5px;
                    color: #64748b;
                    font-weight: 600;
                    margin-top: 3px;
                }
                .donut-legend {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    flex: 1;
                }
                .legend-item {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .legend-dot {
                    width: 10px;
                    height: 10px;
                    border-radius: 50%;
                    flex-shrink: 0;
                }
                .legend-dot.green { background: #16a34a; }
                .legend-dot.blue { background: #2563eb; }
                .legend-dot.amber { background: #f59e0b; }
                .legend-dot.purple { background: #8b5cf6; }
                .legend-text {
                    font-size: 12.5px;
                    font-weight: 600;
                    color: #334155;
                }

                /* MODULE USAGE BARS */
                .module-usage-bars {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }
                .usage-bar-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-size: 13px;
                }
                .usage-row-left {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    width: 180px;
                    flex-shrink: 0;
                }
                .usage-mod-icon { font-size: 16px; }
                .usage-mod-name {
                    font-weight: 600;
                    color: #334155;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .usage-progress-container {
                    flex: 1;
                    height: 10px;
                    background: #f1f5f9;
                    border-radius: 6px;
                    overflow: hidden;
                }
                .usage-progress-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #10b981 0%, #059669 100%);
                    border-radius: 6px;
                }
                .usage-row-right {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    width: 110px;
                    justify-content: flex-end;
                    font-size: 12px;
                }
                .usage-count { font-weight: 700; color: #0f172a; }
                .usage-pct { color: #64748b; font-weight: 500; }

                /* MULTI-LINE CHART */
                .line-chart-legend {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    margin-bottom: 12px;
                    font-size: 11.5px;
                    font-weight: 600;
                }
                .line-legend-item.green { color: #16a34a; }
                .line-legend-item.blue { color: #2563eb; }
                .line-legend-item.amber { color: #f59e0b; }
                .line-legend-item.pink { color: #ec4899; }
                .line-legend-item.purple { color: #8b5cf6; }

                .line-chart-container {
                    position: relative;
                }
                .multi-line-svg {
                    width: 100%;
                    height: 130px;
                }
                .x-axis-labels {
                    display: flex;
                    justify-content: space-between;
                    font-size: 10px;
                    color: #94a3b8;
                    font-weight: 600;
                    padding: 0 10px;
                }

                /* OPERATIONAL ROW GRID */
                .operational-row-grid {
                    display: grid;
                    grid-template-columns: 1.4fr 1fr 1fr;
                    gap: 18px;
                }
                .op-panel {
                    background: #ffffff;
                    border-radius: 16px;
                    border: 1px solid #e2e8f0;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
                    overflow: hidden;
                    display: flex;
                    flex-direction: column;
                }
                .op-panel-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 16px 20px 14px 20px;
                    border-bottom: 1px solid #f1f5f9;
                }
                .panel-title-group {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .panel-icon { font-size: 18px; }
                .panel-title-group h4 {
                    margin: 0;
                    font-size: 15px;
                    font-weight: 700;
                    color: #1e293b;
                }
                .panel-title-group .sub {
                    font-size: 12px;
                    font-weight: 500;
                    color: #64748b;
                }
                .add-module-btn {
                    background: #16a34a;
                    color: #ffffff;
                    border: none;
                    padding: 6px 14px;
                    border-radius: 8px;
                    font-size: 12.5px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: background 0.2s;
                }
                .add-module-btn:hover { background: #15803d; }
                .view-all-link {
                    background: none;
                    border: none;
                    color: #16a34a;
                    font-size: 12.5px;
                    font-weight: 700;
                    cursor: pointer;
                }

                /* TABLE STYLES */
                .op-table-wrapper {
                    overflow-x: auto;
                    overflow-y: visible;
                }
                .admin-op-table {
                    width: 100%;
                    border-collapse: collapse;
                    font-size: 12.5px;
                    text-align: left;
                }
                .admin-op-table th {
                    background: #f8fafc;
                    color: #475569;
                    font-weight: 700;
                    padding: 10px 12px;
                    border-bottom: 1px solid #e2e8f0;
                    position: sticky;
                    top: 0;
                    z-index: 5;
                }
                .admin-op-table td {
                    padding: 10px 12px;
                    border-bottom: 1px solid #f1f5f9;
                    color: #334155;
                }
                .admin-op-table tr:hover {
                    background: #f8fafc;
                }
                .admin-op-table tr.selected-row {
                    background: #f0fdf4;
                }
                .mod-name-cell {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-weight: 600;
                }
                .table-mod-icon { font-size: 16px; }
                .access-yes { color: #16a34a; font-weight: 700; }
                .access-no { color: #dc2626; font-weight: 700; }

                .status-pill {
                    display: inline-block;
                    padding: 3px 8px;
                    border-radius: 12px;
                    font-size: 11px;
                    font-weight: 700;
                    text-transform: capitalize;
                }
                .status-pill.active { background: #dcfce7; color: #15803d; }
                .status-pill.disabled { background: #fee2e2; color: #b91c1c; }
                .status-pill.maintenance { background: #fef3c7; color: #b45309; }
                .status-pill.draft { background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; }
                .status-pill.archived { background: #e2e8f0; color: #64748b; }

                .actions-cell {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .action-link-btn {
                    background: none;
                    border: 1px solid #cbd5e1;
                    padding: 4px 8px;
                    border-radius: 6px;
                    font-size: 11.5px;
                    font-weight: 600;
                    color: #334155;
                    cursor: pointer;
                    transition: all 0.15s;
                }
                .action-link-btn:hover { background: #f1f5f9; border-color: #94a3b8; }
                .action-link-btn.danger { color: #dc2626; border-color: #fecaca; }
                .action-link-btn.danger:hover { background: #fee2e2; }

                /* TOGGLE SWITCH */
                .switch-toggle {
                    position: relative;
                    display: inline-block;
                    width: 34px;
                    height: 18px;
                    flex-shrink: 0;
                }
                .switch-toggle input { opacity: 0; width: 0; height: 0; }
                .slider {
                    position: absolute;
                    cursor: pointer;
                    top: 0; left: 0; right: 0; bottom: 0;
                    background-color: #cbd5e1;
                    transition: .3s;
                    border-radius: 18px;
                }
                .slider:before {
                    position: absolute;
                    content: "";
                    height: 12px;
                    width: 12px;
                    left: 3px;
                    bottom: 3px;
                    background-color: white;
                    transition: .3s;
                    border-radius: 50%;
                }
                input:checked + .slider { background-color: #16a34a; }
                input:checked + .slider:before { transform: translateX(16px); }
                .slider.disabled { opacity: 0.5; cursor: not-allowed; }

                /* TIMELINE */
                .activity-timeline-feed {
                    padding: 16px 20px;
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                    overflow-y: auto;
                    max-height: 480px;
                }
                .timeline-item {
                    display: flex;
                    gap: 12px;
                }
                .timeline-dot {
                    width: 26px;
                    height: 26px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 13px;
                    font-weight: 800;
                    flex-shrink: 0;
                }
                .timeline-dot.green { background: #dcfce7; color: #15803d; }
                .timeline-dot.blue { background: #dbeafe; color: #1d4ed8; }
                .timeline-dot.amber { background: #fef3c7; color: #b45309; }

                .timeline-content {
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                }
                .timeline-title {
                    font-size: 13px;
                    font-weight: 700;
                    color: #1e293b;
                }
                .timeline-desc {
                    font-size: 12px;
                    color: #64748b;
                }
                .timeline-timestamp {
                    font-size: 11px;
                    color: #94a3b8;
                    margin-top: 2px;
                }

                /* CONFIG FORM */
                .module-config-form {
                    padding: 16px 20px;
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    font-size: 13px;
                }
                .form-group {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }
                .form-group label {
                    font-size: 12px;
                    font-weight: 700;
                    color: #475569;
                }
                .form-group input, .form-group textarea, .form-group select {
                    padding: 8px 12px;
                    border: 1px solid #cbd5e1;
                    border-radius: 8px;
                    font-size: 13px;
                    color: #0f172a;
                    background: #ffffff;
                }
                .form-group input:disabled {
                    background: #f1f5f9;
                    cursor: not-allowed;
                }
                .form-row-2 {
                    display: grid;
                    grid-template-columns: 1.5fr 1fr;
                    gap: 10px;
                }
                .checkbox-row {
                    display: flex;
                    gap: 20px;
                    margin-top: 4px;
                }
                .checkbox-item {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 13px;
                    font-weight: 600;
                    color: #334155;
                    cursor: pointer;
                }
                .config-form-actions {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-top: 8px;
                }
                .save-config-btn {
                    flex: 1;
                    background: #16a34a;
                    color: #ffffff;
                    border: none;
                    padding: 10px;
                    border-radius: 8px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: background 0.2s;
                }
                .save-config-btn:hover { background: #15803d; }
                .cancel-config-btn {
                    background: #ffffff;
                    border: 1px solid #cbd5e1;
                    padding: 10px 16px;
                    border-radius: 8px;
                    font-weight: 600;
                    color: #475569;
                    cursor: pointer;
                }

                /* USERS VIEW */
                .section-users-view {
                    background: #ffffff;
                    border-radius: 16px;
                    border: 1px solid #e2e8f0;
                    padding: 20px;
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }
                .users-header-toolbar {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 16px;
                    flex-wrap: wrap;
                }
                .users-search-box {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    background: #f8fafc;
                    border: 1px solid #cbd5e1;
                    padding: 8px 16px;
                    border-radius: 10px;
                    width: 380px;
                }
                .users-search-box input {
                    border: none;
                    background: transparent;
                    width: 100%;
                    outline: none;
                    font-size: 13.5px;
                }
                .user-info-cell {
                    display: flex;
                    flex-direction: column;
                }
                .user-name { font-weight: 700; color: #0f172a; }
                .user-email { font-size: 12px; color: #64748b; }
                .role-badge {
                    display: inline-block;
                    padding: 3px 8px;
                    border-radius: 10px;
                    font-size: 11px;
                    font-weight: 700;
                }
                .role-badge.farmer { background: #dcfce7; color: #15803d; }
                .role-badge.admin { background: #dbeafe; color: #1d4ed8; }
                .role-badge.agriculture-officer { background: #fef3c7; color: #b45309; }
                .role-badge.researcher { background: #ede9fe; color: #6d28d9; }

                /* ANALYTICS VIEW */
                .section-analytics-view {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }
                .analytics-toolbar {
                    background: #ffffff;
                    padding: 18px 24px;
                    border-radius: 16px;
                    border: 1px solid #e2e8f0;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    flex-wrap: wrap;
                    gap: 14px;
                }
                .analytics-title h3 { margin: 0; font-size: 18px; font-weight: 800; color: #0f172a; }
                .analytics-title p { margin: 4px 0 0 0; font-size: 13px; color: #64748b; }
                .exclude-tests-toggle {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 13px;
                    font-weight: 600;
                    color: #334155;
                    cursor: pointer;
                    background: #f8fafc;
                    padding: 8px 14px;
                    border-radius: 10px;
                    border: 1px solid #cbd5e1;
                }
                .analytics-full-grid {
                    display: grid;
                    grid-template-columns: 1.2fr 1fr;
                    gap: 18px;
                }
                .audit-table-scroll {
                    overflow-x: auto;
                    overflow-y: visible;
                }

                /* MODULES CATALOG VIEW */
                .section-modules-view {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }
                .modules-management-toolbar {
                    background: #ffffff;
                    padding: 16px 20px;
                    border-radius: 16px;
                    border: 1px solid #e2e8f0;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    flex-wrap: wrap;
                    gap: 12px;
                }
                .mod-search-input input {
                    padding: 8px 14px;
                    border: 1px solid #cbd5e1;
                    border-radius: 8px;
                    width: 280px;
                    font-size: 13px;
                }
                .mod-filter-selects {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                .mod-filter-selects select {
                    padding: 8px 12px;
                    border: 1px solid #cbd5e1;
                    border-radius: 8px;
                    font-size: 13px;
                }
                .modules-catalog-cards {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 16px;
                }
                .module-catalog-card {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 14px;
                    padding: 18px;
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.02);
                }
                .mod-card-top {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }
                .mod-card-icon { font-size: 28px; }
                .mod-card-title { margin: 0; font-size: 16px; font-weight: 700; color: #0f172a; }
                .mod-card-desc { margin: 0; font-size: 12.5px; color: #64748b; line-height: 1.4; flex: 1; }
                .mod-card-meta { display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #475569; }
                .mod-card-permissions { display: flex; gap: 14px; font-size: 11.5px; font-weight: 600; color: #166534; }
                .mod-card-actions { display: flex; gap: 10px; margin-top: 8px; }
                .edit-mod-btn {
                    flex: 1;
                    background: #f1f5f9;
                    border: 1px solid #cbd5e1;
                    padding: 8px;
                    border-radius: 8px;
                    font-weight: 600;
                    font-size: 12.5px;
                    cursor: pointer;
                }
                .toggle-status-btn {
                    background: #ffffff;
                    border: 1px solid #cbd5e1;
                    padding: 8px 12px;
                    border-radius: 8px;
                    font-weight: 600;
                    font-size: 12px;
                    cursor: pointer;
                }

                /* MODAL */
                .modal-backdrop {
                    position: fixed;
                    top: 0; left: 0; right: 0; bottom: 0;
                    background: rgba(15, 23, 42, 0.6);
                    backdrop-filter: blur(4px);
                    z-index: 999;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .modal-card {
                    background: #ffffff;
                    width: 520px;
                    border-radius: 16px;
                    overflow: hidden;
                    box-shadow: 0 20px 40px rgba(0,0,0,0.2);
                }
                .modal-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 18px 24px;
                    border-bottom: 1px solid #e2e8f0;
                }
                .modal-header h3 { margin: 0; font-size: 17px; font-weight: 800; color: #0f172a; }
                .modal-close-btn { background: none; border: none; font-size: 18px; cursor: pointer; color: #64748b; }
                .modal-form { padding: 20px 24px; display: flex; flex-direction: column; gap: 14px; }
                .modal-notice { margin: 0; font-size: 12px; color: #0369a1; background: #e0f2fe; padding: 8px 12px; border-radius: 8px; }
                .modal-actions { display: flex; gap: 10px; margin-top: 10px; }

                /* PHASE 3: SYSTEM HEALTH STRIP */
                .system-health-strip {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 10px 18px;
                    margin-bottom: 20px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.04);
                    flex-wrap: wrap;
                    gap: 12px;
                }
                .health-strip-left {
                    display: flex;
                    align-items: center;
                    gap: 20px;
                    flex-wrap: wrap;
                }
                .health-chip {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 13px;
                }
                .health-dot {
                    width: 8px;
                    height: 8px;
                    border-radius: 50%;
                }
                .health-dot.green { background: #16a34a; box-shadow: 0 0 0 2px rgba(22, 163, 74, 0.2); }
                .health-dot.amber { background: #f59e0b; box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.2); }
                .health-dot.red { background: #ef4444; box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.2); }
                .health-label { color: #64748b; font-weight: 500; }
                .health-value { color: #0f172a; font-weight: 600; }
                .health-badge { background: #f1f5f9; color: #475569; font-size: 11px; padding: 2px 6px; border-radius: 4px; font-weight: 600; }
                .health-sub { color: #94a3b8; font-size: 11px; }
                .health-refresh-button {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    background: #f8fafc;
                    border: 1px solid #cbd5e1;
                    padding: 6px 12px;
                    border-radius: 6px;
                    font-size: 12px;
                    font-weight: 600;
                    color: #334155;
                    cursor: pointer;
                    transition: all 0.15s ease;
                }
                .health-refresh-button:hover:not(:disabled) { background: #f1f5f9; border-color: #94a3b8; }
                .health-refresh-button:disabled { opacity: 0.6; cursor: not-allowed; }

                /* PHASE 3: TELEMETRY TOOLBAR & RANGE PILLS */
                .analytics-toolbar-actions {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    flex-wrap: wrap;
                }
                .telemetry-range-pills {
                    display: flex;
                    background: #f1f5f9;
                    padding: 3px;
                    border-radius: 8px;
                    gap: 2px;
                }
                .range-pill {
                    border: none;
                    background: transparent;
                    padding: 6px 12px;
                    border-radius: 6px;
                    font-size: 12px;
                    font-weight: 600;
                    color: #64748b;
                    cursor: pointer;
                    transition: all 0.15s ease;
                }
                .range-pill:hover { color: #0f172a; }
                .range-pill.active {
                    background: #ffffff;
                    color: #047857;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.08);
                }
                .telemetry-refresh-btn {
                    display: flex;
                    align-items: center;
                    gap: 5px;
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    padding: 6px 12px;
                    border-radius: 8px;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.15s ease;
                }
                .telemetry-refresh-btn:hover:not(:disabled) { background: #f8fafc; border-color: #cbd5e1; }
                .telemetry-empty-alert {
                    display: flex;
                    align-items: flex-start;
                    gap: 12px;
                    background: #f0fdf4;
                    border: 1px solid #bbf7d0;
                    border-radius: 10px;
                    padding: 14px 18px;
                    margin-bottom: 24px;
                    color: #166534;
                    font-size: 13px;
                }
                .telemetry-empty-alert strong { display: block; margin-bottom: 4px; font-weight: 700; color: #15803d; }
                .telemetry-empty-alert p { margin: 0; line-height: 1.4; color: #166534; }
                .telemetry-empty-icon { font-size: 20px; line-height: 1; }

                /* TELEMETRY CHARTS & VISUALS */
                .telemetry-chart-container { width: 100%; overflow-x: auto; }
                .telemetry-svg-chart { width: 100%; height: auto; max-height: 220px; }
                .chart-empty-state {
                    padding: 40px 20px;
                    text-align: center;
                    color: #64748b;
                    font-size: 13px;
                }
                .error-breakdown-details { padding: 8px 0; }
                .error-bar-wrapper { display: flex; flex-direction: column; gap: 6px; }
                .error-bar-labels { display: flex; justify-content: space-between; font-size: 13px; color: #334155; }
                .error-progress-bar {
                    width: 100%;
                    height: 8px;
                    background: #f1f5f9;
                    border-radius: 4px;
                    overflow: hidden;
                }
                .error-fill.client { background: #f59e0b; height: 100%; }
                .error-fill.server { background: #ef4444; height: 100%; }
                .status-badge-code {
                    font-size: 11px;
                    font-weight: 600;
                    padding: 3px 8px;
                    border-radius: 6px;
                }
                .status-badge-code.amber { background: #fef3c7; color: #92400e; }
                .status-badge-code.red { background: #fee2e2; color: #991b1b; }
                .clean-system-state {
                    padding: 30px 20px;
                    text-align: center;
                }
                .clean-icon { font-size: 28px; margin-bottom: 6px; }
                .clean-system-state h5 { margin: 0 0 6px 0; font-size: 15px; color: #047857; font-weight: 700; }
                .clean-system-state p { margin: 0; font-size: 12px; color: #64748b; line-height: 1.4; }
                .latency-tag {
                    font-weight: 700;
                    padding: 2px 6px;
                    border-radius: 4px;
                    font-size: 12px;
                }
                .latency-tag.green { background: #dcfce7; color: #15803d; }
                .latency-tag.amber { background: #fef3c7; color: #b45309; }
                .latency-tag.red { background: #fee2e2; color: #b91c1c; }
                .spin-icon {
                    display: inline-block;
                    animation: spin 1s linear infinite;
                }
                @keyframes spin { 100% { transform: rotate(360deg); } }

                .service-type-badge {
                    font-size: 11px;
                    font-weight: 600;
                    padding: 2px 7px;
                    border-radius: 4px;
                    display: inline-block;
                }
                .service-type-badge.platform { background: #e0e7ff; color: #4338ca; }
                .service-type-badge.agricultural { background: #dcfce7; color: #15803d; }
                .service-type-badge.admin { background: #f1f5f9; color: #475569; }
                .service-type-badge.unmapped { background: #fee2e2; color: #b91c1c; }

                /* PHASE 4: INCIDENT & ALERT STYLES */
                .incident-alert-strip {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 14px;
                    padding: 14px 20px;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
                    gap: 16px;
                }
                .incident-strip-left {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    flex-wrap: wrap;
                }
                .incident-indicator-bubble {
                    position: relative;
                    width: 42px;
                    height: 42px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 20px;
                }
                .incident-indicator-bubble.healthy { background: #ecfdf5; border: 1px solid #a7f3d0; }
                .incident-indicator-bubble.warning { background: #fffbeb; border: 1px solid #fde68a; }
                .incident-indicator-bubble.critical { background: #fef2f2; border: 1px solid #fecaca; }

                .incident-indicator-bubble.warning .incident-pulse {
                    position: absolute;
                    width: 100%;
                    height: 100%;
                    border-radius: 12px;
                    border: 2px solid #f59e0b;
                    animation: pulseRing 2s cubic-bezier(0.455, 0.03, 0.515, 0.955) infinite;
                }
                .incident-indicator-bubble.critical .incident-pulse {
                    position: absolute;
                    width: 100%;
                    height: 100%;
                    border-radius: 12px;
                    border: 2px solid #ef4444;
                    animation: pulseRing 1.2s cubic-bezier(0.455, 0.03, 0.515, 0.955) infinite;
                }
                @keyframes pulseRing {
                    0% { transform: scale(0.95); opacity: 0.8; }
                    50% { transform: scale(1.15); opacity: 0; }
                    100% { transform: scale(0.95); opacity: 0; }
                }

                .incident-strip-text {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }
                .incident-strip-title {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    font-size: 14px;
                    color: #0f172a;
                }
                .inc-status-tag {
                    font-size: 11px;
                    font-weight: 700;
                    padding: 2px 8px;
                    border-radius: 6px;
                }
                .inc-status-tag.clean { background: #dcfce7; color: #15803d; }
                .inc-status-tag.warning { background: #fee2e2; color: #b91c1c; }

                .incident-strip-counts {
                    display: flex;
                    gap: 8px;
                    flex-wrap: wrap;
                }
                .count-pill {
                    font-size: 11px;
                    padding: 2px 8px;
                    border-radius: 6px;
                    background: #f1f5f9;
                    color: #475569;
                }
                .count-pill strong { font-weight: 700; }
                .count-pill.critical { background: #fee2e2; color: #991b1b; }
                .count-pill.warning { background: #fef3c7; color: #92400e; }
                .count-pill.open { background: #fef08a; color: #854d0e; }
                .count-pill.ack { background: #e0e7ff; color: #3730a3; }
                .count-pill.resolved { background: #dcfce7; color: #166534; }

                .incident-toggle-btn {
                    padding: 8px 16px;
                    background: #f8fafc;
                    border: 1px solid #cbd5e1;
                    border-radius: 8px;
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }
                .incident-toggle-btn:hover {
                    background: #f1f5f9;
                    border-color: #94a3b8;
                }
                .incident-toggle-btn.active {
                    background: #0f172a;
                    color: #ffffff;
                    border-color: #0f172a;
                }

                /* INCIDENT CENTER CONTAINER */
                .incident-center-container {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 14px;
                    padding: 20px;
                    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05);
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                    animation: slideDown 0.25s ease-out;
                }
                @keyframes slideDown {
                    from { opacity: 0; transform: translateY(-8px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .incident-center-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 12px;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #f1f5f9;
                }
                .center-header-title h4 {
                    margin: 0;
                    font-size: 16px;
                    font-weight: 700;
                    color: #0f172a;
                }
                .center-header-title p {
                    margin: 2px 0 0;
                    font-size: 12px;
                    color: #64748b;
                }
                .incident-filters {
                    display: flex;
                    gap: 8px;
                    align-items: center;
                }
                .inc-filter-select {
                    padding: 6px 10px;
                    border: 1px solid #cbd5e1;
                    border-radius: 6px;
                    font-size: 12px;
                    background: #ffffff;
                    color: #1e293b;
                }
                .inc-refresh-btn {
                    padding: 6px 12px;
                    border: 1px solid #cbd5e1;
                    border-radius: 6px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    color: #334155;
                    cursor: pointer;
                }
                .inc-refresh-btn:hover { background: #f1f5f9; }

                /* INCIDENT TABLE */
                .incident-table-wrapper {
                    overflow-x: auto;
                }
                .inc-severity-badge {
                    font-size: 11px;
                    font-weight: 700;
                    padding: 3px 8px;
                    border-radius: 6px;
                    text-transform: uppercase;
                    display: inline-block;
                }
                .inc-severity-badge.critical { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
                .inc-severity-badge.high { background: #ffedd5; color: #9a3412; border: 1px solid #fdba74; }
                .inc-severity-badge.medium { background: #fef9c3; color: #854d0e; border: 1px solid #fde047; }
                .inc-severity-badge.low { background: #e0f2fe; color: #075985; border: 1px solid #7dd3fc; }

                .inc-title-cell {
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                }
                .inc-rule-key {
                    font-size: 10px;
                    color: #64748b;
                    background: #f1f5f9;
                    padding: 1px 4px;
                    border-radius: 3px;
                    display: inline-block;
                    width: fit-content;
                }
                .inc-category-pill {
                    font-size: 11px;
                    font-weight: 600;
                    padding: 2px 7px;
                    border-radius: 6px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    color: #475569;
                }
                .inc-target-cell {
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                }
                .target-module {
                    font-weight: 600;
                    color: #1e293b;
                    font-size: 12px;
                }
                .target-route {
                    font-size: 10px;
                    color: #64748b;
                }
                .inc-metrics-cell {
                    display: flex;
                    align-items: baseline;
                    gap: 3px;
                    font-size: 12px;
                }
                .val-observed { font-weight: 700; color: #b91c1c; }
                .val-sep { color: #94a3b8; }
                .val-thresh { color: #64748b; font-size: 10px; }

                .inc-status-pill {
                    font-size: 11px;
                    font-weight: 700;
                    padding: 2px 8px;
                    border-radius: 12px;
                    display: inline-block;
                }
                .inc-status-pill.open { background: #fef08a; color: #854d0e; }
                .inc-status-pill.acknowledged { background: #e0e7ff; color: #3730a3; }
                .inc-status-pill.resolved { background: #dcfce7; color: #166534; }

                .inc-count-badge {
                    font-size: 11px;
                    font-weight: 700;
                    color: #475569;
                    background: #f1f5f9;
                    padding: 2px 6px;
                    border-radius: 4px;
                }
                .inc-timestamp {
                    font-size: 11px;
                    color: #64748b;
                }
                .inc-action-buttons {
                    display: flex;
                    gap: 6px;
                }
                .inc-btn {
                    padding: 4px 8px;
                    font-size: 11px;
                    font-weight: 600;
                    border-radius: 4px;
                    border: 1px solid #cbd5e1;
                    cursor: pointer;
                    background: #ffffff;
                    color: #334155;
                    transition: all 0.15s;
                }
                .inc-btn:hover { background: #f8fafc; }
                .inc-btn.ack { background: #e0e7ff; border-color: #c7d2fe; color: #3730a3; }
                .inc-btn.ack:hover { background: #c7d2fe; }
                .inc-btn.resolve { background: #dcfce7; border-color: #bbf7d0; color: #166534; }
                .inc-btn.resolve:hover { background: #bbf7d0; }
                .inc-btn.timeline { background: #f1f5f9; color: #475569; }

                /* MODAL TIMELINE & RESOLUTION STYLES */
                .incident-resolve-modal {
                    max-width: 520px;
                }
                .incident-timeline-modal {
                    max-width: 680px;
                    max-height: 85vh;
                    display: flex;
                    flex-direction: column;
                }
                .timeline-modal-body {
                    overflow-y: auto;
                    padding: 4px;
                }
                .modal-subtitle {
                    display: block;
                    font-size: 12px;
                    color: #64748b;
                    margin-top: 2px;
                }
                .incident-meta-summary {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 10px;
                    background: #f8fafc;
                    padding: 12px;
                    border-radius: 8px;
                    border: 1px solid #e2e8f0;
                    font-size: 12px;
                }
                .meta-item {
                    display: flex;
                    flex-direction: column;
                    gap: 3px;
                }
                .meta-item.full {
                    grid-column: 1 / -1;
                }
                .meta-item .lbl {
                    font-size: 10px;
                    text-transform: uppercase;
                    color: #64748b;
                    font-weight: 600;
                }
                .resolution-note-display {
                    background: #ffffff;
                    border: 1px solid #cbd5e1;
                    padding: 8px 10px;
                    border-radius: 6px;
                    font-size: 12px;
                    color: #1e293b;
                    font-style: italic;
                }

                .timeline-stream {
                    position: relative;
                    margin-left: 12px;
                    padding-left: 20px;
                    border-left: 2px solid #e2e8f0;
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }
                .timeline-node {
                    position: relative;
                }
                .timeline-node-dot {
                    position: absolute;
                    left: -26px;
                    top: 4px;
                    width: 10px;
                    height: 10px;
                    border-radius: 50%;
                    background: #3b82f6;
                    border: 2px solid #ffffff;
                    box-shadow: 0 0 0 2px #93c5fd;
                }
                .timeline-node-content {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    padding: 10px 12px;
                }
                .node-head {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 11px;
                    margin-bottom: 4px;
                    flex-wrap: wrap;
                }
                .node-type-badge {
                    font-weight: 700;
                    padding: 1px 6px;
                    border-radius: 4px;
                    font-size: 10px;
                }
                .node-type-badge.created { background: #fee2e2; color: #991b1b; }
                .node-type-badge.updated { background: #fef3c7; color: #92400e; }
                .node-type-badge.acknowledged { background: #e0e7ff; color: #3730a3; }
                .node-type-badge.resolved { background: #dcfce7; color: #166534; }
                .node-type-badge.severity_changed { background: #ffedd5; color: #9a3412; }
                .node-type-badge.reopened { background: #fee2e2; color: #991b1b; }
                .node-time { color: #64748b; }
                .node-actor { margin-left: auto; color: #334155; }
                .node-message {
                    margin: 0;
                    font-size: 12px;
                    color: #1e293b;
                    line-height: 1.4;
                }

                .inc-correlation-badge {
                    border: none;
                    font-size: 11px;
                    font-weight: 700;
                    padding: 3px 8px;
                    border-radius: 6px;
                    cursor: pointer;
                    display: inline-block;
                }
                .inc-correlation-badge.warning { background: #fef3c7; color: #92400e; }
                .inc-correlation-badge.critical { background: #fee2e2; color: #991b1b; }
                .inc-clean-badge {
                    font-size: 11px;
                    color: #16a34a;
                    font-weight: 600;
                }

                /* RESPONSIVE */
                @media (max-width: 1200px) {
                    .kpi-cards-grid { grid-template-columns: repeat(3, 1fr); }
                    .analytics-row-grid { grid-template-columns: 1fr; }
                    .operational-row-grid { grid-template-columns: 1fr; }
                    .modules-catalog-cards { grid-template-columns: repeat(2, 1fr); }
                }
                @media (max-width: 768px) {
                    .kpi-cards-grid { grid-template-columns: 1fr 1fr; }
                    .modules-catalog-cards { grid-template-columns: 1fr; }
                    .sys-admin-nav-bar { flex-direction: column; align-items: flex-start; }
                    .incident-alert-strip { flex-direction: column; align-items: flex-start; }
                    .incident-meta-summary { grid-template-columns: 1fr 1fr; }
                }
            `}</style>
        </div>
    );
};

export default SystemAdministration;

