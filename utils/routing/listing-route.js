/**
 * Listing-page route helpers — href generation and navigation resolution.
 */
import {
  Routes,
  VIEWS,
  brandListingPath,
  categoryListingPath,
} from './routes.js';
import { appendQuery } from './query-builder.js';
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

/** Parse product listing context from URLSearchParams (includes path-derived category/brand). */
export function createProductListingContext(params) {
  const state = parseProductListingState(params);
  return {
    search: state.search,
    categorySlug: state.categorySlug,
    brandSlug: state.brandSlug,
    page: state.page,
    limit: state.limit,
    sort: state.sort,
    minPrice: state.minPrice,
    maxPrice: state.maxPrice,
    offset: (state.page - 1) * state.limit,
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
export function createIndexListingContext(params, kind = 'categoriesIndex') {
  return parseIndexListingState(params, kind);
}

/** @deprecated Use Routes.categoryListing — kept for breadcrumb base path helpers. */
export { categoryListingPath, brandListingPath, appendQuery };
