/**
 * Canonical query-string builder — normalized param ordering, default omission.
 */
import {
  QUERY_PARAMS,
  LISTING_DEFAULTS,
  DEFAULT_PAGE_SIZE,
} from './query-params.js';
import { LISTING_QUERY_ORDER } from './listing-config.js';

/** Route-input keys accepted by buildRoute but never emitted in query strings. */
export const ROUTE_INPUT_KEYS = new Set([
  'view',
  'primary',
  'setPrimary',
  'slug',
  'id',
  'categorySlug',
  'brandSlug',
  'sort',
  'limit',
]);

/** Stable query param order for SEO-friendly, copy-pasteable URLs. */
export const QUERY_PARAM_ORDER = LISTING_QUERY_ORDER;

const SCHEMA_DEFAULTS = Object.freeze({
  productListing: LISTING_DEFAULTS.products,
  index: LISTING_DEFAULTS.categoriesIndex,
  product: { sortBy: null, sortDir: null, pageSize: DEFAULT_PAGE_SIZE },
});

function shouldOmitDefault(key, value, schema) {
  const defaults = SCHEMA_DEFAULTS[schema] || SCHEMA_DEFAULTS.productListing;
  if (key === QUERY_PARAMS.PAGE && Number(value) === 1) return true;
  if (key === QUERY_PARAMS.PAGE_SIZE && Number(value) === (defaults.pageSize ?? DEFAULT_PAGE_SIZE)) {
    return true;
  }
  if (key === QUERY_PARAMS.SORT_BY && value === defaults.sortBy) return true;
  if (key === QUERY_PARAMS.SORT_DIR && value === defaults.sortDir) return true;
  return false;
}

/** Build canonical query string from a params object. */
export function buildQueryString(params, options = {}) {
  const schema = options.schema || 'productListing';
  const order = options.paramOrder || QUERY_PARAM_ORDER;
  const parts = [];

  const entries = typeof params === 'object' && !(params instanceof URLSearchParams)
    ? params
    : Object.fromEntries(params.entries());

  for (const key of order) {
    const value = entries[key];
    if (value == null || value === '' || shouldOmitDefault(key, value, schema)) continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }

  for (const [key, value] of Object.entries(entries)) {
    if (!order.includes(key) && value != null && value !== ''
      && !ROUTE_INPUT_KEYS.has(key)
      && !shouldOmitDefault(key, value, schema)) {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }

  return parts.join('&');
}

/** Append query params to a base path. */
export function appendQuery(basePath, params, options = {}) {
  const q = buildQueryString(params, options);
  return q ? `${basePath}?${q}` : basePath;
}

/** Strip route-input keys from a params object. */
export function stripNonQueryParams(params) {
  const out = {};
  for (const [k, v] of Object.entries(params)) {
    if (!ROUTE_INPUT_KEYS.has(k) && v != null && v !== '') {
      out[k] = v;
    }
  }
  return out;
}
