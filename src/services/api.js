import { io } from 'socket.io-client';

/**
 * Admin UI and Backend API are separate:
 *  - Admin UI  → Vite on :5173 (dev) or /admin on the API host (prod)
 *  - Backend   → Node on :5000 / https://api.frenvi.co
 *
 * Set VITE_BACKEND_URL to the API origin only (no /admin, no /api suffix).
 */
const BACKEND_URL = String(
  import.meta.env.VITE_BACKEND_URL || 'https://api.frenvi.co'
).replace(/\/$/, '');

const ADMIN_PUBLIC_URL = String(
  import.meta.env.VITE_ADMIN_PUBLIC_URL ||
    (typeof window !== 'undefined' ? `${window.location.origin}/admin/` : 'http://localhost:5173/admin/')
).replace(/\/?$/, '/');

const API_BASE = `${BACKEND_URL}/api`;

export const getBackendUrl = () => BACKEND_URL;
export const getApiBase = () => API_BASE;
export const getAdminPublicUrl = () => ADMIN_PUBLIC_URL;
export const getServiceLinks = () => ({
  admin: ADMIN_PUBLIC_URL,
  backend: BACKEND_URL,
  api: API_BASE,
  health: `${API_BASE}/health`
});

export const fetchDashboardData = async () => {
  const res = await fetch(`${API_BASE}/assessments/admin/dashboard`);
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to fetch dashboard');
  return json.data;
};

export const fetchAgoraToken = async (channelName, uid = 1001, role = 'publisher') => {
  const numericUid = Number(uid) || 0;
  const res = await fetch(
    `${API_BASE}/agora/token?channelName=${encodeURIComponent(channelName)}&uid=${numericUid}&role=${encodeURIComponent(role)}`
  );
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to generate video token');
  return json.data;
};

export const submitEvaluation = async (evaluationPayload) => {
  const res = await fetch(`${API_BASE}/evaluations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(evaluationPayload)
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to submit evaluation');
  return json.data;
};

export const fetchAllEvaluations = async () => {
  const res = await fetch(`${API_BASE}/evaluations/all`);
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to fetch evaluations');
  return json.data;
};

export const fetchStaffDirectory = async () => {
  const res = await fetch(`${API_BASE}/auth/staff-directory`);
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to load team directory');
  return json;
};

export const staffLogin = async (username, password, department) => {
  const res = await fetch(`${API_BASE}/auth/staff-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, department })
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Login failed');
  return json;
};

export const acceptInstantAssessment = async (assessmentId, assessorName) => {
  const res = await fetch(`${API_BASE}/assessments/accept`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assessmentId, assessorName })
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to accept assessment');
  return json.data;
};

export const fetchMonitorStats = async () => {
  const res = await fetch(`${API_BASE}/assessments/admin/monitor`);
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to fetch monitor stats');
  return json.data;
};

export const fetchAccounts = async (days = 0) => {
  const res = await fetch(`${API_BASE}/shifts/admin/accounts?days=${Number(days) || 0}`, { cache: 'no-store' });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to fetch accounts');
  return json;
};

export const fetchAllBoons = async () => {
  const res = await fetch(`${API_BASE}/shifts/admin/all`, { cache: 'no-store' });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to fetch boons');
  return { data: json.data || [], counts: json.counts || {} };
};

export const fetchPendingBoons = async () => {
  const res = await fetch(`${API_BASE}/shifts/admin/pending`);
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to fetch pending boons');
  return json.data || [];
};

export const approveBoon = async (id, reviewedBy = 'Frenvi Admin') => {
  const res = await fetch(`${API_BASE}/shifts/admin/${encodeURIComponent(id)}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviewedBy })
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to approve boon');
  return json.data;
};

export const rejectBoon = async (id, reviewedBy = 'Frenvi Admin', reason = '') => {
  const res = await fetch(`${API_BASE}/shifts/admin/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviewedBy, reason })
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to reject boon');
  return json.data;
};

export const updateBoon = async (id, payload = {}) => {
  const res = await fetch(`${API_BASE}/shifts/admin/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to update boon');
  return json.data;
};

export const sendBoonFeedback = async (id, payload = {}) => {
  const res = await fetch(`${API_BASE}/shifts/admin/${encodeURIComponent(id)}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to send feedback');
  return json.data;
};

export const fetchPricing = async () => {
  const res = await fetch(`${API_BASE}/pricing`);
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to load pricing');
  return json.data || [];
};

export const savePricing = async (tiers) => {
  const res = await fetch(`${API_BASE}/pricing`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tiers })
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to save pricing');
  return json.data || [];
};

export const resetPricing = async () => {
  const res = await fetch(`${API_BASE}/pricing/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}'
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to reset pricing');
  return json.data || [];
};

export const fetchDoerMonitor = async () => {
  const res = await fetch(`${API_BASE}/users/admin/doer-monitor`);
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to load doer monitor');
  return json.data || [];
};

export const updateDoerBan = async (phone, payload) => {
  const res = await fetch(`${API_BASE}/users/admin/${encodeURIComponent(phone)}/ban`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload || {})
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to update ban');
  return json;
};

export const fetchAdminReports = async () => {
  const res = await fetch(`${API_BASE}/shifts/admin/reports`);
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to load reports');
  return json.data || [];
};

export const updateAdminReport = async (reportId, payload) => {
  const res = await fetch(`${API_BASE}/shifts/admin/reports/${encodeURIComponent(reportId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload || {})
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to update report');
  return json.data;
};

export const fetchCatalog = async () => {
  const res = await fetch(`${API_BASE}/catalog`);
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to load catalog');
  return json.data || { userTypes: [], industries: [], designations: [] };
};

export const updateCatalogPhoto = async (payload = {}) => {
  const res = await fetch(`${API_BASE}/catalog/admin/photo`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || 'Failed to update image');
  return json.data;
};

async function catalogAdminRequest(method, path, body) {
  const res = await fetch(`${API_BASE}/catalog/admin/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  let json = null;
  try {
    json = await res.json();
  } catch (_) {
    /* non-JSON */
  }
  if (!res.ok || !json || !json.success) {
    throw new Error((json && json.message) || `Request failed (${res.status})`);
  }
  return json;
}

const enc = encodeURIComponent;

/** kind: userType | industry | designation */
export const createCatalogItem = (payload) => catalogAdminRequest('POST', 'item', payload);
export const updateCatalogItem = (kind, id, payload) =>
  catalogAdminRequest('PATCH', `item/${enc(kind)}/${enc(id)}`, payload);
export const deleteCatalogItem = (kind, id, { cascade = false } = {}) =>
  catalogAdminRequest('DELETE', `item/${enc(kind)}/${enc(id)}${cascade ? '?cascade=1' : ''}`);

export const createCatalogCategory = (payload) => catalogAdminRequest('POST', 'category', payload);
export const updateCatalogCategory = (designationId, categoryId, payload) =>
  catalogAdminRequest('PATCH', `category/${enc(designationId)}/${enc(categoryId)}`, payload);
export const deleteCatalogCategory = (designationId, categoryId) =>
  catalogAdminRequest('DELETE', `category/${enc(designationId)}/${enc(categoryId)}`);

export const createSignalingSocket = () => {
  return io(BACKEND_URL, {
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 10,
    reconnectionDelay: 1000
  });
};
