/**
 * Canonical query-string builder — normalized param ordering, default omission.
 * Emits only UI-state params; never emits path params or legacy keys.
 */
import {
  QUERY_PARAMS,
  LEGACY_QUERY_PARAMS,
  LISTING_DEFAULTS,
  DEFAULT_PAGE_SIZE,
} from './query-params.js';

/** Params that belong in the path, never in the query string. */
export const PATH_ONLY_KEYS = new Set([
  'brand',
  'category',
  'brandSlug',
  'categorySlug',
  'slug',
  'id',
  'view',
]);

/** Legacy keys accepted on input but stripped from output. */
export const LEGACY_STRIP_KEYS = new Set([
  LEGACY_QUERY_PARAMS.LIMIT,
  LEGACY_QUERY_PARAMS.SORT,
  LEGACY_QUERY_PARAMS.ORDER,
  LEGACY_QUERY_PARAMS.BRAND,
  LEGACY_QUERY_PARAMS.CATEGORY,
  'limit',
  'sort',
  'order',
]);

/** Stable query param order for SEO-friendly, copy-pasteable URLs. */
export const QUERY_PARAM_ORDER = [
  QUERY_PARAMS.SEARCH,
  QUERY_PARAMS.SORT_BY,
  QUERY_PARAMS.SORT_DIR,
  QUERY_PARAMS.MIN_PRICE,
  QUERY_PARAMS.MAX_PRICE,
  QUERY_PARAMS.PAGE_SIZE,
  QUERY_PARAMS.PAGE,
  QUERY_PARAMS.SKU,
];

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
    ([k, v]) => !PATH_ONLY_KEYS.has(k)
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

/** Strip path-only and legacy keys from a params object. */
export function stripNonQueryParams(params = {}) {
  const out = {};
  for (const [k, v] of Object.entries(params)) {
    if (!PATH_ONLY_KEYS.has(k) && !LEGACY_STRIP_KEYS.has(k) && v != null && v !== '') {
      out[k] = v;
    }
  }
  return out;
}
