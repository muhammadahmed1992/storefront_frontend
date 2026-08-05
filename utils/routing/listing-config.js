/**
 * Configuration for product listing navigation — single source of truth for composition rules.
 */
import { PATH_PARAMS } from './query-params.js';
import { isCanonicalProductPath } from '../../../storefront_shared/routes/product-routes.js';

/** Primary listing context determines which slug lives in the URL path. */
export const LISTING_PRIMARY = Object.freeze({
  CATEGORY: 'category',
  BRAND: 'brand',
  PRODUCTS: 'products',
});

/** Changing any of these resets pagination to page 1. */
export const PAGE_RESET_FIELDS = Object.freeze([
  'categorySlug',
  'brandSlug',
  'search',
  'sort',
  'minPrice',
  'maxPrice',
  'onSale',
  'pageSize',
]);

/** Canonical query parameter order. */
export const LISTING_QUERY_ORDER = Object.freeze([
  'search',
  'sortBy',
  'sortDir',
  'brand',
  'category',
  'minPrice',
  'maxPrice',
  'onSale',
  'pageSize',
  'page',
  'sku',
]);

/** Whether pathname is a product listing route. */
export function isProductListingPath(pathname) {
  const path = pathname || '/';
  if (isCanonicalProductPath(path)) return false;
  if (path === '/products') return true;
  if (path.startsWith('/categories/') && path !== '/categories') return true;
  if (path.startsWith('/brands/') && path !== '/brands') return true;
  return false;
}

/** Detect primary context from pathname-derived path params. */
export function detectPrimaryFromPath(pathParams = {}) {
  if (pathParams[PATH_PARAMS.CATEGORY]) {
    return {
      primary: LISTING_PRIMARY.CATEGORY,
      categorySlug: pathParams[PATH_PARAMS.CATEGORY],
    };
  }
  if (pathParams[PATH_PARAMS.BRAND]) {
    return {
      primary: LISTING_PRIMARY.BRAND,
      brandSlug: pathParams[PATH_PARAMS.BRAND],
    };
  }
  return { primary: LISTING_PRIMARY.PRODUCTS };
}
