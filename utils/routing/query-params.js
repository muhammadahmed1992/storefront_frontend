/** Canonical query parameter names and listing defaults. */

export const DEFAULT_PAGE_SIZE = 12;

export const QUERY_PARAMS = Object.freeze({
  PAGE: 'page',
  LIMIT: 'limit',
  SORT: 'sort',
  ORDER: 'order',
  SEARCH: 'search',
  MIN_PRICE: 'minPrice',
  MAX_PRICE: 'maxPrice',
  BRAND: 'brand',
  CATEGORY: 'category',
  SKU: 'sku',
});

export const LISTING_DEFAULTS = Object.freeze({
  products: { sort: 'newest', pageSize: DEFAULT_PAGE_SIZE },
  categoriesIndex: { sort: 'name_asc', pageSize: DEFAULT_PAGE_SIZE },
  brandsIndex: { sort: 'name_asc', pageSize: DEFAULT_PAGE_SIZE },
});
