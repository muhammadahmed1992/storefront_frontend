/**
 * Sort translation — UI composite keys ↔ canonical sortBy/sortDir ↔ legacy params.
 */
import { LISTING_DEFAULTS } from './query-params.js';

/** UI-facing composite sort keys used by listing controls. */
export const UI_SORT_KEYS = Object.freeze({
  NEWEST: 'newest',
  PRICE_ASC: 'price_asc',
  PRICE_DESC: 'price_desc',
  NAME_ASC: 'name_asc',
  NAME_DESC: 'name_desc',
});

const PRODUCT_SORT_MAP = Object.freeze({
  [UI_SORT_KEYS.NEWEST]: { sortBy: 'created_at', sortDir: 'desc' },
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
  if (sortBy === 'name' && sortDir === 'asc') return UI_SORT_KEYS.NAME_ASC;
  if (sortBy === 'name' && sortDir === 'desc') return UI_SORT_KEYS.NAME_DESC;
  if (sortBy === 'selling_price' && sortDir === 'asc') return UI_SORT_KEYS.PRICE_ASC;
  if (sortBy === 'selling_price' && sortDir === 'desc') return UI_SORT_KEYS.PRICE_DESC;

  return schema === 'index' ? UI_SORT_KEYS.NAME_ASC : UI_SORT_KEYS.NEWEST;
}

/** Parse sort from URL params (canonical + legacy) into UI composite key. */
export function parseSortFromParams(params, schema = 'productListing') {
  const defaults = schema === 'index'
    ? LISTING_DEFAULTS.categoriesIndex
    : LISTING_DEFAULTS.products;

  const sortBy = params.get('sortBy');
  const sortDir = params.get('sortDir');
  if (sortBy) {
    return canonicalToComposite(sortBy, sortDir || defaults.sortDir, schema);
  }

  const legacyComposite = params.get('sort');
  if (legacyComposite) {
    if (legacyComposite.includes('_') || legacyComposite === UI_SORT_KEYS.NEWEST) {
      return legacyComposite;
    }
    const legacyOrder = params.get('order') || defaults.sortDir;
    return canonicalToComposite(legacyComposite, legacyOrder, schema);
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

/** Map UI composite sort to backend API sort/order (unchanged business logic). */
export function compositeToApiSort(composite) {
  switch (composite) {
    case UI_SORT_KEYS.PRICE_ASC:
      return { sort: 'selling_price', order: 'asc' };
    case UI_SORT_KEYS.PRICE_DESC:
      return { sort: 'selling_price', order: 'desc' };
    case UI_SORT_KEYS.NAME_ASC:
      return { sort: 'name', order: 'asc' };
    case UI_SORT_KEYS.NAME_DESC:
      return { sort: 'name', order: 'desc' };
    case UI_SORT_KEYS.NEWEST:
    default:
      return { sort: 'created_at', order: 'desc' };
  }
}
