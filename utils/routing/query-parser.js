/**
 * Parse URLSearchParams into typed listing state objects.
 * Supports path-primary + query-secondary filter composition.
 */
import {
  QUERY_PARAMS,
  LEGACY_QUERY_PARAMS,
  PATH_PARAMS,
  LISTING_DEFAULTS,
  DEFAULT_PAGE_SIZE,
} from './query-params.js';
import { LISTING_PRIMARY, detectPrimaryFromPath } from './listing-config.js';
import { parseSortFromParams, sortCompositeToQuery } from './sort-mapper.js';
import {
  parseListingContext,
  listingContextToViewState,
  listingContextToQueryParams,
} from './listing-context.js';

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

/** Parse product listing query state (legacy flat shape — prefer parseListingContext). */
export function parseProductListingState(params, pathParams = {}) {
  return listingContextToViewState(parseListingContext(params, pathParams));
}

/** Parse categories/brands index listing state. */
export function parseIndexListingState(params, kind = 'categoriesIndex') {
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

/** Merge path params into URLSearchParams for unified view consumption. */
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

/** Convert listing state to canonical query params (respects primary composition). */
export function productListingToParams(state) {
  if (state.filters && state.primary) {
    return listingContextToQueryParams(state);
  }

  const defaults = LISTING_DEFAULTS.products;
  const primary = state.primary || LISTING_PRIMARY.PRODUCTS;
  const params = {};

  if (state.search) params[QUERY_PARAMS.SEARCH] = state.search;
  Object.assign(params, sortCompositeToQuery(state.sort, 'productListing'));

  if (state.page > 1) params[QUERY_PARAMS.PAGE] = state.page;
  if (state.pageSize !== defaults.pageSize && state.pageSize != null) {
    params[QUERY_PARAMS.PAGE_SIZE] = state.pageSize;
  }
  if (state.minPrice) params[QUERY_PARAMS.MIN_PRICE] = state.minPrice;
  if (state.maxPrice) params[QUERY_PARAMS.MAX_PRICE] = state.maxPrice;

  if (primary === LISTING_PRIMARY.CATEGORY && state.brandSlug) {
    params[QUERY_PARAMS.BRAND] = state.brandSlug;
  } else if (primary === LISTING_PRIMARY.BRAND && state.categorySlug) {
    params[QUERY_PARAMS.CATEGORY] = state.categorySlug;
  } else if (primary === LISTING_PRIMARY.PRODUCTS) {
    if (state.categorySlug) params[QUERY_PARAMS.CATEGORY] = state.categorySlug;
    if (state.brandSlug) params[QUERY_PARAMS.BRAND] = state.brandSlug;
  }

  return params;
}

/** Convert index listing state to canonical navigate() query params. */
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

/** Detect legacy query params. */
export function hasLegacyQueryParams(searchParams) {
  return searchParams.has(LEGACY_QUERY_PARAMS.LIMIT)
    || searchParams.has(LEGACY_QUERY_PARAMS.SORT)
    || searchParams.has(LEGACY_QUERY_PARAMS.ORDER);
}

/** Whether pathname uses legacy single-segment category URL. */
export { isLegacyCategoryPath, isProductListingPath } from './listing-config.js';
