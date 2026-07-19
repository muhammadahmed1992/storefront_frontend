/**
 * Canonical query-string builder — normalized param ordering, default omission.
 */
import {
  QUERY_PARAMS,
  LEGACY_QUERY_PARAMS,
  LISTING_DEFAULTS,
  DEFAULT_PAGE_SIZE,
} from './query-params.js';
import { LISTING_QUERY_ORDER } from './listing-config.js';

/** Keys used for path routing input — stripped before query emission. */
export const ROUTE_INPUT_KEYS = new Set([
  'brandSlug',
  'categorySlug',
  'slug',
  'id',
  'view',
  'primary',
  'setPrimary',
]);

/** Legacy keys accepted on input but never emitted. */
export const LEGACY_STRIP_KEYS = new Set([
  LEGACY_QUERY_PARAMS.LIMIT,
  LEGACY_QUERY_PARAMS.SORT,
  LEGACY_QUERY_PARAMS.ORDER,
  'limit',
  'sort',
  'order',
]);

/** Stable query param order for SEO-friendly, copy-pasteable URLs. */
export const QUERY_PARAM_ORDER = LISTING_QUERY_ORDER;

const SCHEMA_DEFAULTS = {
  productListing: LISTING_DEFAULTS.products,
  index: LISTING_DEFAULTS.categoriesIndex,
  product: { sortBy: null, sortDir: null, pageSize: DEFAULT_PAGE_SIZE },
};

function shouldOmit(key, value, schema) {
  if (value == null || value === '') return true;

  const defaults = SCHEMA_DEFAULTS[schema] || SCHEMA_DEFAULTS.productListing;

  if (key === QUERY_PARAMS.PAGE && Number(value) <= 1) return true;
  if (key === QUERY_PARAMS.PAGE_SIZE && Number(value) === (defaults.pageSize ?? DEFAULT_PAGE_SIZE)) {
    return true;
  }
  if (key === QUERY_PARAMS.SORT_BY && value === defaults.sortBy) return true;
  if (key === QUERY_PARAMS.SORT_DIR && value === defaults.sortDir) return true;

  return false;
}

/**
 * Build a query string from normalized params (canonical keys only).
 */
export function buildQueryString(params = {}, options = {}) {
  const schema = options.schema || 'productListing';
  const order = options.paramOrder || QUERY_PARAM_ORDER;
  const sp = new URLSearchParams();

  const entries = Object.entries(params).filter(
    ([k, v]) => !ROUTE_INPUT_KEYS.has(k)
      && !LEGACY_STRIP_KEYS.has(k)
      && !shouldOmit(k, v, schema),
  );

  const byKey = Object.fromEntries(entries);

  for (const key of order) {
    if (byKey[key] != null && byKey[key] !== '') {
      sp.set(key, String(byKey[key]));
    }
  }

  for (const [key, value] of entries) {
    if (!order.includes(key) && value != null && value !== '') {
      sp.set(key, String(value));
    }
  }

  return sp.toString();
}

/** Append query string to a path. */
export function appendQuery(path, params = {}, options = {}) {
  const q = buildQueryString(params, options);
  return q ? `${path}?${q}` : path;
}

/** Strip route-input and legacy keys from a params object. */
export function stripNonQueryParams(params = {}) {
  const out = {};
  for (const [k, v] of Object.entries(params)) {
    if (!ROUTE_INPUT_KEYS.has(k) && !LEGACY_STRIP_KEYS.has(k) && v != null && v !== '') {
      out[k] = v;
    }
  }
  return out;
}
