/**
 * Parse URLSearchParams into typed listing state objects.
 */
import { QUERY_PARAMS, LISTING_DEFAULTS, DEFAULT_PAGE_SIZE } from './query-params.js';

function parseIntParam(value, fallback) {
  const n = parseInt(value || '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Parse pagination from URLSearchParams. */
export function parsePagination(params, defaultPageSize = DEFAULT_PAGE_SIZE) {
  return {
    page: parseIntParam(params.get(QUERY_PARAMS.PAGE), 1),
    limit: parseIntParam(params.get(QUERY_PARAMS.LIMIT), defaultPageSize),
  };
}

/** Parse product listing query state (products / category / brand listings). */
export function parseProductListingState(params) {
  const defaults = LISTING_DEFAULTS.products;
  const { page, limit } = parsePagination(params, defaults.pageSize);

  return {
    search: params.get(QUERY_PARAMS.SEARCH) || '',
    categorySlug: params.get(QUERY_PARAMS.CATEGORY) || '',
    brandSlug: params.get(QUERY_PARAMS.BRAND) || '',
    page,
    limit,
    sort: params.get(QUERY_PARAMS.SORT) || defaults.sort,
    order: params.get(QUERY_PARAMS.ORDER) || '',
    minPrice: params.get(QUERY_PARAMS.MIN_PRICE) || '',
    maxPrice: params.get(QUERY_PARAMS.MAX_PRICE) || '',
  };
}

/** Parse categories/brands index listing state. */
export function parseIndexListingState(params, kind = 'categoriesIndex') {
  const defaults = LISTING_DEFAULTS[kind] || LISTING_DEFAULTS.categoriesIndex;
  const { page, limit } = parsePagination(params, defaults.pageSize);

  return {
    search: params.get(QUERY_PARAMS.SEARCH) || '',
    sort: params.get(QUERY_PARAMS.SORT) || defaults.sort,
    page,
    limit,
  };
}

/** Merge path params (from parsePath) into URLSearchParams for a unified params object. */
export function mergePathParams(searchParams, pathParams = {}) {
  const merged = new URLSearchParams(searchParams);
  if (pathParams.category && !merged.has(QUERY_PARAMS.CATEGORY)) {
    merged.set(QUERY_PARAMS.CATEGORY, pathParams.category);
  }
  if (pathParams.brand && !merged.has(QUERY_PARAMS.BRAND)) {
    merged.set(QUERY_PARAMS.BRAND, pathParams.brand);
  }
  if (pathParams.slug && !merged.has('slug')) merged.set('slug', pathParams.slug);
  if (pathParams.id && !merged.has('id')) merged.set('id', pathParams.id);
  return merged;
}

/** Convert listing state back to navigate() params (omits defaults). */
export function productListingToParams(state, updates = {}) {
  const next = { ...state, ...updates };
  const params = {};

  if (next.search) params[QUERY_PARAMS.SEARCH] = next.search;
  if (next.sort && next.sort !== LISTING_DEFAULTS.products.sort) params[QUERY_PARAMS.SORT] = next.sort;
  if (next.order) params[QUERY_PARAMS.ORDER] = next.order;
  if (next.page > 1) params[QUERY_PARAMS.PAGE] = next.page;
  if (next.limit !== LISTING_DEFAULTS.products.pageSize) params[QUERY_PARAMS.LIMIT] = next.limit;
  if (next.minPrice) params[QUERY_PARAMS.MIN_PRICE] = next.minPrice;
  if (next.maxPrice) params[QUERY_PARAMS.MAX_PRICE] = next.maxPrice;
  if (next.brandSlug) params[QUERY_PARAMS.BRAND] = next.brandSlug;

  if (next.page === 1) delete params[QUERY_PARAMS.PAGE];
  if (next.sort === LISTING_DEFAULTS.products.sort || !next.sort) delete params[QUERY_PARAMS.SORT];

  return params;
}

/** Convert index listing state to navigate() params. */
export function indexListingToParams(state, updates = {}, kind = 'categoriesIndex') {
  const defaults = LISTING_DEFAULTS[kind] || LISTING_DEFAULTS.categoriesIndex;
  const next = { ...state, ...updates };
  const params = {};

  if (next.search) params[QUERY_PARAMS.SEARCH] = next.search;
  if (next.sort && next.sort !== defaults.sort) params[QUERY_PARAMS.SORT] = next.sort;
  if (next.page > 1) params[QUERY_PARAMS.PAGE] = next.page;
  if (next.limit !== defaults.pageSize) params[QUERY_PARAMS.LIMIT] = next.limit;

  return params;
}
