/**
 * Canonical query-string builder — normalized param ordering, default omission.
 */
import { QUERY_PARAMS, LISTING_DEFAULTS, DEFAULT_PAGE_SIZE } from './query-params.js';

/** Stable query param order for SEO-friendly, copy-pasteable URLs. */
export const QUERY_PARAM_ORDER = [
  QUERY_PARAMS.SEARCH,
  QUERY_PARAMS.SORT,
  QUERY_PARAMS.ORDER,
  QUERY_PARAMS.BRAND,
  QUERY_PARAMS.CATEGORY,
  QUERY_PARAMS.MIN_PRICE,
  QUERY_PARAMS.MAX_PRICE,
  QUERY_PARAMS.LIMIT,
  QUERY_PARAMS.PAGE,
  QUERY_PARAMS.SKU,
];

const SCHEMA_DEFAULTS = {
  productListing: LISTING_DEFAULTS.products,
  index: LISTING_DEFAULTS.categoriesIndex,
  product: { sort: null, pageSize: DEFAULT_PAGE_SIZE },
};

function shouldOmit(key, value, schema) {
  if (value == null || value === '') return true;

  const defaults = SCHEMA_DEFAULTS[schema] || SCHEMA_DEFAULTS.productListing;

  if (key === QUERY_PARAMS.PAGE && Number(value) <= 1) return true;
  if (key === QUERY_PARAMS.LIMIT && Number(value) === (defaults.pageSize ?? DEFAULT_PAGE_SIZE)) return true;
  if (key === QUERY_PARAMS.SORT && (value === defaults.sort || value === 'newest' && defaults.sort === 'newest')) {
    return true;
  }
  if (key === QUERY_PARAMS.SORT && schema === 'index' && value === 'name_asc' && defaults.sort === 'name_asc') {
    return true;
  }

  return false;
}

/**
 * Build a query string from a params object.
 * @param {Record<string, unknown>} params
 * @param {{ schema?: 'productListing'|'index'|'product', paramOrder?: string[] }} options
 */
export function buildQueryString(params = {}, options = {}) {
  const schema = options.schema || 'productListing';
  const order = options.paramOrder || QUERY_PARAM_ORDER;
  const sp = new URLSearchParams();

  const entries = Object.entries(params).filter(
    ([k, v]) => k !== 'view' && !shouldOmit(k, v, schema),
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
