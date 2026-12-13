const ACCESS_KEY = 'hram_access_token';
const REFRESH_KEY = 'hram_refresh_token';
const COMPANY_KEY = 'hram_selected_company_id';

export function getTokens() {
  return {
    access: localStorage.getItem(ACCESS_KEY) || '',
    refresh: localStorage.getItem(REFRESH_KEY) || '',
  };
}

export function setTokens(access, refresh) {
  if (access) localStorage.setItem(ACCESS_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export function getSelectedCompanyId() {
  return localStorage.getItem(COMPANY_KEY) || '';
}

export function setSelectedCompanyId(id) {
  if (id) localStorage.setItem(COMPANY_KEY, id);
  else localStorage.removeItem(COMPANY_KEY);
}

async function tryRefresh() {
  const { refresh } = getTokens();
  if (!refresh) return null;
  try {
    const res = await fetch('/api/accounts/token/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) {
      clearTokens();
      return null;
    }
    const data = await res.json();
    if (data.access) {
      setTokens(data.access, data.refresh || refresh);
      return data.access;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiRequest(url, options = {}) {
  const { method = 'GET', body = null, auth = true } = options;

  const makeHeaders = (tokenOverride) => {
    const headers = {};
    if (body !== null && body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    const compId = getSelectedCompanyId();
    if (compId) headers['X-Company-Id'] = compId;
    if (auth) {
      const token = tokenOverride || getTokens().access;
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  };

  let res = await fetch(url, {
    method,
    headers: makeHeaders(),
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && auth && getTokens().refresh) {
    const fresh = await tryRefresh();
    if (fresh) {
      res = await fetch(url, {
        method,
        headers: makeHeaders(fresh),
        body: body ? JSON.stringify(body) : undefined,
      });
    }
  }

  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(data.detail || data.error || 'Request failed');
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  const text = await res.text();
  if (!res.ok) {
    const err = new Error(text || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return text;
}

export async function downloadAuthenticatedCsv(url, filename) {
  const { access } = getTokens();
  const compId = getSelectedCompanyId();
  const headers = {};
  if (access) headers.Authorization = `Bearer ${access}`;
  if (compId) headers['X-Company-Id'] = compId;
  const res = await fetch(url, { headers });
  const blob = await res.blob();
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(href);
}
