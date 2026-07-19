/**
 * Listing-page route helpers — href generation and navigation resolution.
 */
import { Routes, VIEWS } from './routes.js';
import {
  indexListingToParams,
  parseIndexListingState,
  parseProductListingState,
  productListingToParams,
} from './query-parser.js';

/** Build href for a product listing page (products / category / brand). */
export function buildProductListingHref(ctx, updates = {}) {
  const state = { ...ctx, ...updates };
  const params = productListingToParams(state, {});

  if (state.brandSlug && !state.categorySlug) {
    return Routes.brandListing(state.brandSlug, params);
  }
  if (state.categorySlug) {
    return Routes.categoryListing(state.categorySlug, params);
  }
  return Routes.products(params);
}

/** Build pagination href for product listing. */
export function buildProductListingPageHref(ctx, page) {
  return buildProductListingHref(ctx, { page });
}

/** Resolve view + params for product listing navigation. */
export function resolveProductListingNavigation(ctx, updates = {}) {
  const state = { ...ctx, ...updates };
  const params = productListingToParams(state, {});

  if (state.brandSlug && !state.categorySlug) {
    return { view: VIEWS.BRANDS, params: { brand: state.brandSlug, ...params } };
  }
  if (state.categorySlug) {
    return { view: VIEWS.CATEGORY, params: { category: state.categorySlug, ...params } };
  }
  return { view: VIEWS.PRODUCTS, params };
}

/** Parse product listing context from URLSearchParams + optional path params. */
export function createProductListingContext(params, pathParams = {}) {
  const state = parseProductListingState(params, pathParams);
  return {
    search: state.search,
    categorySlug: state.categorySlug,
    brandSlug: state.brandSlug,
    page: state.page,
    pageSize: state.pageSize,
    limit: state.pageSize,
    sort: state.sort,
    minPrice: state.minPrice,
    maxPrice: state.maxPrice,
    offset: (state.page - 1) * state.pageSize,
  };
}

/** Build href for categories/brands index listing. */
export function buildIndexListingHref(view, state, updates = {}) {
  const kind = view === VIEWS.CATEGORIES ? 'categoriesIndex' : 'brandsIndex';
  const params = indexListingToParams(state, updates, kind);
  return view === VIEWS.CATEGORIES ? Routes.categoryIndex(params) : Routes.brandIndex(params);
}

/** Build pagination href for index listing. */
export function buildIndexListingPageHref(view, state, page) {
  return buildIndexListingHref(view, state, { page });
}

/** Resolve view + params for index listing navigation. */
export function resolveIndexListingNavigation(view, state, updates = {}) {
  const kind = view === VIEWS.CATEGORIES ? 'categoriesIndex' : 'brandsIndex';
  return {
    view,
    params: indexListingToParams(state, updates, kind),
  };
}

/** Create index listing context from URLSearchParams. */
export function createIndexListingContext(params, kind = 'categoriesIndex', pathParams = {}) {
  return parseIndexListingState(params, kind, pathParams);
}
