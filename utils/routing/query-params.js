/** Canonical query parameter names and listing defaults. */

export const DEFAULT_PAGE_SIZE = 12;

/** Canonical URL query keys — use these when building URLs. */
export const QUERY_PARAMS = Object.freeze({
  PAGE: 'page',
  PAGE_SIZE: 'pageSize',
  SORT_BY: 'sortBy',
  SORT_DIR: 'sortDir',
  SEARCH: 'search',
  MIN_PRICE: 'minPrice',
  MAX_PRICE: 'maxPrice',
  SKU: 'sku',
});

/** Legacy query keys — parsed for backward compatibility, never emitted. */
export const LEGACY_QUERY_PARAMS = Object.freeze({
  LIMIT: 'limit',
  SORT: 'sort',
  ORDER: 'order',
  BRAND: 'brand',
  CATEGORY: 'category',
});

/** Internal path-segment keys (never appear in query strings). */
export const PATH_PARAMS = Object.freeze({
  BRAND: 'brand',
  CATEGORY: 'category',
  SLUG: 'slug',
  ID: 'id',
});

export const LISTING_DEFAULTS = Object.freeze({
  products: {
    sortBy: 'created_at',
    sortDir: 'desc',
    pageSize: DEFAULT_PAGE_SIZE,
  },
  categoriesIndex: {
    sortBy: 'name',
    sortDir: 'asc',
    pageSize: DEFAULT_PAGE_SIZE,
  },
  brandsIndex: {
    sortBy: 'name',
    sortDir: 'asc',
    pageSize: DEFAULT_PAGE_SIZE,
  },
});
