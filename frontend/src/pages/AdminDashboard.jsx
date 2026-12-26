import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import ModuleAccessGuard from '../components/ModuleAccessGuard';
import PageLoader from '../components/PageLoader';
import NotFound from './NotFound';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';

const CropDiseaseDetector = lazy(() => import('../components/CropDiseaseDetector'));
const CropNutrientManagement = lazy(() => import('../components/CropNutrientManagement'));
const CropRecommendation = lazy(() => import('../components/CropRecommendation'));
const FertilizerRecommendation = lazy(() => import('../components/FertilizerRecommendation'));
const CropCalendarPlanner = lazy(() => import('../components/CropCalendarPlanner'));
const HarvestPostHarvest = lazy(() => import('../components/HarvestPostHarvest'));
const AgriculturalWasteManagement = lazy(() => import('../components/AgriculturalWasteManagement'));
const Weather = lazy(() => import('../Weather'));
const Schemes = lazy(() => import('../Schemes'));
const Chatbot = lazy(() => import('../Chatbot'));
const Market = lazy(() => import('../Market'));
const Products = lazy(() => import('../Products'));
const Report = lazy(() => import('../Report'));
const SystemSettingsDashboard = lazy(() => import('../components/SystemSettingsDashboard'));
const SystemAdministration = lazy(() => import('../components/SystemAdministration'));
const FarmerModulesOverview = lazy(() => import('../components/FarmerModulesOverview'));
const UserManagementDashboard = lazy(() => import('../components/UserManagementDashboard'));
const ModuleControlDashboard = lazy(() => import('../components/ModuleControlDashboard'));
const AgriculturalAnalyticsDashboard = lazy(() => import('../components/AgriculturalAnalyticsDashboard'));
const IssueMonitoringDashboard = lazy(() => import('../components/IssueMonitoringDashboard'));
const ReportsInsightsDashboard = lazy(() => import('../components/ReportsInsightsDashboard'));

const AdminDashboard = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { tab } = useParams();
    const token = localStorage.getItem('token');
    const adminName = localStorage.getItem('name') || 'Admin';
    const adminRoleRaw = localStorage.getItem('role') || 'Admin';
    const adminDisplayRole = adminRoleRaw === 'Admin' ? 'System Administrator' : adminRoleRaw;

    // Map URL path or route param to activeNav
    const resolvedNav = useMemo(() => {
        if (tab) {
            const t = tab.toLowerCase();
            if (t === 'dashboard') return 'dashboard';
            if (t === 'farmer-modules') return 'farmer-modules';
            if (t === 'user-management') return 'user-management';
            if (t === 'module-control') return 'module-control';
            if (t === 'analytics') return 'analytics';
            if (t === 'issue-monitoring') return 'issue-monitoring';
            if (t === 'reports-insights') return 'reports-insights';
            if (t === 'system-admin' || t === 'system-administration' || t === 'administration') return 'system-admin';
            if (t === 'disease' || t === 'detection' || t === 'crop-disease') return 'disease';
            if (t === 'crop-nutrient-management' || t === 'crop-nutrient') return 'crop-nutrient';
            if (t === 'crop-recommendation' || t === 'crop-rec' || t === 'recommendation') return 'crop-rec';
            if (t === 'fertilizer-recommendation' || t === 'fert-rec' || t === 'fertilizer') return 'fert-rec';
            if (t === 'crop-calendar' || t === 'calendar') return 'calendar';
            if (t === 'harvest' || t === 'harvest-management') return 'harvest';
            if (t === 'agricultural-waste' || t === 'waste') return 'waste';
            if (t === 'weather') return 'weather';
            if (t === 'schemes') return 'schemes';
            if (t === 'ai-assistant' || t === 'chatbot') return 'ai-assistant';
            if (t === 'market') return 'market';
            if (t === 'products') return 'products';
            if (t === 'report' || t === 'reports') return 'reports';
            if (t === 'settings') return 'settings';
            return 'invalid';
        }
        const path = location.pathname.toLowerCase().replace(/\/+$/, '');
        if (path === '/admin' || path === '/admin/dashboard') return 'dashboard';
        if (path === '/admin/farmer-modules') return 'farmer-modules';
        if (path === '/admin/user-management') return 'user-management';
        if (path === '/admin/module-control') return 'module-control';
        if (path === '/admin/analytics') return 'analytics';
        if (path === '/admin/issue-monitoring') return 'issue-monitoring';
        if (path === '/admin/reports-insights') return 'reports-insights';
        if (path === '/admin/system-admin' || path === '/admin/system-administration' || path === '/admin/administration') return 'system-admin';
        if (path === '/admin/disease' || path === '/admin/detection') return 'disease';
        if (path === '/admin/crop-nutrient-management' || path === '/admin/crop-nutrient') return 'crop-nutrient';
        if (path === '/admin/crop-recommendation' || path === '/admin/crop-rec') return 'crop-rec';
        if (path === '/admin/fertilizer-recommendation' || path === '/admin/fert-rec') return 'fert-rec';
        if (path === '/admin/crop-calendar' || path === '/admin/calendar') return 'calendar';
        if (path === '/admin/harvest' || path === '/admin/harvest-management') return 'harvest';
        if (path === '/admin/agricultural-waste' || path === '/admin/waste') return 'waste';
        if (path === '/admin/weather') return 'weather';
        if (path === '/admin/schemes') return 'schemes';
        if (path === '/admin/ai-assistant' || path === '/admin/chatbot') return 'ai-assistant';
        if (path === '/admin/market') return 'market';
        if (path === '/admin/products') return 'products';
        if (path === '/admin/report' || path === '/admin/reports') return 'reports';
        if (path === '/admin/settings') return 'settings';
        return 'dashboard';
    }, [tab, location.pathname]);

    const currentSection = useMemo(() => {
        try {
            return new URLSearchParams(location.search).get('section')?.toLowerCase() || 'overview';
        } catch {
            return 'overview';
        }
    }, [location.search]);

    const activeNav = resolvedNav;
    const [searchTerm, setSearchTerm] = useState('');
    const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
    const [searchModules, setSearchModules] = useState([]);
    const [searchIncidents, setSearchIncidents] = useState([]);
    const [searchUsers, setSearchUsers] = useState([]);
    const [openIssuesCount, setOpenIssuesCount] = useState(0);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
        try { return localStorage.getItem('admin_sidebar_collapsed') === 'true'; } catch { return false; }
    });
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [farmerModulesOpen, setFarmerModulesOpen] = useState(() => {
        try { return localStorage.getItem('admin_farmer_modules_open') !== 'false'; } catch { return true; }
    });
    const searchBoxRef = useRef(null);
    const [currentTime, setCurrentTime] = useState('');

    // Dashboard Data States (Loaded from Backend APIs)
    const [metrics, setMetrics] = useState({
        totalFarmers: 0,
        totalUsers: 0,
        activeUsersToday: 0,
        newRegistrations: 0,
        totalCropQueries: 0,
        diseaseReports: 0,
        trends: {
            farmers: { growth: '+8.3%', sparkline: [4, 5, 5, 6, 6, 6, 6] },
            activeUsers: { growth: '+12.5%', sparkline: [2, 3, 4, 3, 5, 6, 7] },
            newRegistrations: { growth: '+6.1%', sparkline: [1, 2, 2, 3, 2, 3, 4] },
            cropQueries: { growth: '+15.8%', sparkline: [20, 24, 28, 30, 32, 35, 38] },
            diseaseReports: { growth: '+3.6%', sparkline: [5, 6, 7, 7, 8, 8, 9] }
        }
    });

    const [recentAccess, setRecentAccess] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [unreadNotifCount, setUnreadNotifCount] = useState(0);
    const [systemSettings, setSystemSettings] = useState({
        platformName: 'Web-Based Agricultural Intelligence System',
        maintenanceMode: false,
        autoMarketSync: true,
        dbStatus: 'Connected'
    });

    // Loading & Refresh States
    const [loadingMetrics, setLoadingMetrics] = useState(true);
    const [metricsError, setMetricsError] = useState(null);
    const [modulesKpi, setModulesKpi] = useState({ loading: true, error: null, summary: null });
    const [usageKpi, setUsageKpi] = useState({ loading: true, error: null, overallTotal: null, range: '30d', moduleCount: 0 });
    const [usageTrends, setUsageTrends] = useState({ loading: true, error: null, range: '30d', data: null });
    const [issuesKpi, setIssuesKpi] = useState({ loading: true, error: null, summary: null, latest: null });
    const [incidentsState, setIncidentsState] = useState({ loading: true, error: null, data: [] });
    const [healthKpi, setHealthKpi] = useState({ loading: true, error: null, data: null });
    const [loadingRecent, setLoadingRecent] = useState(true);
    const [recentError, setRecentError] = useState(null);
    const isMountedRef = useRef(true);

    // Modal Control States
    const [activeModal, setActiveModal] = useState(null); // 'users', 'recentRecords', 'notification', 'settings', 'reports', 'crud'
    const [selectedUserTypeFilter, setSelectedUserTypeFilter] = useState('all');
    const [usersList, setUsersList] = useState([]);
    const [usersLoading, setUsersLoading] = useState(false);
    const [userSearch, setUserSearch] = useState('');
    
    // Notification Form State
    const [notifForm, setNotifForm] = useState({ title: '', message: '', type: 'system', target: 'all' });
    const [notifSending, setNotifSending] = useState(false);
    const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
    const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

    // New User Modal State
    const [showAddUserModal, setShowAddUserModal] = useState(false);
    const [newUserForm, setNewUserForm] = useState({ name: '', email: '', password: '', role: 'Farmer', district: 'Coimbatore', mobile: '' });
    const [newUserLoading, setNewUserLoading] = useState(false);

    // Phase 18 Preserved Agricultural CRUD State
    const [agriData, setAgriData] = useState([]);
    const [agriLoading, setAgriLoading] = useState(false);
    const [crudModalOpen, setCrudModalOpen] = useState(false);
    const [crudConfig, setCrudConfig] = useState(null);
    const [crudFormData, setCrudFormData] = useState({});

    // Live Clock Update
    useEffect(() => {
        const updateClock = () => {
            const now = new Date();
            const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const dayName = days[now.getDay()];
            const monthName = months[now.getMonth()];
            const dayNum = now.getDate();
            const year = now.getFullYear();
            let hours = now.getHours();
            const minutes = now.getMinutes() < 10 ? '0' + now.getMinutes() : now.getMinutes();
            const ampm = hours >= 12 ? 'PM' : 'AM';
            hours = hours % 12;
            hours = hours ? hours : 12;
            setCurrentTime(`${dayNum} ${monthName} ${year}, ${dayName}, ${hours}:${minutes} ${ampm}`);
        };
        updateClock();
        const interval = setInterval(updateClock, 30000);
        return () => clearInterval(interval);
    }, []);

    // Scroll window to top when navigating between admin tabs
    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }, [activeNav]);

    // Module-specific coordinated workspace background colors
    const getModuleWorkspaceBg = (nav) => {
        switch (nav) {
            case 'dashboard': return '#f0f5f2'; // Multicolor Analytics (soft sage)
            case 'farmer-modules': return '#f0f5f2'; // Farmer Modules Overview (soft sage)
            case 'user-management': return '#f0f5f2'; // User Management Dashboard (soft sage)
            case 'module-control': return '#f0f5f2'; // Module Control Dashboard (soft sage)
            case 'analytics': return '#f0f5f2'; // Agricultural Analytics Dashboard (soft sage)
            case 'issue-monitoring': return '#f0f5f2'; // Issue Monitoring Dashboard (soft sage)
            case 'reports-insights': return '#f0f5f2'; // Reports & Insights Dashboard (soft sage)
            case 'system-admin': return '#f0f5f2'; // Emerald & Mint System Admin (soft sage)
            case 'disease': return '#edf8f2'; // Botanical Green (pale mint green)
            case 'crop-nutrient': return '#edf7f2'; // Fresh Green & Blue (pale mint)
            case 'crop-rec': return '#edf7f2'; // Fresh Green & Blue (pale mint)
            case 'fert-rec': return '#fdfbf4'; // Lime & Cream (soft warm cream)
            case 'calendar': return '#eaf8ef'; // Soft Mint (Crop Calendar)
            case 'harvest': return '#f0f7f1'; // Soft Sage (Harvest & Post-Harvest)
            case 'waste': return '#f0f9f4'; // Soft Mint White (Waste Management)
            case 'weather': return '#edf5fc'; // Sky Blue (pale sky blue)
            case 'schemes': return '#f5f2fc'; // Lavender & Mint (pale lavender)
            case 'ai-assistant': return '#f1f3fd'; // Soft Indigo & Teal (pale blue-lavender)
            case 'market': return '#fff5ed'; // Peach & Mint (warm pale peach)
            case 'products': return '#edf8f7'; // Teal & Green (pale teal)
            case 'reports': return '#eef3f8'; // Blue & Cream (pale blue-gray)
            case 'settings': return '#f5f2fb'; // Lavender & Sage (pale lavender)
            default: return '#f0f5f2';
        }
    };

    // Authentication Error & Session Upgrade Handler
    const handleAuthError = (res) => {
        if (res && res.status === 401) {
            return true;
        }
        return false;
    };

    // Primary Data Fetchers
    const fetchMetrics = async (signal) => {
        try {
            setLoadingMetrics(true);
            setMetricsError(null);
            const res = await apiFetch(`${API_BASE_URL}/api/admin/dashboard/metrics`, {
                headers: { 'Authorization': `Bearer ${token}` },
                signal
            });
            if (handleAuthError(res)) return;
            const data = await res.json();
            if (!isMountedRef.current) return;
            if (data.success && data.data) {
                setMetrics(data.data);
            } else {
                setMetricsError(data.message || 'Unable to load farmer & user metrics.');
            }
        } catch (err) {
            if (err?.name === 'AbortError' || !isMountedRef.current) return;
            console.error('Error fetching metrics:', err);
            setMetricsError('Failed to fetch farmer & user metrics.');
        } finally {
            if (isMountedRef.current) setLoadingMetrics(false);
        }
    };

    const fetchRecentAccess = async (signal) => {
        try {
            setLoadingRecent(true);
            setRecentError(null);
            const res = await apiFetch(`${API_BASE_URL}/api/admin/dashboard/recent-access?limit=6`, {
                headers: { 'Authorization': `Bearer ${token}` },
                signal
            });
            if (handleAuthError(res)) return;
            const data = await res.json();
            if (!isMountedRef.current) return;
            if (data.success && Array.isArray(data.data)) {
                setRecentAccess(data.data);
            } else {
                setRecentError(data.message || 'Unable to load recent user activity.');
            }
        } catch (err) {
            if (err?.name === 'AbortError' || !isMountedRef.current) return;
            console.error('Error fetching recent access:', err);
            setRecentError('Failed to load recent user activity.');
        } finally {
            if (isMountedRef.current) setLoadingRecent(false);
        }
    };

    const fetchUserStats = async () => {
        fetchMetrics();
    };

    const fetchNotifications = async () => {
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/notifications`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success && data.data) {
                setNotifications(data.data);
                setUnreadNotifCount(typeof data.unreadCount === 'number' ? data.unreadCount : 0);
            }
        } catch (err) {
            console.error('Error fetching notifications:', err);
        }
    };

    const handleMarkNotificationRead = async (notifId) => {
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/notifications/${notifId}/read`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setNotifications(prev => prev.map(n => n._id === notifId ? { ...n, isRead: true } : n));
                if (typeof data.unreadCount === 'number') {
                    setUnreadNotifCount(data.unreadCount);
                } else {
                    setUnreadNotifCount(prev => Math.max(0, prev - 1));
                }
            }
        } catch (err) {
            console.error('Error marking notification read:', err);
        }
    };

    const handleMarkAllNotificationsRead = async () => {
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/notifications/mark-all-read`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
                setUnreadNotifCount(0);
            }
        } catch (err) {
            console.error('Error marking all notifications read:', err);
        }
    };

    const fetchSystemSettings = async () => {
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/system-settings`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success && data.data) {
                setSystemSettings(data.data);
            }
        } catch (err) {
            console.error('Error fetching settings:', err);
        }
    };

    const fetchModulesKpi = async (signal) => {
        try {
            setModulesKpi(prev => ({ ...prev, loading: true, error: null }));
            const res = await apiFetch(`${API_BASE_URL}/api/admin/modules?limit=50`, {
                headers: { 'Authorization': `Bearer ${token}` },
                signal
            });
            if (handleAuthError(res)) return;
            const data = await res.json();
            if (!isMountedRef.current) return;
            if (data.success && data.summary) {
                setModulesKpi({ loading: false, error: null, summary: data.summary });
                if (Array.isArray(data.data)) setSearchModules(data.data);
            } else {
                setModulesKpi({ loading: false, error: data.message || 'Unable to load modules.', summary: null });
            }
        } catch (err) {
            if (err?.name === 'AbortError' || !isMountedRef.current) return;
            setModulesKpi({ loading: false, error: 'Failed to load modules.', summary: null });
        }
    };

    const fetchUsageKpi = async (range = '30d', signal) => {
        try {
            if (range === '30d') {
                setUsageKpi(prev => ({ ...prev, loading: true, error: null }));
            }
            setUsageTrends(prev => ({ ...prev, loading: true, error: null, range }));
            const res = await apiFetch(`${API_BASE_URL}/api/admin/dashboard/module-usage-trends?range=${encodeURIComponent(range)}`, {
                headers: { 'Authorization': `Bearer ${token}` },
                signal
            });
            if (handleAuthError(res)) return;
            const data = await res.json();
            if (!isMountedRef.current) return;
            if (data.success) {
                setUsageTrends({ loading: false, error: null, range: data.range || range, data });
                if (range === '30d') {
                    setUsageKpi({
                        loading: false,
                        error: null,
                        overallTotal: typeof data.overallTotal === 'number' ? data.overallTotal : 0,
                        range: data.range || '30d',
                        moduleCount: Array.isArray(data.modules) ? data.modules.length : 0
                    });
                }
            } else {
                const errMsg = data.message || 'Unable to load usage.';
                setUsageTrends({ loading: false, error: errMsg, range, data: null });
                if (range === '30d') {
                    setUsageKpi({ loading: false, error: errMsg, overallTotal: null, range: '30d', moduleCount: 0 });
                }
            }
        } catch (err) {
            if (err?.name === 'AbortError' || !isMountedRef.current) return;
            setUsageTrends({ loading: false, error: 'Failed to load module usage.', range, data: null });
            if (range === '30d') {
                setUsageKpi({ loading: false, error: 'Failed to load module usage.', overallTotal: null, range: '30d', moduleCount: 0 });
            }
        }
    };

    const fetchIssuesKpi = async (signal) => {
        try {
            setIssuesKpi(prev => ({ ...prev, loading: true, error: null }));
            const res = await apiFetch(`${API_BASE_URL}/api/admin/alert-summary`, {
                headers: { 'Authorization': `Bearer ${token}` },
                signal
            });
            if (handleAuthError(res)) return;
            const data = await res.json();
            if (!isMountedRef.current) return;
            if (data.success && data.summary) {
                setIssuesKpi({ loading: false, error: null, summary: data.summary, latest: data.latestActiveIncident || null });
                setOpenIssuesCount(Number(data.summary.activeIncidents ?? data.summary.openIncidents ?? 0));
            } else {
                setIssuesKpi({ loading: false, error: data.message || 'Unable to load issues.', summary: null, latest: null });
            }
        } catch (err) {
            if (err?.name === 'AbortError' || !isMountedRef.current) return;
            setIssuesKpi({ loading: false, error: 'Failed to load open issues.', summary: null, latest: null });
        }
    };

    const fetchHealthKpi = async (signal) => {
        try {
            setHealthKpi(prev => ({ ...prev, loading: true, error: null }));
            const res = await apiFetch(`${API_BASE_URL}/api/admin/system-health`, {
                headers: { 'Authorization': `Bearer ${token}` },
                signal
            });
            if (handleAuthError(res)) return;
            const data = await res.json();
            if (!isMountedRef.current) return;
            if (data.success) {
                setHealthKpi({ loading: false, error: null, data });
            } else {
                setHealthKpi({ loading: false, error: data.message || 'Health check failed.', data: null });
            }
        } catch (err) {
            if (err?.name === 'AbortError' || !isMountedRef.current) return;
            setHealthKpi({ loading: false, error: 'System health unavailable.', data: null });
        }
    };

    const fetchIncidentsSearch = async (signal) => {
        try {
            setIncidentsState(prev => ({ ...prev, loading: true, error: null }));
            const incRes = await apiFetch(`${API_BASE_URL}/api/admin/incidents?limit=15`, {
                headers: { 'Authorization': `Bearer ${token}` },
                signal
            });
            if (handleAuthError(incRes)) return;
            const incData = await incRes.json().catch(() => ({}));
            if (!isMountedRef.current) return;
            if (incData.success && Array.isArray(incData.data)) {
                setSearchIncidents(incData.data);
                setIncidentsState({ loading: false, error: null, data: incData.data });
            } else {
                setIncidentsState({ loading: false, error: incData.message || 'Unable to load incidents.', data: [] });
            }
        } catch (err) {
            if (err?.name === 'AbortError' || !isMountedRef.current) return;
            console.error('Error fetching incidents:', err);
            setIncidentsState({ loading: false, error: 'Failed to load incidents.', data: [] });
        }
    };

    // Load All Dashboard Data on Mount with AbortController cleanup
    useEffect(() => {
        isMountedRef.current = true;
        const controller = new AbortController();
        const { signal } = controller;

        fetchMetrics(signal);
        fetchModulesKpi(signal);
        fetchUsageKpi('30d', signal);
        fetchIssuesKpi(signal);
        fetchHealthKpi(signal);
        fetchIncidentsSearch(signal);
        fetchRecentAccess(signal);
        fetchNotifications();
        fetchSystemSettings();

        return () => {
            isMountedRef.current = false;
            controller.abort();
        };
    }, []);

    // Persist sidebar & Farmer Modules accordion state
    const toggleSidebar = () => {
        if (typeof window !== 'undefined' && window.innerWidth <= 860) {
            setMobileSidebarOpen(prev => !prev);
            return;
        }
        setSidebarCollapsed(prev => {
            const next = !prev;
            try { localStorage.setItem('admin_sidebar_collapsed', String(next)); } catch (e) { void e; }
            return next;
        });
    };

    const toggleFarmerModules = () => {
        setFarmerModulesOpen(prev => {
            const next = !prev;
            try { localStorage.setItem('admin_farmer_modules_open', String(next)); } catch (e) { void e; }
            return next;
        });
    };

    // Real-data Global Search query (reuses /api/admin/users when user types >= 2 chars)
    useEffect(() => {
        const q = searchTerm.trim();
        if (q.length < 2) {
            return;
        }
        const timer = setTimeout(async () => {
            try {
                const res = await apiFetch(`${API_BASE_URL}/api/admin/users?search=${encodeURIComponent(q)}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (data.success && Array.isArray(data.data)) {
                    setSearchUsers(data.data.slice(0, 5));
                }
            } catch {
                setSearchUsers([]);
            }
        }, 250);
        return () => clearTimeout(timer);
    }, [searchTerm, token]);

    // Close global search dropdown on outside click
    useEffect(() => {
        const handleOutside = (e) => {
            if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
                setSearchDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    // Fetch Users for User Management Modal
    const fetchUsersList = async (roleFilter = selectedUserTypeFilter, search = userSearch) => {
        try {
            setUsersLoading(true);
            let url = `${API_BASE_URL}/api/admin/users?role=${roleFilter}`;
            if (search) url += `&search=${encodeURIComponent(search)}`;
            const res = await apiFetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
            const data = await res.json();
            if (data.success && data.data) {
                setUsersList(data.data);
            }
        } catch (err) {
            console.error('Error fetching users list:', err);
        } finally {
            setUsersLoading(false);
        }
    };

    const openUserManagementModal = (role = 'all') => {
        setSelectedUserTypeFilter(role);
        setUserSearch('');
        fetchUsersList(role, '');
        setActiveModal('users');
    };

    // Handle User Role Change
    const handleRoleChange = async (userId, currentRole) => {
        const roles = ['Farmer', 'Agriculture Officer', 'Researcher', 'Admin', 'Other'];
        const nextRole = prompt(`Current role: ${currentRole}\nEnter new role (${roles.join(', ')}):`, currentRole);
        if (!nextRole || nextRole === currentRole) return;
        if (!roles.includes(nextRole)) {
            alert(`Invalid role. Please choose from: ${roles.join(', ')}`);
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
                fetchUsersList();
                fetchUserStats();
                fetchMetrics();
            } else {
                alert(`Error: ${data.message}`);
            }
        } catch (err) {
            console.error(err);
        }
    };

    // Handle Delete User
    const handleDeleteUser = async (userId, userName) => {
        if (!window.confirm(`Are you sure you want to permanently delete user "${userName}"?`)) return;
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                fetchUsersList();
                fetchUserStats();
                fetchMetrics();
            } else {
                alert(`Error: ${data.message}`);
            }
        } catch (err) {
            console.error(err);
        }
    };

    // Handle Create New User
    const handleCreateUser = async (e) => {
        e.preventDefault();
        try {
            setNewUserLoading(true);
            const res = await apiFetch(`${API_BASE_URL}/api/admin/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(newUserForm)
            });
            const data = await res.json();
            if (data.success) {
                setShowAddUserModal(false);
                setNewUserForm({ name: '', email: '', password: '', role: 'Farmer', district: 'Coimbatore', mobile: '' });
                fetchUsersList();
                fetchUserStats();
                fetchMetrics();
                alert('User created successfully!');
            } else {
                alert(`Error: ${data.message}`);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setNewUserLoading(false);
        }
    };

    // Send Broadcast Notification
    const handleSendNotification = async (e) => {
        e.preventDefault();
        if (!notifForm.title || !notifForm.message) return;
        try {
            setNotifSending(true);
            const res = await apiFetch(`${API_BASE_URL}/api/admin/notifications`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(notifForm)
            });
            const data = await res.json();
            if (data.success) {
                alert('Notification broadcasted successfully!');
                setNotifForm({ title: '', message: '', type: 'system', target: 'all' });
                setActiveModal(null);
                fetchNotifications();
            } else {
                alert(`Error: ${data.message}`);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setNotifSending(false);
        }
    };

    // Update System Settings
    const handleSaveSettings = async (e) => {
        e.preventDefault();
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/admin/system-settings`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(systemSettings)
            });
            const data = await res.json();
            if (data.success) {
                alert('System settings updated successfully!');
                setActiveModal(null);
            } else {
                alert(`Error: ${data.message}`);
            }
        } catch (err) {
            console.error(err);
        }
    };

    // Logout with server-side session termination
    const handleLogout = async () => {
        try {
            const token = localStorage.getItem('token');
            if (token) {
                await apiFetch(`${API_BASE_URL}/api/users/logout`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` }
                }).catch(() => {});
            }
        } finally {
            localStorage.removeItem('token');
            localStorage.removeItem('role');
            localStorage.removeItem('name');
            navigate('/login');
        }
    };

    // Filter Recent Access Records by Search Term
    const filteredRecent = recentAccess.filter(r => {
        if (!searchTerm) return true;
        const q = searchTerm.toLowerCase();
        return (
            (r.userName && r.userName.toLowerCase().includes(q)) ||
            (r.district && r.district.toLowerCase().includes(q)) ||
            (r.module && r.module.toLowerCase().includes(q)) ||
            (r.action && r.action.toLowerCase().includes(q))
        );
    });

    // Farmer Modules sub-navigation items (11 modules)
    const farmerModuleItems = [
        { id: 'crop-nutrient', label: 'Crop & Nutrient Management', icon: '🌿', path: '/admin/crop-nutrient-management' },
        { id: 'disease', label: 'Crop Disease Detector', icon: '🌱', path: '/admin/disease' },
        { id: 'products', label: 'Product Recommendation', icon: '🛒', path: '/admin/products' },
        { id: 'calendar', label: 'Crop Calendar & Activity Planner', icon: '📅', path: '/admin/crop-calendar' },
        { id: 'harvest', label: 'Harvest & Post-Harvest Mgmt', icon: '🧺', path: '/admin/harvest' },
        { id: 'waste', label: 'Agricultural Waste Management', icon: '♻️', path: '/admin/agricultural-waste' },
        { id: 'weather', label: 'Weather Updates', icon: '☀️', path: '/admin/weather' },
        { id: 'schemes', label: 'Government Schemes', icon: '🏛️', path: '/admin/schemes' },
        { id: 'market', label: 'Market & Price Insights', icon: '📊', path: '/admin/market' },
        { id: 'ai-assistant', label: 'AI Assistant', icon: '🤖', path: '/admin/ai-assistant' },
        { id: 'reports', label: 'Smart Report', icon: '📋', path: '/admin/report' }
    ];

    const adminBottomNavItems = useMemo(() => [
        { id: 'user-management', label: 'User Management', icon: '👥', path: '/admin/user-management', isActive: activeNav === 'user-management' },
        { id: 'module-control', label: 'Module Control', icon: '🧩', path: '/admin/module-control', isActive: activeNav === 'module-control' },
        { id: 'usage-analytics', label: 'Usage & Analytics', icon: '📈', path: '/admin/analytics', isActive: activeNav === 'analytics' },
        { id: 'issue-monitoring', label: 'Issue Monitoring', icon: '⚠️', path: '/admin/issue-monitoring', badge: openIssuesCount, isActive: activeNav === 'issue-monitoring' },
        { id: 'reports-insights', label: 'Reports & Insights', icon: '📑', path: '/admin/reports-insights', isActive: activeNav === 'reports-insights' },
        { id: 'system-admin', label: 'System Administration', icon: '⚙️', path: '/admin/system-admin', isActive: activeNav === 'system-admin' && !['users', 'modules', 'analytics'].includes(currentSection) },
        { id: 'settings', label: 'Settings', icon: '🔧', path: '/admin/settings', isActive: activeNav === 'settings' }
    ], [activeNav, currentSection, openIssuesCount]);

    const isFarmerModuleActive = farmerModuleItems.some(item => item.id === activeNav || (item.id === 'crop-nutrient' && (activeNav === 'crop-rec' || activeNav === 'fert-rec')));

    const handleSidebarNavigate = (targetPath) => {
        navigate(targetPath);
        setMobileSidebarOpen(false);
    };

    // Real-data Global Search Results (Modules, Users/Farmers, Issues, Admin Sections)
    const globalSearchResults = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (q.length < 2) return [];
        const results = [];

        searchModules
            .filter(m => (m.name && m.name.toLowerCase().includes(q)) || (m.moduleKey && m.moduleKey.toLowerCase().includes(q)))
            .slice(0, 4)
            .forEach(m => {
                const targetPath = m.route === '/admin' || m.route?.startsWith('/admin') ? m.route : `/admin${m.route}`;
                results.push({ type: 'Module', icon: m.icon || '🧩', title: m.name, sub: `Status: ${m.status}`, path: targetPath });
            });

        searchUsers.slice(0, 4).forEach(u => {
            results.push({ type: u.role || 'User', icon: '👤', title: u.name, sub: `${u.email}${u.district ? ` • ${u.district}` : ''}`, userRole: u.role || 'all' });
        });

        searchIncidents
            .filter(inc => (inc.title && inc.title.toLowerCase().includes(q)) || (inc.affectedModule && inc.affectedModule.toLowerCase().includes(q)))
            .slice(0, 3)
            .forEach(inc => {
                results.push({ type: 'Issue', icon: '⚠️', title: inc.title, sub: `${inc.severity} • ${inc.status}`, path: '/admin/system-admin?section=overview' });
            });

        adminBottomNavItems
            .filter(nav => nav.label.toLowerCase().includes(q))
            .slice(0, 3)
            .forEach(nav => {
                results.push({ type: 'Section', icon: nav.icon, title: nav.label, sub: 'Admin Control Center', path: nav.path });
            });

        return results.slice(0, 8);
    }, [searchTerm, searchModules, searchUsers, searchIncidents, adminBottomNavItems]);

    return (
        <div className={`admin-container ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
            {mobileSidebarOpen && (
                <div className="admin-sidebar-overlay" onClick={() => setMobileSidebarOpen(false)} />
            )}

            {/* ============================================================== */}
            {/* 1. LEFT SIDEBAR                                                */}
            {/* ============================================================== */}
            <aside className={`admin-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileSidebarOpen ? 'mobile-open' : ''}`} aria-label="Admin Navigation">
                {/* Branding Top */}
                <div className="sidebar-brand" onClick={() => handleSidebarNavigate('/admin')} style={{ cursor: 'pointer' }}>
                    <div className="brand-logo-circle">
                        <img
                            src="/market_logo_icon.png"
                            alt="Web-Based Agricultural Intelligence System"
                            className="brand-logo-img"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                    </div>
                    {!sidebarCollapsed && (
                        <div className="brand-text">
                            <div className="brand-title">Web-Based</div>
                            <div className="brand-subtitle">Agricultural Intelligence System</div>
                            <span className="brand-admin-pill">Admin Panel</span>
                        </div>
                    )}
                </div>

                {/* Nav Items */}
                <nav className="sidebar-nav">
                    {/* 1. Dashboard */}
                    <button
                        type="button"
                        title="Dashboard"
                        className={`sidebar-nav-item nav-item-dashboard ${activeNav === 'dashboard' ? 'active' : ''}`}
                        onClick={() => handleSidebarNavigate('/admin')}
                    >
                        <span className="nav-icon">🏠</span>
                        {!sidebarCollapsed && <span className="nav-label">Dashboard</span>}
                    </button>

                    {/* 2. Farmer Modules Accordion */}
                    <div className="sidebar-group">
                        <div className={`sidebar-group-row ${activeNav === 'farmer-modules' ? 'active' : isFarmerModuleActive ? 'group-active' : ''}`}>
                            <button
                                type="button"
                                title="Farmer Modules"
                                className="sidebar-group-nav-btn"
                                onClick={() => handleSidebarNavigate('/admin/farmer-modules')}
                            >
                                <span className="nav-icon">🌾</span>
                                {!sidebarCollapsed && <span className="nav-label">Farmer Modules</span>}
                            </button>
                            {!sidebarCollapsed && (
                                <button
                                    type="button"
                                    className="sidebar-group-chevron-btn"
                                    aria-label={farmerModulesOpen ? 'Collapse Farmer Modules' : 'Expand Farmer Modules'}
                                    aria-expanded={farmerModulesOpen}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        toggleFarmerModules();
                                    }}
                                >
                                    <span className={`group-chevron ${farmerModulesOpen ? 'open' : ''}`}>⌃</span>
                                </button>
                            )}
                        </div>

                        {!sidebarCollapsed && farmerModulesOpen && (
                            <div className="sidebar-subnav" role="group" aria-label="Farmer Modules">
                                {farmerModuleItems.map(sub => {
                                    const isSubActive = activeNav === sub.id || (sub.id === 'crop-nutrient' && (activeNav === 'crop-rec' || activeNav === 'fert-rec'));
                                    return (
                                        <button
                                            type="button"
                                            key={sub.id}
                                            className={`sidebar-subnav-item ${isSubActive ? 'active' : ''}`}
                                            onClick={() => handleSidebarNavigate(sub.path)}
                                        >
                                            <span className="subnav-icon">{sub.icon}</span>
                                            <span className="subnav-label">{sub.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* 3–9. Admin Management & System Sections */}
                    {adminBottomNavItems.map(item => (
                        <button
                            type="button"
                            key={item.id}
                            title={item.label}
                            className={`sidebar-nav-item admin-section-btn ${item.isActive ? 'active' : ''}`}
                            onClick={() => handleSidebarNavigate(item.path)}
                        >
                            <span className="nav-icon">{item.icon}</span>
                            {!sidebarCollapsed && (
                                <>
                                    <span className="nav-label">{item.label}</span>
                                    {typeof item.badge === 'number' && item.badge > 0 && (
                                        <span className="nav-count-badge">{item.badge}</span>
                                    )}
                                    <span className="nav-chevron">›</span>
                                </>
                            )}
                        </button>
                    ))}
                </nav>
            </aside>

            {/* ============================================================== */}
            {/* 2. MAIN ADMIN CONTENT AREA                                     */}
            {/* ============================================================== */}
            <main className="admin-main">
                {/* TOP HEADER */}
                <header className="admin-header">
                    <div className="header-left-group">
                        <button
                            type="button"
                            className="header-toggle-btn"
                            onClick={toggleSidebar}
                            aria-label="Toggle navigation sidebar"
                            title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                        >
                            ☰
                        </button>

                        {/* Global Search Bar */}
                        <div className="header-search-wrap" ref={searchBoxRef}>
                            <div className="header-search-bar">
                                <span style={{ fontSize: '15px', color: '#64748b' }}>🔍</span>
                                <input
                                    type="text"
                                    placeholder="Search farmers, modules, reports, issues..."
                                    aria-label="Search farmers, modules, reports, issues"
                                    value={searchTerm}
                                    onFocus={() => setSearchDropdownOpen(true)}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setSearchTerm(val);
                                        if (val.trim().length < 2) setSearchUsers([]);
                                        setSearchDropdownOpen(true);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Escape') setSearchDropdownOpen(false);
                                    }}
                                />
                                {searchTerm && (
                                    <button
                                        type="button"
                                        className="search-clear-btn"
                                        aria-label="Clear search"
                                        onClick={() => { setSearchTerm(''); setSearchDropdownOpen(false); }}
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>

                            {searchDropdownOpen && searchTerm.trim().length >= 2 && (
                                <div className="dropdown-panel global-search-dropdown">
                                    <div className="dropdown-header">
                                        <strong>Search Results</strong>
                                        <span style={{ fontSize: '11px', color: '#64748b' }}>{globalSearchResults.length} found</span>
                                    </div>
                                    <div className="dropdown-list">
                                        {globalSearchResults.length === 0 ? (
                                            <div style={{ padding: '14px', textAlign: 'center', color: '#64748b', fontSize: '12.5px' }}>
                                                No matching modules, users, or issues found.
                                            </div>
                                        ) : (
                                            globalSearchResults.map((res, idx) => (
                                                <button
                                                    type="button"
                                                    key={idx}
                                                    className="search-result-row"
                                                    onClick={() => {
                                                        setSearchDropdownOpen(false);
                                                        if (res.userRole) openUserManagementModal(res.userRole);
                                                        else if (res.path) navigate(res.path);
                                                    }}
                                                >
                                                    <span className="search-result-icon">{res.icon}</span>
                                                    <div className="search-result-body">
                                                        <div className="search-result-title">{res.title}</div>
                                                        <div className="search-result-sub">{res.sub}</div>
                                                    </div>
                                                    <span className="search-result-type">{res.type}</span>
                                                </button>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Header Controls */}
                    <div className="header-actions">
                        {/* Dynamic Live Date & Time */}
                        <div className="header-datetime-box">
                            <div className="datetime-icon">📅</div>
                            <div className="datetime-content">
                                <div className="datetime-date">{currentTime ? currentTime.split(',')[0] : ''}</div>
                                <div className="datetime-time">{currentTime ? currentTime.split(',').slice(1).join(',') : ''}</div>
                            </div>
                        </div>

                        {/* Notifications Bell */}
                        <div className="header-icon-btn" onClick={() => setNotifDropdownOpen(!notifDropdownOpen)} style={{ position: 'relative' }} title="Notifications">
                            <span style={{ fontSize: '18px' }}>🔔</span>
                            <span className={`notif-badge ${unreadNotifCount === 0 ? 'zero' : ''}`}>
                                {unreadNotifCount}
                            </span>

                            {/* Notifications Dropdown */}
                            {notifDropdownOpen && (
                                <div className="dropdown-panel notif-dropdown">
                                    <div className="dropdown-header">
                                        <strong>Notifications ({unreadNotifCount} unread)</strong>
                                        <div style={{ display: 'flex', gap: '6px' }}>
                                            {unreadNotifCount > 0 && (
                                                <button 
                                                    className="dropdown-action-btn" 
                                                    onClick={(e) => { e.stopPropagation(); handleMarkAllNotificationsRead(); }}
                                                    title="Mark all notifications as read"
                                                >
                                                    ✔ Read All
                                                </button>
                                            )}
                                            <button className="dropdown-action-btn" onClick={() => setActiveModal('notification')}>+ Broadcast</button>
                                        </div>
                                    </div>
                                    <div className="dropdown-list">
                                        {notifications.length === 0 ? (
                                            <div style={{ padding: '16px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                                                No notifications found.
                                            </div>
                                        ) : (
                                            notifications.slice(0, 8).map(n => (
                                                <div 
                                                    key={n._id} 
                                                    className={`notif-item ${!n.isRead ? 'unread' : 'read'}`}
                                                    onClick={() => !n.isRead && handleMarkNotificationRead(n._id)}
                                                    style={{ cursor: !n.isRead ? 'pointer' : 'default' }}
                                                    title={!n.isRead ? 'Click to mark as read' : ''}
                                                >
                                                    <div className="notif-title">
                                                        {!n.isRead && <span style={{ color: '#ef4444', marginRight: '6px' }}>●</span>}
                                                        {n.title}
                                                    </div>
                                                    <div className="notif-msg">{n.message}</div>
                                                    <div className="notif-time">{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Settings Shortcut (Navigates to Admin Settings) */}
                        <button type="button" className="header-settings-btn" onClick={() => navigate('/admin/settings')}>
                            <span style={{ fontSize: '15px' }}>⚙</span>
                            <span>Settings</span>
                        </button>

                        {/* Administrator Profile */}
                        <div className="admin-profile-box" onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}>
                            <div className="admin-avatar-circle">
                                <span>👤</span>
                            </div>
                            <div className="admin-profile-info">
                                <div className="admin-name">{adminName}</div>
                                <div className="admin-role">{adminDisplayRole}</div>
                            </div>
                            <span style={{ fontSize: '11px', color: '#64748b', marginLeft: '2px' }}>▾</span>

                            {/* Profile Dropdown */}
                            {profileDropdownOpen && (
                                <div className="dropdown-panel profile-dropdown">
                                    <div style={{ padding: '12px 16px', borderBottom: '1px solid #f1f5f9' }}>
                                        <div style={{ fontWeight: '700', fontSize: '14px', color: '#0f172a' }}>{adminName}</div>
                                        <div style={{ fontSize: '12px', color: '#64748b' }}>{adminDisplayRole}</div>
                                    </div>
                                    <button className="profile-menu-item" onClick={() => { navigate('/admin/settings'); setProfileDropdownOpen(false); }}>
                                        ⚙ Admin Settings
                                    </button>
                                    <button className="profile-menu-item" onClick={() => { setActiveModal('settings'); setProfileDropdownOpen(false); }}>
                                        🛠️ Platform Preferences
                                    </button>
                                    <button className="profile-menu-item" onClick={() => { openUserManagementModal('Admin'); setProfileDropdownOpen(false); }}>
                                        👥 Admin Privileges
                                    </button>
                                    <button className="profile-menu-item logout" onClick={handleLogout}>
                                        🚪 Log Out
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                <div className="admin-scrollable-content" style={{ backgroundColor: getModuleWorkspaceBg(activeNav), transition: 'background-color 0.3s ease' }}>
                    {activeNav === 'dashboard' && (
                        <>
                    {/* ============================================================== */}
                    {/* 3. ADMIN CONTROL CENTER HERO BANNER                            */}
                    {/* ============================================================== */}
                    <section className="control-center-hero" aria-label="Admin Control Center">
                        <div className="hero-content-wrap">
                            <div className="hero-left-block">
                                <div className="hero-title-row">
                                    <div className="hero-crown-badge" aria-hidden="true">👑</div>
                                    <div>
                                        <h1 className="hero-main-heading">Admin Control Center</h1>
                                        <p className="hero-sub-heading">
                                            Monitor, Manage, Control &amp; Analyze Your Agricultural Intelligence Platform
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="hero-features-grid">
                                <div className="hero-feature-pill"><span className="hero-check">✓</span><span>Full Module Control</span></div>
                                <div className="hero-feature-pill"><span className="hero-check">✓</span><span>User Monitoring</span></div>
                                <div className="hero-feature-pill"><span className="hero-check">✓</span><span>Real-Time Analytics</span></div>
                                <div className="hero-feature-pill"><span className="hero-check">✓</span><span>Issue Resolution</span></div>
                            </div>
                        </div>
                    </section>

                    {/* ============================================================== */}
                    {/* 4. SIX REAL-DATA KPI CARDS                                     */}
                    {/* ============================================================== */}
                    <section className="kpi-six-grid" aria-label="Key Platform Metrics">
                        {/* CARD 1: TOTAL FARMERS */}
                        <div
                            className="kpi-card kpi-mint"
                            onClick={() => navigate('/admin/system-admin?section=users')}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/system-admin?section=users')}
                        >
                            <div className="kpi-icon-circle mint">👥</div>
                            <div className="kpi-content">
                                <div className="kpi-label">Total Farmers</div>
                                {loadingMetrics ? (
                                    <div className="kpi-skeleton" />
                                ) : metricsError ? (
                                    <div className="kpi-error-row">
                                        <span className="kpi-error-text">Unavailable</span>
                                        <button type="button" className="kpi-retry-btn" onClick={(e) => { e.stopPropagation(); fetchMetrics(); }}>Retry</button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="kpi-value">{Number(metrics.totalFarmers ?? 0).toLocaleString()}</div>
                                        <div className="kpi-meta-pill mint">
                                            {metrics.trends?.farmers?.growth ? `${metrics.trends.farmers.growth} (7d)` : 'Registered Farmers'}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* CARD 2: ACTIVE USERS */}
                        <div
                            className="kpi-card kpi-blue"
                            onClick={() => navigate('/admin/system-admin?section=users')}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/system-admin?section=users')}
                        >
                            <div className="kpi-icon-circle blue">👤</div>
                            <div className="kpi-content">
                                <div className="kpi-label">Active Users</div>
                                {loadingMetrics ? (
                                    <div className="kpi-skeleton" />
                                ) : metricsError ? (
                                    <div className="kpi-error-row">
                                        <span className="kpi-error-text">Unavailable</span>
                                        <button type="button" className="kpi-retry-btn" onClick={(e) => { e.stopPropagation(); fetchMetrics(); }}>Retry</button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="kpi-value">{Number(metrics.activeUsersToday ?? 0).toLocaleString()}</div>
                                        <div className="kpi-meta-pill blue">
                                            {metrics.trends?.activeUsers?.growth ? `${metrics.trends.activeUsers.growth} • Today` : 'Active Today'}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* CARD 3: ACTIVE MODULES */}
                        <div
                            className="kpi-card kpi-lavender"
                            onClick={() => navigate('/admin/system-admin?section=modules')}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/system-admin?section=modules')}
                        >
                            <div className="kpi-icon-circle lavender">🧩</div>
                            <div className="kpi-content">
                                <div className="kpi-label">Active Modules</div>
                                {modulesKpi.loading ? (
                                    <div className="kpi-skeleton" />
                                ) : modulesKpi.error || !modulesKpi.summary ? (
                                    <div className="kpi-error-row">
                                        <span className="kpi-error-text">Unavailable</span>
                                        <button type="button" className="kpi-retry-btn" onClick={(e) => { e.stopPropagation(); fetchModulesKpi(); }}>Retry</button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="kpi-value">
                                            {Number(modulesKpi.summary.active ?? 0)} / {Number(modulesKpi.summary.total ?? 0)}
                                        </div>
                                        <div className="kpi-meta-pill lavender">
                                            {(modulesKpi.summary.disabled + modulesKpi.summary.maintenance + modulesKpi.summary.archived) > 0
                                                ? `${modulesKpi.summary.disabled + modulesKpi.summary.maintenance + modulesKpi.summary.archived} Inactive/Frozen`
                                                : 'All Running'}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* CARD 4: TOTAL MODULE USAGE */}
                        <div
                            className="kpi-card kpi-cream"
                            onClick={() => navigate('/admin/system-admin?section=analytics')}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/system-admin?section=analytics')}
                        >
                            <div className="kpi-icon-circle cream">📊</div>
                            <div className="kpi-content">
                                <div className="kpi-label">Total Module Usage</div>
                                {usageKpi.loading ? (
                                    <div className="kpi-skeleton" />
                                ) : usageKpi.error || usageKpi.overallTotal === null ? (
                                    <div className="kpi-error-row">
                                        <span className="kpi-error-text">Unavailable</span>
                                        <button type="button" className="kpi-retry-btn" onClick={(e) => { e.stopPropagation(); fetchUsageKpi(); }}>Retry</button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="kpi-value">{Number(usageKpi.overallTotal).toLocaleString()}</div>
                                        <div className="kpi-meta-pill cream">
                                            Last 30 Days • {usageKpi.moduleCount} Sources
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* CARD 5: OPEN ISSUES */}
                        <div
                            className="kpi-card kpi-rose"
                            onClick={() => navigate('/admin/system-admin?section=overview')}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/system-admin?section=overview')}
                        >
                            <div className="kpi-icon-circle rose">⚠️</div>
                            <div className="kpi-content">
                                <div className="kpi-label">Open Issues</div>
                                {issuesKpi.loading ? (
                                    <div className="kpi-skeleton" />
                                ) : issuesKpi.error || !issuesKpi.summary ? (
                                    <div className="kpi-error-row">
                                        <span className="kpi-error-text">Unavailable</span>
                                        <button type="button" className="kpi-retry-btn" onClick={(e) => { e.stopPropagation(); fetchIssuesKpi(); }}>Retry</button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="kpi-value">{Number(issuesKpi.summary.open ?? 0).toLocaleString()}</div>
                                        <div className={`kpi-meta-pill ${Number(issuesKpi.summary.open ?? 0) > 0 ? 'rose' : 'mint'}`}>
                                            {Number(issuesKpi.summary.open ?? 0) > 0
                                                ? `${issuesKpi.summary.critical || 0} Critical • Needs Action`
                                                : 'All Clear'}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* CARD 6: SYSTEM STATUS */}
                        {(() => {
                            const isHealthy = !healthKpi.error &&
                                healthKpi.data?.backend?.status === 'Operational' &&
                                healthKpi.data?.database?.status === 'Connected';
                            const statusText = healthKpi.error || !healthKpi.data
                                ? 'Unavailable'
                                : isHealthy
                                    ? 'Healthy'
                                    : 'Degraded';
                            return (
                                <div
                                    className={`kpi-card ${isHealthy || healthKpi.loading ? 'kpi-teal' : 'kpi-rose'}`}
                                    onClick={() => navigate('/admin/system-admin')}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/system-admin')}
                                >
                                    <div className={`kpi-icon-circle ${isHealthy || healthKpi.loading ? 'teal' : 'rose'}`}>💓</div>
                                    <div className="kpi-content">
                                        <div className="kpi-label">System Status</div>
                                        {healthKpi.loading ? (
                                            <div className="kpi-skeleton" />
                                        ) : healthKpi.error || !healthKpi.data ? (
                                            <div className="kpi-error-row">
                                                <span className="kpi-error-text">Unavailable</span>
                                                <button type="button" className="kpi-retry-btn" onClick={(e) => { e.stopPropagation(); fetchHealthKpi(); }}>Retry</button>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="kpi-value" style={{ fontSize: '21px' }}>{statusText}</div>
                                                <div className={`kpi-meta-pill ${isHealthy ? 'teal' : 'rose'}`}>
                                                    API: {healthKpi.data.backend?.status} • DB: {healthKpi.data.database?.status}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })()}
                    </section>

                    {/* ============================================================== */}
                    {/* 5. MODULE USAGE OVERVIEW & MODULE STATUS SUMMARY               */}
                    {/* ============================================================== */}
                    <section className="overview-two-col-grid">
                        {/* 3. Module Usage Overview */}
                        <div className="content-card overview-usage-card">
                            <div className="card-header">
                                <div className="card-title-group">
                                    <span className="title-icon green">📊</span>
                                    <div>
                                        <h3 className="card-title">Module Usage Overview</h3>
                                        <div className="card-sub-meta">
                                            {usageTrends.data?.dates?.length > 0
                                                ? `${usageTrends.data.dates[0].label} – ${usageTrends.data.dates[usageTrends.data.dates.length - 1].label} (${usageTrends.range})`
                                                : `Range: ${usageTrends.range}`}
                                        </div>
                                    </div>
                                </div>
                                <div className="card-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <select
                                        className="header-dropdown-select"
                                        aria-label="Select module usage range"
                                        value={usageTrends.range}
                                        onChange={(e) => fetchUsageKpi(e.target.value)}
                                    >
                                        <option value="7d">Last 7 Days</option>
                                        <option value="30d">Last 30 Days</option>
                                        <option value="90d">Last 90 Days</option>
                                    </select>
                                    <button type="button" className="card-action-link" onClick={() => navigate('/admin/system-admin?section=analytics')}>
                                        View Analytics →
                                    </button>
                                </div>
                            </div>

                            {usageTrends.loading ? (
                                <div className="overview-state-box">Loading module usage trends...</div>
                            ) : usageTrends.error ? (
                                <div className="overview-state-box error">
                                    <span>{usageTrends.error}</span>
                                    <button type="button" className="kpi-retry-btn" onClick={() => fetchUsageKpi(usageTrends.range)}>Retry</button>
                                </div>
                            ) : !usageTrends.data?.hasData || !usageTrends.data?.modules?.length ? (
                                <div className="overview-state-box">No module usage records found for the selected range.</div>
                            ) : (() => {
                                const dates = usageTrends.data.dates || [];
                                const topSeries = usageTrends.data.modules.slice(0, 3);
                                const overall = usageTrends.data.overallTotal || 1;
                                const seriesColors = ['#16a34a', '#2563eb', '#f59e0b'];
                                const maxDaily = Math.max(
                                    ...topSeries.flatMap(m => m.dailyUsage || []),
                                    1
                                );
                                const svgW = 520;
                                const svgH = 165;
                                const padX = 12;
                                const padY = 14;
                                const plotW = svgW - padX * 2;
                                const plotH = svgH - padY * 2;
                                const stepIdx = Math.max(1, Math.floor(dates.length / 6));

                                return (
                                    <div className="usage-overview-body">
                                        <div className="usage-chart-box">
                                            <svg viewBox={`0 0 ${svgW} ${svgH + 22}`} className="usage-svg-chart" role="img" aria-label="Module usage trend chart">
                                                {[0, 0.25, 0.5, 0.75, 1].map((t, gi) => {
                                                    const gy = padY + plotH * (1 - t);
                                                    return (
                                                        <g key={gi}>
                                                            <line x1={padX} y1={gy} x2={svgW - padX} y2={gy} stroke="#e2e8f0" strokeDasharray="3 3" />
                                                            <text x={padX} y={gy - 3} fontSize="9.5" fill="#94a3b8">{Math.round(maxDaily * t)}</text>
                                                        </g>
                                                    );
                                                })}
                                                {topSeries.map((mod, sIdx) => {
                                                    const vals = mod.dailyUsage || [];
                                                    const pts = vals.map((v, i) => {
                                                        const x = dates.length > 1 ? padX + (i / (dates.length - 1)) * plotW : padX + plotW / 2;
                                                        const y = padY + plotH - (v / maxDaily) * plotH;
                                                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                                                    }).join(' ');
                                                    return (
                                                        <polyline
                                                            key={mod.moduleKey}
                                                            fill="none"
                                                            stroke={seriesColors[sIdx]}
                                                            strokeWidth="2.4"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            points={pts}
                                                        />
                                                    );
                                                })}
                                                {dates.map((d, i) => {
                                                    if (i % stepIdx !== 0 && i !== dates.length - 1) return null;
                                                    const x = dates.length > 1 ? padX + (i / (dates.length - 1)) * plotW : padX + plotW / 2;
                                                    return (
                                                        <text key={d.date} x={x} y={svgH + 14} textAnchor="middle" fontSize="10" fill="#64748b">
                                                            {d.label}
                                                        </text>
                                                    );
                                                })}
                                            </svg>
                                            <div className="usage-legend-row">
                                                {topSeries.map((mod, sIdx) => (
                                                    <span key={mod.moduleKey} className="usage-legend-item">
                                                        <span className="usage-legend-dot" style={{ backgroundColor: seriesColors[sIdx] }} />
                                                        <span>{mod.name}</span>
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="usage-top-list">
                                            <div className="usage-top-header">
                                                <span>Top Modules</span>
                                                <span>{Number(usageTrends.data.overallTotal).toLocaleString()} total</span>
                                            </div>
                                            {usageTrends.data.modules.slice(0, 5).map((mod, idx) => {
                                                const pct = ((mod.totalUsage / overall) * 100).toFixed(1);
                                                return (
                                                    <div key={mod.moduleKey} className="usage-dist-item">
                                                        <div className="usage-dist-top">
                                                            <span className="usage-dist-name">{mod.icon} {mod.name}</span>
                                                            <span className="usage-dist-val">{mod.totalUsage.toLocaleString()} ({pct}%)</span>
                                                        </div>
                                                        <div className="usage-dist-track">
                                                            <div
                                                                className="usage-dist-fill"
                                                                style={{ width: `${Math.min(100, Math.max(4, parseFloat(pct)))}%`, backgroundColor: seriesColors[idx % seriesColors.length] }}
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>

                        {/* 5. Module Status Summary */}
                        <div className="content-card module-status-card">
                            <div className="card-header">
                                <div className="card-title-group">
                                    <span className="title-icon green">🧩</span>
                                    <h3 className="card-title">Module Status Summary</h3>
                                </div>
                                <button type="button" className="card-action-link" onClick={() => navigate('/admin/system-admin?section=modules')}>
                                    Manage Modules →
                                </button>
                            </div>

                            {modulesKpi.loading ? (
                                <div className="overview-state-box">Loading module statuses...</div>
                            ) : modulesKpi.error || !modulesKpi.summary ? (
                                <div className="overview-state-box error">
                                    <span>{modulesKpi.error || 'Unable to load module statuses.'}</span>
                                    <button type="button" className="kpi-retry-btn" onClick={() => fetchModulesKpi()}>Retry</button>
                                </div>
                            ) : (
                                <>
                                    <div className="status-pills-row">
                                        <span className="status-summary-pill total">Total: {modulesKpi.summary.total}</span>
                                        <span className="status-summary-pill active">Active: {modulesKpi.summary.active}</span>
                                        <span className="status-summary-pill disabled">Disabled: {modulesKpi.summary.disabled}</span>
                                        {modulesKpi.summary.maintenance > 0 && (
                                            <span className="status-summary-pill maint">Maintenance: {modulesKpi.summary.maintenance}</span>
                                        )}
                                    </div>

                                    <div className="module-status-list">
                                        {searchModules.length === 0 ? (
                                            <div className="overview-state-box">No modules registered.</div>
                                        ) : (
                                            searchModules.map(mod => {
                                                const stClass = mod.status === 'Active' ? 'active' : mod.status === 'Maintenance' ? 'maint' : 'disabled';
                                                return (
                                                    <div key={mod._id || mod.moduleKey} className="module-status-row">
                                                        <div className="module-status-name">
                                                            <span>{mod.icon || '📦'}</span>
                                                            <span>{mod.name}</span>
                                                        </div>
                                                        <span className={`mod-badge ${stClass}`}>{mod.status}</span>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </section>

                    {/* ============================================================== */}
                    {/* 6. USER ACTIVITY, RECENT ISSUES & QUICK ADMIN ACTIONS          */}
                    {/* ============================================================== */}
                    <section className="overview-three-col-grid">
                        {/* 4. User Activity Overview */}
                        <div className="content-card user-activity-card">
                            <div className="card-header">
                                <div className="card-title-group">
                                    <span className="title-icon green">👥</span>
                                    <h3 className="card-title">User Activity Overview</h3>
                                </div>
                                <button type="button" className="card-action-link" onClick={() => navigate('/admin/system-admin?section=users')}>
                                    View All →
                                </button>
                            </div>

                            {loadingRecent ? (
                                <div className="overview-state-box">Loading recent user activity...</div>
                            ) : recentError ? (
                                <div className="overview-state-box error">
                                    <span>{recentError}</span>
                                    <button type="button" className="kpi-retry-btn" onClick={() => fetchRecentAccess()}>Retry</button>
                                </div>
                            ) : filteredRecent.length === 0 ? (
                                <div className="overview-state-box">No recent user activity recorded.</div>
                            ) : (
                                <div className="activity-compact-list">
                                    {filteredRecent.slice(0, 5).map((row, idx) => (
                                        <div key={row._id || idx} className="activity-compact-row">
                                            <div className="activity-compact-main">
                                                <div className="activity-user-line">
                                                    <span className="activity-user-name">{row.userName || 'Platform User'}</span>
                                                    <span className="badge-user-type">{row.userType || 'User'}</span>
                                                </div>
                                                <div className="activity-desc-line">
                                                    {row.module} • {row.action}
                                                </div>
                                            </div>
                                            <div className="activity-time-col">
                                                {row.createdAt ? new Date(row.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* 6. Recent Issues Summary */}
                        <div className="content-card recent-issues-card">
                            <div className="card-header">
                                <div className="card-title-group">
                                    <span className="title-icon green">⚠️</span>
                                    <h3 className="card-title">Recent Issues Summary</h3>
                                </div>
                                <button type="button" className="card-action-link" onClick={() => navigate('/admin/system-admin?section=overview')}>
                                    View All →
                                </button>
                            </div>

                            {incidentsState.loading ? (
                                <div className="overview-state-box">Loading open incidents...</div>
                            ) : incidentsState.error ? (
                                <div className="overview-state-box error">
                                    <span>{incidentsState.error}</span>
                                    <button type="button" className="kpi-retry-btn" onClick={() => fetchIncidentsSearch()}>Retry</button>
                                </div>
                            ) : (() => {
                                const unresolved = incidentsState.data.filter(inc => inc.status !== 'Resolved').slice(0, 5);
                                if (unresolved.length === 0) {
                                    return <div className="overview-state-box">No unresolved incidents reported.</div>;
                                }
                                return (
                                    <div className="issues-compact-list">
                                        {unresolved.map(inc => {
                                            const sevClass = inc.severity === 'Critical' ? 'critical' : inc.severity === 'Warning' ? 'warning' : 'info';
                                            return (
                                                <div key={inc._id || inc.incidentKey} className="issue-compact-row">
                                                    <div className="issue-compact-main">
                                                        <div className="issue-compact-title">{inc.title}</div>
                                                        <div className="issue-compact-meta">
                                                            <span className={`issue-sev-badge ${sevClass}`}>{inc.severity}</span>
                                                            <span>{inc.createdAt ? new Date(inc.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</span>
                                                        </div>
                                                    </div>
                                                    <span className="issue-status-pill">{inc.status}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })()}
                        </div>

                        {/* 7. Quick Admin Actions */}
                        <div className="content-card quick-actions-overview-card">
                            <div className="card-header">
                                <div className="card-title-group">
                                    <span className="title-icon green">⚡</span>
                                    <h3 className="card-title">Quick Admin Actions</h3>
                                </div>
                            </div>

                            <div className="quick-shortcuts-grid">
                                <button type="button" className="quick-shortcut-btn mint" onClick={() => navigate('/admin/system-admin?section=users')}>
                                    <span className="shortcut-icon">👥</span>
                                    <span className="shortcut-label">User Management</span>
                                </button>
                                <button type="button" className="quick-shortcut-btn blue" onClick={() => navigate('/admin/system-admin?section=modules')}>
                                    <span className="shortcut-icon">🧩</span>
                                    <span className="shortcut-label">Module Control</span>
                                </button>
                                <button type="button" className="quick-shortcut-btn cream" onClick={() => navigate('/admin/system-admin?section=analytics')}>
                                    <span className="shortcut-icon">📈</span>
                                    <span className="shortcut-label">Usage &amp; Analytics</span>
                                </button>
                                <button type="button" className="quick-shortcut-btn rose" onClick={() => navigate('/admin/system-admin?section=overview')}>
                                    <span className="shortcut-icon">⚠️</span>
                                    <span className="shortcut-label">Issue Monitoring</span>
                                </button>
                                <button type="button" className="quick-shortcut-btn lavender" onClick={() => navigate('/admin/report')}>
                                    <span className="shortcut-icon">📑</span>
                                    <span className="shortcut-label">Reports &amp; Insights</span>
                                </button>
                                <button type="button" className="quick-shortcut-btn teal" onClick={() => navigate('/admin/system-admin')}>
                                    <span className="shortcut-icon">⚙️</span>
                                    <span className="shortcut-label">System Administration</span>
                                </button>
                            </div>
                        </div>
                    </section>
                        </>
                    )}

                    <Suspense fallback={<PageLoader label="Loading admin module..." />}>
                    {activeNav === 'farmer-modules' && (
                        <FarmerModulesOverview />
                    )}

                    {activeNav === 'user-management' && (
                        <UserManagementDashboard />
                    )}

                    {activeNav === 'module-control' && (
                        <ModuleControlDashboard />
                    )}

                    {activeNav === 'analytics' && (
                        <AgriculturalAnalyticsDashboard />
                    )}

                    {activeNav === 'issue-monitoring' && (
                        <IssueMonitoringDashboard />
                    )}

                    {activeNav === 'reports-insights' && (
                        <ReportsInsightsDashboard />
                    )}

                    {activeNav === 'system-admin' && (
                        <div style={{ maxWidth: '1440px', width: '100%', margin: '0 auto' }}>
                            <SystemAdministration onNavigateTab={(t) => navigate(t === 'products' ? '/admin/products' : '/admin/' + t)} />
                        </div>
                    )}

                    {activeNav === 'crop-nutrient' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="crop-nutrient-management" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <CropNutrientManagement
                                    lang="en"
                                    activeSection="crop"
                                    onSelectSection={(sec) => navigate(sec === 'fertilizer' ? '/admin/fertilizer-recommendation' : '/admin/crop-nutrient-management')}
                                    onNavigateTab={(t) => navigate('/admin/' + t)}
                                />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'calendar' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="crop-calendar" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <CropCalendarPlanner lang="en" onNavigateTab={(t) => navigate('/admin/' + t)} />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'harvest' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="harvest-management" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <HarvestPostHarvest lang="en" onNavigateTab={(t) => navigate('/admin/' + t)} />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'waste' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="agricultural-waste" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <AgriculturalWasteManagement lang="en" onNavigateTab={(t) => navigate('/admin/' + t)} />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'disease' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="crop-disease-detector" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <CropDiseaseDetector onNavigateTab={(t) => navigate(t === 'products' ? '/admin/products' : '/admin/' + t)} />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'crop-rec' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="crop-recommendation" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <CropRecommendation onNavigateTab={(t) => navigate(t === 'fertilizer' ? '/admin/fertilizer-recommendation' : '/admin/' + t)} />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'fert-rec' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="fertilizer-recommendation" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <FertilizerRecommendation onNavigateTab={(t) => navigate('/admin/' + t)} />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'weather' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="weather-updates" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <Weather />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'schemes' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="govt-schemes" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <Schemes />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'ai-assistant' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="ai-assistant" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <Chatbot onLogout={handleLogout} onTabChange={(target) => navigate('/admin/' + target)} />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'market' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="market-insights" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <Market />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'products' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="product-recommendation" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <Products />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'reports' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <ModuleAccessGuard moduleKey="smart-farmer-report" userRole="Admin" onReturn={() => navigate('/admin')}>
                                <Report />
                            </ModuleAccessGuard>
                        </div>
                    )}

                    {activeNav === 'settings' && (
                        <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                            <SystemSettingsDashboard />
                        </div>
                    )}

                    {activeNav === 'invalid' && (
                        <div style={{ maxWidth: '600px', width: '100%', margin: '60px auto' }}>
                            <NotFound />
                        </div>
                    )}
                    </Suspense>
                </div>
            </main>

            {/* ============================================================== */}
            {/* 8. MODALS & SUB-PANELS (Fully Functional)                      */}
            {/* ============================================================== */}

            {/* MODAL 1: USER MANAGEMENT (View, Search, Filter, Roles, Delete, Add) */}
            {activeModal === 'users' && (
                <div className="modal-backdrop">
                    <div className="modal-panel large">
                        <div className="modal-top">
                            <div>
                                <h3 className="modal-title">👥 User Management</h3>
                                <p className="modal-sub">View, filter, manage privileges, and register platform users</p>
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button className="btn-create" onClick={() => setShowAddUserModal(true)}>+ Add User</button>
                                <button className="btn-close" onClick={() => setActiveModal(null)}>✕</button>
                            </div>
                        </div>

                        {/* Filters */}
                        <div className="modal-filters-bar">
                            <div className="role-tabs">
                                {['all', 'Farmer', 'Agriculture Officer', 'Researcher', 'Admin', 'Other'].map(r => (
                                    <button
                                        key={r}
                                        className={`role-tab-btn ${selectedUserTypeFilter === r ? 'active' : ''}`}
                                        onClick={() => {
                                            setSelectedUserTypeFilter(r);
                                            fetchUsersList(r, userSearch);
                                        }}
                                    >
                                        {r === 'all' ? 'All Users' : r}
                                    </button>
                                ))}
                            </div>
                            <input
                                type="text"
                                className="modal-search-input"
                                placeholder="Search by name, email, district..."
                                value={userSearch}
                                onChange={(e) => {
                                    setUserSearch(e.target.value);
                                    fetchUsersList(selectedUserTypeFilter, e.target.value);
                                }}
                            />
                        </div>

                        {/* Users Table */}
                        <div className="table-modal-wrapper">
                            {usersLoading ? (
                                <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Loading users database...</div>
                            ) : usersList.length === 0 ? (
                                <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>No users found matching current filters.</div>
                            ) : (
                                <table className="admin-records-table">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Email</th>
                                            <th>Role</th>
                                            <th>District</th>
                                            <th>Registered</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {usersList.map(u => (
                                            <tr key={u._id}>
                                                <td style={{ fontWeight: '700', color: '#0f172a' }}>{u.name}</td>
                                                <td>{u.email}</td>
                                                <td>
                                                    <span className={`badge-role ${u.role === 'Admin' ? 'admin' : u.role === 'Agriculture Officer' ? 'officer' : u.role === 'Researcher' ? 'researcher' : 'farmer'}`}>
                                                        {u.role || 'Farmer'}
                                                    </span>
                                                </td>
                                                <td>{u.district || u.farmDetails?.district || 'Tamil Nadu'}</td>
                                                <td style={{ fontSize: '12px', color: '#64748b' }}>
                                                    {new Date(u.createdAt).toLocaleDateString()}
                                                </td>
                                                <td>
                                                    <div style={{ display: 'flex', gap: '6px' }}>
                                                        <button className="btn-action edit" onClick={() => handleRoleChange(u._id, u.role || 'Farmer')}>
                                                            Change Role
                                                        </button>
                                                        <button className="btn-action delete" onClick={() => handleDeleteUser(u._id, u.name)}>
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* SUB-MODAL: ADD NEW USER */}
            {showAddUserModal && (
                <div className="modal-backdrop sub-modal">
                    <div className="modal-panel compact">
                        <div className="modal-top">
                            <h3 className="modal-title">Register New User</h3>
                            <button className="btn-close" onClick={() => setShowAddUserModal(false)}>✕</button>
                        </div>
                        <form onSubmit={handleCreateUser} className="modal-form">
                            <div className="form-group">
                                <label>Full Name</label>
                                <input
                                    type="text"
                                    required
                                    value={newUserForm.name}
                                    onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                                    placeholder="e.g. Dr. S. Anbarasan"
                                />
                            </div>
                            <div className="form-group">
                                <label>Email Address</label>
                                <input
                                    type="email"
                                    required
                                    value={newUserForm.email}
                                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                                    placeholder="e.g. user@agrisystem.com"
                                />
                            </div>
                            <div className="form-group">
                                <label>Password</label>
                                <input
                                    type="password"
                                    required
                                    value={newUserForm.password}
                                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                                    placeholder="Min 6 characters"
                                />
                            </div>
                            <div className="form-row">
                                <div className="form-group half">
                                    <label>Role</label>
                                    <select
                                        value={newUserForm.role}
                                        onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                                    >
                                        <option value="Farmer">Farmer</option>
                                        <option value="Agriculture Officer">Agriculture Officer</option>
                                        <option value="Researcher">Researcher</option>
                                        <option value="Other">Other</option>
                                        <option value="Admin">Admin</option>
                                    </select>
                                </div>
                                <div className="form-group half">
                                    <label>District</label>
                                    <input
                                        type="text"
                                        value={newUserForm.district}
                                        onChange={(e) => setNewUserForm({ ...newUserForm, district: e.target.value })}
                                        placeholder="Coimbatore"
                                    />
                                </div>
                            </div>
                            <div className="form-actions">
                                <button type="button" className="btn-secondary" onClick={() => setShowAddUserModal(false)}>Cancel</button>
                                <button type="submit" className="btn-primary" disabled={newUserLoading}>
                                    {newUserLoading ? 'Creating...' : 'Create Account'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: FULL RECENT ACCESS RECORDS (View All) */}
            {activeModal === 'recentRecords' && (
                <div className="modal-backdrop">
                    <div className="modal-panel large">
                        <div className="modal-top">
                            <div>
                                <h3 className="modal-title">📑 Complete User Access Records Log</h3>
                                <p className="modal-sub">Real-time audit log of authenticated farmers, queries, image uploads, and system events</p>
                            </div>
                            <button className="btn-close" onClick={() => setActiveModal(null)}>✕</button>
                        </div>
                        <div className="table-modal-wrapper">
                            <table className="admin-records-table">
                                <thead>
                                    <tr>
                                        <th>Timestamp</th>
                                        <th>User Name</th>
                                        <th>User Type</th>
                                        <th>District</th>
                                        <th>Accessed Module</th>
                                        <th>Action Taken</th>
                                        <th>Device</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentAccess.map((row, idx) => (
                                        <tr key={row._id || idx}>
                                            <td style={{ fontSize: '12px', color: '#64748b' }}>
                                                {new Date(row.createdAt).toLocaleString()}
                                            </td>
                                            <td style={{ fontWeight: '700', color: '#0f172a' }}>{row.userName}</td>
                                            <td>
                                                <span className="badge-user-type">{row.userType}</span>
                                            </td>
                                            <td>{row.district}</td>
                                            <td style={{ fontWeight: '600' }}>{row.module}</td>
                                            <td style={{ color: '#475569' }}>{row.action}</td>
                                            <td>
                                                <span className="badge-device">{row.device}</span>
                                            </td>
                                            <td>
                                                <span className="badge-status-success">● {row.status}</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 3: BROADCAST NOTIFICATION */}
            {activeModal === 'notification' && (
                <div className="modal-backdrop">
                    <div className="modal-panel compact">
                        <div className="modal-top">
                            <h3 className="modal-title">🔔 Broadcast Platform Notification</h3>
                            <button className="btn-close" onClick={() => setActiveModal(null)}>✕</button>
                        </div>
                        <form onSubmit={handleSendNotification} className="modal-form">
                            <div className="form-group">
                                <label>Notification Title</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Heavy Rain Alert for Western Districts"
                                    value={notifForm.title}
                                    onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>Message Content</label>
                                <textarea
                                    required
                                    rows="4"
                                    placeholder="Enter message details for farmers and platform users..."
                                    value={notifForm.message}
                                    onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })}
                                ></textarea>
                            </div>
                            <div className="form-row">
                                <div className="form-group half">
                                    <label>Alert Category</label>
                                    <select
                                        value={notifForm.type}
                                        onChange={(e) => setNotifForm({ ...notifForm, type: e.target.value })}
                                    >
                                        <option value="system">System Notice</option>
                                        <option value="alert">Severe Weather Alert</option>
                                        <option value="market">Market Price Surge</option>
                                        <option value="general">General Advisory</option>
                                    </select>
                                </div>
                                <div className="form-group half">
                                    <label>Target Audience</label>
                                    <select
                                        value={notifForm.target}
                                        onChange={(e) => setNotifForm({ ...notifForm, target: e.target.value })}
                                    >
                                        <option value="all">All Platform Users</option>
                                        <option value="farmers">Farmers Only</option>
                                        <option value="officers">Agriculture Officers</option>
                                        <option value="researchers">Researchers</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-actions">
                                <button type="button" className="btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                                <button type="submit" className="btn-primary" disabled={notifSending}>
                                    {notifSending ? 'Broadcasting...' : 'Broadcast Notification'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 4: SYSTEM SETTINGS */}
            {activeModal === 'settings' && (
                <div className="modal-backdrop">
                    <div className="modal-panel compact">
                        <div className="modal-top">
                            <h3 className="modal-title">⚙️ System & Platform Settings</h3>
                            <button className="btn-close" onClick={() => setActiveModal(null)}>✕</button>
                        </div>
                        <form onSubmit={handleSaveSettings} className="modal-form">
                            <div className="form-group">
                                <label>Platform Name</label>
                                <input
                                    type="text"
                                    value={systemSettings.platformName}
                                    onChange={(e) => setSystemSettings({ ...systemSettings, platformName: e.target.value })}
                                />
                            </div>
                            <div className="form-group checkbox-row">
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={systemSettings.autoMarketSync}
                                        onChange={(e) => setSystemSettings({ ...systemSettings, autoMarketSync: e.target.checked })}
                                    />
                                    <span>Automatic Daily Mandi Price Sync (06:00 AM IST)</span>
                                </label>
                            </div>
                            <div className="form-group checkbox-row">
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={systemSettings.emailAlertsEnabled}
                                        onChange={(e) => setSystemSettings({ ...systemSettings, emailAlertsEnabled: e.target.checked })}
                                    />
                                    <span>Enable Email Alerts & Weather Advisory Webhooks</span>
                                </label>
                            </div>
                            <div className="settings-info-box">
                                <div><strong>Database Status:</strong> <span style={{ color: '#16a34a' }}>● Connected (agricultural_intelligence_db)</span></div>
                                <div><strong>Uptime:</strong> {Math.round((systemSettings.uptimeSeconds || 3600) / 60)} minutes</div>
                                <div><strong>Node Version:</strong> {systemSettings.activeNodeVersion || 'v20.x'}</div>
                            </div>
                            <div className="form-actions">
                                <button type="button" className="btn-secondary" onClick={() => setActiveModal(null)}>Close</button>
                                <button type="submit" className="btn-primary">Save Changes</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 5: SMART REPORTS ARCHIVE */}
            {activeModal === 'reports' && (
                <div className="modal-backdrop">
                    <div className="modal-panel large">
                        <div className="modal-top">
                            <div>
                                <h3 className="modal-title">📋 Smart Farmer Reports Archive</h3>
                                <p className="modal-sub">Administrative read-only archive of advisory queries and farm logs</p>
                            </div>
                            <button className="btn-close" onClick={() => setActiveModal(null)}>✕</button>
                        </div>
                        <div style={{ padding: '20px' }}>
                            <div style={{ padding: '16px', backgroundColor: '#ecfdf5', borderRadius: '10px', color: '#065f46', fontSize: '13.5px', marginBottom: '16px' }}>
                                💡 Farmer smart report generation, PDF export, and printing remain fully functional on the farmer-facing UI. This panel monitors generated queries and audits system health.
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                                <div className="report-metric-tile">
                                    <div className="tile-title">Total Crop Inquiries</div>
                                    <div className="tile-value">{metrics.totalCropQueries}</div>
                                </div>
                                <div className="report-metric-tile">
                                    <div className="tile-title">Total Disease Inspections</div>
                                    <div className="tile-value">{metrics.diseaseReports}</div>
                                </div>
                                <div className="report-metric-tile">
                                    <div className="tile-title">Total AI Consultations</div>
                                    <div className="tile-value">46</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================== */}
            {/* 9. STYLESHEET MATCHING THE MULTICOLOR REFERENCE DESIGN        */}
            {/* ============================================================== */}
            <style>{`
                /* Container and Layout */
                .admin-container {
                    display: flex;
                    min-height: 100vh;
                    background-color: #F5F8F2;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                    color: #12352A;
                    box-sizing: border-box;
                    overflow-x: hidden;
                    width: 100%;
                }

                /* Sidebar */
                .admin-sidebar {
                    width: 272px;
                    background: linear-gradient(180deg, #0b3d24 0%, #062b18 100%);
                    color: #ffffff;
                    display: flex;
                    flex-direction: column;
                    flex-shrink: 0;
                    box-shadow: 2px 0 18px rgba(4, 30, 18, 0.22);
                    position: sticky;
                    top: 0;
                    height: 100vh;
                    max-height: 100vh;
                    overflow-y: auto;
                    overflow-x: hidden;
                    z-index: 60;
                    border-right: 1px solid rgba(255, 255, 255, 0.08);
                    transition: width 0.22s ease, transform 0.24s ease;
                }

                .admin-sidebar.collapsed {
                    width: 76px;
                }

                .admin-sidebar.collapsed .sidebar-brand {
                    padding: 18px 14px;
                    justify-content: center;
                }

                .admin-sidebar.collapsed .sidebar-nav-item {
                    justify-content: center;
                    padding: 10px 8px;
                }

                .admin-sidebar-overlay {
                    display: none;
                }

                .sidebar-brand {
                    padding: 18px 16px;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                }

                .brand-logo-circle {
                    width: 44px;
                    height: 44px;
                    border-radius: 50%;
                    background: rgba(34, 197, 94, 0.18);
                    border: 1.5px solid rgba(134, 239, 172, 0.45);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    overflow: hidden;
                }

                .brand-logo-img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .brand-text {
                    display: flex;
                    flex-direction: column;
                    min-width: 0;
                }

                .brand-title {
                    font-size: 14px;
                    font-weight: 800;
                    color: #ffffff;
                    line-height: 1.2;
                }

                .brand-subtitle {
                    font-size: 11px;
                    font-weight: 600;
                    color: #bbf7d0;
                    line-height: 1.25;
                    margin-top: 2px;
                }

                .brand-admin-pill {
                    display: inline-block;
                    align-self: flex-start;
                    margin-top: 6px;
                    padding: 2px 10px;
                    border-radius: 999px;
                    background: #16a34a;
                    color: #ffffff;
                    font-size: 10.5px;
                    font-weight: 800;
                    letter-spacing: 0.2px;
                }

                .sidebar-nav {
                    display: flex;
                    flex-direction: column;
                    padding: 12px 10px 20px 10px;
                    gap: 5px;
                    flex: 1;
                }

                .sidebar-nav-item {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    width: 100%;
                    padding: 9px 12px;
                    border-radius: 11px;
                    font-size: 13px;
                    font-weight: 700;
                    text-align: left;
                    cursor: pointer;
                    transition: all 0.18s ease;
                    border: 1px solid transparent;
                    position: relative;
                    outline: none;
                    text-decoration: none;
                    background: rgba(255, 255, 255, 0.04);
                    color: #e2f5ea;
                }

                .sidebar-nav-item:hover {
                    background: rgba(34, 197, 94, 0.22);
                    color: #ffffff;
                    border-color: rgba(134, 239, 172, 0.25);
                }

                .sidebar-nav-item:focus-visible,
                .sidebar-subnav-item:focus-visible {
                    outline: 2px solid #86efac;
                    outline-offset: 2px;
                }

                .sidebar-nav-item.active {
                    background: linear-gradient(90deg, #bbf7d0 0%, #6ee7b7 100%) !important;
                    color: #064e3b !important;
                    border-color: #a7f3d0 !important;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
                }

                .sidebar-nav-item.active .nav-chevron {
                    color: #064e3b;
                }

                .sidebar-group {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }

                .sidebar-group-row {
                    display: flex;
                    align-items: center;
                    width: 100%;
                    border-radius: 11px;
                    border: 1px solid transparent;
                    background: rgba(255, 255, 255, 0.04);
                    transition: all 0.18s ease;
                    overflow: hidden;
                }

                .sidebar-group-row:hover {
                    background: rgba(34, 197, 94, 0.22);
                    border-color: rgba(134, 239, 172, 0.25);
                }

                .sidebar-group-row.group-active {
                    background: rgba(34, 197, 94, 0.2);
                    border-color: rgba(134, 239, 172, 0.35);
                }

                .sidebar-group-row.active {
                    background: linear-gradient(90deg, #bbf7d0 0%, #6ee7b7 100%) !important;
                    border-color: #a7f3d0 !important;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
                }

                .sidebar-group-nav-btn {
                    flex: 1;
                    min-width: 0;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 9px 6px 9px 12px;
                    border: none;
                    background: transparent;
                    color: #e2f5ea;
                    font-size: 13px;
                    font-weight: 700;
                    text-align: left;
                    cursor: pointer;
                    outline: none;
                }

                .sidebar-group-row.active .sidebar-group-nav-btn {
                    color: #064e3b;
                }

                .admin-sidebar.collapsed .sidebar-group-nav-btn {
                    justify-content: center;
                    padding: 10px 8px;
                }

                .sidebar-group-chevron-btn {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 34px;
                    height: 36px;
                    border: none;
                    background: transparent;
                    color: #bbf7d0;
                    cursor: pointer;
                    flex-shrink: 0;
                    outline: none;
                }

                .sidebar-group-chevron-btn:hover {
                    background: rgba(255, 255, 255, 0.1);
                }

                .sidebar-group-row.active .sidebar-group-chevron-btn,
                .sidebar-group-row.active .group-chevron {
                    color: #064e3b;
                }

                .sidebar-group-nav-btn:focus-visible,
                .sidebar-group-chevron-btn:focus-visible {
                    outline: 2px solid #86efac;
                    outline-offset: -2px;
                }

                .group-chevron {
                    font-size: 13px;
                    color: #bbf7d0;
                    transition: transform 0.2s ease;
                    transform: rotate(180deg);
                }

                .group-chevron.open {
                    transform: rotate(0deg);
                }

                .sidebar-subnav {
                    display: flex;
                    flex-direction: column;
                    gap: 3px;
                    margin-left: 16px;
                    padding-left: 14px;
                    border-left: 1.5px solid rgba(134, 239, 172, 0.35);
                    margin-top: 2px;
                    margin-bottom: 4px;
                }

                .sidebar-subnav-item {
                    position: relative;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    width: 100%;
                    padding: 7px 10px;
                    border-radius: 9px;
                    border: none;
                    background: transparent;
                    color: #d1fae5;
                    font-size: 12.2px;
                    font-weight: 600;
                    text-align: left;
                    cursor: pointer;
                    transition: all 0.16s ease;
                }

                .sidebar-subnav-item::before {
                    content: '';
                    position: absolute;
                    left: -18px;
                    top: 50%;
                    transform: translateY(-50%);
                    width: 6px;
                    height: 6px;
                    border-radius: 50%;
                    background: #4ade80;
                    opacity: 0.7;
                }

                .sidebar-subnav-item:hover {
                    background: rgba(255, 255, 255, 0.1);
                    color: #ffffff;
                }

                .sidebar-subnav-item.active {
                    background: rgba(167, 243, 208, 0.2);
                    color: #ffffff;
                    font-weight: 700;
                }

                .sidebar-subnav-item.active::before {
                    background: #bbf7d0;
                    opacity: 1;
                    box-shadow: 0 0 0 3px rgba(187, 247, 208, 0.25);
                }

                .subnav-icon {
                    font-size: 13.5px;
                    flex-shrink: 0;
                }

                .subnav-label {
                    flex: 1;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .nav-count-badge {
                    background: #ef4444;
                    color: #ffffff;
                    font-size: 10.5px;
                    font-weight: 800;
                    padding: 1px 7px;
                    border-radius: 999px;
                    line-height: 1.4;
                }

                .nav-chevron {
                    font-size: 16px;
                    font-weight: 700;
                    color: #a7f3d0;
                    margin-left: 2px;
                }

                .nav-icon {
                    font-size: 16px;
                    width: 30px;
                    height: 30px;
                    border-radius: 8px;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    background: transparent;
                    transition: transform 0.2s ease;
                }

                .nav-label {
                    flex: 1;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: clip;
                    font-size: 12.8px;
                    font-weight: 700;
                    letter-spacing: -0.15px;
                }

                .nav-arrow {
                    font-size: 18px;
                    font-weight: 900;
                    color: #a7f3d0;
                }

                /* ============================================================== */
                /* EXACT FARMER DASHBOARD SIDEBAR COLOR MAPPING                   */
                /* ============================================================== */

                /* Inactive Items: Transparent background, #e2e8f0 text, no borders */
                .sidebar-nav-item.nav-item-dashboard,
                .sidebar-nav-item.nav-item-system-admin,
                .sidebar-nav-item.nav-item-disease,
                .sidebar-nav-item.nav-item-crop-rec,
                .sidebar-nav-item.nav-item-fert-rec,
                .sidebar-nav-item.nav-item-weather,
                .sidebar-nav-item.nav-item-schemes,
                .sidebar-nav-item.nav-item-ai-assistant,
                .sidebar-nav-item.nav-item-market,
                .sidebar-nav-item.nav-item-products,
                .sidebar-nav-item.nav-item-reports,
                .sidebar-nav-item.nav-item-settings {
                    background: transparent;
                    color: #e2e8f0;
                    border-color: transparent;
                }

                .sidebar-nav-item.nav-item-dashboard .nav-icon,
                .sidebar-nav-item.nav-item-system-admin .nav-icon,
                .sidebar-nav-item.nav-item-disease .nav-icon,
                .sidebar-nav-item.nav-item-crop-rec .nav-icon,
                .sidebar-nav-item.nav-item-fert-rec .nav-icon,
                .sidebar-nav-item.nav-item-weather .nav-icon,
                .sidebar-nav-item.nav-item-schemes .nav-icon,
                .sidebar-nav-item.nav-item-ai-assistant .nav-icon,
                .sidebar-nav-item.nav-item-market .nav-icon,
                .sidebar-nav-item.nav-item-products .nav-icon,
                .sidebar-nav-item.nav-item-reports .nav-icon,
                .sidebar-nav-item.nav-item-settings .nav-icon {
                    background: transparent;
                }

                .sidebar-nav-item.nav-item-settings .nav-arrow {
                    color: #a7f3d0;
                }

                /* Active Navigation Item (Exact Farmer Theme: #c6f6d5 background & #065f46 text) */
                .sidebar-nav-item.active,
                .sidebar-nav-item.nav-item-dashboard.active,
                .sidebar-nav-item.nav-item-system-admin.active,
                .sidebar-nav-item.nav-item-disease.active,
                .sidebar-nav-item.nav-item-crop-rec.active,
                .sidebar-nav-item.nav-item-fert-rec.active,
                .sidebar-nav-item.nav-item-weather.active,
                .sidebar-nav-item.nav-item-schemes.active,
                .sidebar-nav-item.nav-item-ai-assistant.active,
                .sidebar-nav-item.nav-item-market.active,
                .sidebar-nav-item.nav-item-products.active,
                .sidebar-nav-item.nav-item-reports.active,
                .sidebar-nav-item.nav-item-settings.active {
                    background: #c6f6d5 !important;
                    color: #065f46 !important;
                    font-weight: 800;
                    border-radius: 20px;
                    border-color: transparent !important;
                    box-shadow: none !important;
                    transform: none;
                }

                .sidebar-nav-item.active .nav-icon,
                .sidebar-nav-item.nav-item-dashboard.active .nav-icon,
                .sidebar-nav-item.nav-item-system-admin.active .nav-icon,
                .sidebar-nav-item.nav-item-disease.active .nav-icon,
                .sidebar-nav-item.nav-item-crop-rec.active .nav-icon,
                .sidebar-nav-item.nav-item-fert-rec.active .nav-icon,
                .sidebar-nav-item.nav-item-weather.active .nav-icon,
                .sidebar-nav-item.nav-item-schemes.active .nav-icon,
                .sidebar-nav-item.nav-item-ai-assistant.active .nav-icon,
                .sidebar-nav-item.nav-item-market.active .nav-icon,
                .sidebar-nav-item.nav-item-products.active .nav-icon,
                .sidebar-nav-item.nav-item-reports.active .nav-icon,
                .sidebar-nav-item.nav-item-settings.active .nav-icon {
                    background: transparent !important;
                    transform: none;
                }

                .sidebar-nav-item.active .nav-label,
                .sidebar-nav-item.nav-item-dashboard.active .nav-label,
                .sidebar-nav-item.nav-item-system-admin.active .nav-label,
                .sidebar-nav-item.nav-item-disease.active .nav-label,
                .sidebar-nav-item.nav-item-crop-rec.active .nav-label,
                .sidebar-nav-item.nav-item-fert-rec.active .nav-label,
                .sidebar-nav-item.nav-item-weather.active .nav-label,
                .sidebar-nav-item.nav-item-schemes.active .nav-label,
                .sidebar-nav-item.nav-item-ai-assistant.active .nav-label,
                .sidebar-nav-item.nav-item-market.active .nav-label,
                .sidebar-nav-item.nav-item-products.active .nav-label,
                .sidebar-nav-item.nav-item-reports.active .nav-label,
                .sidebar-nav-item.nav-item-settings.active .nav-label {
                    color: #065f46 !important;
                    font-weight: 800;
                }

                .sidebar-nav-item.active .nav-arrow,
                .sidebar-nav-item.nav-item-settings.active .nav-arrow {
                    color: #065f46 !important;
                }

                /* Sidebar Bottom Platform Users Card */
                .sidebar-bottom-card {
                    padding: 16px 14px 20px 14px;
                    margin-top: auto;
                    background: url('/market_crates_produce.jpg') bottom/cover no-repeat;
                    position: relative;
                }

                .sidebar-bottom-card::before {
                    content: '';
                    position: absolute;
                    inset: 0;
                    background: rgba(3, 28, 17, 0.88);
                }

                .platform-users-card {
                    position: relative;
                    z-index: 2;
                    background: rgba(6, 78, 59, 0.85);
                    border: 1px solid rgba(52, 211, 153, 0.35);
                    border-radius: 12px;
                    padding: 12px 14px;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    backdrop-filter: blur(4px);
                }

                .users-icon-bubble {
                    width: 38px;
                    height: 38px;
                    border-radius: 10px;
                    background: rgba(16, 185, 129, 0.25);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 18px;
                    flex-shrink: 0;
                }

                .users-card-label {
                    font-size: 11px;
                    color: #a7f3d0;
                    font-weight: 600;
                }

                .users-card-val {
                    font-size: 20px;
                    font-weight: 900;
                    color: #ffffff;
                }

                /* Main Admin Body */
                .admin-main {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    min-width: 0;
                    min-height: 100vh;
                    background-color: #F5F8F2;
                    position: relative;
                }

                /* Header */
                .admin-header {
                    min-height: 68px;
                    background: #ffffff;
                    border-bottom: 1px solid #DCE7DD;
                    box-shadow: 0 2px 10px rgba(6, 78, 59, 0.04);
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 10px 24px;
                    gap: 16px;
                    flex-shrink: 0;
                    z-index: 45;
                    position: sticky;
                    top: 0;
                }

                .header-left-group {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    flex: 1;
                    min-width: 0;
                }

                .header-toggle-btn {
                    width: 38px;
                    height: 38px;
                    border-radius: 10px;
                    border: 1.5px solid #dce7dd;
                    background: #f8fbf9;
                    color: #064e3b;
                    font-size: 18px;
                    font-weight: 700;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    flex-shrink: 0;
                    transition: all 0.18s ease;
                }

                .header-toggle-btn:hover {
                    background: #ecfdf5;
                    border-color: #10b981;
                }

                .header-search-wrap {
                    position: relative;
                    flex: 1;
                    max-width: 440px;
                    min-width: 180px;
                }

                .header-search-bar {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    background: #f7faf8;
                    border: 1.5px solid #DCE7DD;
                    border-radius: 24px;
                    padding: 8px 16px;
                    width: 100%;
                    box-sizing: border-box;
                    transition: all 0.2s;
                }

                .search-clear-btn {
                    border: none;
                    background: transparent;
                    color: #64748b;
                    cursor: pointer;
                    font-size: 12px;
                    padding: 2px 4px;
                }

                .global-search-dropdown {
                    position: absolute;
                    top: calc(100% + 8px);
                    left: 0;
                    right: 0;
                    background: #ffffff;
                    border: 1.5px solid #dce7dd;
                    border-radius: 14px;
                    box-shadow: 0 12px 28px rgba(6, 78, 59, 0.14);
                    z-index: 100;
                    overflow: hidden;
                }

                .search-result-row {
                    width: 100%;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px 14px;
                    border: none;
                    border-bottom: 1px solid #f1f5f9;
                    background: #ffffff;
                    text-align: left;
                    cursor: pointer;
                }

                .search-result-row:hover {
                    background: #f0fdf4;
                }

                .search-result-icon {
                    font-size: 16px;
                    flex-shrink: 0;
                }

                .search-result-body {
                    flex: 1;
                    min-width: 0;
                }

                .search-result-title {
                    font-size: 13px;
                    font-weight: 700;
                    color: #0f172a;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .search-result-sub {
                    font-size: 11.5px;
                    color: #64748b;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .search-result-type {
                    font-size: 10.5px;
                    font-weight: 700;
                    color: #065f46;
                    background: #dcfce7;
                    padding: 2px 8px;
                    border-radius: 999px;
                    flex-shrink: 0;
                }

                .header-search-bar:focus-within {
                    border-color: #10b981;
                    background: #ffffff;
                    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.12);
                }

                .header-search-bar input {
                    border: none;
                    background: transparent;
                    outline: none;
                    font-size: 13.5px;
                    color: #1e293b;
                    width: 100%;
                }

                .header-actions {
                    display: flex;
                    align-items: center;
                    gap: 18px;
                }

                .header-datetime-box {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    background: #eaf7f0;
                    border: 1px solid #b7ebd0;
                    border-radius: 12px;
                    padding: 6px 14px;
                }

                .datetime-icon {
                    font-size: 20px;
                }

                .datetime-content {
                    display: flex;
                    flex-direction: column;
                }

                .datetime-date {
                    font-size: 13px;
                    font-weight: 700;
                    color: #065f46;
                }

                .datetime-time {
                    font-size: 11px;
                    color: #059669;
                    font-weight: 600;
                }

                .header-icon-btn {
                    width: 38px;
                    height: 38px;
                    border-radius: 50%;
                    background: #ffffff;
                    border: 1.5px solid #d1e2db;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .header-icon-btn:hover {
                    background: #f0fdf4;
                    border-color: #10b981;
                }

                .notif-badge {
                    position: absolute;
                    top: -4px;
                    right: -4px;
                    background: #ef4444;
                    color: #ffffff;
                    font-size: 10.5px;
                    font-weight: 800;
                    padding: 2px 6px;
                    border-radius: 10px;
                    border: 2px solid #ffffff;
                    transition: background 0.2s;
                }

                .notif-badge.zero {
                    background: #64748b;
                    opacity: 0.8;
                }

                .notif-item.unread {
                    background: #f0fdf4;
                    border-left: 3px solid #16a34a;
                }

                .notif-item.read {
                    opacity: 0.72;
                }

                .header-settings-btn {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 16px;
                    background: #fff5f5;
                    border: 1.5px solid #dc2626;
                    border-radius: 10px;
                    font-size: 13.5px;
                    font-weight: 800;
                    color: #991b1b;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .header-settings-btn:hover {
                    background: #fee2e2;
                }

                .admin-profile-box {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    cursor: pointer;
                    position: relative;
                    background: #ffffff;
                    border: 1.5px solid #d1e2db;
                    padding: 4px 12px 4px 6px;
                    border-radius: 24px;
                    transition: all 0.2s;
                }

                .admin-profile-box:hover {
                    border-color: #10b981;
                    background: #f7faf8;
                }

                .admin-avatar-circle {
                    width: 34px;
                    height: 34px;
                    border-radius: 50%;
                    background: #064e3b;
                    color: #ffffff;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 16px;
                }

                .admin-profile-info {
                    display: flex;
                    flex-direction: column;
                }

                .admin-name {
                    font-size: 13px;
                    font-weight: 800;
                    color: #0f172a;
                }

                .admin-role {
                    font-size: 10.5px;
                    color: #059669;
                    font-weight: 700;
                }

                /* Scrollable Body Content */
                .admin-scrollable-content {
                    flex: 1;
                    padding: 24px 28px 48px 28px;
                    display: flex;
                    flex-direction: column;
                    gap: 22px;
                    background-color: #F5F8F2;
                    min-height: calc(100vh - 68px);
                    box-sizing: border-box;
                }

                /* Admin Control Center Hero Banner */
                .control-center-hero {
                    border-radius: 20px;
                    overflow: hidden;
                    background: linear-gradient(120deg, rgba(6, 78, 59, 0.94) 0%, rgba(11, 93, 59, 0.86) 46%, rgba(16, 120, 74, 0.55) 76%, rgba(6, 78, 59, 0.72) 100%), url('/admin_banner_tractor.jpg') center/cover no-repeat;
                    box-shadow: 0 10px 26px rgba(6, 78, 59, 0.14);
                    border: 1.5px solid #cde8d6;
                    position: relative;
                }

                .hero-content-wrap {
                    position: relative;
                    z-index: 2;
                    padding: 24px 28px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 20px;
                    flex-wrap: wrap;
                }

                .hero-left-block {
                    flex: 1;
                    min-width: 260px;
                }

                .hero-title-row {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                }

                .hero-crown-badge {
                    width: 56px;
                    height: 56px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #16a34a 0%, #065f46 100%);
                    border: 2px solid #bbf7d0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 28px;
                    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.22);
                    flex-shrink: 0;
                }

                .hero-main-heading {
                    margin: 0;
                    font-size: 27px;
                    font-weight: 900;
                    color: #ffffff;
                    letter-spacing: -0.4px;
                    line-height: 1.15;
                }

                .hero-sub-heading {
                    margin: 6px 0 0 0;
                    font-size: 13.5px;
                    font-weight: 500;
                    color: #ecfdf5;
                    line-height: 1.45;
                    max-width: 560px;
                }

                .hero-features-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(150px, auto));
                    gap: 8px;
                    flex-shrink: 0;
                }

                .hero-feature-pill {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    background: rgba(6, 46, 30, 0.72);
                    border: 1px solid rgba(187, 247, 208, 0.42);
                    color: #ffffff;
                    padding: 7px 14px;
                    border-radius: 999px;
                    font-size: 12.2px;
                    font-weight: 700;
                    backdrop-filter: blur(6px);
                    white-space: nowrap;
                }

                .hero-check {
                    color: #4ade80;
                    font-weight: 900;
                }

                /* ============================================================== */
                /* SIX REAL-DATA KPI CARDS                                        */
                /* ============================================================== */
                .kpi-six-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 16px;
                }

                .kpi-card {
                    border-radius: 16px;
                    padding: 18px 20px;
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    cursor: pointer;
                    transition: transform 0.2s ease, box-shadow 0.2s ease;
                    border: 1.5px solid #dce7dd;
                    box-shadow: 0 4px 14px rgba(6, 78, 59, 0.05);
                    min-height: 108px;
                    box-sizing: border-box;
                }

                .kpi-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 22px rgba(6, 78, 59, 0.1);
                }

                .kpi-card.kpi-mint { background: linear-gradient(135deg, #ffffff 0%, #e8f8ee 100%); border-color: #c6ebd4; }
                .kpi-card.kpi-blue { background: linear-gradient(135deg, #ffffff 0%, #eaf4ff 100%); border-color: #c7e0fb; }
                .kpi-card.kpi-lavender { background: linear-gradient(135deg, #ffffff 0%, #f3eeff 100%); border-color: #ddd2fb; }
                .kpi-card.kpi-cream { background: linear-gradient(135deg, #ffffff 0%, #fff7e6 100%); border-color: #f6dfaf; }
                .kpi-card.kpi-rose { background: linear-gradient(135deg, #ffffff 0%, #feecee 100%); border-color: #f9cbd2; }
                .kpi-card.kpi-teal { background: linear-gradient(135deg, #ffffff 0%, #e6fbf3 100%); border-color: #bfeede; }

                .kpi-icon-circle {
                    width: 48px;
                    height: 48px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 22px;
                    flex-shrink: 0;
                }

                .kpi-icon-circle.mint { background: #dcfce7; color: #15803d; }
                .kpi-icon-circle.blue { background: #dbeafe; color: #1d4ed8; }
                .kpi-icon-circle.lavender { background: #ede9fe; color: #6d28d9; }
                .kpi-icon-circle.cream { background: #fef3c7; color: #d97706; }
                .kpi-icon-circle.rose { background: #fee2e2; color: #dc2626; }
                .kpi-icon-circle.teal { background: #ccfbf1; color: #0f766e; }

                .kpi-content {
                    flex: 1;
                    min-width: 0;
                }

                .kpi-label {
                    font-size: 12.5px;
                    font-weight: 700;
                    color: #475569;
                    margin-bottom: 4px;
                }

                .kpi-value {
                    font-size: 26px;
                    font-weight: 900;
                    color: #0f172a;
                    line-height: 1.15;
                    margin-bottom: 6px;
                }

                .kpi-meta-pill {
                    display: inline-block;
                    padding: 2px 9px;
                    border-radius: 999px;
                    font-size: 11px;
                    font-weight: 700;
                    white-space: nowrap;
                    max-width: 100%;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .kpi-meta-pill.mint { background: #dcfce7; color: #166534; }
                .kpi-meta-pill.blue { background: #dbeafe; color: #1e40af; }
                .kpi-meta-pill.lavender { background: #ede9fe; color: #5b21b6; }
                .kpi-meta-pill.cream { background: #fef3c7; color: #92400e; }
                .kpi-meta-pill.rose { background: #fee2e2; color: #991b1b; }
                .kpi-meta-pill.teal { background: #ccfbf1; color: #115e59; }

                .kpi-skeleton {
                    height: 36px;
                    width: 75%;
                    border-radius: 8px;
                    background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%);
                    background-size: 200% 100%;
                    animation: kpiPulse 1.3s infinite;
                }

                @keyframes kpiPulse {
                    0% { background-position: 200% 0; }
                    100% { background-position: -200% 0; }
                }

                .kpi-error-row {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-top: 4px;
                }

                .kpi-error-text {
                    font-size: 13px;
                    font-weight: 700;
                    color: #b91c1c;
                }

                .kpi-retry-btn {
                    padding: 3px 10px;
                    border-radius: 8px;
                    border: 1px solid #fca5a5;
                    background: #ffffff;
                    color: #b91c1c;
                    font-size: 11.5px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .kpi-retry-btn:hover {
                    background: #fef2f2;
                }

                .metric-header {
                    display: flex;
                    align-items: flex-start;
                    gap: 14px;
                }

                .metric-icon-circle {
                    width: 46px;
                    height: 46px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 20px;
                    flex-shrink: 0;
                    border: none;
                }

                .metric-icon-circle.green { background: linear-gradient(135deg, #10B981 0%, #059669 100%) !important; color: #ffffff !important; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35); }
                .metric-icon-circle.blue { background: linear-gradient(135deg, #0D9488 0%, #0891B2 100%) !important; color: #ffffff !important; box-shadow: 0 4px 12px rgba(13, 148, 136, 0.35); }
                .metric-icon-circle.orange { background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%) !important; color: #ffffff !important; box-shadow: 0 4px 12px rgba(245, 158, 11, 0.35); }
                .metric-icon-circle.purple { background: linear-gradient(135deg, #84CC16 0%, #16A34A 100%) !important; color: #ffffff !important; box-shadow: 0 4px 12px rgba(132, 204, 22, 0.35); }
                .metric-icon-circle.red { background: linear-gradient(135deg, #EF4444 0%, #DC2626 100%) !important; color: #ffffff !important; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.35); }

                .metric-body {
                    flex: 1;
                    min-width: 0;
                }

                .metric-label {
                    font-size: 12.5px;
                    font-weight: 700;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .metric-value {
                    font-size: 24px;
                    font-weight: 900;
                    margin: 4px 0 6px 0;
                    letter-spacing: -0.5px;
                }

                .metric-trend-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                }

                .trend-badge {
                    font-size: 11.5px;
                    font-weight: 800;
                    padding: 3px 8px;
                    border-radius: 6px;
                }

                .trend-badge.green { background: rgba(5, 150, 105, 0.12); color: #047857; border: 1px solid rgba(5, 150, 105, 0.2); }
                .trend-badge.blue { background: rgba(37, 99, 235, 0.12); color: #1d4ed8; border: 1px solid rgba(37, 99, 235, 0.2); }
                .trend-badge.orange { background: rgba(234, 88, 12, 0.12); color: #c2410c; border: 1px solid rgba(234, 88, 12, 0.2); }
                .trend-badge.purple { background: rgba(124, 58, 237, 0.12); color: #6d28d9; border: 1px solid rgba(124, 58, 237, 0.2); }
                .trend-badge.red { background: rgba(220, 38, 38, 0.12); color: #b91c1c; border: 1px solid rgba(220, 38, 38, 0.2); }

                /* ============================================================== */
                /* COLORFUL ANALYTICS PANELS (MIDDLE ROW)                        */
                /* ============================================================== */
                .middle-analytics-grid {
                    display: grid;
                    grid-template-columns: 1.6fr 1.05fr 1.25fr;
                    gap: 18px;
                }

                .content-card {
                    background: #FFFFFF !important;
                    border: 1px solid #DCE7DD !important;
                    border-radius: 18px;
                    padding: 20px;
                    box-shadow: 0 3px 14px rgba(6, 78, 59, 0.04);
                    display: flex;
                    flex-direction: column;
                }

                /* 5A. User Access Overview */
                .overview-card {
                    background: #FFFFFF !important;
                    border: 1px solid #DCE7DD !important;
                }
                .overview-card .card-title {
                    color: #12352A;
                }
                .overview-card .title-icon {
                    background: #ecfdf5;
                    color: #059669;
                    padding: 4px;
                    border-radius: 8px;
                }

                /* 5B. User Type Distribution */
                .distribution-card {
                    background: #FFFFFF !important;
                    border: 1px solid #DCE7DD !important;
                }
                .distribution-card .card-title {
                    color: #12352A;
                }
                .distribution-card .title-icon {
                    background: #d1fae5;
                    color: #059669;
                    padding: 4px;
                    border-radius: 8px;
                }

                /* 5C. Access by District */
                .district-card {
                    background: #FFFFFF !important;
                    border: 1px solid #DCE7DD !important;
                }
                .district-card .card-title {
                    color: #12352A;
                }
                .district-card .title-icon {
                    background: #ccfbf1;
                    color: #0d9488;
                    padding: 4px;
                    border-radius: 8px;
                }

                .card-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin-bottom: 16px;
                }

                .card-title-group {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .title-icon {
                    font-size: 18px;
                }

                .card-title {
                    margin: 0;
                    font-size: 16px;
                    font-weight: 800;
                    letter-spacing: -0.3px;
                }

                .card-action-link {
                    background: none;
                    border: none;
                    color: #0284c7;
                    font-size: 12.5px;
                    font-weight: 800;
                    cursor: pointer;
                    padding: 4px 10px;
                    border-radius: 6px;
                    transition: all 0.2s;
                }

                .card-action-link:hover {
                    filter: brightness(0.95);
                }

                .header-dropdown-select {
                    padding: 6px 12px;
                    border-radius: 8px;
                    border: 1px solid #cbd5e1;
                    background: #ffffff;
                    font-size: 12.5px;
                    font-weight: 700;
                    color: #334155;
                    outline: none;
                    cursor: pointer;
                }

                /* Overview Chart Styles */
                .overview-chart-wrapper {
                    background: rgba(255, 255, 255, 0.85);
                    border: 1px solid rgba(59, 130, 246, 0.18);
                    border-radius: 12px;
                    padding: 12px 10px 4px 10px;
                }

                .overview-legend {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 20px;
                    margin-bottom: 12px;
                    font-size: 12px;
                    font-weight: 700;
                    color: #334155;
                }

                .legend-item {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }

                .legend-bar {
                    width: 14px;
                    height: 8px;
                    border-radius: 2px;
                }

                .legend-bar.green { background: #10b981; }
                .legend-bar.blue { background: #3b82f6; }

                .legend-line.orange {
                    width: 16px;
                    height: 3px;
                    background: #f59e0b;
                    border-radius: 2px;
                }

                /* Distribution Donut Card */
                .distribution-body {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    flex: 1;
                }

                .distribution-legend {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    flex: 1;
                }

                .dist-legend-row {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    cursor: pointer;
                    padding: 6px 10px;
                    border-radius: 8px;
                    background: rgba(255, 255, 255, 0.8);
                    border: 1px solid rgba(16, 185, 129, 0.18);
                    transition: all 0.15s ease;
                }

                .dist-legend-row:hover {
                    background: #ffffff;
                    border-color: #10b981;
                    box-shadow: 0 2px 8px rgba(16, 185, 129, 0.12);
                }

                .dist-dot {
                    width: 10px;
                    height: 10px;
                    border-radius: 50%;
                    flex-shrink: 0;
                }

                .dist-name {
                    font-size: 12px;
                    font-weight: 700;
                    color: #064e3b;
                }

                .dist-count {
                    font-size: 11px;
                    color: #047857;
                    font-weight: 600;
                }

                /* District Card */
                .district-body {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    flex: 1;
                }

                .tn-map-col {
                    width: 90px;
                    height: 120px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                }

                .tn-svg-map {
                    width: 100%;
                    height: 100%;
                }

                .district-bars-col {
                    display: flex;
                    flex-direction: column;
                    gap: 7px;
                    flex: 1;
                }

                .district-bar-item {
                    display: flex;
                    flex-direction: column;
                    gap: 3px;
                    background: rgba(255, 255, 255, 0.8);
                    border: 1px solid rgba(20, 184, 166, 0.2);
                    border-radius: 8px;
                    padding: 5px 8px;
                }

                .dist-bar-header {
                    display: flex;
                    justify-content: space-between;
                    font-size: 11.5px;
                    font-weight: 700;
                    color: #115e59;
                }

                .dist-item-val {
                    color: #042f2e;
                    font-weight: 800;
                }

                .dist-bar-track {
                    height: 6px;
                    background: rgba(20, 184, 166, 0.14);
                    border-radius: 4px;
                    overflow: hidden;
                }

                .dist-bar-fill {
                    height: 100%;
                    border-radius: 4px;
                    transition: width 0.4s ease;
                }

                /* ============================================================== */
                /* FOURTH ROW (Recent Access Records & Top Modules)               */
                /* ============================================================== */
                .fourth-row-grid {
                    display: grid;
                    grid-template-columns: 1.7fr 1.3fr;
                    gap: 18px;
                }

                /* 6A. Recent User Access Records */
                .recent-records-card {
                    background: #FFFFFF !important;
                    border: 1px solid #DCE7DD !important;
                    box-shadow: 0 3px 14px rgba(6, 78, 59, 0.04);
                }
                .recent-records-card .card-title {
                    color: #12352A;
                }
                .recent-records-card .title-icon {
                    background: #ECFDF3;
                    color: #059669;
                    padding: 4px;
                    border-radius: 8px;
                }
                .recent-records-card .card-action-link {
                    background: #ECFDF3;
                    color: #065f46;
                    border: 1px solid #bbf7d0;
                    border-radius: 8px;
                    padding: 5px 12px;
                }
                .recent-records-card .card-action-link:hover {
                    background: #d1fae5;
                }

                .table-responsive {
                    background: #ffffff;
                    border: 1px solid #DCE7DD;
                    border-radius: 12px;
                    overflow-x: auto;
                    overflow-y: visible;
                }

                .admin-records-table {
                    width: 100%;
                    border-collapse: collapse;
                    text-align: left;
                    font-size: 13px;
                }

                .admin-records-table th {
                    padding: 10px 14px;
                    color: #12352A;
                    font-weight: 800;
                    font-size: 12px;
                    border-bottom: 2px solid #DCE7DD;
                    background: #F5F8F2;
                }

                .admin-records-table td {
                    padding: 12px 14px;
                    border-bottom: 1px solid #E2ECE5;
                    vertical-align: middle;
                }

                .admin-records-table tr:nth-child(even) td {
                    background: #fafcf8;
                }

                .admin-records-table tr:hover td {
                    background: #ECFDF3;
                }

                .user-name-cell {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .table-avatar {
                    width: 28px;
                    height: 28px;
                    border-radius: 50%;
                    overflow: hidden;
                    background: #e2e8f0;
                    flex-shrink: 0;
                }

                .table-avatar img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .badge-user-type {
                    color: #15803d;
                    background: #dcfce7;
                    padding: 3px 8px;
                    border-radius: 6px;
                    font-weight: 700;
                    font-size: 11.5px;
                }

                .badge-device {
                    color: #475569;
                    background: #f1f5f9;
                    padding: 3px 8px;
                    border-radius: 6px;
                    font-size: 11.5px;
                    font-weight: 600;
                }

                .badge-status-success {
                    color: #16a34a;
                    font-weight: 800;
                    font-size: 12px;
                }

                /* 6B. Top Accessed Modules */
                .top-modules-card {
                    background: #FFFFFF !important;
                    border: 1px solid #DCE7DD !important;
                    box-shadow: 0 3px 14px rgba(6, 78, 59, 0.04);
                }
                .top-modules-card .card-title {
                    color: #12352A;
                }
                .top-modules-card .title-icon {
                    background: #ECFDF3;
                    color: #059669;
                    padding: 4px;
                    border-radius: 8px;
                }
                .top-modules-card .card-action-link {
                    background: #ECFDF3;
                    color: #065f46;
                    border: 1px solid #bbf7d0;
                    border-radius: 8px;
                    padding: 5px 12px;
                }
                .top-modules-card .card-action-link:hover {
                    background: #d1fae5;
                }

                .top-modules-list {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }

                .module-item {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    background: rgba(255, 255, 255, 0.85);
                    border: 1px solid rgba(139, 92, 246, 0.18);
                    border-radius: 10px;
                    padding: 10px 14px;
                    transition: all 0.2s ease;
                }

                .module-item:hover {
                    background: #ffffff;
                    border-color: #8b5cf6;
                    box-shadow: 0 2px 8px rgba(139, 92, 246, 0.12);
                }

                .module-item-top {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }

                .module-name-group {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .module-icon {
                    font-size: 15px;
                }

                .module-name {
                    font-size: 13px;
                    font-weight: 700;
                    color: #3b0764;
                }

                .module-count-badge {
                    font-size: 12px;
                    font-weight: 800;
                    color: #5b21b6;
                    background: #ede9fe;
                    padding: 2px 8px;
                    border-radius: 6px;
                }

                .module-progress-track {
                    height: 7px;
                    background: #ede9fe;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .module-progress-fill {
                    height: 100%;
                    border-radius: 4px;
                    transition: width 0.4s ease;
                }

                /* ============================================================== */
                /* BOTTOM ROW (User Category Cards & Quick Actions)               */
                /* ============================================================== */
                .bottom-cards-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr 1fr 1fr 1.35fr;
                    gap: 16px;
                }

                .user-cat-card {
                    background: #FFFFFF !important;
                    border: 1px solid #DCE7DD !important;
                    border-radius: 16px;
                    padding: 16px 14px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    text-align: center;
                    box-shadow: 0 3px 12px rgba(6, 78, 59, 0.04);
                    transition: all 0.2s ease;
                }

                .user-cat-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 6px 18px rgba(6, 78, 59, 0.08);
                    border-color: #86efac !important;
                }

                /* 1. Manage Farmers (Mint Green) */
                .user-cat-card.farmers-cat {
                    background: #e8f8ef;
                    border: 1.5px solid #b7ebd0;
                }
                .user-cat-card.farmers-cat .user-cat-header {
                    color: #046c4e;
                }
                .user-cat-card.farmers-cat .cat-metric-val {
                    color: #024731;
                }
                .user-cat-card.farmers-cat .cat-avatar-img {
                    border: 2.5px solid #10b981;
                }
                .user-cat-card.farmers-cat .cat-btn {
                    background: #10b981;
                    color: #ffffff;
                    border: none;
                }
                .user-cat-card.farmers-cat .cat-btn:hover {
                    background: #059669;
                }

                /* 2. Manage Officers (Sky Blue) */
                .user-cat-card.officers-cat {
                    background: #eaf4ff;
                    border: 1.5px solid #c4dffe;
                }
                .user-cat-card.officers-cat .user-cat-header {
                    color: #1e40af;
                }
                .user-cat-card.officers-cat .cat-metric-val {
                    color: #172554;
                }
                .user-cat-card.officers-cat .cat-avatar-img {
                    border: 2.5px solid #3b82f6;
                }
                .user-cat-card.officers-cat .cat-btn {
                    background: #3b82f6;
                    color: #ffffff;
                    border: none;
                }
                .user-cat-card.officers-cat .cat-btn:hover {
                    background: #2563eb;
                }

                /* 3. Manage Researchers (Amber / Peach) */
                .user-cat-card.researchers-cat {
                    background: #fff3dd;
                    border: 1.5px solid #fedfa4;
                }
                .user-cat-card.researchers-cat .user-cat-header {
                    color: #9a3412;
                }
                .user-cat-card.researchers-cat .cat-metric-val {
                    color: #7c2d12;
                }
                .user-cat-card.researchers-cat .cat-avatar-img {
                    border: 2.5px solid #f59e0b;
                }
                .user-cat-card.researchers-cat .cat-btn {
                    background: #f59e0b;
                    color: #ffffff;
                    border: none;
                }
                .user-cat-card.researchers-cat .cat-btn:hover {
                    background: #d97706;
                }

                /* 4. Manage Others (Lavender) */
                .user-cat-card.others-cat {
                    background: #f1ebff;
                    border: 1.5px solid #d9cbfe;
                }
                .user-cat-card.others-cat .user-cat-header {
                    color: #5b21b6;
                }
                .user-cat-card.others-cat .cat-metric-val {
                    color: #4c1d95;
                }
                .user-cat-card.others-cat .cat-avatar-img.others-icon {
                    background: #ede9fe;
                    color: #7c3aed;
                    border: 2.5px solid #8b5cf6;
                }
                .user-cat-card.others-cat .cat-btn {
                    background: #8b5cf6;
                    color: #ffffff;
                    border: none;
                }
                .user-cat-card.others-cat .cat-btn:hover {
                    background: #7c3aed;
                }

                .user-cat-header {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    width: 100%;
                    font-size: 12px;
                    font-weight: 800;
                    margin-bottom: 12px;
                    justify-content: flex-start;
                }

                .cat-avatar-img {
                    width: 54px;
                    height: 54px;
                    border-radius: 50%;
                    object-fit: cover;
                    margin-bottom: 8px;
                }

                .cat-metric-val {
                    font-size: 20px;
                    font-weight: 900;
                }

                .cat-subtext {
                    font-size: 11px;
                    color: #475569;
                    font-weight: 600;
                    margin-bottom: 12px;
                }

                .cat-btn {
                    padding: 7px 16px;
                    border-radius: 8px;
                    font-size: 12px;
                    font-weight: 800;
                    cursor: pointer;
                    width: 100%;
                    transition: all 0.2s;
                }

                /* Quick Actions Card */
                .quick-actions-card {
                    background: #FFFFFF !important;
                    border: 1px solid #DCE7DD !important;
                    border-radius: 16px;
                    padding: 16px 14px;
                    display: flex;
                    flex-direction: column;
                    box-shadow: 0 3px 12px rgba(6, 78, 59, 0.04);
                }

                .quick-actions-header {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    margin-bottom: 12px;
                }

                .quick-actions-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 10px;
                    flex: 1;
                }

                .quick-action-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 12px;
                    border-radius: 10px;
                    font-size: 12px;
                    font-weight: 800;
                    border: none;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }

                .quick-action-btn:hover {
                    filter: brightness(0.96);
                    transform: translateY(-1px);
                }

                .quick-action-btn.mint { background: #dcfce7; color: #14532d; border: 1px solid #86efac; }
                .quick-action-btn.blue { background: #dbeafe; color: #1e3a8a; border: 1px solid #93c5fd; }
                .quick-action-btn.orange { background: #ffedd5; color: #7c2d12; border: 1px solid #fdba74; }
                .quick-action-btn.purple { background: #ede9fe; color: #4c1d95; border: 1px solid #c4b5fd; }

                /* Dropdown Panels */
                .dropdown-panel {
                    position: absolute;
                    top: 48px;
                    right: 0;
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.12);
                    z-index: 100;
                    overflow: hidden;
                }

                .notif-dropdown {
                    width: 320px;
                }

                .dropdown-header {
                    padding: 12px 16px;
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-size: 13px;
                }

                .dropdown-action-btn {
                    background: none;
                    border: none;
                    color: #10b981;
                    font-weight: 700;
                    cursor: pointer;
                    font-size: 12px;
                }

                .notif-item {
                    padding: 12px 16px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .notif-title {
                    font-weight: 700;
                    font-size: 12.5px;
                    color: #0f172a;
                }

                .notif-msg {
                    font-size: 11.5px;
                    color: #64748b;
                    margin-top: 2px;
                }

                .notif-time {
                    font-size: 10px;
                    color: #94a3b8;
                    margin-top: 4px;
                }

                .profile-dropdown {
                    width: 220px;
                }

                .profile-menu-item {
                    display: block;
                    width: 100%;
                    padding: 10px 16px;
                    background: none;
                    border: none;
                    text-align: left;
                    font-size: 13px;
                    font-weight: 600;
                    color: #334155;
                    cursor: pointer;
                }

                .profile-menu-item:hover {
                    background: #f8fafc;
                }

                .profile-menu-item.logout {
                    color: #ef4444;
                    border-top: 1px solid #f1f5f9;
                }

                /* Modals Styling */
                .modal-backdrop {
                    position: fixed;
                    inset: 0;
                    background: rgba(15, 23, 42, 0.6);
                    backdrop-filter: blur(4px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                    padding: 20px;
                }

                .modal-backdrop.sub-modal {
                    z-index: 1100;
                }

                .modal-panel {
                    background: #ffffff;
                    border-radius: 18px;
                    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
                    display: flex;
                    flex-direction: column;
                    max-height: 90vh;
                    overflow: hidden;
                }

                .modal-panel.large {
                    width: 900px;
                    max-width: 95%;
                }

                .modal-panel.compact {
                    width: 500px;
                    max-width: 95%;
                }

                .modal-top {
                    padding: 20px 24px;
                    border-bottom: 1px solid #e2e8f0;
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                }

                .modal-title {
                    margin: 0;
                    font-size: 18px;
                    font-weight: 900;
                    color: #0f172a;
                }

                .modal-sub {
                    margin: 4px 0 0 0;
                    font-size: 12.5px;
                    color: #64748b;
                }

                .btn-close {
                    background: #f1f5f9;
                    border: none;
                    width: 32px;
                    height: 32px;
                    border-radius: 50%;
                    cursor: pointer;
                    font-size: 14px;
                    font-weight: 800;
                    color: #64748b;
                }

                .btn-close:hover {
                    background: #e2e8f0;
                    color: #0f172a;
                }

                .modal-filters-bar {
                    padding: 14px 24px;
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 16px;
                    flex-wrap: wrap;
                }

                .role-tabs {
                    display: flex;
                    gap: 6px;
                    flex-wrap: wrap;
                }

                .role-tab-btn {
                    padding: 6px 12px;
                    border-radius: 8px;
                    border: 1px solid #cbd5e1;
                    background: #ffffff;
                    font-size: 12px;
                    font-weight: 700;
                    color: #475569;
                    cursor: pointer;
                }

                .role-tab-btn.active {
                    background: #10b981;
                    color: #ffffff;
                    border-color: #10b981;
                }

                .modal-search-input {
                    padding: 7px 14px;
                    border-radius: 8px;
                    border: 1px solid #cbd5e1;
                    font-size: 12.5px;
                    outline: none;
                    width: 240px;
                }

                .table-modal-wrapper {
                    padding: 10px 24px 24px 24px;
                    overflow-y: auto;
                    flex: 1;
                }

                .badge-role {
                    padding: 3px 8px;
                    border-radius: 6px;
                    font-size: 11px;
                    font-weight: 800;
                }

                .badge-role.admin { background: #fee2e2; color: #dc2626; }
                .badge-role.officer { background: #dbeafe; color: #2563eb; }
                .badge-role.researcher { background: #fef3c7; color: #d97706; }
                .badge-role.farmer { background: #dcfce7; color: #16a34a; }

                .btn-action {
                    padding: 4px 10px;
                    border-radius: 6px;
                    font-size: 11px;
                    font-weight: 700;
                    border: none;
                    cursor: pointer;
                }

                .btn-action.edit { background: #eff6ff; color: #2563eb; }
                .btn-action.delete { background: #fef2f2; color: #dc2626; }

                .btn-create {
                    padding: 7px 16px;
                    background: #10b981;
                    color: #ffffff;
                    border: none;
                    border-radius: 8px;
                    font-size: 12.5px;
                    font-weight: 800;
                    cursor: pointer;
                }

                .modal-form {
                    padding: 20px 24px;
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                }

                .form-group {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }

                .form-group label {
                    font-size: 12.5px;
                    font-weight: 700;
                    color: #334155;
                }

                .form-group input, .form-group select, .form-group textarea {
                    padding: 9px 14px;
                    border-radius: 8px;
                    border: 1px solid #cbd5e1;
                    font-size: 13px;
                    outline: none;
                }

                .form-row {
                    display: flex;
                    gap: 12px;
                }

                .form-group.half {
                    flex: 1;
                }

                .form-actions {
                    display: flex;
                    justify-content: flex-end;
                    gap: 10px;
                    margin-top: 10px;
                }

                .btn-primary {
                    padding: 9px 20px;
                    background: #10b981;
                    color: #ffffff;
                    border: none;
                    border-radius: 8px;
                    font-weight: 800;
                    cursor: pointer;
                }

                .btn-secondary {
                    padding: 9px 18px;
                    background: #f1f5f9;
                    color: #475569;
                    border: 1px solid #cbd5e1;
                    border-radius: 8px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .checkbox-row label {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    font-size: 13px;
                    font-weight: 600;
                    cursor: pointer;
                }

                .settings-info-box {
                    padding: 12px 16px;
                    background: #f8fafc;
                    border-radius: 10px;
                    border: 1px solid #e2e8f0;
                    font-size: 12px;
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }

                .report-metric-tile {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 16px;
                    text-align: center;
                }

                .tile-title {
                    font-size: 12px;
                    color: #64748b;
                    font-weight: 700;
                }

                .tile-value {
                    font-size: 26px;
                    font-weight: 900;
                    color: #0f172a;
                    margin-top: 4px;
                }

                /* ============================================================== */
                /* STEP 5: OVERVIEW SECTIONS (Usage, Activity, Status, Issues, QA) */
                /* ============================================================== */
                .overview-two-col-grid {
                    display: grid;
                    grid-template-columns: 1.35fr 1fr;
                    gap: 18px;
                    align-items: stretch;
                }

                .overview-three-col-grid {
                    display: grid;
                    grid-template-columns: 1.1fr 1fr 0.9fr;
                    gap: 18px;
                    align-items: stretch;
                }

                .card-sub-meta {
                    font-size: 11.5px;
                    color: #64748b;
                    font-weight: 600;
                    margin-top: 2px;
                }

                .overview-state-box {
                    min-height: 150px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                    color: #64748b;
                    font-size: 13px;
                    font-weight: 600;
                    background: #f8fafc;
                    border: 1px dashed #cbd5e1;
                    border-radius: 12px;
                    padding: 18px;
                    text-align: center;
                }

                .overview-state-box.error {
                    color: #b91c1c;
                    background: #fef2f2;
                    border-color: #fecaca;
                }

                .usage-overview-body {
                    display: grid;
                    grid-template-columns: 1.3fr 1fr;
                    gap: 18px;
                    align-items: start;
                }

                .usage-chart-box {
                    min-width: 0;
                }

                .usage-svg-chart {
                    width: 100%;
                    height: auto;
                    display: block;
                    overflow: visible;
                }

                .usage-legend-row {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 12px;
                    margin-top: 8px;
                    padding-top: 8px;
                    border-top: 1px solid #f1f5f9;
                }

                .usage-legend-item {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11.5px;
                    font-weight: 700;
                    color: #334155;
                }

                .usage-legend-dot {
                    width: 9px;
                    height: 9px;
                    border-radius: 50%;
                    flex-shrink: 0;
                }

                .usage-top-list {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    background: #f8fbf9;
                    border: 1px solid #e2efe7;
                    border-radius: 12px;
                    padding: 12px 14px;
                }

                .usage-top-header {
                    display: flex;
                    justify-content: space-between;
                    font-size: 11.5px;
                    font-weight: 800;
                    color: #065f46;
                    padding-bottom: 6px;
                    border-bottom: 1px solid #dce7dd;
                }

                .usage-dist-item {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }

                .usage-dist-top {
                    display: flex;
                    justify-content: space-between;
                    gap: 8px;
                    font-size: 12px;
                }

                .usage-dist-name {
                    font-weight: 700;
                    color: #1e293b;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .usage-dist-val {
                    font-weight: 700;
                    color: #475569;
                    flex-shrink: 0;
                }

                .usage-dist-track {
                    height: 6px;
                    background: #e2e8f0;
                    border-radius: 999px;
                    overflow: hidden;
                }

                .usage-dist-fill {
                    height: 100%;
                    border-radius: 999px;
                }

                /* Module Status Summary */
                .status-pills-row {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                    margin-bottom: 12px;
                }

                .status-summary-pill {
                    padding: 4px 10px;
                    border-radius: 999px;
                    font-size: 11.5px;
                    font-weight: 800;
                }

                .status-summary-pill.total { background: #f1f5f9; color: #334155; }
                .status-summary-pill.active { background: #dcfce7; color: #166534; }
                .status-summary-pill.disabled { background: #fee2e2; color: #991b1b; }
                .status-summary-pill.maint { background: #fef3c7; color: #92400e; }

                .module-status-list {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    max-height: 215px;
                    overflow-y: auto;
                    padding-right: 4px;
                }

                .module-status-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 10px;
                    padding: 7px 10px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                }

                .module-status-name {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 12.5px;
                    font-weight: 700;
                    color: #0f172a;
                    min-width: 0;
                }

                .module-status-name span:last-child {
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .mod-badge {
                    padding: 2px 9px;
                    border-radius: 999px;
                    font-size: 11px;
                    font-weight: 800;
                    flex-shrink: 0;
                }

                .mod-badge.active { background: #dcfce7; color: #166534; }
                .mod-badge.maint { background: #fef3c7; color: #92400e; }
                .mod-badge.disabled { background: #fee2e2; color: #991b1b; }

                /* User Activity & Recent Issues Compact Lists */
                .activity-compact-list,
                .issues-compact-list {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }

                .activity-compact-row,
                .issue-compact-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 10px;
                    padding: 9px 12px;
                    background: #f8fbf9;
                    border: 1px solid #e2efe7;
                    border-radius: 10px;
                }

                .activity-compact-main,
                .issue-compact-main {
                    min-width: 0;
                    flex: 1;
                }

                .activity-user-line {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    flex-wrap: wrap;
                }

                .activity-user-name {
                    font-size: 12.8px;
                    font-weight: 800;
                    color: #0f172a;
                }

                .activity-desc-line {
                    font-size: 11.8px;
                    color: #475569;
                    margin-top: 2px;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .activity-time-col {
                    font-size: 11px;
                    color: #64748b;
                    font-weight: 600;
                    flex-shrink: 0;
                    text-align: right;
                }

                .issue-compact-title {
                    font-size: 12.5px;
                    font-weight: 700;
                    color: #0f172a;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .issue-compact-meta {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-top: 3px;
                    font-size: 11px;
                    color: #64748b;
                }

                .issue-sev-badge {
                    padding: 1px 7px;
                    border-radius: 999px;
                    font-weight: 800;
                    font-size: 10.5px;
                }

                .issue-sev-badge.critical { background: #fee2e2; color: #991b1b; }
                .issue-sev-badge.warning { background: #fef3c7; color: #92400e; }
                .issue-sev-badge.info { background: #dbeafe; color: #1e40af; }

                .issue-status-pill {
                    padding: 3px 9px;
                    border-radius: 999px;
                    font-size: 11px;
                    font-weight: 800;
                    background: #fee2e2;
                    color: #991b1b;
                    flex-shrink: 0;
                }

                /* Quick Admin Actions Shortcuts */
                .quick-shortcuts-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 10px;
                }

                .quick-shortcut-btn {
                    display: flex;
                    align-items: center;
                    gap: 9px;
                    padding: 12px 12px;
                    border-radius: 12px;
                    border: 1.5px solid #dce7dd;
                    cursor: pointer;
                    font-size: 12.5px;
                    font-weight: 800;
                    color: #0f172a;
                    text-align: left;
                    transition: transform 0.16s ease, box-shadow 0.16s ease;
                }

                .quick-shortcut-btn:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 6px 14px rgba(6, 78, 59, 0.1);
                }

                .quick-shortcut-btn.mint { background: #e8f8ee; border-color: #bbf7d0; }
                .quick-shortcut-btn.blue { background: #eaf4ff; border-color: #bfdbfe; }
                .quick-shortcut-btn.cream { background: #fff7e6; border-color: #fde68a; }
                .quick-shortcut-btn.rose { background: #feecee; border-color: #fecdd3; }
                .quick-shortcut-btn.lavender { background: #f3eeff; border-color: #ddd6fe; }
                .quick-shortcut-btn.teal { background: #e6fbf3; border-color: #99f6e4; }

                .shortcut-icon {
                    font-size: 17px;
                    flex-shrink: 0;
                }

                .shortcut-label {
                    line-height: 1.2;
                }

                /* Responsive Adjustments */
                @media (max-width: 1280px) {
                    .kpi-six-grid { grid-template-columns: repeat(3, 1fr); }
                    .overview-two-col-grid { grid-template-columns: 1fr; }
                    .overview-three-col-grid { grid-template-columns: 1fr 1fr; }
                }

                @media (max-width: 1024px) {
                    .kpi-six-grid { grid-template-columns: repeat(2, 1fr); }
                    .hero-features-grid { grid-template-columns: repeat(2, 1fr); width: 100%; }
                    .usage-overview-body { grid-template-columns: 1fr; }
                    .overview-three-col-grid { grid-template-columns: 1fr; }
                }

                @media (max-width: 860px) {
                    .admin-container { 
                        flex-direction: column; 
                        min-height: 100vh;
                        overflow-x: hidden;
                    }
                    .admin-sidebar-overlay {
                        display: block;
                        position: fixed;
                        inset: 0;
                        background: rgba(15, 23, 42, 0.45);
                        z-index: 55;
                    }
                    .admin-sidebar { 
                        position: fixed;
                        left: 0;
                        top: 0;
                        bottom: 0;
                        width: 272px;
                        height: 100vh;
                        max-height: 100vh;
                        transform: translateX(-100%);
                        z-index: 60;
                    }
                    .admin-sidebar.mobile-open {
                        transform: translateX(0);
                    }
                    .admin-main { 
                        min-height: 100vh; 
                        width: 100%;
                    }
                    .admin-header { 
                        position: sticky; 
                        top: 0; 
                        padding: 10px 14px;
                        flex-wrap: wrap;
                        gap: 10px;
                    }
                    .header-left-group {
                        width: 100%;
                    }
                    .header-search-wrap {
                        max-width: 100%;
                        min-width: 0;
                    }
                    .header-actions {
                        width: 100%;
                        justify-content: flex-end;
                        gap: 10px;
                        flex-wrap: wrap;
                    }
                    .header-datetime-box {
                        display: none;
                    }
                    .kpi-six-grid { grid-template-columns: 1fr; }
                    .overview-two-col-grid { grid-template-columns: 1fr; }
                    .overview-three-col-grid { grid-template-columns: 1fr; }
                    .quick-shortcuts-grid { grid-template-columns: 1fr; }
                    .hero-content-wrap { padding: 18px 16px; }
                    .hero-main-heading { font-size: 21px; }
                    .hero-features-grid { grid-template-columns: 1fr; width: 100%; }
                    .bottom-cards-grid { grid-template-columns: 1fr; }
                    .admin-scrollable-content { 
                        padding: 16px; 
                        min-height: auto; 
                    }
                }

                /* Smooth Scroll & Custom Scrollbar */
                html {
                    scroll-behavior: smooth;
                }

                ::-webkit-scrollbar {
                    width: 8px;
                    height: 8px;
                }
                ::-webkit-scrollbar-track {
                    background: #f1f5f0;
                }
                ::-webkit-scrollbar-thumb {
                    background: #a3c9a8;
                    border-radius: 4px;
                }
                ::-webkit-scrollbar-thumb:hover {
                    background: #10b981;
                }
            `}</style>
        </div>
    );
};

export default AdminDashboard;