/**
 * Unified navigation API — single entry point for route generation and history navigation.
 */
export { navigate, replace, silentReplace, renderCurrent } from '../../components/spa-router.js';
export { normalizePathname, parseRoute } from '../../components/spa-router.js';
export {
  Routes,
  buildRoute,
  buildCanonicalUrl,
  VIEWS,
  QUERY_PARAMS,
  LEGACY_QUERY_PARAMS,
  RESERVED_SEGMENTS,
  isSpaPath,
  categoryListingPath,
  brandListingPath,
  productDetailPath,
  parsePath,
} from './routes.js';
export {
  buildQueryString,
  appendQuery,
  QUERY_PARAM_ORDER,
} from './query-builder.js';
export {
  parseProductListingState,
  parseIndexListingState,
  parsePagination,
  mergePathParams,
  productListingToParams,
  indexListingToParams,
  hasLegacyQueryParams,
  isLegacyCategoryPath,
  isProductListingPath,
} from './query-parser.js';
export {
  compositeToApiSort,
  compositeToCanonical,
  parseSortFromParams,
  sortCompositeToQuery,
  UI_SORT_KEYS,
} from './sort-mapper.js';
export {
  LISTING_PRIMARY,
  PAGE_RESET_FIELDS,
  LISTING_QUERY_ORDER,
} from './listing-config.js';
export {
  parseListingContext,
  mergeListingContext,
  listingContextToHref,
  listingContextToNavigation,
  getCategorySlug,
  getBrandSlug,
  getSortComposite,
  createEmptyListingContext,
  createListingContextFromProduct,
  shouldResetListingPage,
} from './listing-context.js';
export {
  mergeListingState,
  composeListingNavigation,
  composeListingHref,
  buildListingBreadcrumbs,
  renderBreadcrumbsHtml,
  shouldResetPage,
} from './listing-compose.js';
export {
  buildProductListingHref,
  buildProductListingPageHref,
  resolveProductListingNavigation,
  createProductListingContext,
  parseProductListingContext,
  buildIndexListingHref,
  buildIndexListingPageHref,
  resolveIndexListingNavigation,
  createIndexListingContext,
  isProductListingNavigateView,
  isListingNavigateView,
  resolveListingNavigationFromLocation,
  resolveListingNavigationFromParams,
  resolveListingNavigateTarget,
} from './listing-route.js';

import { navigate, normalizePathname } from '../../components/spa-router.js';
import { parsePath, Routes } from './routes.js';
import { mergePathParams, isProductListingPath } from './query-parser.js';
import { QUERY_PARAMS } from './query-params.js';
import { LISTING_PRIMARY } from './listing-config.js';
import {
  createEmptyListingContext,
  listingContextToHref,
} from './listing-context.js';
import {
  resolveProductListingNavigation,
  resolveIndexListingNavigation,
  createProductListingContext,
  buildProductListingHref,
} from './listing-route.js';

/** Parse ListingContext from current route params + pathname. */
export function createProductListingContextFromParams(params) {
  const path = normalizePathname(window.location.pathname);
  const { pathParams } = parsePath(path);
  return createProductListingContext(params, pathParams);
}

/** Navigate to a product listing — views pass intent, routing composes URL. */
export function goToProductListing(ctx, updates = {}) {
  const { view, params } = resolveProductListingNavigation(ctx, updates);
  return navigate(view, params);
}

/** Navigate to categories or brands index listing. */
export function goToIndexListing(view, state, updates = {}) {
  const resolved = resolveIndexListingNavigation(view, state, updates);
  return navigate(resolved.view, resolved.params);
}

/** Build listing context from current browser location. */
export function getListingContextFromLocation() {
  const u = new URL(window.location.href);
  const path = normalizePathname(u.pathname);
  const { pathParams } = parsePath(path);
  const merged = mergePathParams(u.searchParams, pathParams);
  return createProductListingContext(merged, pathParams);
}

/** Search within current listing context when on a product listing route. */
export function goToSearch(query) {
  const path = normalizePathname(window.location.pathname);
  if (isProductListingPath(path)) {
    const ctx = getListingContextFromLocation();
    return goToProductListing(ctx, { search: query || '' });
  }
  return navigate('products', query ? { [QUERY_PARAMS.SEARCH]: query } : {});
}

/** Build href that clears all product listing filters. */
export function buildClearProductListingFiltersHref() {
  return listingContextToHref(createEmptyListingContext());
}

/** Clear all product listing filters. */
export function clearProductListingFilters(ctx) {
  return goToProductListing(ctx, {
    primary: LISTING_PRIMARY.PRODUCTS,
    category: '',
    brand: '',
    filters: { search: '', minPrice: '', maxPrice: '' },
  });
}

/** Legacy SPA shorthand — prefer Routes.* or compose helpers. */
export const SPA = {
  home: () => Routes.home(),
  products: (params = {}) => Routes.products(params),
  category: (slug, params = {}) => Routes.categoryListing(slug, params),
  brand: (slug, params = {}) => Routes.brandListing(slug, params),
  product: (params = {}) => Routes.product(params),
  categories: (params = {}) => Routes.categoryIndex(params),
  brands: (params = {}) => Routes.brandIndex(params),
};
