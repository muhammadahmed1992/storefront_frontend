/**
 * Single source of truth for storefront route paths and views.
 */
import { QUERY_PARAMS, PATH_PARAMS } from './query-params.js';
import { buildQueryString, stripNonQueryParams, ROUTE_INPUT_KEYS } from './query-builder.js';
import { sortCompositeToQuery } from './sort-mapper.js';
import {
  parseListingContext,
  listingContextToHref,
} from './listing-context.js';
import { isProductListingPath } from './listing-config.js';

export { QUERY_PARAMS, LEGACY_QUERY_PARAMS, LISTING_DEFAULTS, DEFAULT_PAGE_SIZE } from './query-params.js';

export const VIEWS = Object.freeze({
  HOME: 'home',
  PRODUCTS: 'products',
  PRODUCT: 'product',
  CATEGORIES: 'categories',
  CATEGORY: 'category',
  BRANDS: 'brands',
  CART: 'cart',
  CHECKOUT: 'checkout',
  CONFIRMATION: 'confirmation',
  LOGIN: 'login',
  SIGNUP: 'signup',
  SAVED: 'saved',
  ADMIN: 'admin',
});

/** Segments that cannot be used as category/product slugs. */
export const RESERVED_SEGMENTS = new Set([
  'products', 'brands', 'categories', 'cart', 'checkout', 'confirmation',
  'login', 'signup', 'saved', 'admin', 'product',
]);

const enc = (s) => encodeURIComponent(String(s));

/* ─── Path builders ─────────────────────────────────────────────── */

export function categoryListingPath(categorySlug) {
  if (!categorySlug || RESERVED_SEGMENTS.has(categorySlug)) return '/products';
  return `/categories/${enc(categorySlug)}`;
}

export function brandListingPath(brandSlug) {
  if (!brandSlug) return '/brands';
  return `/brands/${enc(brandSlug)}`;
}

export function productDetailPath(categorySlug, productSlug, query = {}) {
  if (productSlug && categorySlug && !RESERVED_SEGMENTS.has(categorySlug)) {
    const base = `/${enc(categorySlug)}/${enc(productSlug)}`;
    const q = buildQueryString(query, { schema: 'product' });
    return q ? `${base}?${q}` : base;
  }
  if (productSlug) return `/product/${enc(productSlug)}`;
  return '/products';
}

export function legacyProductPath(slugOrId) {
  return `/product/${enc(String(slugOrId))}`;
}

/** Build query params for product listing routes with path/query composition. */
function buildListingQuery(extra, pathSlot = {}) {
  const {
    category, brand, categorySlug, brandSlug,
    view: _v, primary: _p, setPrimary: _s, slug: _sl, id: _id,
    sort, limit, pageSize,
    ...rest
  } = extra;

  const normalized = stripNonQueryParams(rest);

  if (sort && !normalized.sortBy) {
    Object.assign(normalized, sortCompositeToQuery(sort, 'productListing'));
  }
  const size = pageSize ?? limit;
  if (size != null && normalized.pageSize == null) normalized.pageSize = size;

  if (pathSlot.category) {
    const secondaryBrand = brand || brandSlug;
    if (secondaryBrand) normalized[QUERY_PARAMS.BRAND] = secondaryBrand;
  } else if (pathSlot.brand) {
    const secondaryCategory = category || categorySlug;
    if (secondaryCategory) normalized[QUERY_PARAMS.CATEGORY] = secondaryCategory;
  } else {
    const cat = category || categorySlug;
    const br = brand || brandSlug;
    if (cat) normalized[QUERY_PARAMS.CATEGORY] = cat;
    if (br) normalized[QUERY_PARAMS.BRAND] = br;
  }

  for (const key of ROUTE_INPUT_KEYS) {
    delete normalized[key];
  }

  return normalized;
}

/* ─── buildRoute — canonical URL generator ──────────────────────── */

export function buildRoute(view, extra = {}) {
  if (view === VIEWS.HOME) return '/';
  if (view === VIEWS.CART) return '/cart';
  if (view === VIEWS.CHECKOUT) return '/checkout';
  if (view === VIEWS.CONFIRMATION) return '/confirmation';
  if (view === VIEWS.LOGIN) return '/login';
  if (view === VIEWS.SIGNUP) return '/signup';
  if (view === VIEWS.SAVED) return '/saved';
  if (view === VIEWS.ADMIN) return '/admin';

  if (view === VIEWS.CATEGORIES) {
    const qParams = buildListingQuery(extra, {});
    const q = buildQueryString(qParams, { schema: 'index' });
    return q ? `/categories?${q}` : '/categories';
  }

  if (view === VIEWS.BRANDS || view === 'brand') {
    const brand = extra[PATH_PARAMS.BRAND] || extra.brand || extra.brandSlug || '';
    const schema = brand ? 'productListing' : 'index';
    if (!brand) {
      const qParams = buildListingQuery(extra, {});
      const q = buildQueryString(qParams, { schema: 'index' });
      return q ? `/brands?${q}` : '/brands';
    }
    const qParams = buildListingQuery(extra, { brand: true });
    const q = buildQueryString(qParams, { schema: 'productListing' });
    return q ? `${brandListingPath(brand)}?${q}` : brandListingPath(brand);
  }

  if (view === VIEWS.PRODUCTS) {
    const qParams = buildListingQuery(extra, {});
    const q = buildQueryString(qParams, { schema: 'productListing' });
    return q ? `/products?${q}` : '/products';
  }

  if (view === VIEWS.CATEGORY) {
    const category = extra[PATH_PARAMS.CATEGORY] || extra.category || extra.categorySlug;
    if (!category || RESERVED_SEGMENTS.has(category)) return '/products';
    const qParams = buildListingQuery(extra, { category: true });
    const q = buildQueryString(qParams, { schema: 'productListing' });
    const base = categoryListingPath(category);
    return q ? `${base}?${q}` : base;
  }

  if (view === VIEWS.PRODUCT) {
    const { slug, id, category, sku } = extra;
    const query = sku ? { [QUERY_PARAMS.SKU]: sku } : {};
    if (slug && category && !RESERVED_SEGMENTS.has(category)) {
      return productDetailPath(category, slug, query);
    }
    if (slug) return legacyProductPath(slug);
    if (id) return legacyProductPath(String(id));
    return '/products';
  }

  return '/';
}

/* ─── parsePath — pathname → { view, pathParams } ───────────────── */

export function parsePath(pathname) {
  const path = pathname || '/';

  if (path === '/') return { view: VIEWS.HOME, pathParams: {} };
  if (path === '/products') return { view: VIEWS.PRODUCTS, pathParams: {} };
  if (path === '/categories') return { view: VIEWS.CATEGORIES, pathParams: {} };
  if (path === '/brands') return { view: VIEWS.BRANDS, pathParams: {} };
  if (path === '/cart') return { view: VIEWS.CART, pathParams: {} };
  if (path === '/checkout') return { view: VIEWS.CHECKOUT, pathParams: {} };
  if (path === '/confirmation') return { view: VIEWS.CONFIRMATION, pathParams: {} };
  if (path === '/login') return { view: VIEWS.LOGIN, pathParams: {} };
  if (path === '/signup') return { view: VIEWS.SIGNUP, pathParams: {} };
  if (path === '/saved') return { view: VIEWS.SAVED, pathParams: {} };
  if (path === '/admin' || path.startsWith('/admin/')) {
    return { view: VIEWS.ADMIN, pathParams: {} };
  }

  const brandsM = path.match(/^\/brands\/([^/]+)$/);
  if (brandsM) {
    return {
      view: VIEWS.PRODUCTS,
      pathParams: { [PATH_PARAMS.BRAND]: decodeURIComponent(brandsM[1]) },
    };
  }

  const catListingM = path.match(/^\/categories\/([^/]+)$/);
  if (catListingM) {
    return {
      view: VIEWS.PRODUCTS,
      pathParams: { [PATH_PARAMS.CATEGORY]: decodeURIComponent(catListingM[1]) },
    };
  }

  const legacyM = path.match(/^\/product\/(.+)$/);
  if (legacyM) {
    const seg = decodeURIComponent(legacyM[1]);
    return {
      view: VIEWS.PRODUCT,
      pathParams: /^\d+$/.test(seg)
        ? { [PATH_PARAMS.ID]: seg }
        : { [PATH_PARAMS.SLUG]: seg },
    };
  }

  const catProdM = path.match(/^\/([^/]+)\/([^/]+)$/);
  if (catProdM) {
    const catSeg = decodeURIComponent(catProdM[1]);
    const prodSeg = decodeURIComponent(catProdM[2]);
    if (!RESERVED_SEGMENTS.has(catSeg)) {
      return {
        view: VIEWS.PRODUCT,
        pathParams: { [PATH_PARAMS.CATEGORY]: catSeg, [PATH_PARAMS.SLUG]: prodSeg },
      };
    }
  }

  const catM = path.match(/^\/([^/]+)$/);
  if (catM) {
    const catSeg = decodeURIComponent(catM[1]);
    if (!RESERVED_SEGMENTS.has(catSeg)) {
      return {
        view: VIEWS.PRODUCTS,
        pathParams: { [PATH_PARAMS.CATEGORY]: catSeg },
      };
    }
  }

  return { view: VIEWS.HOME, pathParams: {} };
}

function mergePathParamsForCanonical(searchParams, pathParams = {}) {
  const merged = new URLSearchParams(searchParams);
  if (pathParams[PATH_PARAMS.CATEGORY]) {
    merged.set(PATH_PARAMS.CATEGORY, pathParams[PATH_PARAMS.CATEGORY]);
  }
  if (pathParams[PATH_PARAMS.BRAND]) {
    merged.set(PATH_PARAMS.BRAND, pathParams[PATH_PARAMS.BRAND]);
  }
  return merged;
}

/** Build canonical URL from current location (resource-oriented upgrade). */
export function buildCanonicalUrl(pathname, searchParams, pathParams = {}) {
  const path = pathname || '/';
  const { view } = parsePath(path);

  if (isProductListingPath(path) || view === VIEWS.PRODUCTS) {
    const merged = mergePathParamsForCanonical(searchParams, pathParams);
    const normalizedPathParams = {
      category: pathParams[PATH_PARAMS.CATEGORY] || pathParams.category || '',
      brand: pathParams[PATH_PARAMS.BRAND] || pathParams.brand || '',
    };
    const ctx = parseListingContext(merged, normalizedPathParams);
    return listingContextToHref(ctx);
  }

  const merged = new URLSearchParams(searchParams);

  if (pathParams[PATH_PARAMS.CATEGORY]) {
    merged.set(PATH_PARAMS.CATEGORY, pathParams[PATH_PARAMS.CATEGORY]);
  }
  if (pathParams[PATH_PARAMS.BRAND]) {
    merged.set(PATH_PARAMS.BRAND, pathParams[PATH_PARAMS.BRAND]);
  }

  const entries = Object.fromEntries(merged.entries());

  if (view === VIEWS.CATEGORIES) {
    return buildRoute(VIEWS.CATEGORIES, entries);
  }

  if (view === VIEWS.BRANDS) {
    return buildRoute(VIEWS.BRANDS, entries);
  }

  if (view === VIEWS.PRODUCT) {
    return buildRoute(VIEWS.PRODUCT, {
      category: pathParams[PATH_PARAMS.CATEGORY] || entries.category,
      slug: pathParams[PATH_PARAMS.SLUG] || entries.slug,
      id: pathParams[PATH_PARAMS.ID] || entries.id,
      sku: entries[QUERY_PARAMS.SKU] || entries.sku,
    });
  }

  return buildRoute(view, entries);
}

/* ─── Routes shorthand (href generation) ────────────────────────── */

export const Routes = {
  home: () => buildRoute(VIEWS.HOME),
  products: (params = {}) => buildRoute(VIEWS.PRODUCTS, params),
  categoryIndex: (params = {}) => buildRoute(VIEWS.CATEGORIES, params),
  categoryListing: (slug, params = {}) => buildRoute(VIEWS.CATEGORY, { category: slug, ...params }),
  brandIndex: (params = {}) => buildRoute(VIEWS.BRANDS, params),
  brandListing: (slug, params = {}) => buildRoute(VIEWS.BRANDS, { brand: slug, ...params }),
  product: (params = {}) => buildRoute(VIEWS.PRODUCT, params),
  productFromCatalog: (p, extra = {}) => {
    const catSlug = p.categorySlug || p.category_slug || '';
    const slug = p.slug || String(p.id || '');
    if (slug && catSlug) return buildRoute(VIEWS.PRODUCT, { category: catSlug, slug, ...extra });
    if (slug) return legacyProductPath(slug);
    return legacyProductPath(p.id);
  },
  cart: () => buildRoute(VIEWS.CART),
  checkout: () => buildRoute(VIEWS.CHECKOUT),
  login: () => buildRoute(VIEWS.LOGIN),
  signup: () => buildRoute(VIEWS.SIGNUP),
  saved: () => buildRoute(VIEWS.SAVED),
  admin: () => buildRoute(VIEWS.ADMIN),
};

export function isSpaPath(pathname) {
  const path = pathname || '/';
  if (['/', '/products', '/categories', '/brands', '/cart', '/checkout', '/confirmation',
    '/login', '/signup', '/saved', '/admin'].includes(path)) return true;
  if (path.startsWith('/admin/')) return true;
  if (path.startsWith('/brands/')) return true;
  if (path.startsWith('/categories/')) return true;
  if (/^\/product\/.+/.test(path)) return true;

  const segs = path.slice(1).split('/').filter(Boolean);
  if ((segs.length === 1 || segs.length === 2) && !RESERVED_SEGMENTS.has(segs[0])) return true;

  return false;
}
