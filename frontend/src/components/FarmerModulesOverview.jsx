import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';
import './FarmerModulesOverview.css';

// Exact 11 primary Farmer Modules (excludes crop-recommendation, fertilizer-recommendation, and Admin core modules)
const PRIMARY_FARMER_MODULE_KEYS = [
  'crop-nutrient-management',
  'crop-disease-detector',
  'product-recommendation',
  'crop-calendar',
  'harvest-management',
  'agricultural-waste',
  'weather-updates',
  'govt-schemes',
  'market-insights',
  'ai-assistant',
  'smart-farmer-report'
];

const PRIMARY_KEY_SET = new Set(PRIMARY_FARMER_MODULE_KEYS);

// Verified telemetry keys contributing to the 11 primary Farmer Modules
const PRIMARY_USAGE_KEY_SET = new Set([
  ...PRIMARY_FARMER_MODULE_KEYS,
  'crop-recommendation',
  'fertilizer-recommendation'
]);

const MODULE_IMAGE_MAP = {
  'crop-nutrient-management': '/crop_nutrient_banner.png',
  'crop-disease-detector': '/crop_disease_banner.png',
  'product-recommendation': '/products_recommendation_banner.png',
  'crop-calendar': '/crop_calendar_banner.png',
  'harvest-management': '/harvest_postharvest_banner.png',
  'agricultural-waste': '/waste_management_banner.png',
  'weather-updates': '/agricultural_weather_hero_bg.jpg',
  'govt-schemes': '/government_schemes_hero_bg.jpg',
  'market-insights': '/market_hero_scenic.png',
  'ai-assistant': '/ai_farmer_banner_bg.jpg',
  'smart-farmer-report': '/report_banner_bg.jpg'
};

const MODULE_ADMIN_ROUTE_MAP = {
  'crop-nutrient-management': '/admin/crop-nutrient-management',
  'crop-disease-detector': '/admin/disease',
  'product-recommendation': '/admin/products',
  'crop-calendar': '/admin/crop-calendar',
  'harvest-management': '/admin/harvest',
  'agricultural-waste': '/admin/agricultural-waste',
  'weather-updates': '/admin/weather',
  'govt-schemes': '/admin/schemes',
  'market-insights': '/admin/market',
  'ai-assistant': '/admin/ai-assistant',
  'smart-farmer-report': '/admin/report'
};

const formatModuleDate = (isoValue) => {
  if (!isoValue) return 'Not available';
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return 'Not available';
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const FarmerModulesOverview = () => {
  const navigate = useNavigate();

  const [modulesState, setModulesState] = useState({
    loading: true,
    error: null,
    counts: null,
    modules: []
  });

  const [usageState, setUsageState] = useState({
    loading: true,
    error: null,
    totalUsage: null,
    hasData: false,
    usageByKey: null
  });

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const isMountedRef = useRef(true);
  const modulesReqIdRef = useRef(0);
  const usageReqIdRef = useRef(0);

  const fetchModulesKpi = useCallback(async (signal, showLoading = false) => {
    const reqId = ++modulesReqIdRef.current;
    const token = localStorage.getItem('token');

    if (showLoading) {
      setModulesState(prev => ({ ...prev, loading: true, error: null }));
    }

    try {
      const res = await apiFetch(`${API_BASE_URL}/api/admin/modules?limit=50`, {
        headers: { Authorization: `Bearer ${token}` },
        signal
      });
      const data = await res.json().catch(() => null);

      if (!isMountedRef.current || reqId !== modulesReqIdRef.current) return;

      if (!res.ok || !data || !data.success || !Array.isArray(data.data)) {
        setModulesState({
          loading: false,
          error: data?.message || 'Unable to verify module registry.',
          counts: null,
          modules: []
        });
        return;
      }

      const orderIndex = new Map(PRIMARY_FARMER_MODULE_KEYS.map((k, idx) => [k, idx]));
      const primaryModules = data.data
        .filter(m => m && PRIMARY_KEY_SET.has(m.moduleKey))
        .sort((a, b) => (orderIndex.get(a.moduleKey) ?? 99) - (orderIndex.get(b.moduleKey) ?? 99));

      if (primaryModules.length === 0) {
        setModulesState({
          loading: false,
          error: null,
          counts: { empty: true, total: 0, active: 0, frozen: 0, archived: 0 },
          modules: []
        });
        return;
      }

      const counts = {
        empty: false,
        total: primaryModules.length,
        active: primaryModules.filter(m => m.status === 'Active').length,
        frozen: primaryModules.filter(m => m.status === 'Disabled' || m.status === 'Maintenance').length,
        archived: primaryModules.filter(m => m.status === 'Archived').length
      };

      setModulesState({ loading: false, error: null, counts, modules: primaryModules });
    } catch (err) {
      if (err?.name === 'AbortError' || !isMountedRef.current || reqId !== modulesReqIdRef.current) return;
      setModulesState({
        loading: false,
        error: 'Failed to load Farmer Modules registry.',
        counts: null,
        modules: []
      });
    }
  }, []);

  const fetchUsageKpi = useCallback(async (signal, showLoading = false) => {
    const reqId = ++usageReqIdRef.current;
    const token = localStorage.getItem('token');

    if (showLoading) {
      setUsageState(prev => ({ ...prev, loading: true, error: null }));
    }

    try {
      const res = await apiFetch(`${API_BASE_URL}/api/admin/dashboard/module-usage-trends?range=30d`, {
        headers: { Authorization: `Bearer ${token}` },
        signal
      });
      const data = await res.json().catch(() => null);

      if (!isMountedRef.current || reqId !== usageReqIdRef.current) return;

      if (!res.ok || !data || !data.success || !Array.isArray(data.modules)) {
        setUsageState({
          loading: false,
          error: data?.message || 'Unable to verify module telemetry.',
          totalUsage: null,
          hasData: false,
          usageByKey: null
        });
        return;
      }

      const usageMap = {};
      let farmerUsageTotal = 0;

      for (const mod of data.modules) {
        if (!mod || !PRIMARY_USAGE_KEY_SET.has(mod.moduleKey)) continue;
        const val = Number(mod.totalUsage);
        if (!Number.isFinite(val) || val < 0) continue;
        usageMap[mod.moduleKey] = (usageMap[mod.moduleKey] || 0) + val;
        farmerUsageTotal += val;
      }

      setUsageState({
        loading: false,
        error: null,
        totalUsage: farmerUsageTotal,
        hasData: Boolean(data.hasData),
        usageByKey: usageMap
      });
    } catch (err) {
      if (err?.name === 'AbortError' || !isMountedRef.current || reqId !== usageReqIdRef.current) return;
      setUsageState({
        loading: false,
        error: 'Failed to load module usage telemetry.',
        totalUsage: null,
        hasData: false,
        usageByKey: null
      });
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    const controller = new AbortController();

    Promise.resolve().then(() => {
      if (!isMountedRef.current || controller.signal.aborted) return;
      fetchModulesKpi(controller.signal);
      fetchUsageKpi(controller.signal);
    });

    return () => {
      isMountedRef.current = false;
      controller.abort();
    };
  }, [fetchModulesKpi, fetchUsageKpi]);

  const getModuleUsageDisplay = useCallback((moduleKey) => {
    if (usageState.loading) return { state: 'loading', text: 'Loading...' };
    if (usageState.error || !usageState.usageByKey) return { state: 'unavailable', text: '—', note: 'Telemetry unavailable' };

    const map = usageState.usageByKey;
    if (moduleKey === 'crop-nutrient-management') {
      const hasAny =
        Object.prototype.hasOwnProperty.call(map, 'crop-nutrient-management') ||
        Object.prototype.hasOwnProperty.call(map, 'crop-recommendation') ||
        Object.prototype.hasOwnProperty.call(map, 'fertilizer-recommendation');
      if (!hasAny) return { state: 'empty', text: '—', note: 'No verified telemetry' };
      const combined = (map['crop-nutrient-management'] || 0) + (map['crop-recommendation'] || 0) + (map['fertilizer-recommendation'] || 0);
      return { state: 'ok', text: combined.toLocaleString(), note: '30d requests' };
    }

    if (!Object.prototype.hasOwnProperty.call(map, moduleKey)) {
      return { state: 'empty', text: '—', note: 'No verified telemetry' };
    }
    return { state: 'ok', text: map[moduleKey].toLocaleString(), note: '30d requests' };
  }, [usageState]);

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return modulesState.modules.filter((mod) => {
      if (statusFilter === 'active' && mod.status !== 'Active') return false;
      if (statusFilter === 'frozen' && mod.status !== 'Disabled' && mod.status !== 'Maintenance') return false;
      if (statusFilter === 'archived' && mod.status !== 'Archived') return false;

      if (!q) return true;
      const nameMatch = (mod.name || '').toLowerCase().includes(q);
      const descMatch = (mod.description || '').toLowerCase().includes(q);
      const keyMatch = (mod.moduleKey || '').toLowerCase().includes(q);
      return nameMatch || descMatch || keyMatch;
    });
  }, [modulesState.modules, statusFilter, searchQuery]);

  const counts = modulesState.counts;

  return (
    <div className="fm-overview-wrapper">
      {/* 1. AGRICULTURAL HERO BANNER */}
      <section className="fm-hero-banner" aria-label="Farmer Modules Overview">
        <div className="fm-hero-content">
          <div className="fm-hero-icon-badge" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
          </div>
          <div className="fm-hero-text">
            <h1 className="fm-hero-title">Farmer Modules</h1>
            <p className="fm-hero-subtitle">
              Access, manage, and monitor all farmer-facing modules from a single place.
            </p>
          </div>
        </div>
      </section>

      {/* 2. FIVE REAL-DATA KPI CARDS */}
      <section className="fm-kpi-grid" aria-label="Farmer Modules Summary KPIs">
        {/* Card 1: Total Modules */}
        <div className="fm-kpi-card mint">
          <div className="fm-kpi-icon mint" aria-hidden="true">📚</div>
          <div className="fm-kpi-body">
            <div className="fm-kpi-title">Total Modules</div>
            {modulesState.loading ? (
              <div className="fm-kpi-skeleton" />
            ) : modulesState.error || !counts ? (
              <div className="fm-kpi-error-row">
                <span className="fm-kpi-unavailable">—</span>
                <button type="button" className="fm-retry-btn" onClick={() => fetchModulesKpi(undefined, true)}>Retry</button>
              </div>
            ) : (
              <>
                <div className="fm-kpi-value">{counts.total.toLocaleString()}</div>
                <div className="fm-kpi-desc">{counts.empty ? 'No primary modules registered' : 'Primary Farmer Modules'}</div>
              </>
            )}
          </div>
        </div>

        {/* Card 2: Active Modules */}
        <div className="fm-kpi-card blue">
          <div className="fm-kpi-icon blue" aria-hidden="true">✅</div>
          <div className="fm-kpi-body">
            <div className="fm-kpi-title">Active Modules</div>
            {modulesState.loading ? (
              <div className="fm-kpi-skeleton" />
            ) : modulesState.error || !counts ? (
              <div className="fm-kpi-error-row">
                <span className="fm-kpi-unavailable">—</span>
                <button type="button" className="fm-retry-btn" onClick={() => fetchModulesKpi(undefined, true)}>Retry</button>
              </div>
            ) : (
              <>
                <div className="fm-kpi-value">{counts.active.toLocaleString()}</div>
                <div className="fm-kpi-desc">
                  {counts.total > 0 ? `${Math.round((counts.active / counts.total) * 100)}% Running` : 'No active modules'}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Card 3: Frozen Modules */}
        <div className="fm-kpi-card amber">
          <div className="fm-kpi-icon amber" aria-hidden="true">⏸️</div>
          <div className="fm-kpi-body">
            <div className="fm-kpi-title">Frozen Modules</div>
            {modulesState.loading ? (
              <div className="fm-kpi-skeleton" />
            ) : modulesState.error || !counts ? (
              <div className="fm-kpi-error-row">
                <span className="fm-kpi-unavailable">—</span>
                <button type="button" className="fm-retry-btn" onClick={() => fetchModulesKpi(undefined, true)}>Retry</button>
              </div>
            ) : (
              <>
                <div className="fm-kpi-value">{counts.frozen.toLocaleString()}</div>
                <div className="fm-kpi-desc">Disabled or Maintenance</div>
              </>
            )}
          </div>
        </div>

        {/* Card 4: Archived Modules */}
        <div className="fm-kpi-card rose">
          <div className="fm-kpi-icon rose" aria-hidden="true">🗄️</div>
          <div className="fm-kpi-body">
            <div className="fm-kpi-title">Archived Modules</div>
            {modulesState.loading ? (
              <div className="fm-kpi-skeleton" />
            ) : modulesState.error || !counts ? (
              <div className="fm-kpi-error-row">
                <span className="fm-kpi-unavailable">—</span>
                <button type="button" className="fm-retry-btn" onClick={() => fetchModulesKpi(undefined, true)}>Retry</button>
              </div>
            ) : (
              <>
                <div className="fm-kpi-value">{counts.archived.toLocaleString()}</div>
                <div className="fm-kpi-desc">Soft-Archived Modules</div>
              </>
            )}
          </div>
        </div>

        {/* Card 5: Total Module Usage */}
        <div className="fm-kpi-card lavender">
          <div className="fm-kpi-icon lavender" aria-hidden="true">📈</div>
          <div className="fm-kpi-body">
            <div className="fm-kpi-title">Total Module Usage</div>
            {usageState.loading ? (
              <div className="fm-kpi-skeleton" />
            ) : usageState.error || usageState.totalUsage === null ? (
              <div className="fm-kpi-error-row">
                <span className="fm-kpi-unavailable">—</span>
                <button type="button" className="fm-retry-btn" onClick={() => fetchUsageKpi(undefined, true)}>Retry</button>
              </div>
            ) : (
              <>
                <div className="fm-kpi-value">{usageState.totalUsage.toLocaleString()}</div>
                <div className="fm-kpi-desc">
                  {usageState.hasData ? 'Last 30 Days • Farmer APIs' : 'No telemetry in Last 30 Days'}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 3. MODULE FILTER TOOLBAR & SEARCH */}
      <section className="fm-toolbar-section" aria-label="Module Filters and Search">
        <div className="fm-toolbar-left">
          <span className="fm-toolbar-icon" aria-hidden="true">⊞</span>
          <h2 className="fm-toolbar-heading">All Farmer Modules</h2>
        </div>

        <div className="fm-toolbar-controls">
          <div className="fm-filter-pills" role="group" aria-label="Filter modules by status">
            <button
              type="button"
              className={`fm-filter-pill ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              All Modules ({counts ? counts.total : 0})
            </button>
            <button
              type="button"
              className={`fm-filter-pill ${statusFilter === 'active' ? 'active' : ''}`}
              onClick={() => setStatusFilter('active')}
            >
              Active ({counts ? counts.active : 0})
            </button>
            <button
              type="button"
              className={`fm-filter-pill ${statusFilter === 'frozen' ? 'active' : ''}`}
              onClick={() => setStatusFilter('frozen')}
            >
              Frozen ({counts ? counts.frozen : 0})
            </button>
            <button
              type="button"
              className={`fm-filter-pill ${statusFilter === 'archived' ? 'active' : ''}`}
              onClick={() => setStatusFilter('archived')}
            >
              Archived ({counts ? counts.archived : 0})
            </button>
          </div>

          <div className="fm-search-box">
            <span className="fm-search-icon" aria-hidden="true">🔍</span>
            <input
              type="text"
              className="fm-search-input"
              placeholder="Search modules..."
              aria-label="Search modules"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="fm-search-clear"
                aria-label="Clear module search"
                onClick={() => setSearchQuery('')}
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4. 11 FARMER MODULE CARDS GRID */}
      {modulesState.loading ? (
        <section className="fm-cards-grid" aria-label="Loading Farmer Modules">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="fm-module-card fm-card-skeleton">
              <div className="fm-card-img-skeleton" />
              <div className="fm-card-body">
                <div className="fm-kpi-skeleton" />
                <div className="fm-kpi-skeleton" style={{ width: '95%', height: '24px' }} />
              </div>
            </div>
          ))}
        </section>
      ) : modulesState.error ? (
        <div className="fm-state-panel error">
          <p>{modulesState.error}</p>
          <button type="button" className="fm-retry-btn" onClick={() => fetchModulesKpi(undefined, true)}>Retry</button>
        </div>
      ) : filteredModules.length === 0 ? (
        <div className="fm-state-panel">
          <p>
            {searchQuery.trim()
              ? `No Farmer Modules matched "${searchQuery.trim()}" under the selected filter.`
              : 'No Farmer Modules match the selected status filter.'}
          </p>
          {(searchQuery.trim() || statusFilter !== 'all') && (
            <button
              type="button"
              className="fm-reset-btn"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
            >
              Show All Modules
            </button>
          )}
        </div>
      ) : (
        <section className="fm-cards-grid" aria-label="Farmer Modules List">
          {filteredModules.map((mod) => {
            const imgSrc = MODULE_IMAGE_MAP[mod.moduleKey] || '/admin_banner_tractor.jpg';
            const targetRoute = MODULE_ADMIN_ROUTE_MAP[mod.moduleKey] || '/admin';
            const usageInfo = getModuleUsageDisplay(mod.moduleKey);
            const isFrozen = mod.status === 'Disabled' || mod.status === 'Maintenance';
            const statusClass = mod.status === 'Active' ? 'active' : isFrozen ? 'frozen' : 'archived';
            const statusLabel = mod.status === 'Active' ? 'Active' : isFrozen ? `Frozen (${mod.status})` : mod.status;

            return (
              <article key={mod._id || mod.moduleKey} className="fm-module-card">
                <div className="fm-card-media">
                  <img
                    src={imgSrc}
                    alt={mod.name}
                    className="fm-card-img"
                    loading="lazy"
                    onError={(e) => {
                      if (!e.currentTarget.dataset.fallback) {
                        e.currentTarget.dataset.fallback = '1';
                        e.currentTarget.src = '/admin_banner_tractor.jpg';
                      }
                    }}
                  />
                </div>

                <div className="fm-card-body">
                  <h3 className="fm-card-title">{mod.name}</h3>
                  <p className="fm-card-desc">
                    {mod.description || 'No description available.'}
                  </p>

                  <div className="fm-card-status-row">
                    <span className={`fm-status-pill ${statusClass}`}>
                      <span className="fm-status-dot" />
                      {statusLabel}
                    </span>
                    <span className="fm-usage-chip" title={usageInfo.note || ''}>
                      {usageInfo.state === 'ok'
                        ? `${usageInfo.text} • 30d`
                        : `${usageInfo.text} • ${usageInfo.note}`}
                    </span>
                  </div>

                  <div className="fm-card-dates">
                    <div>Created: {formatModuleDate(mod.createdAt)}</div>
                    <div>Last Updated: {formatModuleDate(mod.updatedAt)}</div>
                  </div>

                  <div className="fm-card-actions">
                    <button
                      type="button"
                      className="fm-manage-btn"
                      onClick={() => navigate(targetRoute)}
                    >
                      <span>⚙</span>
                      <span>View Module</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};

export default FarmerModulesOverview;
