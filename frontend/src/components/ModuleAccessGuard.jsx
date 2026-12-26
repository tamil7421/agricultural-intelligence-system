import { useState, useEffect } from 'react';
import { API_BASE_URL } from '../config/apiConfig';

// In-memory module status cache across route transitions
let globalModuleCache = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 10000; // 10 seconds

export const refreshModuleStatusCache = async () => {
    try {
        const res = await fetch(`${API_BASE_URL}/api/modules/status`);
        const data = await res.json();
        if (data.success && data.modules) {
            globalModuleCache = data.modules;
            cacheTimestamp = Date.now();
            window.dispatchEvent(new CustomEvent('module-status-updated', { detail: data.modules }));
            return data.modules;
        }
    } catch (err) {
        console.error('Failed to refresh module status cache:', err);
    }
    return globalModuleCache;
};

const ModuleAccessGuard = ({ 
    moduleKey, 
    userRole = 'Farmer', 
    children, 
    fallbackRoute = null, 
    onReturn = null 
}) => {
    const [modules, setModules] = useState(globalModuleCache);
    const [loading, setLoading] = useState(!globalModuleCache);

    useEffect(() => {
        let isMounted = true;

        const loadStatuses = async () => {
            const now = Date.now();
            if (globalModuleCache && (now - cacheTimestamp < CACHE_TTL_MS)) {
                if (isMounted) {
                    setModules(globalModuleCache);
                    setLoading(false);
                }
                return;
            }

            try {
                const fetched = await refreshModuleStatusCache();
                if (isMounted && fetched) {
                    setModules(fetched);
                }
            } catch (err) {
                console.error('ModuleAccessGuard fetch error:', err);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadStatuses();

        const handleUpdate = (e) => {
            if (isMounted && e.detail) {
                setModules(e.detail);
            }
        };
        window.addEventListener('module-status-updated', handleUpdate);

        return () => {
            isMounted = false;
            window.removeEventListener('module-status-updated', handleUpdate);
        };
    }, [moduleKey]);

    // Core administrative modules are always permitted
    const CORE_MODULES = ['admin-dashboard', 'system-administration', 'system-settings'];
    if (CORE_MODULES.includes(moduleKey)) {
        return children;
    }

    if (loading && !modules) {
        return (
            <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
                <div style={{ display: 'inline-block', width: '28px', height: '28px', border: '3px solid #cbd5e1', borderTopColor: '#10b981', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                <p style={{ marginTop: '12px', fontSize: '14px', fontWeight: '500' }}>Verifying module permissions...</p>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
        );
    }

    // Match module in catalog
    const moduleDoc = modules?.find(m => m.moduleKey === moduleKey);

    // If module not found in catalog, permit children fail-safely
    if (!moduleDoc) {
        return children;
    }

    const roleNormalized = (userRole || 'Farmer').toLowerCase();
    const isFarmer = roleNormalized === 'farmer';
    const isAdmin = roleNormalized === 'admin';

    // Status evaluation
    let restrictionType = null;
    let title = '';
    let message = '';
    let badgeColor = '#64748b';
    let badgeText = '';
    let icon = '🔒';

    if (moduleDoc.status === 'Disabled') {
        restrictionType = 'disabled';
        badgeColor = '#ef4444';
        badgeText = '🔴 Temporarily Disabled';
        icon = '🚫';
        title = 'Module Unavailable';
        message = `The "${moduleDoc.name}" module has been disabled by the system administrator. Check back later or contact your agricultural officer for updates.`;
    } else if (moduleDoc.status === 'Maintenance') {
        restrictionType = 'maintenance';
        badgeColor = '#f59e0b';
        badgeText = '🟡 Scheduled Maintenance';
        icon = '⚙️';
        title = 'Under Maintenance';
        message = `The "${moduleDoc.name}" module is currently undergoing system upgrades and scheduled maintenance. Real-time data will resume shortly.`;
    } else if (moduleDoc.status === 'Draft') {
        restrictionType = 'draft';
        badgeColor = '#3b82f6';
        badgeText = '🔵 In Development';
        icon = '📝';
        title = 'Module in Draft Status';
        message = `The "${moduleDoc.name}" module is in draft preview and is not yet available for operational use.`;
    } else if (moduleDoc.status === 'Archived') {
        restrictionType = 'archived';
        badgeColor = '#94a3b8';
        badgeText = '⚪ Archived Module';
        icon = '📦';
        title = 'Module Archived';
        message = `The "${moduleDoc.name}" module has been archived and is no longer supported on this platform.`;
    } else if (isFarmer && moduleDoc.farmerAccess === false) {
        restrictionType = 'permission';
        badgeColor = '#ef4444';
        badgeText = '🛡️ Farmer Access Restricted';
        icon = '🔒';
        title = 'Access Restricted';
        message = `Access to "${moduleDoc.name}" is currently restricted to administrative staff under institutional policy.`;
    } else if (isAdmin && moduleDoc.adminAccess === false && !moduleDoc.isCore) {
        restrictionType = 'permission';
        badgeColor = '#ef4444';
        badgeText = '🛡️ Admin Access Restricted';
        icon = '🔒';
        title = 'Access Restricted';
        message = `Access to "${moduleDoc.name}" is disabled for Administrator accounts.`;
    }

    if (restrictionType) {
        const handleBack = () => {
            if (onReturn) {
                onReturn();
            } else if (fallbackRoute) {
                window.location.href = fallbackRoute;
            } else if (isAdmin) {
                window.location.href = '/admin';
            } else {
                window.location.href = '/dashboard';
            }
        };

        return (
            <div style={{
                maxWidth: '640px',
                margin: '40px auto',
                padding: '36px 28px',
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
                textAlign: 'center',
                fontFamily: 'Inter, system-ui, sans-serif'
            }}>
                <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    background: '#f8fafc',
                    border: `1px solid ${badgeColor}33`,
                    color: badgeColor,
                    fontSize: '12px',
                    fontWeight: '600',
                    marginBottom: '18px'
                }}>
                    {badgeText}
                </div>

                <div style={{ fontSize: '48px', marginBottom: '14px' }}>
                    {icon}
                </div>

                <h2 style={{
                    margin: '0 0 10px 0',
                    fontSize: '22px',
                    fontWeight: '700',
                    color: '#0f172a'
                }}>
                    {title}
                </h2>

                <p style={{
                    margin: '0 0 24px 0',
                    fontSize: '14px',
                    color: '#64748b',
                    lineHeight: '1.6'
                }}>
                    {message}
                </p>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
                    <button
                        onClick={handleBack}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '10px 20px',
                            background: '#065f46',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '10px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.background = '#047857'}
                        onMouseOut={(e) => e.currentTarget.style.background = '#065f46'}
                    >
                        ← Return to Dashboard
                    </button>
                    {isAdmin && (
                        <a
                            href="/admin/system-admin?section=modules"
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '10px 20px',
                                background: '#f1f5f9',
                                color: '#334155',
                                border: '1px solid #cbd5e1',
                                borderRadius: '10px',
                                fontSize: '14px',
                                fontWeight: '600',
                                textDecoration: 'none',
                                cursor: 'pointer'
                            }}
                        >
                            ⚙️ Module Management
                        </a>
                    )}
                </div>
            </div>
        );
    }

    // Access permitted
    return children;
};

export default ModuleAccessGuard;

