/**
 * Parse URLSearchParams into typed listing state objects.
 * Supports path-primary + query-secondary filter composition.
 */
import {
  QUERY_PARAMS,
  PATH_PARAMS,
  LISTING_DEFAULTS,
  DEFAULT_PAGE_SIZE,
} from './query-params.js';
import { LISTING_PRIMARY } from './listing-config.js';
import { parseSortFromParams, sortCompositeToQuery } from './sort-mapper.js';
import {
  parseListingContext,
  listingContextToQueryParams,
} from './listing-context.js';

function parseIntParam(value, fallback) {
  const n = parseInt(value || '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Parse pagination from URLSearchParams. */
export function parsePagination(params, defaultPageSize = DEFAULT_PAGE_SIZE) {
  const pageSize = parseIntParam(
    params.get(QUERY_PARAMS.PAGE_SIZE),
    defaultPageSize,
  );
  return {
    page: parseIntParam(params.get(QUERY_PARAMS.PAGE), 1),
    pageSize,
  };
}

/** Parse product listing query state (prefer parseListingContext). */
export function parseProductListingState(params, pathParams = {}) {
  const ctx = parseListingContext(params, pathParams);
  return {
    primary: ctx.primary,
    primarySlug: ctx.primarySlug,
    categorySlug: ctx.primary === LISTING_PRIMARY.CATEGORY ? ctx.primarySlug : ctx.filters.category,
    brandSlug: ctx.primary === LISTING_PRIMARY.BRAND ? ctx.primarySlug : ctx.filters.brand,
    search: ctx.filters.search,
    minPrice: ctx.filters.minPrice,
    maxPrice: ctx.filters.maxPrice,
    sortBy: ctx.sortBy,
    sortDir: ctx.sortDir,
    sort: parseSortFromParams(params, 'productListing'),
    page: ctx.page,
    pageSize: ctx.pageSize,
  };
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
  if (pathParams[PATH_PARAMS.SKU] && !merged.has(PATH_PARAMS.SKU)) {
    merged.set(PATH_PARAMS.SKU, pathParams[PATH_PARAMS.SKU]);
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
  const params = {};

  if (next.search) params[QUERY_PARAMS.SEARCH] = next.search;
  Object.assign(params, sortCompositeToQuery(next.sort, 'index'));

  if (next.page > 1) params[QUERY_PARAMS.PAGE] = next.page;
  if (next.pageSize !== defaults.pageSize && next.pageSize != null) {
    params[QUERY_PARAMS.PAGE_SIZE] = next.pageSize;
  }

  return params;
}

export { isProductListingPath } from './listing-config.js';
