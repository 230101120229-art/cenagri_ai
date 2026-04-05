import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAppLanguage from '../../hooks/useAppLanguage';
import api, {
  askGlobalAIAssistant,
  fetchLivePrices,
  getMarketAnalysisDashboard,
  getDashboardStateHealth,
  getDashboardStateRoundtrip,
  listDashboardStateScopes,
  getDashboardStateScope,
  upsertDashboardStateScope,
  deleteDashboardStateScope,
  getDatabaseHealth,
  getAllUsers,
  deleteUser,
  getUsersAdminSettings,
  getAuthAudit,
  importUsers,
  updateUserSettings,
  updateUserAdminSettings,
  resetAuthFailures,
  getCropYieldHealth,
  getSoilHealth,
  getWeatherHealth,
  getWeatherSubscribers,
  runWeatherDailyJob,
  translateUIBatch,
  getAdminNetworkOverview,
  getAdminNetworkSettings,
  updateAdminNetworkSettings,
} from '../../services/api';

const STATUS_TONE = {
  healthy: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  degraded: 'bg-amber-50 border-amber-200 text-amber-800',
  down: 'bg-red-50 border-red-200 text-red-800',
  idle: 'bg-slate-50 border-slate-200 text-slate-700',
};

const TOAST_TONE = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  error: 'border-rose-200 bg-rose-50 text-rose-900',
  info: 'border-cyan-200 bg-cyan-50 text-cyan-900',
};

const escapeCsvValue = (value) => {
  const text = String(value ?? '');
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
};

const compareValues = (left, right, direction = 'asc') => {
  const leftValue = left ?? '';
  const rightValue = right ?? '';

  if (typeof leftValue === 'number' || typeof rightValue === 'number') {
    const result = Number(leftValue || 0) - Number(rightValue || 0);
    return direction === 'asc' ? result : -result;
  }

  const result = String(leftValue).localeCompare(String(rightValue), undefined, { numeric: true, sensitivity: 'base' });
  return direction === 'asc' ? result : -result;
};

const normalizeOperatingSystem = (value = '') => {
  const raw = String(value || '').toLowerCase();
  if (!raw) return 'Unknown';
  if (raw.includes('win')) return 'Windows';
  if (raw.includes('mac') || raw.includes('darwin')) return 'macOS';
  if (raw.includes('android')) return 'Android';
  if (raw.includes('iphone') || raw.includes('ipad') || raw.includes('ios')) return 'iOS';
  if (raw.includes('linux')) return 'Linux';
  return 'Other';
};

const formatNetworkRoleLabel = (role = '') => {
  const raw = String(role || '').trim().toLowerCase();
  if (!raw) return 'Unknown';
  if (raw === 'local_buyer') return 'Local Buyer';
  if (raw === 'equipment_owner') return 'Equipment Owner';
  return raw.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
};

const AdminPanel = () => {
  const navigate = useNavigate();
  const language = useAppLanguage();
  const userImportInputRef = useRef(null);

  const t = (language === 'hi'
    ? {
        title: 'Project Operating Admin Panel',
        subtitle: 'पूरे प्लेटफ़ॉर्म की health, workflows, AI ops और quick controls एक जगह।',
        refresh: 'Refresh Health',
        healthTitle: 'System Health Monitor',
        opsTitle: 'Project Operations',
        automationTitle: 'Automation Actions',
        assistantTitle: 'AI Operations Assistant',
        logsTitle: 'Recent Admin Activity',
        dbTitle: 'Database Status',
        dbRefresh: 'Refresh DB Status',
        dbRoundtrip: 'Run DB Roundtrip Test',
        ask: 'AI से पूछें',
        placeholder: 'पूछें: कौन सा module slow है? क्या fix करना चाहिए?',
        runDailyJob: 'Run Weather Daily Job',
        checkSubscribers: 'Check Weather Subscribers',
        clearCache: 'Clear Translation Cache',
        testTranslation: 'Test Translation Pipeline',
        liveOpsTitle: 'Live Data Control Tower',
        liveOpsRefresh: 'Refresh Live Feeds',
        mandiFeed: 'Mandi Live Feed',
        weatherAlerts: 'Weather Alerts',
        open: 'Open',
        healthy: 'Healthy',
        degraded: 'Degraded',
        down: 'Down',
        noLogs: 'अभी कोई admin activity नहीं है।',
        loading: 'लोड हो रहा है...',
      }
    : {
        title: 'Project Operating Admin Panel',
        subtitle: 'Control platform health, workflows, AI ops, and quick admin actions from one easy UI.',
        refresh: 'Refresh Health',
        healthTitle: 'System Health Monitor',
        opsTitle: 'Project Operations',
        automationTitle: 'Automation Actions',
        assistantTitle: 'AI Operations Assistant',
        logsTitle: 'Recent Admin Activity',
        dbTitle: 'Database Status',
        dbRefresh: 'Refresh DB Status',
        dbRoundtrip: 'Run DB Roundtrip Test',
        ask: 'Ask AI',
        placeholder: 'Ask: which module is slow and what should I fix first?',
        runDailyJob: 'Run Weather Daily Job',
        checkSubscribers: 'Check Weather Subscribers',
        clearCache: 'Clear Translation Cache',
        testTranslation: 'Test Translation Pipeline',
        liveOpsTitle: 'Live Data Control Tower',
        liveOpsRefresh: 'Refresh Live Feeds',
        mandiFeed: 'Mandi Live Feed',
        weatherAlerts: 'Weather Alerts',
        open: 'Open',
        healthy: 'Healthy',
        degraded: 'Degraded',
        down: 'Down',
        noLogs: 'No admin activity yet.',
        loading: 'Loading...',
      });

  const [loadingHealth, setLoadingHealth] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [healthCards, setHealthCards] = useState([
    { key: 'core', label: 'Core API', status: 'idle', detail: 'Not checked yet' },
    { key: 'ai', label: 'AI Service', status: 'idle', detail: 'Not checked yet' },
    { key: 'weather', label: 'Weather Service', status: 'idle', detail: 'Not checked yet' },
    { key: 'soil', label: 'Soil Service', status: 'idle', detail: 'Not checked yet' },
    { key: 'yield', label: 'Crop Yield Service', status: 'idle', detail: 'Not checked yet' },
    { key: 'quality', label: 'Quality Disease Model', status: 'idle', detail: 'Not checked yet' },
  ]);

  const [assistantQuestion, setAssistantQuestion] = useState('');
  const [assistantReply, setAssistantReply] = useState('');
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [loadingLiveOps, setLoadingLiveOps] = useState(false);
  const [liveOps, setLiveOps] = useState({
    mandi: {
      status: 'idle',
      source: 'Not checked',
      rows: 0,
      avgPrice: 0,
      note: 'Not checked yet',
    },
    weather: {
      status: 'idle',
      subscribers: 0,
      scheduler: 'unknown',
      note: 'Not checked yet',
    },
    checkedAt: null,
  });
  const [activityLog, setActivityLog] = useState([]);
  const [dbStatus, setDbStatus] = useState({
    mode: 'unknown',
    enabled: false,
    table: 'dashboard_state',
    reason: 'Not checked yet',
    roundtripOk: null,
    lastChecked: null,
  });
  const [dbConnected, setDbConnected] = useState(null);
  const [dbScopes, setDbScopes] = useState([]);
  const [loadingDbOps, setLoadingDbOps] = useState(false);
  const [dbScopeInput, setDbScopeInput] = useState('');
  const [dbPayloadInput, setDbPayloadInput] = useState('{\n  "status": "ok"\n}');
  const [dbSelectedScope, setDbSelectedScope] = useState('');
  const [users, setUsers] = useState([]);
  const [adminSettingsMap, setAdminSettingsMap] = useState({});
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [roleFilter, setRoleFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [roleTab, setRoleTab] = useState('admin');
  const [activeSection, setActiveSection] = useState('overview');
  const [savingUserId, setSavingUserId] = useState(null);
  const [auditRows, setAuditRows] = useState([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [userPage, setUserPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const [userSort, setUserSort] = useState({ key: 'id', direction: 'asc' });
  const [auditSort, setAuditSort] = useState({ key: 'failed_attempts', direction: 'desc' });
  const [auditDateFrom, setAuditDateFrom] = useState('');
  const [auditDateTo, setAuditDateTo] = useState('');
  const [loadingNetworkOps, setLoadingNetworkOps] = useState(false);
  const [savingNetworkSettings, setSavingNetworkSettings] = useState(false);
  const [networkOverview, setNetworkOverview] = useState({
    summary: {
      total_users: 0,
      total_requests: 0,
      accepted: 0,
      pending: 0,
      rejected: 0,
      removed: 0,
    },
    roles: {},
    top_connected: [],
  });
  const [networkSettings, setNetworkSettings] = useState({
    allow_auto_recommendations: true,
    allow_cross_role_connections: true,
    allow_location_boost: true,
    max_suggestions: 30,
  });

  const PAGE_SIZE = 5;

  const addLog = useCallback((text) => {
    const stamp = new Date().toLocaleString();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setActivityLog((prev) => [{ id, text, stamp }, ...prev].slice(0, 12));
  }, []);

  const showToast = useCallback((message, tone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 2800);
  }, []);

  const exportCsv = useCallback((filename, headers, rows) => {
    const csv = [headers.join(',')]
      .concat(rows.map((row) => row.map((cell) => escapeCsvValue(cell)).join(',')))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }, []);

  const downloadSampleImportCsv = useCallback(() => {
    exportCsv(
      'users-import-sample.csv',
      ['name', 'email', 'phone', 'password', 'user_type', 'location', 'business_name'],
      [
        ['Farmer Demo', 'farmer-demo@farm.com', '9000000001', 'farmer123', 'farmer', 'Pune', 'Green Farms'],
        ['Buyer Demo', 'buyer-demo@farm.com', '9000000002', 'buyer123', 'buyer', 'Nashik', 'Fresh Basket'],
        ['Crop Shop Demo', 'cropshop-demo@farm.com', '9000000003', 'cropshop123', 'local_buyer', 'Delhi', 'Local Crop Bazaar'],
        ['Worker Demo', 'worker-demo@farm.com', '9000000004', 'worker123', 'worker', 'Jaipur', 'Farm Labour Co'],
        ['Equipment Demo', 'equipment-demo@farm.com', '9000000005', 'equip123', 'equipment_owner', 'Ludhiana', 'Tractor Rentals'],
        ['Transport Demo', 'transport-demo@farm.com', '9000000006', 'transport123', 'transporter', 'Nagpur', 'Fast Wheels'],
        ['Store Demo', 'store-demo@farm.com', '9000000007', 'store123', 'store', 'Mumbai', 'Agri Store'],
      ]
    );
    showToast('Sample import CSV downloaded', 'success');
  }, [exportCsv, showToast]);

  const toggleSort = useCallback((current, key, preferredDirection = 'asc') => {
    if (current.key === key) {
      return {
        key,
        direction: current.direction === 'asc' ? 'desc' : 'asc',
      };
    }
    return { key, direction: preferredDirection };
  }, []);

  const parseCsvText = useCallback((text) => {
    const lines = text.split(/\r?\n/).filter((line) => line.trim());
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map((header) => header.trim());
    return lines.slice(1).map((line) => {
      const values = line.split(',');
      return headers.reduce((acc, header, index) => {
        acc[header] = (values[index] || '').trim();
        return acc;
      }, {});
    });
  }, []);

  const operations = useMemo(
    () => [
      { label: 'Feature Hub', path: '/feature-hub', icon: '🧭' },
      { label: 'Live Prices', path: '/live-price', icon: '📈' },
      { label: 'Weather Center', path: '/weather-center', icon: '🌦️' },
      { label: 'Analysis', path: '/analysis', icon: '📉' },
      { label: 'Price Alerts', path: '/price-alert', icon: '🔔' },
      { label: 'Storage', path: '/storage', icon: '🏬' },
      { label: 'Transport', path: '/transport', icon: '🚚' },
      { label: 'Buyers', path: '/buyers', icon: '🛒' },
      { label: 'Soil Advisor', path: '/soil-advisor', icon: '🧪' },
      { label: 'Quality Detector', path: '/quality-detector', icon: '🔬' },
      { label: 'Prediction', path: '/prediction', icon: '🔮' },
    ],
    []
  );

  const loadDatabaseStatus = useCallback(async () => {
    try {
      const [stateRes, dbRes] = await Promise.allSettled([
        getDashboardStateHealth(),
        getDatabaseHealth(),
      ]);
      const data = stateRes.status === 'fulfilled' ? stateRes.value?.data || {} : {};
      const dbData = dbRes.status === 'fulfilled' ? dbRes.value?.data || {} : {};
      setDbConnected(dbData.supabase === true);
      setDbStatus((prev) => ({
        ...prev,
        mode: data.mode || 'unknown',
        enabled: Boolean(data.enabled),
        table: data.table || 'dashboard_state',
        reason: data.reason || 'No detail',
        lastChecked: new Date().toLocaleString(),
      }));
      addLog(`Database status: ${data.mode || 'unknown'}, Supabase: ${dbData.supabase ? 'connected' : 'fallback'}.`);
    } catch (error) {
      setDbStatus((prev) => ({
        ...prev,
        mode: 'error',
        enabled: false,
        reason: error?.message || 'Database status check failed',
        lastChecked: new Date().toLocaleString(),
      }));
      addLog(`Database status check failed: ${error?.message || 'Unknown error'}`);
    }
  }, [addLog]);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const [rows, settingsRes] = await Promise.all([
        getAllUsers(),
        getUsersAdminSettings(),
      ]);
      const list = Array.isArray(rows) ? rows : [];
      setUsers(list);
      setAdminSettingsMap(settingsRes?.data?.settings || {});
      addLog(`Loaded ${list.length} users from Supabase.`);
      showToast(`Loaded ${list.length} users`, 'success');
    } catch (error) {
      addLog(`Load users failed: ${error?.message || 'Unknown error'}`);
      showToast('Failed to load users', 'error');
    } finally {
      setLoadingUsers(false);
    }
  }, [addLog, showToast]);

  const loadAuthAudit = useCallback(async () => {
    setLoadingAudit(true);
    try {
      const response = await getAuthAudit('all');
      const rows = response?.data?.rows || [];
      setAuditRows(Array.isArray(rows) ? rows : []);
      addLog(`Loaded auth audit for ${Array.isArray(rows) ? rows.length : 0} records.`);
      showToast(`Loaded ${Array.isArray(rows) ? rows.length : 0} audit records`, 'success');
    } catch (error) {
      addLog(`Auth audit load failed: ${error?.message || 'Unknown error'}`);
      showToast('Failed to load auth audit', 'error');
    } finally {
      setLoadingAudit(false);
    }
  }, [addLog, showToast]);

  const loadNetworkOps = useCallback(async () => {
    setLoadingNetworkOps(true);
    try {
      const [overviewRes, settingsRes] = await Promise.all([
        getAdminNetworkOverview(),
        getAdminNetworkSettings(),
      ]);
      setNetworkOverview(overviewRes?.data || {
        summary: {},
        roles: {},
        top_connected: [],
      });
      setNetworkSettings((prev) => ({
        ...prev,
        ...(settingsRes?.data?.settings || {}),
      }));
      addLog('CenFriend admin data loaded.');
      showToast('Network controls synced', 'success');
    } catch (error) {
      addLog(`Network admin load failed: ${error?.message || 'Unknown error'}`);
      showToast('Network controls load failed', 'error');
    } finally {
      setLoadingNetworkOps(false);
    }
  }, [addLog, showToast]);

  const saveNetworkOpsSettings = useCallback(async () => {
    setSavingNetworkSettings(true);
    try {
      const response = await updateAdminNetworkSettings(networkSettings);
      setNetworkSettings((prev) => ({
        ...prev,
        ...(response?.data?.settings || {}),
      }));
      addLog('CenFriend settings updated by admin.');
      showToast('Network settings saved', 'success');
      loadNetworkOps();
    } catch (error) {
      addLog(`Network settings update failed: ${error?.message || 'Unknown error'}`);
      showToast('Network settings save failed', 'error');
    } finally {
      setSavingNetworkSettings(false);
    }
  }, [addLog, loadNetworkOps, networkSettings, showToast]);

  const handleImportUsersFile = useCallback(async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const rows = parseCsvText(text).map((row) => ({
        name: row.name || row.Name || '',
        email: row.email || row.Email || '',
        phone: row.phone || row.Phone || '',
        password: row.password || row.Password || '',
        user_type: (row.user_type || row.role || row.Role || 'farmer').toLowerCase(),
        location: row.location || row.Location || '',
        business_name: row.business_name || row.BusinessName || row.business || '',
      })).filter((row) => row.name && row.email && row.password);

      if (rows.length === 0) {
        showToast('CSV me valid rows nahi mili', 'error');
        return;
      }

      const response = await importUsers(rows, 'admin-panel-import');
      const summary = response?.data?.summary || {};
      addLog(`User import done: ${summary.created || 0} created, ${summary.skipped || 0} skipped, ${summary.failed || 0} failed.`);
      showToast(`Import complete: ${summary.created || 0} created`, 'success');
      loadUsers();
      loadAuthAudit();
    } catch (error) {
      addLog(`User import failed: ${error?.message || 'Unknown error'}`);
      showToast('User import failed', 'error');
    } finally {
      event.target.value = '';
    }
  }, [addLog, loadAuthAudit, loadUsers, parseCsvText, showToast]);

  const handleDeleteUser = useCallback(async (userId, email) => {
    if (!window.confirm(`Delete user ${email}?`)) return;
    try {
      await deleteUser(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      addLog(`Deleted user ${email} (id=${userId}).`);
      showToast(`Deleted ${email}`, 'success');
    } catch (error) {
      addLog(`Delete user failed: ${error?.message || 'Unknown error'}`);
      showToast('Delete failed', 'error');
    }
  }, [addLog, showToast]);

  const handleResetFailures = useCallback(async (email) => {
    if (!email) return;
    try {
      await resetAuthFailures(email);
      addLog(`Reset failed-attempt counter for ${email}.`);
      showToast(`Reset failures for ${email}`, 'success');
      loadAuthAudit();
    } catch (error) {
      addLog(`Reset failures failed: ${error?.message || 'Unknown error'}`);
      showToast('Reset failures failed', 'error');
    }
  }, [addLog, loadAuthAudit, showToast]);

  const patchAdminSettings = useCallback(async (userId, payload) => {
    setSavingUserId(userId);
    try {
      const body = {
        ...payload,
        last_activity_at: payload.last_activity_at || new Date().toISOString(),
      };
      const res = await updateUserAdminSettings(userId, body);
      const settings = res?.data?.settings || {};
      setAdminSettingsMap((prev) => ({
        ...prev,
        [String(userId)]: settings,
      }));
      addLog(`Updated controls for user #${userId}.`);
      showToast(`Updated settings for user #${userId}`, 'success');
    } catch (error) {
      addLog(`Control update failed: ${error?.message || 'Unknown error'}`);
      showToast('Control update failed', 'error');
    } finally {
      setSavingUserId(null);
    }
  }, [addLog, showToast]);

  const getAdminSettings = useCallback((userId) => {
    return adminSettingsMap?.[String(userId)] || {
      kyc_verified: false,
      approved: false,
      access_locked: false,
      operating_system: '',
      notes: '',
      last_activity_at: null,
    };
  }, [adminSettingsMap]);

  const handleToggleUserStatus = useCallback(async (user) => {
    setSavingUserId(user.id);
    try {
      const updated = await updateUserSettings(user.id, { is_active: !user.is_active });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
      await patchAdminSettings(user.id, { last_activity_at: new Date().toISOString() });
      addLog(`${user.email} marked ${updated.is_active ? 'Active' : 'Inactive'}.`);
      loadUsers();
    } catch (error) {
      addLog(`Status update failed: ${error?.message || 'Unknown error'}`);
      showToast('Status update failed', 'error');
    } finally {
      setSavingUserId(null);
    }
  }, [addLog, loadUsers, patchAdminSettings, showToast]);

  const handleChangeUserRole = useCallback(async (user, nextRole) => {
    if (!nextRole || nextRole === user.user_type) return;
    setSavingUserId(user.id);
    try {
      const updated = await updateUserSettings(user.id, { user_type: nextRole });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
      await patchAdminSettings(user.id, { last_activity_at: new Date().toISOString() });
      addLog(`${user.email} role changed to ${nextRole}.`);
      loadUsers();
    } catch (error) {
      addLog(`Role update failed: ${error?.message || 'Unknown error'}`);
      showToast('Role update failed', 'error');
    } finally {
      setSavingUserId(null);
    }
  }, [addLog, loadUsers, patchAdminSettings, showToast]);

  const userCounts = useMemo(() => {
    const roleSeed = {
      farmer: 0,
      buyer: 0,
      local_buyer: 0,
      worker: 0,
      equipment_owner: 0,
      transporter: 0,
      store: 0,
      admin: 0,
    };
    users.forEach((u) => {
      const role = String(u?.user_type || '').toLowerCase();
      roleSeed[role] = (roleSeed[role] || 0) + 1;
    });
    return roleSeed;
  }, [users]);

  const roleTabUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const sameRole = String(u?.user_type || '').toLowerCase() === roleTab;
      if (!sameRole) return false;
      if (!q) return true;
      const hay = [u.name, u.email, u.phone, u.location, u.user_type]
        .map((v) => String(v || '').toLowerCase())
        .join(' ');
      return hay.includes(q);
    });
  }, [users, roleTab, userSearch]);

  const sortedRoleTabUsers = useMemo(() => {
    const withSettings = roleTabUsers.map((user) => ({
      ...user,
      __settings: getAdminSettings(user.id),
    }));
    return [...withSettings].sort((left, right) => {
      const leftValue = userSort.key.startsWith('settings.')
        ? left.__settings[userSort.key.replace('settings.', '')]
        : left[userSort.key];
      const rightValue = userSort.key.startsWith('settings.')
        ? right.__settings[userSort.key.replace('settings.', '')]
        : right[userSort.key];
      return compareValues(leftValue, rightValue, userSort.direction);
    });
  }, [getAdminSettings, roleTabUsers, userSort]);

  const filteredRoleTabUsers = useMemo(() => {
    if (roleFilter === 'all') return sortedRoleTabUsers;
    if (roleFilter === 'active') return sortedRoleTabUsers.filter((u) => Boolean(u.is_active));
    if (roleFilter === 'inactive') return sortedRoleTabUsers.filter((u) => !Boolean(u.is_active));
    if (roleFilter === 'kyc_pending') return sortedRoleTabUsers.filter((u) => !Boolean(u.__settings?.kyc_verified));
    if (roleFilter === 'review') return sortedRoleTabUsers.filter((u) => !Boolean(u.__settings?.approved));
    if (roleFilter === 'locked') return sortedRoleTabUsers.filter((u) => Boolean(u.__settings?.access_locked));
    return sortedRoleTabUsers;
  }, [sortedRoleTabUsers, roleFilter]);

  const roleTabAuditRows = useMemo(() => {
    return auditRows.filter((r) => {
      const sameRole = String(r?.role || '').toLowerCase() === roleTab;
      if (!sameRole) return false;

      const registered = r?.registered_at ? new Date(r.registered_at) : null;
      const fromOk = auditDateFrom ? (registered ? registered >= new Date(`${auditDateFrom}T00:00:00`) : false) : true;
      const toOk = auditDateTo ? (registered ? registered <= new Date(`${auditDateTo}T23:59:59`) : false) : true;
      return fromOk && toOk;
    });
  }, [auditRows, roleTab, auditDateFrom, auditDateTo]);

  const sortedRoleTabAuditRows = useMemo(() => {
    return [...roleTabAuditRows].sort((left, right) => compareValues(left[auditSort.key], right[auditSort.key], auditSort.direction));
  }, [roleTabAuditRows, auditSort]);

  const pagedRoleTabUsers = useMemo(() => {
    const start = (userPage - 1) * PAGE_SIZE;
    return filteredRoleTabUsers.slice(start, start + PAGE_SIZE);
  }, [filteredRoleTabUsers, userPage]);

  const pagedRoleTabAuditRows = useMemo(() => {
    const start = (auditPage - 1) * PAGE_SIZE;
    return sortedRoleTabAuditRows.slice(start, start + PAGE_SIZE);
  }, [sortedRoleTabAuditRows, auditPage]);

  const totalUserPages = Math.max(1, Math.ceil(filteredRoleTabUsers.length / PAGE_SIZE));
  const totalAuditPages = Math.max(1, Math.ceil(sortedRoleTabAuditRows.length / PAGE_SIZE));

  const auditSummary = useMemo(() => {
    const loginTotal = auditRows.reduce((sum, r) => sum + Number(r?.login_count || 0), 0);
    const failedTotal = auditRows.reduce((sum, r) => sum + Number(r?.failed_attempts || 0), 0);
    const risky = auditRows.filter((r) => Number(r?.failed_attempts || 0) >= 3).length;
    return { loginTotal, failedTotal, risky };
  }, [auditRows]);

  const healthSummary = useMemo(() => {
    return healthCards.reduce(
      (acc, card) => {
        acc.total += 1;
        acc[card.status] = (acc[card.status] || 0) + 1;
        return acc;
      },
      { total: 0, healthy: 0, degraded: 0, down: 0, idle: 0 }
    );
  }, [healthCards]);

  const riskAccounts = useMemo(() => {
    return [...auditRows]
      .filter((row) => Number(row?.failed_attempts || 0) >= 3)
      .sort((a, b) => Number(b?.failed_attempts || 0) - Number(a?.failed_attempts || 0))
      .slice(0, 5);
  }, [auditRows]);

  const pendingApprovals = useMemo(() => {
    return users.filter((user) => !getAdminSettings(user.id).approved).length;
  }, [users, getAdminSettings]);

  const osAnalytics = useMemo(() => {
    const bucket = {
      Windows: 0,
      macOS: 0,
      Linux: 0,
      Android: 0,
      iOS: 0,
      Other: 0,
      Unknown: 0,
    };

    users.forEach((user) => {
      const settings = getAdminSettings(user.id);
      const osKey = normalizeOperatingSystem(settings?.operating_system || '');
      bucket[osKey] = (bucket[osKey] || 0) + 1;
    });

    const total = users.length;
    const rows = Object.entries(bucket)
      .map(([label, count]) => ({
        label,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);

    return {
      total,
      rows,
      top: rows[0]?.label || 'Unknown',
    };
  }, [getAdminSettings, users]);

  const osAnalyticsByRole = useMemo(() => {
    const roleOrder = ['admin', 'farmer', 'buyer', 'local_buyer', 'worker', 'equipment_owner', 'transporter', 'store'];
    const osOrder = ['Windows', 'macOS', 'Linux', 'Android', 'iOS', 'Other', 'Unknown'];

    const seed = roleOrder.reduce((acc, role) => {
      acc[role] = osOrder.reduce((osAcc, os) => {
        osAcc[os] = 0;
        return osAcc;
      }, {});
      return acc;
    }, {});

    users.forEach((user) => {
      const role = String(user?.user_type || '').toLowerCase();
      if (!seed[role]) return;
      const settings = getAdminSettings(user.id);
      const osKey = normalizeOperatingSystem(settings?.operating_system || '');
      seed[role][osKey] = (seed[role][osKey] || 0) + 1;
    });

    const rows = roleOrder.map((role) => {
      const osBucket = seed[role] || {};
      const total = Object.values(osBucket).reduce((sum, value) => sum + Number(value || 0), 0);
      const top = osOrder
        .map((os) => ({ label: os, count: Number(osBucket[os] || 0) }))
        .sort((a, b) => b.count - a.count)[0] || { label: 'Unknown', count: 0 };

      return {
        role,
        total,
        topOs: total > 0 ? top.label : 'N/A',
        bucket: osBucket,
      };
    });

    return {
      osOrder,
      rows,
    };
  }, [getAdminSettings, users]);

  const networkHeatmap = useMemo(() => {
    const fallbackRoles = ['admin', 'farmer', 'buyer', 'local_buyer', 'worker', 'equipment_owner', 'transporter', 'store'];
    const payload = networkOverview?.role_to_role_heatmap || {};
    const roleOrder = Array.isArray(payload.role_order) && payload.role_order.length > 0
      ? payload.role_order
      : fallbackRoles;
    const matrix = payload.matrix || {};
    const maxLinks = Number(payload.max_links || 0);
    return { roleOrder, matrix, maxLinks };
  }, [networkOverview]);

  useEffect(() => {
    setUserPage(1);
  }, [roleTab, userSearch, roleFilter]);

  useEffect(() => {
    setAuditPage(1);
  }, [roleTab]);

  const runDatabaseRoundtrip = useCallback(async () => {
    setBusyAction('db-roundtrip');
    try {
      const response = await getDashboardStateRoundtrip();
      const data = response?.data || {};
      setDbStatus((prev) => ({
        ...prev,
        mode: data.mode || prev.mode,
        reason: data.reason || prev.reason,
        roundtripOk: Boolean(data.ok),
        lastChecked: new Date().toLocaleString(),
      }));
      addLog(`Database roundtrip ${data.ok ? 'passed' : 'failed'}.`);
    } catch (error) {
      setDbStatus((prev) => ({
        ...prev,
        roundtripOk: false,
        reason: error?.message || 'Roundtrip failed',
        lastChecked: new Date().toLocaleString(),
      }));
      addLog(`Database roundtrip failed: ${error?.message || 'Unknown error'}`);
    } finally {
      setBusyAction('');
    }
  }, [addLog]);

  const loadDbScopes = useCallback(async () => {
    setLoadingDbOps(true);
    try {
      const response = await listDashboardStateScopes();
      const scopes = response?.data?.scopes || [];
      setDbScopes(Array.isArray(scopes) ? scopes : []);
      addLog(`Loaded ${Array.isArray(scopes) ? scopes.length : 0} DB state scopes.`);
    } catch (error) {
      addLog(`Failed to load DB scopes: ${error?.message || 'Unknown error'}`);
      showToast('Failed to load DB scopes', 'error');
    } finally {
      setLoadingDbOps(false);
    }
  }, [addLog, showToast]);

  const handleLoadDbScope = useCallback(async () => {
    const scope = dbScopeInput.trim();
    if (!scope) {
      showToast('Please enter scope name', 'info');
      return;
    }
    setLoadingDbOps(true);
    try {
      const response = await getDashboardStateScope(scope);
      const exists = Boolean(response?.data?.exists);
      const payload = response?.data?.payload;
      setDbSelectedScope(scope);
      if (exists && payload && typeof payload === 'object') {
        setDbPayloadInput(JSON.stringify(payload, null, 2));
        addLog(`Loaded DB scope ${scope}.`);
        showToast(`Loaded scope ${scope}`, 'success');
      } else {
        setDbPayloadInput('{\n  "status": "new"\n}');
        addLog(`Scope ${scope} does not exist yet.`);
        showToast(`Scope ${scope} not found, ready to create`, 'info');
      }
    } catch (error) {
      addLog(`Load scope failed: ${error?.message || 'Unknown error'}`);
      showToast('Load scope failed', 'error');
    } finally {
      setLoadingDbOps(false);
    }
  }, [addLog, dbScopeInput, showToast]);

  const handleSaveDbScope = useCallback(async () => {
    const scope = dbScopeInput.trim();
    if (!scope) {
      showToast('Please enter scope name', 'info');
      return;
    }

    let payload;
    try {
      payload = JSON.parse(dbPayloadInput || '{}');
      if (Array.isArray(payload) || payload === null || typeof payload !== 'object') {
        showToast('Payload must be a JSON object', 'error');
        return;
      }
    } catch (_error) {
      showToast('Invalid JSON payload', 'error');
      return;
    }

    setLoadingDbOps(true);
    try {
      await upsertDashboardStateScope(scope, payload);
      setDbSelectedScope(scope);
      addLog(`Saved DB scope ${scope}.`);
      showToast(`Saved scope ${scope}`, 'success');
      loadDbScopes();
    } catch (error) {
      addLog(`Save scope failed: ${error?.message || 'Unknown error'}`);
      showToast('Save scope failed', 'error');
    } finally {
      setLoadingDbOps(false);
    }
  }, [addLog, dbPayloadInput, dbScopeInput, loadDbScopes, showToast]);

  const handleDeleteDbScope = useCallback(async () => {
    const scope = dbScopeInput.trim();
    if (!scope) {
      showToast('Please enter scope name', 'info');
      return;
    }
    if (!window.confirm(`Delete DB scope ${scope}?`)) return;

    setLoadingDbOps(true);
    try {
      const response = await deleteDashboardStateScope(scope);
      const deleted = Boolean(response?.data?.deleted);
      if (deleted) {
        addLog(`Deleted DB scope ${scope}.`);
        showToast(`Deleted scope ${scope}`, 'success');
        setDbPayloadInput('{\n  "status": "ok"\n}');
        if (dbSelectedScope === scope) setDbSelectedScope('');
        loadDbScopes();
      } else {
        showToast(`Scope ${scope} delete failed`, 'error');
      }
    } catch (error) {
      addLog(`Delete scope failed: ${error?.message || 'Unknown error'}`);
      showToast('Delete scope failed', 'error');
    } finally {
      setLoadingDbOps(false);
    }
  }, [addLog, dbScopeInput, dbSelectedScope, loadDbScopes, showToast]);

  const loadHealth = useCallback(async () => {
    setLoadingHealth(true);
    try {
      const [core, ai, weather, soil, yieldSvc, quality] = await Promise.allSettled([
        api.get('/'),
        api.get('/ai/health'),
        getWeatherHealth(),
        getSoilHealth(),
        getCropYieldHealth(),
        api.get('/quality/disease-model-health'),
      ]);

      const next = [
        {
          key: 'core',
          label: 'Core API',
          status: core.status === 'fulfilled' ? 'healthy' : 'down',
          detail:
            core.status === 'fulfilled'
              ? core.value?.data?.message || 'API reachable'
              : core.reason?.message || 'Core API unreachable',
        },
        {
          key: 'ai',
          label: 'AI Service',
          status:
            ai.status === 'fulfilled' && ai.value?.data?.sarvam_available
              ? 'healthy'
              : ai.status === 'fulfilled'
              ? 'degraded'
              : 'down',
          detail:
            ai.status === 'fulfilled'
              ? ai.value?.data?.sarvam_available
                ? 'Sarvam available'
                : 'Sarvam unavailable (fallback mode)'
              : ai.reason?.message || 'AI service error',
        },
        {
          key: 'weather',
          label: 'Weather Service',
          status:
            weather.status === 'fulfilled' && weather.value?.data?.openweather_configured
              ? 'healthy'
              : weather.status === 'fulfilled'
              ? 'degraded'
              : 'down',
          detail:
            weather.status === 'fulfilled'
              ? weather.value?.data?.openweather_configured
                ? 'OpenWeather configured'
                : 'OpenWeather key missing'
              : weather.reason?.message || 'Weather service error',
        },
        {
          key: 'soil',
          label: 'Soil Service',
          status: soil.status === 'fulfilled' ? 'healthy' : 'down',
          detail:
            soil.status === 'fulfilled'
              ? soil.value?.data?.service || 'Soil API operational'
              : soil.reason?.message || 'Soil service error',
        },
        {
          key: 'yield',
          label: 'Crop Yield Service',
          status: yieldSvc.status === 'fulfilled' ? 'healthy' : 'down',
          detail:
            yieldSvc.status === 'fulfilled'
              ? yieldSvc.value?.message || 'Yield engine operational'
              : yieldSvc.reason?.message || 'Yield service error',
        },
        {
          key: 'quality',
          label: 'Quality Disease Model',
          status: quality.status === 'fulfilled' ? 'healthy' : 'down',
          detail:
            quality.status === 'fulfilled'
              ? quality.value?.data?.status || 'Disease model online'
              : quality.reason?.message || 'Quality model error',
        },
      ];

      setHealthCards(next);
      addLog('System health refreshed successfully.');
    } catch (error) {
      addLog(`Health refresh failed: ${error?.message || 'Unknown error'}`);
    } finally {
      setLoadingHealth(false);
    }
  }, [addLog]);

  const loadLiveOps = useCallback(async () => {
    setLoadingLiveOps(true);
    try {
      const [liveRes, dashboardRes, weatherHealthRes, weatherSubsRes] = await Promise.allSettled([
        fetchLivePrices({ limit: 24, offset: 0, forceRefresh: true }),
        getMarketAnalysisDashboard({ cropType: 'wheat', limit: 120 }),
        getWeatherHealth(),
        getWeatherSubscribers(),
      ]);

      const liveRows = liveRes.status === 'fulfilled' ? (liveRes.value?.data || []) : [];
      const dashboardData = dashboardRes.status === 'fulfilled' ? dashboardRes.value || {} : {};
      const dashboardSummary = dashboardData?.summary || {};
      const dashboardSource = dashboardData?.source || dashboardData?.preview_source || 'unknown';
      const avgModalPrice = Number(dashboardSummary?.avg_modal_price || 0);

      const mandiStatus = liveRows.length > 0 ? 'healthy' : dashboardRes.status === 'fulfilled' ? 'degraded' : 'down';

      const weatherHealthData = weatherHealthRes.status === 'fulfilled' ? weatherHealthRes.value?.data || {} : {};
      const weatherSubs = weatherSubsRes.status === 'fulfilled' && Array.isArray(weatherSubsRes.value?.data)
        ? weatherSubsRes.value.data.length
        : 0;
      const weatherStatus = weatherHealthRes.status === 'fulfilled'
        ? (weatherHealthData?.openweather_configured ? 'healthy' : 'degraded')
        : 'down';

      setLiveOps({
        mandi: {
          status: mandiStatus,
          source: dashboardSource,
          rows: liveRows.length,
          avgPrice: avgModalPrice,
          note: mandiStatus === 'healthy'
            ? `Live mandi rows=${liveRows.length}`
            : 'Live feed weak, fallback summary may be active',
        },
        weather: {
          status: weatherStatus,
          subscribers: weatherSubs,
          scheduler: weatherHealthData?.scheduler?.enabled ? 'enabled' : 'disabled',
          note: weatherHealthData?.openweather_configured
            ? 'OpenWeather configured'
            : 'OpenWeather key missing (fallback mode)',
        },
        checkedAt: new Date().toLocaleString(),
      });

      addLog('Live operations control tower refreshed.');
    } catch (error) {
      setLiveOps((prev) => ({
        ...prev,
        checkedAt: new Date().toLocaleString(),
      }));
      addLog(`Live operations refresh failed: ${error?.message || 'Unknown error'}`);
    } finally {
      setLoadingLiveOps(false);
    }
  }, [addLog]);

  const runWeatherJob = async () => {
    setBusyAction('weather-job');
    try {
      const response = await runWeatherDailyJob();
      const data = response?.data || {};
      addLog(`Weather daily job done: ${data.notifications || 0} notifications, ${data.subscribers || 0} subscribers.`);
    } catch (error) {
      addLog(`Weather daily job failed: ${error?.message || 'Unknown error'}`);
    } finally {
      setBusyAction('');
    }
  };

  const checkWeatherSubs = async () => {
    setBusyAction('subscribers');
    try {
      const response = await getWeatherSubscribers();
      const count = Array.isArray(response?.data) ? response.data.length : 0;
      addLog(`Weather subscribers checked: ${count} registered.`);
    } catch (error) {
      addLog(`Subscriber check failed: ${error?.message || 'Unknown error'}`);
    } finally {
      setBusyAction('');
    }
  };

  const testTranslation = async () => {
    setBusyAction('translation');
    try {
      const res = await translateUIBatch(['Live Prices', 'Weather Center', 'Admin Panel'], {
        targetLanguage: 'hi',
        sourceLanguage: 'auto',
      });
      const sample = Array.isArray(res?.data?.translations) ? res.data.translations.join(' | ') : 'No result';
      addLog(`Translation pipeline OK: ${sample}`);
    } catch (error) {
      addLog(`Translation test failed: ${error?.message || 'Unknown error'}`);
    } finally {
      setBusyAction('');
    }
  };

  const clearTranslationCache = () => {
    try {
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('ai_farmer_translations_v2_')) {
          localStorage.removeItem(key);
        }
      });
      addLog('Translation cache cleared from browser storage.');
    } catch (error) {
      addLog(`Cache clear failed: ${error?.message || 'Unknown error'}`);
    }
  };

  const askAI = async () => {
    if (!assistantQuestion.trim()) return;

    setAssistantBusy(true);
    try {
      const response = await askGlobalAIAssistant(assistantQuestion, {
        module: 'admin-operations',
        context:
          'You are helping a project admin run health checks, stabilize modules, and optimize daily operations.',
        language,
      });
      const reply = response?.data?.reply || 'No suggestion received.';
      setAssistantReply(reply);
      addLog('AI operations assistant queried.');
    } catch (error) {
      setAssistantReply(error?.message || 'AI request failed.');
      addLog(`AI assistant failed: ${error?.message || 'Unknown error'}`);
    } finally {
      setAssistantBusy(false);
    }
  };

  useEffect(() => {
    loadHealth();
    loadLiveOps();
    loadDatabaseStatus();
    loadDbScopes();
    loadUsers();
    loadAuthAudit();
    loadNetworkOps();
  }, [loadHealth, loadLiveOps, loadDatabaseStatus, loadDbScopes, loadUsers, loadAuthAudit, loadNetworkOps]);

  return (
    <div className="space-y-8 pb-12">
      <input
        ref={userImportInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleImportUsersFile}
        className="hidden"
      />

      <div className="fixed top-4 right-4 z-50 space-y-3 w-[min(24rem,calc(100vw-2rem))]">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rounded-2xl border shadow-lg px-4 py-3 text-sm font-medium ${TOAST_TONE[toast.tone] || TOAST_TONE.info}`}
          >
            {toast.message}
          </div>
        ))}
      </div>

      <section className="bg-gradient-to-r from-slate-950 via-sky-900 to-emerald-900 text-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="px-6 sm:px-10 py-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-cyan-100 mb-2">Admin Command Center</p>
              <h1 className="text-3xl sm:text-4xl font-extrabold">⚙️ {t.title}</h1>
              <p className="text-slate-100/85 mt-2 max-w-3xl">{t.subtitle}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  loadHealth();
                  loadLiveOps();
                  loadDatabaseStatus();
                  loadNetworkOps();
                }}
                disabled={loadingHealth || loadingLiveOps || loadingNetworkOps}
                className="px-5 py-2.5 rounded-xl bg-white/15 border border-white/25 text-sm font-semibold hover:bg-white/25 transition disabled:opacity-60"
              >
                {loadingHealth || loadingLiveOps || loadingNetworkOps ? t.loading : `🔄 ${t.refresh}`}
              </button>
              <button
                onClick={() => {
                  loadUsers();
                  loadAuthAudit();
                }}
                disabled={loadingUsers || loadingAudit}
                className="px-5 py-2.5 rounded-xl bg-cyan-500/25 border border-cyan-100/30 text-sm font-semibold hover:bg-cyan-500/35 transition disabled:opacity-60"
              >
                {loadingUsers || loadingAudit ? t.loading : '🔐 Refresh Access Data'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              { label: 'Healthy Services', value: healthSummary.healthy, tone: 'bg-emerald-300/20 border-emerald-200/35' },
              { label: 'Degraded', value: healthSummary.degraded, tone: 'bg-amber-300/20 border-amber-200/35' },
              { label: 'Down', value: healthSummary.down, tone: 'bg-rose-300/20 border-rose-200/35' },
              { label: 'Total Users', value: users.length, tone: 'bg-cyan-300/20 border-cyan-200/35' },
              { label: 'Pending Approval', value: pendingApprovals, tone: 'bg-indigo-300/20 border-indigo-200/35' },
              { label: 'Risk Accounts', value: auditSummary.risky, tone: 'bg-red-300/20 border-red-200/35' },
              { label: 'Top OS', value: osAnalytics.top, tone: 'bg-violet-300/20 border-violet-200/35' },
            ].map((metric) => (
              <article key={metric.label} className={`rounded-xl border px-4 py-3 ${metric.tone}`}>
                <p className="text-[11px] uppercase tracking-wide text-slate-100/85">{metric.label}</p>
                <p className="text-2xl font-extrabold mt-1">{metric.value}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 flex flex-wrap gap-2">
          {[
            ['overview', 'Overview'],
            ['users', 'Users Control'],
            ['security', 'Security Audit'],
            ['operations', 'Operations + AI'],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveSection(key)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${activeSection === key ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {activeSection === 'overview' ? (
        <>
          <section className="container mx-auto px-4 sm:px-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">{t.healthTitle}</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {healthCards.map((card) => (
                <article key={card.key} className={`rounded-2xl border p-5 ${STATUS_TONE[card.status] || STATUS_TONE.idle}`}>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-bold text-base">{card.label}</h3>
                    <span className="text-xs font-semibold px-2 py-1 rounded-full bg-white/70">
                      {card.status === 'healthy' ? t.healthy : card.status === 'degraded' ? t.degraded : card.status === 'down' ? t.down : 'Idle'}
                    </span>
                  </div>
                  <p className="text-sm mt-2">{card.detail}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="container mx-auto px-4 sm:px-6 grid grid-cols-1 xl:grid-cols-3 gap-4">
            <article className={`rounded-2xl border p-5 ${STATUS_TONE[liveOps.mandi.status] || STATUS_TONE.idle}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-base">🌾 {t.mandiFeed}</h3>
                <span className="text-xs font-semibold px-2 py-1 rounded-full bg-white/70">{liveOps.mandi.status}</span>
              </div>
              <p className="text-sm mt-2"><span className="font-semibold">Source:</span> {liveOps.mandi.source}</p>
              <p className="text-sm mt-1"><span className="font-semibold">Rows:</span> {liveOps.mandi.rows}</p>
              <p className="text-sm mt-1"><span className="font-semibold">Avg Price:</span> ₹{Number(liveOps.mandi.avgPrice || 0).toLocaleString('en-IN')}</p>
              <p className="text-xs mt-2">{liveOps.mandi.note}</p>
              <button
                onClick={() => navigate('/live-price')}
                className="mt-3 rounded-lg bg-white/70 border border-white px-3 py-1.5 text-xs font-semibold hover:bg-white"
              >
                {t.open} Live Price
              </button>
            </article>

            <article className={`rounded-2xl border p-5 ${STATUS_TONE[liveOps.weather.status] || STATUS_TONE.idle}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-base">🌦️ {t.weatherAlerts}</h3>
                <span className="text-xs font-semibold px-2 py-1 rounded-full bg-white/70">{liveOps.weather.status}</span>
              </div>
              <p className="text-sm mt-2"><span className="font-semibold">Subscribers:</span> {liveOps.weather.subscribers}</p>
              <p className="text-sm mt-1"><span className="font-semibold">Scheduler:</span> {liveOps.weather.scheduler}</p>
              <p className="text-xs mt-2">{liveOps.weather.note}</p>
              <button
                onClick={() => navigate('/weather-center')}
                className="mt-3 rounded-lg bg-white/70 border border-white px-3 py-1.5 text-xs font-semibold hover:bg-white"
              >
                {t.open} Weather Center
              </button>
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-slate-900">Database Pulse</h3>
                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${dbConnected ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                  {dbConnected ? 'Connected' : 'Fallback'}
                </span>
              </div>
              <p className="text-sm text-slate-700"><span className="font-semibold">Mode:</span> {dbStatus.mode}</p>
              <p className="text-sm text-slate-700"><span className="font-semibold">Roundtrip:</span> {dbStatus.roundtripOk === null ? 'Not run' : dbStatus.roundtripOk ? 'Passed' : 'Failed'}</p>
              <p className="text-sm text-slate-700"><span className="font-semibold">Reason:</span> {dbStatus.reason}</p>
              <div className="pt-2 flex gap-2">
                <button
                  onClick={loadDatabaseStatus}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                >
                  {t.dbRefresh}
                </button>
                <button
                  onClick={runDatabaseRoundtrip}
                  disabled={busyAction === 'db-roundtrip'}
                  className="rounded-lg bg-slate-900 text-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-800 disabled:opacity-60"
                >
                  {busyAction === 'db-roundtrip' ? t.loading : 'Run Roundtrip'}
                </button>
              </div>
            </article>
          </section>

          <section className="container mx-auto px-4 sm:px-6">
            <article className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-xl font-bold text-slate-900 mb-3">Quick Risk Watchlist</h2>
              {riskAccounts.length === 0 ? (
                <p className="text-sm text-slate-500">No risky accounts right now.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {riskAccounts.map((row) => (
                    <div key={`${row.email}-${row.user_id || 'na'}`} className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
                      <p className="text-sm font-semibold text-slate-900">{row.email}</p>
                      <p className="text-xs text-slate-600 capitalize">Role: {row.role || 'farmer'}</p>
                      <p className="text-xs font-semibold text-rose-700 mt-1">Failed Attempts: {row.failed_attempts || 0}</p>
                      <button
                        onClick={() => handleResetFailures(row.email)}
                        className="mt-2 text-xs font-semibold text-cyan-700 hover:text-cyan-900"
                      >
                        Reset Failures
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>

          <section className="container mx-auto px-4 sm:px-6">
            <article className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-xl font-bold text-slate-900">🖥️ Operating System Insights</h2>
                <span className="text-xs text-slate-500">Tracked users: {osAnalytics.total}</span>
              </div>
              {osAnalytics.rows.length === 0 ? (
                <p className="text-sm text-slate-500">OS data abhi collect nahi hua. Users login karenge to automatically capture hoga.</p>
              ) : (
                <div className="space-y-3">
                  {osAnalytics.rows.map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <p className="font-semibold text-slate-800">{row.label}</p>
                        <p className="text-slate-600">{row.count} users ({row.pct}%)</p>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-600 to-teal-600"
                          style={{ width: `${Math.max(4, row.pct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>
        </>
      ) : null}

      {activeSection === 'users' ? (
        <section className="container mx-auto px-4 sm:px-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold text-slate-900">👥 Registered Users</h2>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={downloadSampleImportCsv}
                className="rounded-xl bg-white border border-slate-300 text-slate-800 px-4 py-2 text-sm font-semibold hover:bg-slate-50 transition"
              >
                Download Sample CSV
              </button>
              <button
                onClick={() => userImportInputRef.current?.click()}
                className="rounded-xl bg-cyan-700 text-white px-4 py-2 text-sm font-semibold hover:bg-cyan-800 transition"
              >
                Import Users CSV
              </button>
              <button
                onClick={() => {
                  exportCsv(
                    'all-accounts-users.csv',
                    ['ID', 'Name', 'Email', 'Phone', 'Role', 'Operating System', 'KYC', 'Approved', 'Access Locked', 'Last Activity', 'Active'],
                    users.map((u) => {
                      const settings = getAdminSettings(u.id);
                      return [
                        u.id,
                        u.name,
                        u.email,
                        u.phone || '',
                        u.user_type,
                        settings.operating_system || '',
                        settings.kyc_verified,
                        settings.approved,
                        settings.access_locked,
                        settings.last_activity_at || '',
                        u.is_active,
                      ];
                    })
                  );
                  showToast('Exported all account users CSV', 'success');
                }}
                className="rounded-xl bg-white border border-slate-300 text-slate-800 px-4 py-2 text-sm font-semibold hover:bg-slate-50 transition"
              >
                Export All Accounts CSV
              </button>
              <button
                onClick={() => {
                  exportCsv(
                    `users-${roleTab}-${roleFilter}.csv`,
                    ['ID', 'Name', 'Email', 'Phone', 'Role', 'Operating System', 'KYC', 'Approved', 'Access Locked', 'Last Activity', 'Active'],
                    filteredRoleTabUsers.map((u) => {
                      const settings = getAdminSettings(u.id);
                      return [
                        u.id,
                        u.name,
                        u.email,
                        u.phone || '',
                        u.user_type,
                        settings.operating_system || '',
                        settings.kyc_verified,
                        settings.approved,
                        settings.access_locked,
                        settings.last_activity_at || '',
                        u.is_active,
                      ];
                    })
                  );
                  showToast(`Exported ${roleTab} users CSV`, 'success');
                }}
                className="rounded-xl bg-white border border-slate-300 text-slate-800 px-4 py-2 text-sm font-semibold hover:bg-slate-50 transition"
              >
                Export Filtered CSV
              </button>
              <button
                onClick={loadUsers}
                disabled={loadingUsers}
                className="rounded-xl bg-white border border-slate-300 text-slate-800 px-4 py-2 text-sm font-semibold hover:bg-slate-50 transition disabled:opacity-60"
              >
                {loadingUsers ? 'Loading…' : '🔄 Refresh'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-9 gap-3">
            {[
              { label: '🌾 Farmer', value: userCounts.farmer, tone: 'bg-green-50 text-green-800 border-green-200' },
              { label: '🛒 Buyer', value: userCounts.buyer, tone: 'bg-blue-50 text-blue-800 border-blue-200' },
              { label: '🧺 Crop Shop', value: userCounts.local_buyer, tone: 'bg-lime-50 text-lime-800 border-lime-200' },
              { label: '👷 Worker', value: userCounts.worker, tone: 'bg-orange-50 text-orange-800 border-orange-200' },
              { label: '🚜 Equipment', value: userCounts.equipment_owner, tone: 'bg-yellow-50 text-yellow-800 border-yellow-200' },
              { label: '🚛 Transporter', value: userCounts.transporter, tone: 'bg-amber-50 text-amber-800 border-amber-200' },
              { label: '🏬 Store', value: userCounts.store, tone: 'bg-violet-50 text-violet-800 border-violet-200' },
              { label: '🔑 Admin', value: userCounts.admin, tone: 'bg-slate-100 text-slate-800 border-slate-300' },
              { label: '📊 Total', value: users.length, tone: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
            ].map((c) => (
              <article key={c.label} className={`rounded-xl border p-4 ${c.tone}`}>
                <p className="text-xs uppercase tracking-wide">{c.label}</p>
                <p className="text-2xl font-extrabold mt-1">{c.value}</p>
              </article>
            ))}
          </div>

          <article className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">Operating System Distribution</h3>
              <button
                onClick={() => {
                  exportCsv(
                    'users-os-analytics.csv',
                    ['Operating System', 'Users', 'Percent'],
                    osAnalytics.rows.map((row) => [row.label, row.count, `${row.pct}%`])
                  );
                  showToast('Exported OS analytics CSV', 'success');
                }}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
              >
                Export OS CSV
              </button>
            </div>
            {osAnalytics.rows.length === 0 ? (
              <p className="text-sm text-slate-500">No OS data available.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {osAnalytics.rows.map((row) => (
                  <div key={`users-os-${row.label}`} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-sm font-semibold text-slate-800">{row.label}</p>
                    <p className="text-xs text-slate-600 mt-1">{row.count} users • {row.pct}%</p>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">All Account Types • OS Matrix</h3>
              <button
                onClick={() => {
                  exportCsv(
                    'all-account-os-matrix.csv',
                    ['Role', 'Total', ...osAnalyticsByRole.osOrder, 'Top OS'],
                    osAnalyticsByRole.rows.map((row) => ([
                      row.role,
                      row.total,
                      ...osAnalyticsByRole.osOrder.map((os) => row.bucket?.[os] || 0),
                      row.topOs,
                    ]))
                  );
                  showToast('Exported all account OS matrix CSV', 'success');
                }}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
              >
                Export OS Matrix CSV
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-slate-600 uppercase tracking-wide">Role</th>
                    <th className="px-3 py-2 text-left font-semibold text-slate-600 uppercase tracking-wide">Total</th>
                    {osAnalyticsByRole.osOrder.map((os) => (
                      <th key={`os-col-${os}`} className="px-3 py-2 text-left font-semibold text-slate-600 uppercase tracking-wide">{os}</th>
                    ))}
                    <th className="px-3 py-2 text-left font-semibold text-slate-600 uppercase tracking-wide">Top OS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {osAnalyticsByRole.rows.map((row) => (
                    <tr key={`role-os-${row.role}`} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-semibold text-slate-800">{row.role}</td>
                      <td className="px-3 py-2 text-slate-700">{row.total}</td>
                      {osAnalyticsByRole.osOrder.map((os) => (
                        <td key={`role-${row.role}-${os}`} className="px-3 py-2 text-slate-700">{row.bucket?.[os] || 0}</td>
                      ))}
                      <td className="px-3 py-2 text-cyan-700 font-semibold">{row.topOs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'admin', label: '🔑 Admin' },
                { key: 'farmer', label: '🌾 Farmer' },
                { key: 'buyer', label: '🛒 Buyer' },
                { key: 'local_buyer', label: '🧺 Crop Shop' },
                { key: 'worker', label: '👷 Farm Worker' },
                { key: 'equipment_owner', label: '🚜 Equipment Owner' },
                { key: 'transporter', label: '🚛 Transporter' },
                { key: 'store', label: '🏬 Store Owner' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => {
                    setRoleTab(tab.key);
                    setRoleFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${roleTab === tab.key ? 'bg-cyan-700 text-white border-cyan-700' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-2">
                {[
                  ['all', 'All'],
                  ['active', 'Active'],
                  ['inactive', 'Inactive'],
                  ['review', 'Need Review'],
                  ['kyc_pending', 'KYC Pending'],
                  ['locked', 'Locked'],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setRoleFilter(key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${roleFilter === key ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, email, phone, role..."
                className="w-full lg:w-80 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={async () => {
                  if (roleTabUsers.length === 0) {
                    addLog(`No ${roleTab} users found to approve.`);
                    return;
                  }
                  const pending = roleTabUsers.filter((u) => !getAdminSettings(u.id).approved);
                  if (pending.length === 0) {
                    addLog(`All ${roleTab} users are already approved.`);
                    return;
                  }
                  for (const u of pending) {
                    // eslint-disable-next-line no-await-in-loop
                    await patchAdminSettings(u.id, { approved: true });
                  }
                  addLog(`Approved ${pending.length} ${roleTab} users.`);
                  loadUsers();
                }}
                className="rounded-lg bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold hover:bg-emerald-800 transition"
              >
                Approve All In {roleTab}
              </button>
              <button
                onClick={async () => {
                  if (roleTabUsers.length === 0) {
                    addLog(`No ${roleTab} users found to deactivate.`);
                    return;
                  }
                  const activeUsers = roleTabUsers.filter((u) => u.is_active);
                  if (activeUsers.length === 0) {
                    addLog(`All ${roleTab} users are already inactive.`);
                    return;
                  }
                  for (const u of activeUsers) {
                    // eslint-disable-next-line no-await-in-loop
                    await updateUserSettings(u.id, { is_active: false });
                  }
                  addLog(`Deactivated ${activeUsers.length} ${roleTab} users.`);
                  loadUsers();
                }}
                className="rounded-lg bg-rose-700 text-white px-3 py-1.5 text-xs font-semibold hover:bg-rose-800 transition"
              >
                Deactivate All In {roleTab}
              </button>
            </div>
          </article>

          {users.length === 0 ? (
            <article className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">
                {loadingUsers ? 'Loading users…' : 'No users found. Run Supabase SQL migration first.'}
              </p>
            </article>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    {[
                      ['ID', 'id'],
                      ['Name', 'name'],
                      ['Email', 'email'],
                      ['Phone', 'phone'],
                      ['Role', 'user_type'],
                      ['OS', 'settings.operating_system'],
                      ['KYC', 'settings.kyc_verified'],
                      ['Approval', 'settings.approved'],
                      ['Access', 'settings.access_locked'],
                      ['Last Activity', 'settings.last_activity_at'],
                      ['Active', 'is_active'],
                    ].map(([label, key]) => (
                      <th key={label} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        <button
                          onClick={() => setUserSort((current) => toggleSort(current, key))}
                          className="inline-flex items-center gap-1 hover:text-slate-800"
                        >
                          {label}
                          <span>{userSort.key === key ? (userSort.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                        </button>
                      </th>
                    ))}
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedRoleTabUsers.map((u) => {
                    const settings = getAdminSettings(u.id);
                    return (
                      <tr key={u.id} className="hover:bg-slate-50 transition">
                        <td className="px-4 py-3 text-slate-600">{u.id}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                        <td className="px-4 py-3 text-slate-600">{u.email}</td>
                        <td className="px-4 py-3 text-slate-600">{u.phone || '—'}</td>
                        <td className="px-4 py-3">
                          <select
                            value={u.user_type}
                            onChange={(e) => handleChangeUserRole(u, e.target.value)}
                            disabled={savingUserId === u.id}
                            className="text-xs border border-slate-300 rounded-lg px-2 py-1 bg-white"
                          >
                            {[
                              { value: 'farmer', label: '🌾 Farmer' },
                              { value: 'buyer', label: '🛒 Buyer' },
                              { value: 'local_buyer', label: '🧺 Crop Shop' },
                              { value: 'worker', label: '👷 Farm Worker' },
                              { value: 'equipment_owner', label: '🚜 Equipment Owner' },
                              { value: 'transporter', label: '🚛 Transporter' },
                              { value: 'store', label: '🏬 Store Owner' },
                              { value: 'admin', label: '🔑 Admin' },
                            ].map((r) => (
                              <option key={r.value} value={r.value}>{r.label}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {settings.operating_system || 'Not captured'}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => patchAdminSettings(u.id, { kyc_verified: !settings.kyc_verified })}
                            disabled={savingUserId === u.id}
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${settings.kyc_verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'} disabled:opacity-60`}
                          >
                            {settings.kyc_verified ? 'Verified' : 'Pending'}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => patchAdminSettings(u.id, { approved: !settings.approved })}
                            disabled={savingUserId === u.id}
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${settings.approved ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'} disabled:opacity-60`}
                          >
                            {settings.approved ? 'Approved' : 'Review'}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => patchAdminSettings(u.id, { access_locked: !settings.access_locked })}
                            disabled={savingUserId === u.id}
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${settings.access_locked ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'} disabled:opacity-60`}
                          >
                            {settings.access_locked ? 'Locked' : 'Open'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-slate-600 text-xs">
                          {settings.last_activity_at ? new Date(settings.last_activity_at).toLocaleString() : 'Not tracked'}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleToggleUserStatus(u)}
                            disabled={savingUserId === u.id}
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'} disabled:opacity-60`}
                          >
                            {u.is_active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleDeleteUser(u.id, u.email)}
                            disabled={savingUserId === u.id}
                            className="text-xs text-red-600 hover:text-red-800 font-semibold"
                          >
                            Delete
                          </button>
                          <button
                            onClick={() => {
                              const notes = window.prompt('Add admin note', settings.notes || '');
                              if (notes !== null) patchAdminSettings(u.id, { notes });
                            }}
                            disabled={savingUserId === u.id}
                            className="ml-3 text-xs text-cyan-700 hover:text-cyan-900 font-semibold"
                          >
                            Notes
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
            <p className="text-slate-600">Showing {pagedRoleTabUsers.length} of {filteredRoleTabUsers.length} {roleTab} users</p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setUserPage((prev) => Math.max(1, prev - 1))}
                disabled={userPage === 1}
                className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
              >
                Prev
              </button>
              <span className="text-slate-700 font-semibold">Page {userPage} / {totalUserPages}</span>
              <button
                onClick={() => setUserPage((prev) => Math.min(totalUserPages, prev + 1))}
                disabled={userPage === totalUserPages}
                className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {activeSection === 'security' ? (
        <section className="container mx-auto px-4 sm:px-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold text-slate-900">🔐 Auth Audit & Security</h2>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  exportCsv(
                    `auth-audit-${roleTab}.csv`,
                    ['Email', 'Role', 'Created By', 'Registered', 'Last Login', 'Login Count', 'Failed Attempts', 'Last Failed'],
                    roleTabAuditRows.map((row) => [
                      row.email,
                      row.role,
                      row.created_by || '',
                      row.registered_at || '',
                      row.last_login_at || '',
                      row.login_count || 0,
                      row.failed_attempts || 0,
                      row.last_failed_attempt_at || '',
                    ])
                  );
                  showToast(`Exported ${roleTab} audit CSV`, 'success');
                }}
                className="rounded-xl bg-white border border-slate-300 text-slate-800 px-4 py-2 text-sm font-semibold hover:bg-slate-50 transition"
              >
                Export Audit CSV
              </button>
              <button
                onClick={loadAuthAudit}
                disabled={loadingAudit}
                className="rounded-xl bg-white border border-slate-300 text-slate-800 px-4 py-2 text-sm font-semibold hover:bg-slate-50 transition disabled:opacity-60"
              >
                {loadingAudit ? 'Loading…' : '🔄 Refresh Audit'}
              </button>
            </div>
          </div>

          <article className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-col md:flex-row gap-3 md:items-end md:justify-between">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full md:max-w-xl">
                <label className="text-sm text-slate-700">
                  <span className="block mb-1 font-medium">Registered From</span>
                  <input
                    type="date"
                    value={auditDateFrom}
                    onChange={(e) => setAuditDateFrom(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </label>
                <label className="text-sm text-slate-700">
                  <span className="block mb-1 font-medium">Registered To</span>
                  <input
                    type="date"
                    value={auditDateTo}
                    onChange={(e) => setAuditDateTo(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </label>
              </div>
              <button
                onClick={() => {
                  setAuditDateFrom('');
                  setAuditDateTo('');
                }}
                className="rounded-xl bg-white border border-slate-300 text-slate-800 px-4 py-2 text-sm font-semibold hover:bg-slate-50 transition"
              >
                Clear Dates
              </button>
            </div>
          </article>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <article className="rounded-xl border border-cyan-200 bg-cyan-50 p-4">
              <p className="text-xs uppercase tracking-wide text-cyan-700">Total Logins</p>
              <p className="text-2xl font-extrabold text-cyan-900 mt-1">{auditSummary.loginTotal}</p>
            </article>
            <article className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs uppercase tracking-wide text-amber-700">Failed Attempts</p>
              <p className="text-2xl font-extrabold text-amber-900 mt-1">{auditSummary.failedTotal}</p>
            </article>
            <article className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-xs uppercase tracking-wide text-rose-700">Risky Accounts (&gt;=3)</p>
              <p className="text-2xl font-extrabold text-rose-900 mt-1">{auditSummary.risky}</p>
            </article>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {[
                    ['Email', 'email'],
                    ['Role', 'role'],
                    ['Created By', 'created_by'],
                    ['Registered', 'registered_at'],
                    ['Last Login', 'last_login_at'],
                    ['Login Count', 'login_count'],
                    ['Failed Attempts', 'failed_attempts'],
                    ['Last Failed', 'last_failed_attempt_at'],
                  ].map(([label, key]) => (
                    <th key={label} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      <button
                        onClick={() => setAuditSort((current) => toggleSort(current, key, key.includes('at') ? 'desc' : 'asc'))}
                        className="inline-flex items-center gap-1 hover:text-slate-800"
                      >
                        {label}
                        <span>{auditSort.key === key ? (auditSort.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                      </button>
                    </th>
                  ))}
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roleTabAuditRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-6 text-sm text-slate-500 text-center">
                      No audit records for {roleTab} yet.
                    </td>
                  </tr>
                ) : (
                  pagedRoleTabAuditRows.map((row) => (
                    <tr key={`${row.email}-${row.user_id || 'na'}`} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 text-slate-700 font-medium">{row.email}</td>
                      <td className="px-4 py-3 capitalize">{row.role || 'farmer'}</td>
                      <td className="px-4 py-3 text-slate-600">{row.created_by || '—'}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{row.registered_at ? new Date(row.registered_at).toLocaleString() : '—'}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{row.last_login_at ? new Date(row.last_login_at).toLocaleString() : 'Never'}</td>
                      <td className="px-4 py-3 text-slate-700 font-semibold">{row.login_count || 0}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${(row.failed_attempts || 0) >= 3 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                          {row.failed_attempts || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{row.last_failed_attempt_at ? new Date(row.last_failed_attempt_at).toLocaleString() : '—'}</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleResetFailures(row.email)}
                          disabled={Number(row.failed_attempts || 0) === 0}
                          className="text-xs text-cyan-700 hover:text-cyan-900 font-semibold disabled:opacity-40"
                        >
                          Reset Failures
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
            <p className="text-slate-600">Showing {pagedRoleTabAuditRows.length} of {sortedRoleTabAuditRows.length} {roleTab} audit rows</p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAuditPage((prev) => Math.max(1, prev - 1))}
                disabled={auditPage === 1}
                className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
              >
                Prev
              </button>
              <span className="text-slate-700 font-semibold">Page {auditPage} / {totalAuditPages}</span>
              <button
                onClick={() => setAuditPage((prev) => Math.min(totalAuditPages, prev + 1))}
                disabled={auditPage === totalAuditPages}
                className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {activeSection === 'operations' ? (
        <>
          <section className="container mx-auto px-4 sm:px-6 space-y-4">
            <h2 className="text-2xl font-bold text-slate-900">{t.opsTitle}</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
              {operations.map((item) => (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className="bg-white border border-slate-200 rounded-xl p-4 text-left hover:shadow-md hover:-translate-y-0.5 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{item.icon}</span>
                    <span className="text-xs px-2 py-1 rounded-full bg-cyan-100 text-cyan-800 font-semibold">{t.open}</span>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-900">{item.label}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="container mx-auto px-4 sm:px-6">
            <article className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-slate-900">🗄️ Database Operations (Dashboard State)</h2>
                <div className="flex gap-2">
                  <button
                    onClick={loadDbScopes}
                    disabled={loadingDbOps}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
                  >
                    {loadingDbOps ? t.loading : 'Refresh Scopes'}
                  </button>
                  <button
                    onClick={() => {
                      exportCsv(
                        'dashboard-state-scopes.csv',
                        ['scope'],
                        dbScopes.map((scope) => [scope])
                      );
                      showToast('Exported DB scopes CSV', 'success');
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                  >
                    Export Scopes CSV
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-1 rounded-xl border border-slate-200 p-3 bg-slate-50">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Available Scopes ({dbScopes.length})</p>
                  <div className="mt-2 space-y-1 max-h-64 overflow-y-auto pr-1">
                    {dbScopes.length === 0 ? (
                      <p className="text-xs text-slate-500">No scope found.</p>
                    ) : (
                      dbScopes.map((scope) => (
                        <button
                          key={scope}
                          onClick={() => {
                            setDbScopeInput(scope);
                            setDbSelectedScope(scope);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded-lg text-xs border ${dbSelectedScope === scope ? 'bg-cyan-100 border-cyan-300 text-cyan-900' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'}`}
                        >
                          {scope}
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div className="lg:col-span-2 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label className="text-sm text-slate-700">
                      <span className="block mb-1 font-medium">Scope Name</span>
                      <input
                        value={dbScopeInput}
                        onChange={(e) => setDbScopeInput(e.target.value)}
                        placeholder="example: dashboard_home_admin"
                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                      />
                    </label>
                    <div className="flex items-end gap-2">
                      <button
                        onClick={handleLoadDbScope}
                        disabled={loadingDbOps}
                        className="rounded-xl bg-slate-900 text-white px-4 py-2 text-sm font-semibold hover:bg-slate-800 disabled:opacity-60"
                      >
                        Load Scope
                      </button>
                      <button
                        onClick={handleDeleteDbScope}
                        disabled={loadingDbOps}
                        className="rounded-xl bg-rose-700 text-white px-4 py-2 text-sm font-semibold hover:bg-rose-800 disabled:opacity-60"
                      >
                        Delete Scope
                      </button>
                    </div>
                  </div>

                  <label className="text-sm text-slate-700 block">
                    <span className="block mb-1 font-medium">Payload JSON</span>
                    <textarea
                      rows={11}
                      value={dbPayloadInput}
                      onChange={(e) => setDbPayloadInput(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono text-xs"
                    />
                  </label>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={handleSaveDbScope}
                      disabled={loadingDbOps}
                      className="rounded-xl bg-emerald-700 text-white px-4 py-2 text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60"
                    >
                      Save / Upsert Scope
                    </button>
                    <button
                      onClick={() => setDbPayloadInput('{\n  "status": "ok"\n}')}
                      className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50"
                    >
                      Reset Payload Template
                    </button>
                  </div>
                </div>
              </div>
            </article>
          </section>

          <section className="container mx-auto px-4 sm:px-6">
            <article className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-slate-900">💬 CenFriend Controls</h2>
                <button
                  onClick={loadNetworkOps}
                  disabled={loadingNetworkOps}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
                >
                  {loadingNetworkOps ? t.loading : 'Refresh Network'}
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-3">
                  <p className="text-[11px] uppercase tracking-wide text-cyan-700">Users</p>
                  <p className="text-xl font-extrabold text-cyan-900">{networkOverview?.summary?.total_users || 0}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] uppercase tracking-wide text-slate-600">Requests</p>
                  <p className="text-xl font-extrabold text-slate-900">{networkOverview?.summary?.total_requests || 0}</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-[11px] uppercase tracking-wide text-emerald-700">Accepted</p>
                  <p className="text-xl font-extrabold text-emerald-900">{networkOverview?.summary?.accepted || 0}</p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-[11px] uppercase tracking-wide text-amber-700">Pending</p>
                  <p className="text-xl font-extrabold text-amber-900">{networkOverview?.summary?.pending || 0}</p>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                  <p className="text-[11px] uppercase tracking-wide text-rose-700">Rejected</p>
                  <p className="text-xl font-extrabold text-rose-900">{networkOverview?.summary?.rejected || 0}</p>
                </div>
                <div className="rounded-xl border border-violet-200 bg-violet-50 p-3">
                  <p className="text-[11px] uppercase tracking-wide text-violet-700">Removed</p>
                  <p className="text-xl font-extrabold text-violet-900">{networkOverview?.summary?.removed || 0}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 p-4 bg-slate-50 space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">Network Settings</h3>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(networkSettings.allow_auto_recommendations)}
                      onChange={(e) => setNetworkSettings((prev) => ({ ...prev, allow_auto_recommendations: e.target.checked }))}
                    />
                    Auto recommendations enable
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(networkSettings.allow_cross_role_connections)}
                      onChange={(e) => setNetworkSettings((prev) => ({ ...prev, allow_cross_role_connections: e.target.checked }))}
                    />
                    Cross-role connections allow
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(networkSettings.allow_location_boost)}
                      onChange={(e) => setNetworkSettings((prev) => ({ ...prev, allow_location_boost: e.target.checked }))}
                    />
                    Location boost for suggestions
                  </label>
                  <label className="block text-sm text-slate-700">
                    <span className="block mb-1">Max suggestions</span>
                    <input
                      type="number"
                      min="5"
                      max="100"
                      value={networkSettings.max_suggestions || 30}
                      onChange={(e) => setNetworkSettings((prev) => ({ ...prev, max_suggestions: Number(e.target.value || 30) }))}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2"
                    />
                  </label>
                  <button
                    onClick={saveNetworkOpsSettings}
                    disabled={savingNetworkSettings}
                    className="rounded-lg bg-slate-900 text-white px-3 py-2 text-xs font-semibold hover:bg-slate-800 disabled:opacity-60"
                  >
                    {savingNetworkSettings ? 'Saving...' : 'Save Network Settings'}
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 bg-white space-y-2">
                  <h3 className="text-sm font-bold text-slate-900">Top Connected Accounts</h3>
                  {(networkOverview?.top_connected || []).length === 0 ? (
                    <p className="text-sm text-slate-500">No connection data yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {(networkOverview?.top_connected || []).map((item) => (
                        <div key={`${item.user_id}-${item.email || 'na'}`} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{item.name || item.email || `User #${item.user_id}`}</p>
                            <p className="text-xs text-slate-600">{item.role || 'unknown'} • {item.email || 'N/A'}</p>
                          </div>
                          <span className="text-xs font-bold rounded-full bg-cyan-100 text-cyan-800 px-2 py-1">{item.connections} links</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 bg-white space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">Role-to-Role Connection Heatmap</h3>
                  <button
                    onClick={() => {
                      exportCsv(
                        'network-role-heatmap.csv',
                        ['From / To', ...networkHeatmap.roleOrder.map((role) => formatNetworkRoleLabel(role))],
                        networkHeatmap.roleOrder.map((fromRole) => ([
                          formatNetworkRoleLabel(fromRole),
                          ...networkHeatmap.roleOrder.map((toRole) => Number(networkHeatmap.matrix?.[fromRole]?.[toRole] || 0)),
                        ]))
                      );
                      showToast('Exported network role heatmap CSV', 'success');
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                  >
                    Export Heatmap CSV
                  </button>
                </div>
                <p className="text-xs text-slate-500">Darker cell means more accepted connections between role pairs.</p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                  <span className="font-semibold text-slate-700">Legend:</span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-1">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: 'rgba(8, 145, 178, 0.12)' }} />
                    Low ({networkHeatmap.maxLinks > 0 ? `1-${Math.max(1, Math.ceil(networkHeatmap.maxLinks * 0.33))}` : '0'})
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-1">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: 'rgba(8, 145, 178, 0.38)' }} />
                    Medium ({networkHeatmap.maxLinks > 0 ? `${Math.max(1, Math.ceil(networkHeatmap.maxLinks * 0.33) + 1)}-${Math.max(1, Math.ceil(networkHeatmap.maxLinks * 0.66))}` : '0'})
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-1">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: 'rgba(8, 145, 178, 0.75)' }} />
                    High ({networkHeatmap.maxLinks > 0 ? `${Math.max(1, Math.ceil(networkHeatmap.maxLinks * 0.66) + 1)}-${networkHeatmap.maxLinks}` : '0'})
                  </span>
                </div>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="min-w-full text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold text-slate-600 uppercase tracking-wide">From / To</th>
                        {networkHeatmap.roleOrder.map((toRole) => (
                          <th key={`heatmap-head-${toRole}`} className="px-3 py-2 text-left font-semibold text-slate-600 uppercase tracking-wide">
                            {formatNetworkRoleLabel(toRole)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {networkHeatmap.roleOrder.map((fromRole) => (
                        <tr key={`heatmap-row-${fromRole}`}>
                          <td className="px-3 py-2 font-semibold text-slate-800 bg-slate-50">{formatNetworkRoleLabel(fromRole)}</td>
                          {networkHeatmap.roleOrder.map((toRole) => {
                            const count = Number(networkHeatmap.matrix?.[fromRole]?.[toRole] || 0);
                            const intensity = networkHeatmap.maxLinks > 0 ? Math.max(0.08, count / networkHeatmap.maxLinks) : 0;
                            return (
                              <td
                                key={`heatmap-cell-${fromRole}-${toRole}`}
                                className="px-3 py-2 text-center font-semibold"
                                style={{ backgroundColor: `rgba(8, 145, 178, ${intensity})` }}
                              >
                                <span className={count > 0 ? 'text-slate-900' : 'text-slate-500'}>{count}</span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </article>
          </section>

          <section className="container mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <article className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-xl font-bold text-slate-900">{t.automationTitle}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={runWeatherJob}
                  disabled={busyAction === 'weather-job'}
                  className="rounded-xl bg-teal-700 text-white px-4 py-2.5 text-sm font-semibold hover:bg-teal-800 transition disabled:opacity-60"
                >
                  {busyAction === 'weather-job' ? t.loading : `🌦️ ${t.runDailyJob}`}
                </button>
                <button
                  onClick={checkWeatherSubs}
                  disabled={busyAction === 'subscribers'}
                  className="rounded-xl bg-slate-800 text-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-900 transition disabled:opacity-60"
                >
                  {busyAction === 'subscribers' ? t.loading : `👥 ${t.checkSubscribers}`}
                </button>
                <button
                  onClick={testTranslation}
                  disabled={busyAction === 'translation'}
                  className="rounded-xl bg-cyan-700 text-white px-4 py-2.5 text-sm font-semibold hover:bg-cyan-800 transition disabled:opacity-60"
                >
                  {busyAction === 'translation' ? t.loading : `🌐 ${t.testTranslation}`}
                </button>
                <button
                  onClick={clearTranslationCache}
                  className="rounded-xl bg-white border border-slate-300 text-slate-800 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 transition"
                >
                  🧹 {t.clearCache}
                </button>
              </div>
            </article>

            <article className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-xl font-bold text-slate-900">{t.assistantTitle}</h2>
              <textarea
                rows={4}
                value={assistantQuestion}
                onChange={(e) => setAssistantQuestion(e.target.value)}
                placeholder={t.placeholder}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                onClick={askAI}
                disabled={assistantBusy}
                className="rounded-xl bg-gradient-to-r from-slate-900 to-teal-700 text-white px-4 py-2.5 text-sm font-semibold hover:from-slate-800 hover:to-teal-600 transition disabled:opacity-60"
              >
                {assistantBusy ? t.loading : `🤖 ${t.ask}`}
              </button>
              {assistantReply ? (
                <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-4 text-sm text-slate-700 whitespace-pre-line">
                  {assistantReply}
                </div>
              ) : null}
            </article>
          </section>
        </>
      ) : null}

      <section className="container mx-auto px-4 sm:px-6">
        <article className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-xl font-bold text-slate-900 mb-4">{t.logsTitle}</h2>
          {activityLog.length === 0 ? (
            <p className="text-sm text-slate-500">{t.noLogs}</p>
          ) : (
            <ul className="space-y-3">
              {activityLog.map((log) => (
                <li key={log.id} className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                  <p className="text-sm text-slate-800">{log.text}</p>
                  <p className="text-xs text-slate-500 mt-1">{log.stamp}</p>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </div>
  );
};

export default AdminPanel;
