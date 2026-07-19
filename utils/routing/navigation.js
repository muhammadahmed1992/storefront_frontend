/**
 * Unified navigation API — single entry point for route generation and history navigation.
 */
export { navigate, replace, silentReplace, renderCurrent } from '../../components/spa-router.js';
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
} from './query-parser.js';
export {
  compositeToApiSort,
  compositeToCanonical,
  parseSortFromParams,
  sortCompositeToQuery,
  UI_SORT_KEYS,
} from './sort-mapper.js';
export {
  buildProductListingHref,
  buildProductListingPageHref,
  resolveProductListingNavigation,
  createProductListingContext,
  buildIndexListingHref,
  buildIndexListingPageHref,
  resolveIndexListingNavigation,
  createIndexListingContext,
} from './listing-route.js';
import { navigate } from '../../components/spa-router.js';
import { Routes } from './routes.js';
import {
  resolveProductListingNavigation,
  resolveIndexListingNavigation,
} from './listing-route.js';
import { QUERY_PARAMS } from './query-params.js';

/** Navigate to a product listing (products / category / brand). */
export function goToProductListing(ctx, updates = {}) {
  const { view, params } = resolveProductListingNavigation(ctx, updates);
  return navigate(view, params);
}

/** Navigate to categories or brands index listing. */
export function goToIndexListing(view, state, updates = {}) {
  const resolved = resolveIndexListingNavigation(view, state, updates);
  return navigate(resolved.view, resolved.params);
}

/** Navigate to product search results. */
export function goToSearch(query) {
  return navigate('products', query ? { [QUERY_PARAMS.SEARCH]: query } : {});
}

/** Legacy SPA shorthand — prefer Routes.* for href generation. */
export const SPA = {
  home: () => Routes.home(),
  products: (params = {}) => Routes.products(params),
  category: (slug, params = {}) => Routes.categoryListing(slug, params),
  brand: (slug, params = {}) => Routes.brandListing(slug, params),
  product: (params = {}) => Routes.product(params),
  categories: (params = {}) => Routes.categoryIndex(params),
  brands: (params = {}) => Routes.brandIndex(params),
};
