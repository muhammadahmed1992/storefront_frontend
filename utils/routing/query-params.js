/** Canonical query parameter names and listing defaults. */

export const DEFAULT_PAGE_SIZE = 12;

/** Canonical URL query keys. */
export const QUERY_PARAMS = Object.freeze({
  PAGE: 'page',
  PAGE_SIZE: 'pageSize',
  SORT_BY: 'sortBy',
  SORT_DIR: 'sortDir',
  SEARCH: 'search',
  BRAND: 'brand',
  CATEGORY: 'category',
  MIN_PRICE: 'minPrice',
  MAX_PRICE: 'maxPrice',
  ON_SALE: 'onSale',
  SKU: 'sku',
});

/** Internal path-segment keys used during parse/merge. */
export const PATH_PARAMS = Object.freeze({
  BRAND: 'brand',
  CATEGORY: 'category',
  SLUG: 'slug',
  ID: 'id',
  SKU: 'sku',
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
