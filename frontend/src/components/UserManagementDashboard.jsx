import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';
import './UserManagementDashboard.css';

const formatDateTime = (isoValue, emptyLabel = 'Not provided') => {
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

const formatDateOnly = (isoValue, emptyLabel = 'Not provided') => {
  if (!isoValue) return emptyLabel;
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return emptyLabel;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const escapeCsvCell = (val) => {
  const str = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
};

const PAGE_SIZE = 5;

const UserManagementDashboard = () => {
  const navigate = useNavigate();

  // Step 4 Summary + Monitoring Map
  const [summaryState, setSummaryState] = useState({
    loading: true,
    error: null,
    summary: null,
    monitoringById: {}
  });

  // Step 5 Table State
  const [tableState, setTableState] = useState({
    loading: true,
    error: null,
    farmers: [],
    pagination: { total: 0, page: 1, limit: PAGE_SIZE, totalPages: 1 }
  });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');
  const [page, setPage] = useState(1);

  // View Details Modal State
  const [detailsModal, setDetailsModal] = useState({
    open: false,
    loading: false,
    error: null,
    data: null
  });

  // Add New Farmer Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '',
    email: '',
    password: '',
    district: '',
    mobile: ''
  });
  const [addStatus, setAddStatus] = useState({ loading: false, error: null, success: null });

  // Manage Role Modal State
  const [roleModal, setRoleModal] = useState({
    open: false,
    user: null,
    newRole: 'Farmer',
    loading: false,
    error: null
  });

  const [exportStatus, setExportStatus] = useState({ loading: false, error: null });

  const isMountedRef = useRef(true);
  const summaryReqIdRef = useRef(0);
  const tableReqIdRef = useRef(0);

  const fetchFarmerSummary = useCallback(async (signal, showLoading = false) => {
    const reqId = ++summaryReqIdRef.current;
    const token = localStorage.getItem('token');

    if (showLoading) {
      setSummaryState(prev => ({ ...prev, loading: true, error: null }));
    }

    try {
      const res = await apiFetch(`${API_BASE_URL}/api/admin/farmers/monitoring?limit=1`, {
        headers: { Authorization: `Bearer ${token}` },
        signal
      });
      const data = await res.json().catch(() => null);

      if (!isMountedRef.current || reqId !== summaryReqIdRef.current) return;

      if (!res.ok || !data || !data.success || !data.farmerSummary) {
        setSummaryState({
          loading: false,
          error: data?.message || 'Unable to load user management metrics.',
          summary: null,
          monitoringById: {}
        });
        return;
      }

      const byId = {};
      if (Array.isArray(data.farmers)) {
        for (const f of data.farmers) {
          if (f && f._id) byId[String(f._id)] = f;
        }
      }

      setSummaryState({
        loading: false,
        error: null,
        summary: data.farmerSummary,
        monitoringById: byId
      });
    } catch (err) {
      if (err?.name === 'AbortError' || !isMountedRef.current || reqId !== summaryReqIdRef.current) return;
      setSummaryState({
        loading: false,
        error: 'Failed to load user management metrics.',
        summary: null,
        monitoringById: {}
      });
    }
  }, []);

  const buildUsersQueryParams = useCallback((includePaging) => {
    const params = new URLSearchParams();
    params.set('role', 'Farmer');
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (districtFilter !== 'all') params.set('district', districtFilter);
    if (sortOrder) params.set('sort', sortOrder);
    if (includePaging) {
      params.set('page', String(page));
      params.set('limit', String(PAGE_SIZE));
    }
    return params.toString();
  }, [debouncedSearch, statusFilter, districtFilter, sortOrder, page]);

  const fetchFarmersList = useCallback(async (signal, showLoading = false) => {
    const reqId = ++tableReqIdRef.current;
    const token = localStorage.getItem('token');

    if (showLoading) {
      setTableState(prev => ({ ...prev, loading: true, error: null }));
    }

    try {
      const qs = buildUsersQueryParams(true);
      const res = await apiFetch(`${API_BASE_URL}/api/admin/users?${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal
      });
      const data = await res.json().catch(() => null);

      if (!isMountedRef.current || reqId !== tableReqIdRef.current) return;

      if (!res.ok || !data || !data.success || !Array.isArray(data.data)) {
        setTableState(prev => ({
          ...prev,
          loading: false,
          error: data?.message || 'Unable to load farmer accounts.'
        }));
        return;
      }

      setTableState({
        loading: false,
        error: null,
        farmers: data.data,
        pagination: data.pagination || { total: data.data.length, page, limit: PAGE_SIZE, totalPages: 1 }
      });
    } catch (err) {
      if (err?.name === 'AbortError' || !isMountedRef.current || reqId !== tableReqIdRef.current) return;
      setTableState(prev => ({
        ...prev,
        loading: false,
        error: 'Failed to load farmer accounts.'
      }));
    }
  }, [buildUsersQueryParams, page]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Initial summary fetch
  useEffect(() => {
    isMountedRef.current = true;
    const controller = new AbortController();

    Promise.resolve().then(() => {
      if (!isMountedRef.current || controller.signal.aborted) return;
      fetchFarmerSummary(controller.signal);
    });

    return () => {
      isMountedRef.current = false;
      controller.abort();
    };
  }, [fetchFarmerSummary]);

  // Paginated & filtered farmer table fetch
  useEffect(() => {
    const controller = new AbortController();

    Promise.resolve().then(() => {
      if (!isMountedRef.current || controller.signal.aborted) return;
      fetchFarmersList(controller.signal, true);
    });

    return () => {
      controller.abort();
    };
  }, [fetchFarmersList]);

  const actualDistricts = useMemo(() => {
    const distMap = summaryState.summary?.districtDistribution;
    if (!distMap || typeof distMap !== 'object') return [];
    return Object.keys(distMap)
      .filter(d => d && d !== 'Unspecified')
      .sort((a, b) => a.localeCompare(b));
  }, [summaryState.summary]);

  const handleOpenDetails = async (farmer) => {
    setDetailsModal({ open: true, loading: true, error: null, data: null });
    const token = localStorage.getItem('token');
    try {
      const res = await apiFetch(`${API_BASE_URL}/api/admin/farmers/${encodeURIComponent(farmer._id)}/analysis`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.success) {
        setDetailsModal({ open: true, loading: false, error: data?.message || 'Unable to load farmer details.', data: null });
        return;
      }
      setDetailsModal({ open: true, loading: false, error: null, data });
    } catch {
      setDetailsModal({ open: true, loading: false, error: 'Failed to load farmer details.', data: null });
    }
  };

  const handleAddFarmerSubmit = async (e) => {
    e.preventDefault();
    const name = addForm.name.trim();
    const email = addForm.email.trim();
    const password = addForm.password;
    if (!name || !email || password.length < 6) {
      setAddStatus({ loading: false, error: 'Name, valid email, and password (min 6 characters) are required.', success: null });
      return;
    }

    setAddStatus({ loading: true, error: null, success: null });
    const token = localStorage.getItem('token');
    try {
      const res = await apiFetch(`${API_BASE_URL}/api/admin/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name,
          email,
          password,
          role: 'Farmer',
          district: addForm.district.trim() || undefined,
          mobile: addForm.mobile.trim()
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.success) {
        setAddStatus({ loading: false, error: data?.message || 'Unable to create farmer account.', success: null });
        return;
      }
      setAddStatus({ loading: false, error: null, success: 'Farmer account created successfully.' });
      setAddForm({ name: '', email: '', password: '', district: '', mobile: '' });
      fetchFarmerSummary(undefined, false);
      fetchFarmersList(undefined, true);
    } catch {
      setAddStatus({ loading: false, error: 'Failed to create farmer account.', success: null });
    }
  };

  const handleRoleUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!roleModal.user) return;
    setRoleModal(prev => ({ ...prev, loading: true, error: null }));
    const token = localStorage.getItem('token');
    try {
      const res = await apiFetch(`${API_BASE_URL}/api/admin/users/${encodeURIComponent(roleModal.user._id)}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ role: roleModal.newRole })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.success) {
        setRoleModal(prev => ({ ...prev, loading: false, error: data?.message || 'Unable to update role.' }));
        return;
      }
      setRoleModal({ open: false, user: null, newRole: 'Farmer', loading: false, error: null });
      fetchFarmerSummary(undefined, false);
      fetchFarmersList(undefined, true);
    } catch {
      setRoleModal(prev => ({ ...prev, loading: false, error: 'Failed to update role.' }));
    }
  };

  const handleExportCsv = async () => {
    setExportStatus({ loading: true, error: null });
    const token = localStorage.getItem('token');
    try {
      const qs = buildUsersQueryParams(false);
      const res = await apiFetch(`${API_BASE_URL}/api/admin/users?${qs}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.success || !Array.isArray(data.data)) {
        setExportStatus({ loading: false, error: data?.message || 'Unable to export farmers.' });
        return;
      }

      const headers = ['Farmer ID', 'Name', 'Email', 'Mobile', 'District', 'Village', 'Account Status', 'Registration Date', 'Last Activity'];
      const rows = data.data.map((u) => {
        const mon = summaryState.monitoringById[String(u._id)];
        return [
          escapeCsvCell(u.farmerId || 'Not provided'),
          escapeCsvCell(u.name || ''),
          escapeCsvCell(u.email || ''),
          escapeCsvCell(u.mobile || 'Not provided'),
          escapeCsvCell(u.district || u.farmDetails?.district || 'Not provided'),
          escapeCsvCell(u.village || u.farmDetails?.village || 'Not provided'),
          escapeCsvCell(mon?.accountStatus || 'Not provided'),
          escapeCsvCell(formatDateOnly(u.createdAt, 'Not provided')),
          escapeCsvCell(mon?.lastActivity ? formatDateTime(mon.lastActivity) : 'No recorded activity')
        ].join(',');
      });

      const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `farmers_export_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportStatus({ loading: false, error: null });
    } catch {
      setExportStatus({ loading: false, error: 'Failed to export CSV.' });
    }
  };

  const s = summaryState.summary;

  const kpiCards = [
    {
      key: 'totalFarmers',
      label: 'Total Farmers',
      icon: '👨‍🌾',
      tone: 'mint',
      value: s ? Number(s.totalFarmers ?? 0).toLocaleString() : null,
      sub: s && s.totalFarmers === 0 ? 'No farmer accounts found' : 'Registered Farmer accounts'
    },
    {
      key: 'newRegistrations30d',
      label: 'New Registrations (Last 30 Days)',
      icon: '🆕',
      tone: 'lavender',
      value: s ? Number(s.newRegistrations30d ?? 0).toLocaleString() : null,
      sub: 'Farmers joined in last 30 days'
    },
    {
      key: 'activeFarmers30d',
      label: 'Active Accounts',
      icon: '✅',
      tone: 'teal',
      value: s ? Number(s.activeFarmers30d ?? 0).toLocaleString() : null,
      sub: 'Active within 30 days (ActivityLog)'
    },
    {
      key: 'inactiveFarmers30d',
      label: 'Inactive Accounts',
      icon: '⏸️',
      tone: 'rose',
      value: s ? Number(s.inactiveFarmers30d ?? 0).toLocaleString() : null,
      sub: 'No activity in last 30 days'
    },
    {
      key: 'totalUsers',
      label: 'Total Users',
      icon: '👥',
      tone: 'blue',
      value: s ? Number(s.totalUsers ?? 0).toLocaleString() : null,
      sub: 'All platform accounts'
    },
    {
      key: 'activeSessionsCount',
      label: 'Active Sessions',
      icon: '🔐',
      tone: 'amber',
      value: s ? Number(s.activeSessionsCount ?? 0).toLocaleString() : null,
      sub: 'Live non-expired UserSessions'
    }
  ];

  const { pagination } = tableState;

  return (
    <div className="um-dashboard-wrapper">
      {/* 1. HERO BANNER */}
      <section className="um-hero-banner" aria-label="User Management Header">
        <div className="um-hero-content">
          <div className="um-hero-left">
            <div className="um-hero-icon" aria-hidden="true">👥</div>
            <div>
              <h1 className="um-hero-title">User Management</h1>
              <p className="um-hero-subtitle">
                Manage farmer accounts, monitor registrations, and track user activity.
              </p>
            </div>
          </div>

          <div className="um-hero-pills">
            <span className="um-hero-pill"><span className="um-hero-check">✓</span> Manage Accounts</span>
            <span className="um-hero-pill"><span className="um-hero-check">✓</span> Track Registrations</span>
            <span className="um-hero-pill"><span className="um-hero-check">✓</span> Monitor Activity</span>
          </div>
        </div>
      </section>

      {/* Error Alert if API fails */}
      {!summaryState.loading && summaryState.error && (
        <div className="um-error-banner" role="alert">
          <span>{summaryState.error}</span>
          <button type="button" className="um-retry-btn" onClick={() => fetchFarmerSummary(undefined, true)}>
            Retry
          </button>
        </div>
      )}

      {/* 2. SIX LIVE KPI CARDS */}
      <section className="um-kpi-grid" aria-label="User Management KPIs">
        {kpiCards.map((card) => (
          <div key={card.key} className={`um-kpi-card ${card.tone}`}>
            <div className={`um-kpi-icon ${card.tone}`} aria-hidden="true">{card.icon}</div>
            <div className="um-kpi-body">
              <div className="um-kpi-label">{card.label}</div>
              {summaryState.loading ? (
                <div className="um-kpi-skeleton" />
              ) : summaryState.error || card.value === null ? (
                <div className="um-kpi-error-row">
                  <span className="um-kpi-unavailable">—</span>
                  <button type="button" className="um-retry-btn" onClick={() => fetchFarmerSummary(undefined, true)}>
                    Retry
                  </button>
                </div>
              ) : (
                <>
                  <div className="um-kpi-value">{card.value}</div>
                  <div className="um-kpi-sub">{card.sub}</div>
                </>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* 3. QUICK ACTIONS */}
      <section className="um-quick-actions-card" aria-label="Quick User Actions">
        <div className="um-section-header">
          <h2 className="um-section-title">⚡ Quick Actions</h2>
          {exportStatus.error && <span className="um-inline-error">{exportStatus.error}</span>}
        </div>
        <div className="um-quick-actions-grid">
          <button
            type="button"
            className="um-quick-btn mint"
            onClick={() => {
              setAddStatus({ loading: false, error: null, success: null });
              setAddModalOpen(true);
            }}
          >
            <span className="um-quick-icon">➕</span>
            <div>
              <div className="um-quick-label">Add New Farmer</div>
              <div className="um-quick-sub">Register a farmer account</div>
            </div>
          </button>

          <button
            type="button"
            className="um-quick-btn teal"
            disabled={exportStatus.loading}
            onClick={handleExportCsv}
          >
            <span className="um-quick-icon">📥</span>
            <div>
              <div className="um-quick-label">{exportStatus.loading ? 'Exporting...' : 'Export Users CSV'}</div>
              <div className="um-quick-sub">Download filtered farmer list</div>
            </div>
          </button>

          <button
            type="button"
            className="um-quick-btn amber"
            onClick={() => navigate('/admin/system-admin?section=farmers')}
          >
            <span className="um-quick-icon">📜</span>
            <div>
              <div className="um-quick-label">View Activity Logs</div>
              <div className="um-quick-sub">Track farmer actions &amp; logs</div>
            </div>
          </button>

          <button
            type="button"
            className="um-quick-btn lavender"
            onClick={() => {
              if (tableState.farmers[0]) {
                setRoleModal({ open: true, user: tableState.farmers[0], newRole: tableState.farmers[0].role || 'Farmer', loading: false, error: null });
              } else {
                navigate('/admin/system-admin?section=users');
              }
            }}
          >
            <span className="um-quick-icon">🔑</span>
            <div>
              <div className="um-quick-label">Manage Access</div>
              <div className="um-quick-sub">Assign authorized user roles</div>
            </div>
          </button>
        </div>
      </section>

      {/* 4. FARMER ACCOUNTS TABLE, SEARCH, FILTERS & PAGINATION */}
      <section className="um-accounts-card" aria-label="Farmer Accounts">
        <div className="um-accounts-top">
          <div>
            <h2 className="um-section-title">👨‍🌾 Farmer Accounts</h2>
            <p className="um-section-sub">
              Showing {tableState.farmers.length} of {pagination.total} matching farmer records
            </p>
          </div>

          <div className="um-status-pills" role="group" aria-label="Filter by account status">
            {['all', 'Active', 'Inactive'].map((st) => (
              <button
                key={st}
                type="button"
                className={`um-status-pill ${statusFilter === st ? 'active' : ''}`}
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
              >
                {st === 'all' ? 'All' : st}
              </button>
            ))}
          </div>
        </div>

        <div className="um-filters-row">
          <div className="um-search-wrap">
            <span aria-hidden="true">🔍</span>
            <input
              type="text"
              className="um-search-input"
              placeholder="Search by name, email, mobile, or Farmer ID..."
              aria-label="Search farmers"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button
                type="button"
                className="um-search-clear"
                aria-label="Clear search"
                onClick={() => setSearchInput('')}
              >
                ✕
              </button>
            )}
          </div>

          <select
            className="um-select"
            aria-label="Filter by district"
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Districts</option>
            {actualDistricts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select
            className="um-select"
            aria-label="Sort farmer accounts"
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="name_asc">Sort: Name A–Z</option>
            <option value="name_desc">Sort: Name Z–A</option>
          </select>
        </div>

        {tableState.loading ? (
          <div className="um-table-state">Loading farmer accounts...</div>
        ) : tableState.error ? (
          <div className="um-table-state error">
            <span>{tableState.error}</span>
            <button type="button" className="um-retry-btn" onClick={() => fetchFarmersList(undefined, true)}>Retry</button>
          </div>
        ) : tableState.farmers.length === 0 ? (
          <div className="um-table-state">No farmer accounts match the current search and filter criteria.</div>
        ) : (
          <div className="um-table-scroll">
            <table className="um-table">
              <thead>
                <tr>
                  <th>Farmer</th>
                  <th>Farmer ID</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>District</th>
                  <th>Village</th>
                  <th>Account Status</th>
                  <th>Registration Date</th>
                  <th>Last Activity</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tableState.farmers.map((farmer) => {
                  const mon = summaryState.monitoringById[String(farmer._id)];
                  const acctStatus = mon?.accountStatus || null;
                  const dist = farmer.district || farmer.farmDetails?.district || 'Not provided';
                  const vill = farmer.village || farmer.farmDetails?.village || 'Not provided';
                  return (
                    <tr key={farmer._id}>
                      <td className="um-td-name">{farmer.name}</td>
                      <td>
                        <span className="um-id-badge">{farmer.farmerId || 'Not provided'}</span>
                      </td>
                      <td>{farmer.email || 'Not provided'}</td>
                      <td>{farmer.mobile || 'Not provided'}</td>
                      <td>{dist}</td>
                      <td>{vill}</td>
                      <td>
                        {acctStatus ? (
                          <span className={`um-acct-badge ${acctStatus === 'Active' ? 'active' : 'inactive'}`}>
                            {acctStatus}
                          </span>
                        ) : (
                          <span className="um-muted">Not provided</span>
                        )}
                      </td>
                      <td>{formatDateOnly(farmer.createdAt)}</td>
                      <td>{mon?.lastActivity ? formatDateTime(mon.lastActivity) : 'No recorded activity'}</td>
                      <td>
                        <div className="um-row-actions">
                          <button
                            type="button"
                            className="um-row-btn view"
                            onClick={() => handleOpenDetails(farmer)}
                          >
                            View Details
                          </button>
                          <button
                            type="button"
                            className="um-row-btn role"
                            onClick={() => setRoleModal({ open: true, user: farmer, newRole: farmer.role || 'Farmer', loading: false, error: null })}
                          >
                            Role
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

        {/* Pagination */}
        <div className="um-pagination-bar">
          <div className="um-page-info">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </div>
          <div className="um-page-btns">
            <button
              type="button"
              className="um-page-btn"
              disabled={pagination.page <= 1 || tableState.loading}
              onClick={() => setPage(p => Math.max(1, p - 1))}
            >
              ← Previous
            </button>
            <button
              type="button"
              className="um-page-btn"
              disabled={pagination.page >= pagination.totalPages || tableState.loading}
              onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
            >
              Next →
            </button>
          </div>
        </div>
      </section>

      {/* VIEW DETAILS MODAL */}
      {detailsModal.open && (
        <div className="um-modal-backdrop" role="dialog" aria-modal="true" aria-label="Farmer Details">
          <div className="um-modal-panel">
            <div className="um-modal-header">
              <h3 className="um-modal-title">Farmer Profile &amp; Activity</h3>
              <button type="button" className="um-modal-close" onClick={() => setDetailsModal({ open: false, loading: false, error: null, data: null })}>✕</button>
            </div>
            {detailsModal.loading ? (
              <div className="um-table-state">Loading farmer analysis...</div>
            ) : detailsModal.error ? (
              <div className="um-table-state error">{detailsModal.error}</div>
            ) : detailsModal.data && (
              <div className="um-modal-body">
                <div className="um-detail-grid">
                  <div><strong>Name:</strong> {detailsModal.data.farmer?.name || 'Not provided'}</div>
                  <div><strong>Farmer ID:</strong> {detailsModal.data.farmer?.farmerId || 'Not provided'}</div>
                  <div><strong>Email:</strong> {detailsModal.data.farmer?.email || 'Not provided'}</div>
                  <div><strong>Mobile:</strong> {detailsModal.data.farmer?.mobile || 'Not provided'}</div>
                  <div><strong>District:</strong> {detailsModal.data.farmer?.district || detailsModal.data.farmer?.farmDetails?.district || 'Not provided'}</div>
                  <div><strong>Village:</strong> {detailsModal.data.farmer?.village || detailsModal.data.farmer?.farmDetails?.village || 'Not provided'}</div>
                  <div><strong>Registered:</strong> {formatDateTime(detailsModal.data.farmer?.createdAt)}</div>
                  <div><strong>Last Updated:</strong> {formatDateTime(detailsModal.data.farmer?.updatedAt)}</div>
                </div>

                {Array.isArray(detailsModal.data.farmer?.farmDetails?.mainCrops) && detailsModal.data.farmer.farmDetails.mainCrops.length > 0 && (
                  <div className="um-detail-crops">
                    <strong>Main Crops:</strong> {detailsModal.data.farmer.farmDetails.mainCrops.join(', ')}
                  </div>
                )}

                <div className="um-detail-counts">
                  <span>Activities: {detailsModal.data.summary?.totalActivities ?? 0}</span>
                  <span>Detections: {detailsModal.data.summary?.totalDetections ?? 0}</span>
                  <span>Crop Recs: {detailsModal.data.summary?.totalCropRecs ?? 0}</span>
                  <span>Fertilizer Recs: {detailsModal.data.summary?.totalFertRecs ?? 0}</span>
                  <span>Chats: {detailsModal.data.summary?.totalChats ?? 0}</span>
                </div>

                <div className="um-detail-logs">
                  <strong>Recent Activity Logs</strong>
                  {(!detailsModal.data.activities || detailsModal.data.activities.length === 0) ? (
                    <div className="um-muted" style={{ marginTop: '6px' }}>No activity logs recorded.</div>
                  ) : (
                    <ul className="um-activity-ul">
                      {detailsModal.data.activities.slice(0, 6).map((act, i) => (
                        <li key={act._id || i}>
                          <span>{act.module} — {act.action}</span>
                          <span className="um-muted">{formatDateTime(act.createdAt)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADD NEW FARMER MODAL */}
      {addModalOpen && (
        <div className="um-modal-backdrop" role="dialog" aria-modal="true" aria-label="Add New Farmer">
          <div className="um-modal-panel">
            <div className="um-modal-header">
              <h3 className="um-modal-title">Add New Farmer</h3>
              <button type="button" className="um-modal-close" onClick={() => setAddModalOpen(false)}>✕</button>
            </div>
            <form className="um-modal-form" onSubmit={handleAddFarmerSubmit}>
              {addStatus.error && <div className="um-inline-error">{addStatus.error}</div>}
              {addStatus.success && <div className="um-inline-success">{addStatus.success}</div>}
              <label className="um-field">
                <span>Full Name *</span>
                <input type="text" required value={addForm.name} onChange={(e) => setAddForm(prev => ({ ...prev, name: e.target.value }))} />
              </label>
              <label className="um-field">
                <span>Email Address *</span>
                <input type="email" required value={addForm.email} onChange={(e) => setAddForm(prev => ({ ...prev, email: e.target.value }))} />
              </label>
              <label className="um-field">
                <span>Password (min 6 chars) *</span>
                <input type="password" required minLength={6} value={addForm.password} onChange={(e) => setAddForm(prev => ({ ...prev, password: e.target.value }))} />
              </label>
              <label className="um-field">
                <span>District</span>
                <input type="text" value={addForm.district} onChange={(e) => setAddForm(prev => ({ ...prev, district: e.target.value }))} />
              </label>
              <label className="um-field">
                <span>Mobile</span>
                <input type="text" value={addForm.mobile} onChange={(e) => setAddForm(prev => ({ ...prev, mobile: e.target.value }))} />
              </label>
              <div className="um-modal-footer">
                <button type="button" className="um-page-btn" onClick={() => setAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="um-primary-btn" disabled={addStatus.loading}>
                  {addStatus.loading ? 'Creating...' : 'Create Farmer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANAGE ACCESS / ROLE MODAL */}
      {roleModal.open && roleModal.user && (
        <div className="um-modal-backdrop" role="dialog" aria-modal="true" aria-label="Manage User Access">
          <div className="um-modal-panel">
            <div className="um-modal-header">
              <h3 className="um-modal-title">Manage Access Role</h3>
              <button type="button" className="um-modal-close" onClick={() => setRoleModal({ open: false, user: null, newRole: 'Farmer', loading: false, error: null })}>✕</button>
            </div>
            <form className="um-modal-form" onSubmit={handleRoleUpdateSubmit}>
              <div style={{ fontSize: '13.5px', color: '#334155' }}>
                Updating role for <strong>{roleModal.user.name}</strong> ({roleModal.user.email})
              </div>
              {roleModal.error && <div className="um-inline-error">{roleModal.error}</div>}
              <label className="um-field">
                <span>Assigned Role</span>
                <select
                  className="um-select"
                  value={roleModal.newRole}
                  onChange={(e) => setRoleModal(prev => ({ ...prev, newRole: e.target.value }))}
                >
                  <option value="Farmer">Farmer</option>
                  <option value="Agriculture Officer">Agriculture Officer</option>
                  <option value="Researcher">Researcher</option>
                  <option value="Admin">Admin</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <div className="um-modal-footer">
                <button type="button" className="um-page-btn" onClick={() => setRoleModal({ open: false, user: null, newRole: 'Farmer', loading: false, error: null })}>Cancel</button>
                <button type="submit" className="um-primary-btn" disabled={roleModal.loading}>
                  {roleModal.loading ? 'Saving...' : 'Update Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagementDashboard;
