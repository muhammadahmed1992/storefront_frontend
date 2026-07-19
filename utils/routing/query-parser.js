/**
 * Parse URLSearchParams into typed listing state objects.
 * Accepts canonical (sortBy, sortDir, pageSize) and legacy (sort, order, limit) params.
 */
import {
  QUERY_PARAMS,
  LEGACY_QUERY_PARAMS,
  PATH_PARAMS,
  LISTING_DEFAULTS,
  DEFAULT_PAGE_SIZE,
} from './query-params.js';
import { parseSortFromParams, sortCompositeToQuery } from './sort-mapper.js';

function parseIntParam(value, fallback) {
  const n = parseInt(value || '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Parse pagination from URLSearchParams (canonical + legacy limit). */
export function parsePagination(params, defaultPageSize = DEFAULT_PAGE_SIZE) {
  const pageSize = parseIntParam(
    params.get(QUERY_PARAMS.PAGE_SIZE) || params.get(LEGACY_QUERY_PARAMS.LIMIT),
    defaultPageSize,
  );
  return {
    page: parseIntParam(params.get(QUERY_PARAMS.PAGE), 1),
    pageSize,
    limit: pageSize,
  };
}

/** Resolve category/brand slug from path params first, then legacy query params. */
function resolvePathSlugs(params, pathParams = {}) {
  return {
    categorySlug: pathParams[PATH_PARAMS.CATEGORY]
      || params.get(LEGACY_QUERY_PARAMS.CATEGORY)
      || '',
    brandSlug: pathParams[PATH_PARAMS.BRAND]
      || params.get(LEGACY_QUERY_PARAMS.BRAND)
      || '',
  };
}

/** Parse product listing query state (products / category / brand listings). */
export function parseProductListingState(params, pathParams = {}) {
  const defaults = LISTING_DEFAULTS.products;
  const { page, pageSize } = parsePagination(params, defaults.pageSize);
  const slugs = resolvePathSlugs(params, pathParams);
  const sort = parseSortFromParams(params, 'productListing');

  return {
    search: params.get(QUERY_PARAMS.SEARCH) || '',
    categorySlug: slugs.categorySlug,
    brandSlug: slugs.brandSlug,
    page,
    pageSize,
    limit: pageSize,
    sort,
    minPrice: params.get(QUERY_PARAMS.MIN_PRICE) || '',
    maxPrice: params.get(QUERY_PARAMS.MAX_PRICE) || '',
  };
}

/** Parse categories/brands index listing state. */
export function parseIndexListingState(params, kind = 'categoriesIndex', pathParams = {}) {
  const defaults = LISTING_DEFAULTS[kind] || LISTING_DEFAULTS.categoriesIndex;
  const { page, pageSize } = parsePagination(params, defaults.pageSize);
  const sort = parseSortFromParams(params, 'index');

  return {
    search: params.get(QUERY_PARAMS.SEARCH) || '',
    sort,
    page,
    pageSize,
    limit: pageSize,
  };
}

/**
 * Merge path params into URLSearchParams for unified view consumption.
 * Path segments take precedence over legacy query params.
 */
export function mergePathParams(searchParams, pathParams = {}) {
  const merged = new URLSearchParams(searchParams);

  if (pathParams[PATH_PARAMS.CATEGORY]) {
    merged.set(PATH_PARAMS.CATEGORY, pathParams[PATH_PARAMS.CATEGORY]);
  }
  if (pathParams[PATH_PARAMS.BRAND]) {
    merged.set(PATH_PARAMS.BRAND, pathParams[PATH_PARAMS.BRAND]);
  }
  if (pathParams[PATH_PARAMS.SLUG] && !merged.has(PATH_PARAMS.SLUG)) {
    merged.set(PATH_PARAMS.SLUG, pathParams[PATH_PARAMS.SLUG]);
  }
  if (pathParams[PATH_PARAMS.ID] && !merged.has(PATH_PARAMS.ID)) {
    merged.set(PATH_PARAMS.ID, pathParams[PATH_PARAMS.ID]);
  }

  return merged;
}

/** Convert product listing state to canonical navigate() query params only. */
export function productListingToParams(state, updates = {}) {
  const next = { ...state, ...updates };
  if (next.limit != null && next.pageSize == null) next.pageSize = next.limit;
  const defaults = LISTING_DEFAULTS.products;
  const params = {};

  if (next.search) params[QUERY_PARAMS.SEARCH] = next.search;
  Object.assign(params, sortCompositeToQuery(next.sort, 'productListing'));

  if (next.page > 1) params[QUERY_PARAMS.PAGE] = next.page;
  if (next.pageSize !== defaults.pageSize && next.pageSize != null) {
    params[QUERY_PARAMS.PAGE_SIZE] = next.pageSize;
  }
  if (next.minPrice) params[QUERY_PARAMS.MIN_PRICE] = next.minPrice;
  if (next.maxPrice) params[QUERY_PARAMS.MAX_PRICE] = next.maxPrice;

  return params;
}

/** Convert index listing state to canonical navigate() query params only. */
export function indexListingToParams(state, updates = {}, kind = 'categoriesIndex') {
  const defaults = LISTING_DEFAULTS[kind] || LISTING_DEFAULTS.categoriesIndex;
  const next = { ...state, ...updates };
  if (next.limit != null && next.pageSize == null) next.pageSize = next.limit;
  const params = {};

  if (next.search) params[QUERY_PARAMS.SEARCH] = next.search;
  Object.assign(params, sortCompositeToQuery(next.sort, 'index'));

  if (next.page > 1) params[QUERY_PARAMS.PAGE] = next.page;
  if (next.pageSize !== defaults.pageSize && next.pageSize != null) {
    params[QUERY_PARAMS.PAGE_SIZE] = next.pageSize;
  }

  return params;
}

/** Detect whether URL contains legacy query params that should be canonicalized. */
export function hasLegacyQueryParams(searchParams) {
  return searchParams.has(LEGACY_QUERY_PARAMS.LIMIT)
    || searchParams.has(LEGACY_QUERY_PARAMS.SORT)
    || searchParams.has(LEGACY_QUERY_PARAMS.ORDER)
    || searchParams.has(LEGACY_QUERY_PARAMS.BRAND)
    || searchParams.has(LEGACY_QUERY_PARAMS.CATEGORY);
}

/** Whether pathname uses legacy single-segment category URL (/:slug). */
export function isLegacyCategoryPath(pathname) {
  const path = pathname || '/';
  const catM = path.match(/^\/([^/]+)$/);
  if (!catM) return false;
  const seg = decodeURIComponent(catM[1]);
  const reserved = new Set([
    'products', 'brands', 'categories', 'cart', 'checkout', 'confirmation',
    'login', 'signup', 'saved', 'admin', 'product',
  ]);
  return !reserved.has(seg);
}
