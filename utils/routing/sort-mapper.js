/**
 * Sort translation — UI composite keys ↔ canonical sortBy/sortDir.
 */
import { LISTING_DEFAULTS } from './query-params.js';

/** UI-facing composite sort keys used by listing controls. */
export const UI_SORT_KEYS = Object.freeze({
  NEWEST: 'newest',
  POPULAR: 'popular',
  PRICE_ASC: 'price_asc',
  PRICE_DESC: 'price_desc',
  NAME_ASC: 'name_asc',
  NAME_DESC: 'name_desc',
});

const PRODUCT_SORT_MAP = Object.freeze({
  [UI_SORT_KEYS.NEWEST]: { sortBy: 'created_at', sortDir: 'desc' },
  [UI_SORT_KEYS.POPULAR]: { sortBy: 'sales_count', sortDir: 'desc' },
  [UI_SORT_KEYS.PRICE_ASC]: { sortBy: 'selling_price', sortDir: 'asc' },
  [UI_SORT_KEYS.PRICE_DESC]: { sortBy: 'selling_price', sortDir: 'desc' },
  [UI_SORT_KEYS.NAME_ASC]: { sortBy: 'name', sortDir: 'asc' },
  [UI_SORT_KEYS.NAME_DESC]: { sortBy: 'name', sortDir: 'desc' },
});

const INDEX_SORT_MAP = Object.freeze({
  [UI_SORT_KEYS.NAME_ASC]: { sortBy: 'name', sortDir: 'asc' },
  [UI_SORT_KEYS.NAME_DESC]: { sortBy: 'name', sortDir: 'desc' },
  [UI_SORT_KEYS.NEWEST]: { sortBy: 'created_at', sortDir: 'desc' },
});

function getSortMap(schema) {
  return schema === 'index' ? INDEX_SORT_MAP : PRODUCT_SORT_MAP;
}

export function compositeToCanonical(composite, schema = 'productListing') {
  const map = getSortMap(schema);
  return map[composite] || map[UI_SORT_KEYS.NEWEST] || PRODUCT_SORT_MAP[UI_SORT_KEYS.NEWEST];
}

export function canonicalToComposite(sortBy, sortDir, schema = 'productListing') {
  const map = getSortMap(schema);
  const match = Object.entries(map).find(
    ([, v]) => v.sortBy === sortBy && v.sortDir === sortDir,
  );
  if (match) return match[0];

  if (sortBy === 'created_at' && sortDir === 'desc') return UI_SORT_KEYS.NEWEST;
  if (sortBy === 'newest' && sortDir === 'desc') return UI_SORT_KEYS.NEWEST;
  if (sortBy === 'sales_count' && sortDir === 'desc') return UI_SORT_KEYS.POPULAR;
  if (sortBy === 'name' && sortDir === 'asc') return UI_SORT_KEYS.NAME_ASC;
  if (sortBy === 'name' && sortDir === 'desc') return UI_SORT_KEYS.NAME_DESC;
  if (sortBy === 'selling_price' && sortDir === 'asc') return UI_SORT_KEYS.PRICE_ASC;
  if (sortBy === 'selling_price' && sortDir === 'desc') return UI_SORT_KEYS.PRICE_DESC;
  if (sortBy === 'display_order' && sortDir === 'asc') return UI_SORT_KEYS.NAME_ASC;

  return schema === 'index' ? UI_SORT_KEYS.NAME_ASC : UI_SORT_KEYS.NEWEST;
}

/** Parse sort from canonical URL params into UI composite key. */
export function parseSortFromParams(params, schema = 'productListing') {
  const defaults = schema === 'index'
    ? LISTING_DEFAULTS.categoriesIndex
    : LISTING_DEFAULTS.products;

  const sortBy = params.get('sortBy');
  const sortDir = params.get('sortDir');
  if (sortBy) {
    if (sortBy === 'newest') return UI_SORT_KEYS.NEWEST;
    if (sortBy === 'sales_count') {
      return canonicalToComposite('sales_count', sortDir || 'desc', schema);
    }
    return canonicalToComposite(sortBy, sortDir || defaults.sortDir, schema);
  }

  return schema === 'index' ? UI_SORT_KEYS.NAME_ASC : UI_SORT_KEYS.NEWEST;
}

/** Build canonical sort query entries from UI composite key (omits defaults). */
export function sortCompositeToQuery(composite, schema = 'productListing') {
  const defaults = schema === 'index'
    ? LISTING_DEFAULTS.categoriesIndex
    : LISTING_DEFAULTS.products;
  const { sortBy, sortDir } = compositeToCanonical(composite, schema);
  const out = {};

  if (sortBy !== defaults.sortBy || sortDir !== defaults.sortDir) {
    out.sortBy = sortBy;
    out.sortDir = sortDir;
  }

  return out;
}
