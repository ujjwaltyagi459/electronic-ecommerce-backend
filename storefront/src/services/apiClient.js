import { env } from '../config/env';

const ACCESS_TOKEN_KEY = 'bhoomimart_customer_access_token';
const REFRESH_TOKEN_KEY = 'bhoomimart_customer_refresh_token';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', errors = null, data = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = errors;
    this.data = data;
  }
}

export const customerTokens = {
  getAccess() {
    try { return localStorage.getItem(ACCESS_TOKEN_KEY); } catch { return null; }
  },
  getRefresh() {
    try { return localStorage.getItem(REFRESH_TOKEN_KEY); } catch { return null; }
  },
  set({ accessToken, refreshToken } = {}) {
    try {
      if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    } catch { /* ignore storage quota errors */ }
  },
  clear() {
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch { /* ignore */ }
  },
};

function buildUrl(path, query) {
  const clean = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${env.apiBaseUrl}${clean}`);
  if (query && typeof query === 'object') {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    });
  }
  return url.toString();
}

let refreshPromise = null;

async function refreshCustomerToken() {
  if (refreshPromise) return refreshPromise;
  const refreshToken = customerTokens.getRefresh();
  refreshPromise = (async () => {
    try {
      const res = await fetch(buildUrl('/auth/refresh-token'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });
      if (!res.ok) {
        customerTokens.clear();
        return null;
      }
      const payload = await res.json();
      if (payload?.accessToken) {
        customerTokens.set({
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
        });
        return payload.accessToken;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export const apiClient = {
  baseUrl: env.apiBaseUrl,
  tokens: customerTokens,

  async request(path, { method = 'GET', body, query, auth = false, retry = true, headers = {} } = {}) {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const finalHeaders = { ...headers };

    if (!isFormData && body !== undefined && !finalHeaders['Content-Type']) {
      finalHeaders['Content-Type'] = 'application/json';
    }

    if (auth) {
      const token = customerTokens.getAccess();
      if (token) finalHeaders.Authorization = `Bearer ${token}`;
    }

    let response;
    try {
      response = await fetch(buildUrl(path, query), {
        method,
        credentials: 'include',
        headers: finalHeaders,
        body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      });
    } catch (networkErr) {
      throw new ApiError(
        `Backend unavailable at ${env.apiBaseUrl}. Start the backend server on port 5000.`,
        { status: 0, code: 'BACKEND_UNAVAILABLE', errors: [networkErr?.message] }
      );
    }

    if (response.status === 401 && auth && retry) {
      const newAccess = await refreshCustomerToken();
      if (newAccess) {
        return apiClient.request(path, { method, body, query, auth, retry: false, headers });
      }
    }

    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : null;

    if (!response.ok || payload?.status === 'error') {
      throw new ApiError(
        payload?.message || `Request failed (${response.status})`,
        {
          status: response.status,
          code: response.status === 401 ? 'UNAUTHORIZED' : 'API_ERROR',
          errors: payload?.errors || null,
          data: payload,
        }
      );
    }

    return payload;
  },
};
