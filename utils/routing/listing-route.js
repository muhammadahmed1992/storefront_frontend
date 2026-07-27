/**
 * Listing-page route helpers — thin facade over ListingContext.
 */
import { LISTING_PRIMARY } from './listing-config.js';
import {
  mergeListingContext,
  listingContextToHref,
  listingContextToNavigation,
  parseListingContext,
  createListingContextFromProduct,
  createEmptyListingContext,
  getCategorySlug,
  getBrandSlug,
  getSortComposite,
} from './listing-context.js';
import {
  buildListingBreadcrumbs,
  renderBreadcrumbsHtml,
} from './listing-compose.js';
import {
  parseIndexListingState,
  indexListingToParams,
  mergePathParams,
} from './query-parser.js';
import { VIEWS, Routes, buildRoute, parsePath } from './routes.js';

/** Build path params from navigate() view — only the primary resource belongs in the path. */
function pathParamsFromNavigateView(view, extraParams = {}) {
  const pathParams = {};
  if (view === VIEWS.CATEGORY || view === 'category') {
    const slug = extraParams.category || extraParams.categorySlug;
    if (slug) pathParams.category = slug;
  } else if (view === VIEWS.BRANDS || view === 'brand') {
    const slug = extraParams.brand || extraParams.brandSlug;
    if (slug) pathParams.brand = slug;
  }
  return pathParams;
}

/** Whether navigate() should resolve a product listing through ListingContext. */
export function isProductListingNavigateView(view, extraParams = {}) {
  if (view === VIEWS.PRODUCTS || view === 'products') return true;
  if (view === VIEWS.CATEGORY || view === 'category') return true;
  if (view === VIEWS.BRANDS || view === 'brand') {
    return Boolean(extraParams.brand || extraParams.brandSlug);
  }
  return false;
}

/** @deprecated Use isProductListingNavigateView */
export function isListingNavigateView(view) {
  return view === VIEWS.PRODUCTS || view === VIEWS.CATEGORY || view === VIEWS.BRANDS || view === 'brand';
}

/** URL → ListingContext → navigation target (for anchor clicks). */
export function resolveListingNavigationFromLocation(pathname, searchParams) {
  const { pathParams } = parsePath(pathname || '/');
  const merged = mergePathParams(searchParams, pathParams);
  const ctx = parseListingContext(merged, pathParams);
  return listingContextToNavigation(ctx);
}

/** Flat route params → ListingContext → navigation target (for navigate()). */
export function resolveListingNavigationFromParams(extraParams = {}, view = VIEWS.PRODUCTS) {
  const pathParams = pathParamsFromNavigateView(view, extraParams);

  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(extraParams)) {
    if (value != null && value !== '') sp.set(key, String(value));
  }

  const ctx = parseListingContext(sp, pathParams);
  return listingContextToNavigation(ctx);
}

/** Single pipeline: navigation target + canonical URL via buildRoute(). */
export function resolveListingNavigateTarget(view, extraParams = {}) {
  const target = isProductListingNavigateView(view, extraParams)
    ? resolveListingNavigationFromParams(extraParams, view)
    : { view, params: extraParams };

  return {
    view: target.view,
    params: target.params,
    url: buildRoute(target.view, target.params),
  };
}

/** Build href for a product listing page. */
export function buildProductListingHref(ctx, updates = {}) {
  const next = mergeListingContext(ctx, updates);
  return listingContextToHref(next);
}

/** Build pagination href — only page changes, no filter reset. */
export function buildProductListingPageHref(ctx, page) {
  return buildProductListingHref(ctx, { page });
}

/** Resolve view + params for product listing navigation. */
export function resolveProductListingNavigation(ctx, updates = {}) {
  const next = mergeListingContext(ctx, updates);
  return listingContextToNavigation(next);
}

/** Parse ListingContext from URLSearchParams + path params. */
export function createProductListingContext(params, pathParams = {}) {
  return parseListingContext(params, pathParams);
}

/** Return raw ListingContext (preferred for new code). */
export function parseProductListingContext(params, pathParams = {}) {
  return parseListingContext(params, pathParams);
}

/** Build href for categories/brands index listing. */
export function buildIndexListingHref(view, state, updates = {}) {
  const kind = view === VIEWS.CATEGORIES ? 'categoriesIndex' : 'brandsIndex';
  const params = indexListingToParams(state, updates, kind);
  return view === VIEWS.CATEGORIES ? Routes.categoryIndex(params) : Routes.brandIndex(params);
}

export function buildIndexListingPageHref(view, state, page) {
  return buildIndexListingHref(view, state, { page });
}

export function resolveIndexListingNavigation(view, state, updates = {}) {
  const kind = view === VIEWS.CATEGORIES ? 'categoriesIndex' : 'brandsIndex';
  return { view, params: indexListingToParams(state, updates, kind) };
}

export function createIndexListingContext(params, kind = 'categoriesIndex') {
  return parseIndexListingState(params, kind);
}

export {
  createListingContextFromProduct,
  createEmptyListingContext,
  parseListingContext,
  getCategorySlug,
  getBrandSlug,
  getSortComposite,
  mergeListingContext,
  listingContextToHref,
  buildListingBreadcrumbs,
  renderBreadcrumbsHtml,
};
