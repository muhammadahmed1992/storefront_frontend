/**
 * ListingContext — single source of truth for resource-oriented product listing state.
 *
 * Path = what the user is browsing (primary resource).
 * Query = how they are browsing it (filters, sort, pagination).
 */
import {
  QUERY_PARAMS,
  LISTING_DEFAULTS,
  DEFAULT_PAGE_SIZE,
} from './query-params.js';
import { LISTING_PRIMARY } from './listing-config.js';
import { resolveCategorySlug } from '../category-slug.js';
import {
  parseSortFromParams,
  compositeToCanonical,
  canonicalToComposite,
  sortCompositeToQuery,
} from './sort-mapper.js';
import { buildQueryString } from './query-builder.js';
import {
  categoryListingPath,
  brandListingPath,
  VIEWS,
} from './routes.js';

/** @typedef {'products'|'category'|'brand'} ListingPrimary */

/**
 * @typedef {Object} ListingFilters
 * @property {string} [category]
 * @property {string} [brand]
 * @property {string} [search]
 * @property {string} [minPrice]
 * @property {string} [maxPrice]
 * @property {string} [onSale]
 */

/**
 * @typedef {Object} ListingContext
 * @property {ListingPrimary} primary
 * @property {string} [primarySlug]
 * @property {ListingFilters} filters
 * @property {string} [sortBy]
 * @property {'asc'|'desc'} [sortDir]
 * @property {number} page
 * @property {number} pageSize
 */

const EMPTY_FILTERS = Object.freeze({
  category: '',
  brand: '',
  search: '',
  minPrice: '',
  maxPrice: '',
  onSale: '',
});

/** Default listing context (products hub). */
export function createEmptyListingContext() {
  const defaults = LISTING_DEFAULTS.products;
  return {
    primary: LISTING_PRIMARY.PRODUCTS,
    primarySlug: '',
    filters: { ...EMPTY_FILTERS },
    sortBy: defaults.sortBy,
    sortDir: defaults.sortDir,
    page: 1,
    pageSize: defaults.pageSize,
  };
}

function parseIntParam(value, fallback) {
  const n = parseInt(value || '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Resolve primary + slugs from pathname path params. */
function primaryFromPathParams(pathParams = {}) {
  if (pathParams.category) {
    return {
      primary: LISTING_PRIMARY.CATEGORY,
      primarySlug: pathParams.category,
    };
  }
  if (pathParams.brand) {
    return {
      primary: LISTING_PRIMARY.BRAND,
      primarySlug: pathParams.brand,
    };
  }
  return { primary: LISTING_PRIMARY.PRODUCTS, primarySlug: '' };
}

/**
 * When /products has both category and brand in query, first param in URL wins.
 */
export function resolvePrimaryFromProductsQuery(searchParams) {
  const hasCat = searchParams.has(QUERY_PARAMS.CATEGORY);
  const hasBrand = searchParams.has(QUERY_PARAMS.BRAND);

  if (!hasCat && !hasBrand) {
    return { primary: LISTING_PRIMARY.PRODUCTS, primarySlug: '' };
  }
  if (hasCat && !hasBrand) {
    return {
      primary: LISTING_PRIMARY.CATEGORY,
      primarySlug: searchParams.get(QUERY_PARAMS.CATEGORY) || '',
    };
  }
  if (hasBrand && !hasCat) {
    return {
      primary: LISTING_PRIMARY.BRAND,
      primarySlug: searchParams.get(QUERY_PARAMS.BRAND) || '',
    };
  }

  const raw = searchParams.toString();
  const catIdx = raw.indexOf(`${QUERY_PARAMS.CATEGORY}=`);
  const brandIdx = raw.indexOf(`${QUERY_PARAMS.BRAND}=`);

  if (catIdx >= 0 && (brandIdx < 0 || catIdx < brandIdx)) {
    return {
      primary: LISTING_PRIMARY.CATEGORY,
      primarySlug: searchParams.get(QUERY_PARAMS.CATEGORY) || '',
    };
  }
  return {
    primary: LISTING_PRIMARY.BRAND,
    primarySlug: searchParams.get(QUERY_PARAMS.BRAND) || '',
  };
}

/** Parse URL + path params into ListingContext. */
export function parseListingContext(params, pathParams = {}) {
  const defaults = LISTING_DEFAULTS.products;
  const pathPrimary = primaryFromPathParams(pathParams);
  const onProductsPath = pathPrimary.primary === LISTING_PRIMARY.PRODUCTS
    && !pathParams.category
    && !pathParams.brand;

  let primary = pathPrimary.primary;
  let primarySlug = pathPrimary.primarySlug;

  if (onProductsPath && (params.has(QUERY_PARAMS.CATEGORY) || params.has(QUERY_PARAMS.BRAND))) {
    const resolved = resolvePrimaryFromProductsQuery(params);
    primary = resolved.primary;
    primarySlug = resolved.primarySlug;
  }

  const queryCategory = params.get(QUERY_PARAMS.CATEGORY) || '';
  const queryBrand = params.get(QUERY_PARAMS.BRAND) || '';
  const filters = { ...EMPTY_FILTERS };

  if (primary === LISTING_PRIMARY.CATEGORY) {
    filters.brand = queryBrand;
  } else if (primary === LISTING_PRIMARY.BRAND) {
    filters.category = queryCategory;
  } else {
    filters.category = queryCategory;
    filters.brand = queryBrand;
  }

  filters.search = params.get(QUERY_PARAMS.SEARCH) || '';
  filters.minPrice = params.get(QUERY_PARAMS.MIN_PRICE) || '';
  filters.maxPrice = params.get(QUERY_PARAMS.MAX_PRICE) || '';
  if (params.get(QUERY_PARAMS.ON_SALE) === 'true') {
    filters.onSale = 'true';
  }

  const sortComposite = parseSortFromParams(params, 'productListing');
  const { sortBy, sortDir } = compositeToCanonical(sortComposite, 'productListing');
  const pageSize = parseIntParam(
    params.get(QUERY_PARAMS.PAGE_SIZE),
    defaults.pageSize,
  );

  return {
    primary,
    primarySlug,
    filters,
    sortBy,
    sortDir,
    page: parseIntParam(params.get(QUERY_PARAMS.PAGE), 1),
    pageSize,
  };
}

/** Effective category slug (path or secondary filter). */
export function getCategorySlug(ctx) {
  if (ctx.primary === LISTING_PRIMARY.CATEGORY) {
    return ctx.primarySlug || ctx.filters?.category || '';
  }
  return ctx.filters?.category || '';
}

/** Effective brand slug (path or secondary filter). */
export function getBrandSlug(ctx) {
  if (ctx.primary === LISTING_PRIMARY.BRAND) {
    return ctx.primarySlug || ctx.filters?.brand || '';
  }
  return ctx.filters?.brand || '';
}

/** UI composite sort key for select controls. */
export function getSortComposite(ctx) {
  return canonicalToComposite(ctx.sortBy, ctx.sortDir, 'productListing');
}

/** Normalize view intent updates into ListingContext partial. */
function normalizeUpdates(updates = {}) {
  const out = { ...updates };

  if ('categorySlug' in updates && !('category' in updates)) {
    out.category = updates.categorySlug;
  }
  if ('brandSlug' in updates && !('brand' in updates)) {
    out.brand = updates.brandSlug;
  }
  if ('search' in updates && !('filters' in updates)) {
    out.filters = { ...(out.filters || {}), search: updates.search };
    delete out.search;
  }
  if ('minPrice' in updates || 'maxPrice' in updates || 'onSale' in updates) {
    out.filters = {
      ...(out.filters || {}),
      ...(updates.minPrice !== undefined ? { minPrice: updates.minPrice } : {}),
      ...(updates.maxPrice !== undefined ? { maxPrice: updates.maxPrice } : {}),
      ...(updates.onSale !== undefined ? { onSale: updates.onSale ? 'true' : '' } : {}),
    };
    delete out.minPrice;
    delete out.maxPrice;
    delete out.onSale;
  }
  if ('sort' in updates && !('sortBy' in updates)) {
    const { sortBy, sortDir } = compositeToCanonical(updates.sort, 'productListing');
    out.sortBy = sortBy;
    out.sortDir = sortDir;
    delete out.sort;
  }
  if ('primarySlug' in updates && updates.primary && !updates.category && !updates.brand) {
    if (updates.primary === LISTING_PRIMARY.CATEGORY) out.category = updates.primarySlug;
    if (updates.primary === LISTING_PRIMARY.BRAND) out.brand = updates.primarySlug;
  }

  return out;
}

function resolvePrimaryAfterUpdate(current, normalized) {
  if (normalized.primary) return normalized.primary;

  const categoryIntent = 'category' in normalized || normalized.filters?.category !== undefined;
  const brandIntent = 'brand' in normalized || normalized.filters?.brand !== undefined;
  const nextCategory = normalized.category ?? normalized.filters?.category ?? getCategorySlug(current);
  const nextBrand = normalized.brand ?? normalized.filters?.brand ?? getBrandSlug(current);

  if (current.primary === LISTING_PRIMARY.CATEGORY) {
    if (brandIntent && !categoryIntent) return LISTING_PRIMARY.CATEGORY;
    if (categoryIntent && nextCategory) return LISTING_PRIMARY.CATEGORY;
    return LISTING_PRIMARY.CATEGORY;
  }

  if (current.primary === LISTING_PRIMARY.BRAND) {
    if (categoryIntent && !brandIntent) return LISTING_PRIMARY.BRAND;
    if (brandIntent && nextBrand) return LISTING_PRIMARY.BRAND;
    return LISTING_PRIMARY.BRAND;
  }

  if (categoryIntent && nextCategory) return LISTING_PRIMARY.CATEGORY;
  if (brandIntent && nextBrand) return LISTING_PRIMARY.BRAND;
  return LISTING_PRIMARY.PRODUCTS;
}

function applyResourcePlacement(ctx, normalized) {
  const next = {
    ...ctx,
    filters: { ...ctx.filters },
  };

  next.primary = resolvePrimaryAfterUpdate(ctx, normalized);

  const categoryVal = normalized.category ?? normalized.filters?.category;
  const brandVal = normalized.brand ?? normalized.filters?.brand;

  if (categoryVal === '' || categoryVal === null) {
    if (next.primary === LISTING_PRIMARY.CATEGORY) {
      next.primary = LISTING_PRIMARY.PRODUCTS;
      next.primarySlug = '';
    }
    next.filters.category = '';
  } else if (categoryVal !== undefined) {
    if (next.primary === LISTING_PRIMARY.CATEGORY) {
      next.primarySlug = categoryVal;
      next.filters.category = '';
    } else {
      next.filters.category = categoryVal;
    }
  }

  if (brandVal === '' || brandVal === null) {
    if (next.primary === LISTING_PRIMARY.BRAND) {
      next.primary = LISTING_PRIMARY.PRODUCTS;
      next.primarySlug = '';
    }
    next.filters.brand = '';
  } else if (brandVal !== undefined) {
    if (next.primary === LISTING_PRIMARY.BRAND) {
      next.primarySlug = brandVal;
      next.filters.brand = '';
    } else {
      next.filters.brand = brandVal;
    }
  }

  if (next.primary === LISTING_PRIMARY.CATEGORY && next.primarySlug) {
    next.filters.category = '';
  } else if (next.primary === LISTING_PRIMARY.CATEGORY && !next.primarySlug && categoryVal) {
    next.primarySlug = categoryVal;
    next.filters.category = '';
  }

  if (next.primary === LISTING_PRIMARY.BRAND && next.primarySlug) {
    next.filters.brand = '';
  } else if (next.primary === LISTING_PRIMARY.BRAND && !next.primarySlug && brandVal) {
    next.primarySlug = brandVal;
    next.filters.brand = '';
  }

  if (next.primary === LISTING_PRIMARY.PRODUCTS) {
    next.primarySlug = '';
  }

  if (normalized.filters) {
    for (const [key, value] of Object.entries(normalized.filters)) {
      if (value === '' || value === null) next.filters[key] = '';
      else if (value !== undefined) next.filters[key] = value;
    }
  }

  if (normalized.sortBy !== undefined) next.sortBy = normalized.sortBy;
  if (normalized.sortDir !== undefined) next.sortDir = normalized.sortDir;

  if (normalized.pageSize != null) next.pageSize = normalized.pageSize;
  if (normalized.page != null) next.page = normalized.page;

  if (normalized.primary === LISTING_PRIMARY.PRODUCTS) {
    next.primary = LISTING_PRIMARY.PRODUCTS;
    next.primarySlug = '';
    if (normalized.category === '' || normalized.category === null) next.filters.category = '';
    if (normalized.brand === '' || normalized.brand === null) next.filters.brand = '';
  }

  return next;
}

/** Whether updates should reset pagination (page-only changes excluded). */
export function shouldResetListingPage(updates) {
  const normalized = normalizeUpdates(updates);
  if (!normalized || typeof normalized !== 'object') return false;
  const keys = Object.keys(normalized);
  if (keys.length === 1 && keys[0] === 'page') return false;

  const resetKeys = [
    'category', 'brand', 'categorySlug', 'brandSlug', 'sort', 'sortBy', 'sortDir',
    'pageSize', 'primary', 'primarySlug', 'filters', 'search', 'minPrice', 'maxPrice', 'onSale',
  ];
  return resetKeys.some((k) => k in normalized);
}

/** Merge intent updates into ListingContext. */
export function mergeListingContext(current, updates = {}) {
  const normalized = normalizeUpdates(updates);
  let next = applyResourcePlacement(current, normalized);

  if (shouldResetListingPage(updates)) {
    next.page = 1;
  } else if ('page' in normalized) {
    next.page = normalized.page;
  }

  return next;
}

/** Build canonical query params from ListingContext (secondary state only). */
export function listingContextToQueryParams(ctx) {
  const defaults = LISTING_DEFAULTS.products;
  const params = {};
  const { filters } = ctx;

  if (filters.search) params[QUERY_PARAMS.SEARCH] = filters.search;

  const sortComposite = canonicalToComposite(ctx.sortBy, ctx.sortDir, 'productListing');
  Object.assign(params, sortCompositeToQuery(sortComposite, 'productListing'));

  if (ctx.primary === LISTING_PRIMARY.CATEGORY && filters.brand) {
    params[QUERY_PARAMS.BRAND] = filters.brand;
  } else if (ctx.primary === LISTING_PRIMARY.BRAND && filters.category) {
    params[QUERY_PARAMS.CATEGORY] = filters.category;
  }

  if (ctx.page > 1) params[QUERY_PARAMS.PAGE] = ctx.page;
  if (ctx.pageSize !== defaults.pageSize && ctx.pageSize != null) {
    params[QUERY_PARAMS.PAGE_SIZE] = ctx.pageSize;
  }
  if (filters.minPrice) params[QUERY_PARAMS.MIN_PRICE] = filters.minPrice;
  if (filters.maxPrice) params[QUERY_PARAMS.MAX_PRICE] = filters.maxPrice;
  if (filters.onSale === 'true') params[QUERY_PARAMS.ON_SALE] = 'true';

  return params;
}

/** Build resource-oriented path from ListingContext. */
export function listingContextToPath(ctx) {
  if (ctx.primary === LISTING_PRIMARY.CATEGORY && ctx.primarySlug) {
    return categoryListingPath(ctx.primarySlug);
  }
  if (ctx.primary === LISTING_PRIMARY.BRAND && ctx.primarySlug) {
    return brandListingPath(ctx.primarySlug);
  }
  return '/products';
}

/** Build canonical href from ListingContext. */
export function listingContextToHref(ctx) {
  const path = listingContextToPath(ctx);
  const query = buildQueryString(listingContextToQueryParams(ctx), { schema: 'productListing' });
  return query ? `${path}?${query}` : path;
}

/** Map ListingContext to spa-router navigate() view + params. */
export function listingContextToNavigation(ctx) {
  const queryParams = listingContextToQueryParams(ctx);
  const routeParams = { ...queryParams };

  if (ctx.primary === LISTING_PRIMARY.CATEGORY && ctx.primarySlug) {
    routeParams.category = ctx.primarySlug;
    return { view: VIEWS.CATEGORY, params: routeParams };
  }
  if (ctx.primary === LISTING_PRIMARY.BRAND && ctx.primarySlug) {
    routeParams.brand = ctx.primarySlug;
    return { view: VIEWS.BRANDS, params: routeParams };
  }
  return { view: VIEWS.PRODUCTS, params: routeParams };
}

/** View-layer helpers (API fetch, display). */
export function listingContextToViewState(ctx) {
  return {
    primary: ctx.primary,
    primarySlug: ctx.primarySlug,
    filters: { ...ctx.filters },
    categorySlug: getCategorySlug(ctx),
    brandSlug: getBrandSlug(ctx),
    search: ctx.filters.search || '',
    minPrice: ctx.filters.minPrice || '',
    maxPrice: ctx.filters.maxPrice || '',
    onSale: ctx.filters.onSale || '',
    sortBy: ctx.sortBy,
    sortDir: ctx.sortDir,
    sort: getSortComposite(ctx),
    page: ctx.page,
    pageSize: ctx.pageSize,
    offset: (ctx.page - 1) * ctx.pageSize,
  };
}

/** Build ListingContext from product metadata (breadcrumbs, cross-links). */
export function createListingContextFromProduct(product, pathCategorySlug = '') {
  const catSlug = resolveCategorySlug(product, pathCategorySlug);
  const brandSlug = product.brandSlug || product.brand_slug || '';
  const defaults = LISTING_DEFAULTS.products;

  if (catSlug) {
    return {
      primary: LISTING_PRIMARY.CATEGORY,
      primarySlug: catSlug,
      filters: { ...EMPTY_FILTERS, brand: brandSlug },
      sortBy: defaults.sortBy,
      sortDir: defaults.sortDir,
      page: 1,
      pageSize: defaults.pageSize,
    };
  }
  if (brandSlug) {
    return {
      primary: LISTING_PRIMARY.BRAND,
      primarySlug: brandSlug,
      filters: { ...EMPTY_FILTERS },
      sortBy: defaults.sortBy,
      sortDir: defaults.sortDir,
      page: 1,
      pageSize: defaults.pageSize,
    };
  }
  return createEmptyListingContext();
}
