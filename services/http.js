/**
 * services/http.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Configured Axios instance used by all resource services.
 *
 * Features
 *   • Base URL read from `window.__APP_CONFIG__.apiBaseUrl`
 *     (fallback: <meta name="api-base-url">, then localhost:5113)
 *   • Request interceptor — injects Authorization header when a JWT is stored
 *   • Response interceptor — unwraps the standard { data, meta } envelope, so
 *       callers receive the payload directly (e.g. array of categories)
 *   • Error interceptor — normalises server errors into a single ApiError class
 *
 * Usage (in a service file):
 *   import http from './http.js';
 *   const categories = await http.get('/api/categories');
 *   // → directly returns body.data from the backend envelope
 */

import axios from 'axios';

// ── base URL ──────────────────────────────────────────────────────────────────
const appConfigBaseUrl = window?.__APP_CONFIG__?.apiBaseUrl;
const metaTag = document.querySelector('meta[name="api-base-url"]');
export const BASE_URL = (appConfigBaseUrl || metaTag?.content || 'http://localhost:3000').replace(/\/$/, '');

// ── custom error class ────────────────────────────────────────────────────────
export class ApiError extends Error {
  /**
   * @param {string}   message  - first message from the API
   * @param {number}   status   - HTTP status code
   * @param {string[]} messages - all server messages
   * @param {any}      body     - raw response body
   */
  constructor(message, status, messages = [], body = null) {
    super(message);
    this.name     = 'ApiError';
    this.status   = status;
    this.messages = messages;
    this.body     = body;
  }
}

// ── axios instance ─────────────────────────────────────────────────────────────
const http = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

function tenantDomainHeader() {
  const host = window.location.hostname || 'localhost';
  return host.split(':')[0].toLowerCase();
}

// ── request interceptor — JWT + tenant domain ─────────────────────────────────
http.interceptors.request.use(config => {
  const token = localStorage.getItem('pharma_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers['x-tenant-domain'] = tenantDomainHeader();
  return config;
});

/**
 * GET with full paginated envelope — use for list endpoints that return meta.pagination.
 * Does not pass through the data-only response interceptor.
 */
export async function fetchPaginated(path, params = {}) {
  const token = localStorage.getItem('pharma_token');
  const headers = {
    'Content-Type': 'application/json',
    'x-tenant-domain': tenantDomainHeader(),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const cleanParams = { ...params };
  Object.keys(cleanParams).forEach(
    (k) => (cleanParams[k] == null || cleanParams[k] === '') && delete cleanParams[k],
  );

  const response = await axios.get(path, {
    baseURL: BASE_URL,
    params: cleanParams,
    headers,
    withCredentials: true,
    timeout: 15_000,
  });

  const body = response.data ?? {};
  return {
    data: Array.isArray(body.data) ? body.data : [],
    pagination: body.meta?.pagination ?? null,
  };
}

// ── response interceptor — unwrap envelope & normalise errors ─────────────────
http.interceptors.response.use(
  response => {
    // Backend returns: { success, statusCode, data, meta }
    // 204 No Content → return null
    if (response.status === 204) return null;
    return response.data?.data !== undefined ? response.data.data : response.data;
  },

  error => {
    if (error.response) {
      const { status, data } = error.response;
      const validation = data?.meta?.validationObject;
      const messages = Array.isArray(validation) && validation.length
        ? validation
        : data?.meta?.messages ?? [data?.message ?? 'An error occurred'];
      if (status === 401 && localStorage.getItem('pharma_token')) {
        localStorage.removeItem('pharma_token');
        localStorage.removeItem('spa_auth_user');
        window.dispatchEvent(new CustomEvent('auth:changed', { detail: { user: null } }));
      }
      if (status === 403 && /not enabled/i.test(String(messages[0] || ''))) {
        import('../utils/tenant-features.js')
          .then(({ refreshTenantFeatures }) => refreshTenantFeatures({ force: true }))
          .catch(() => {});
      }
      throw new ApiError(messages[0], status, messages, data);
    }

    // Network error / timeout
    if (error.request) {
      throw new ApiError('No response from server — check your connection.', 0);
    }

    throw new ApiError(error.message, 0);
  }
);

export default http;
