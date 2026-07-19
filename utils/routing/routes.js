/**
 * Single source of truth for storefront route paths and views.
 */
import { QUERY_PARAMS, PATH_PARAMS } from './query-params.js';
import { buildQueryString, stripNonQueryParams, PATH_ONLY_KEYS } from './query-builder.js';
import { sortCompositeToQuery } from './sort-mapper.js';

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

/** Normalize navigate() input: legacy sort/limit → canonical sortBy/sortDir/pageSize. */
function normalizeQueryInput(queryExtra, schema = 'productListing') {
  const out = { ...queryExtra };

  if (out.sort && !out.sortBy) {
    Object.assign(out, sortCompositeToQuery(out.sort, schema));
    delete out.sort;
  }
  if (out.limit != null && out.pageSize == null) {
    out.pageSize = out.limit;
    delete out.limit;
  }

  return stripNonQueryParams(out);
}

/** Extract path-resident slugs and UI-only query params from navigate() input. */
function partitionRouteParams(extra = {}, schema = 'productListing') {
  const brand = extra[PATH_PARAMS.BRAND] || extra.brandSlug || '';
  const category = extra[PATH_PARAMS.CATEGORY] || extra.categorySlug || '';
  const queryExtra = normalizeQueryInput(extra, schema);

  for (const key of PATH_ONLY_KEYS) {
    delete queryExtra[key];
  }

  return { brand, category, queryExtra };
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
    const { queryExtra } = partitionRouteParams(extra, 'index');
    const q = buildQueryString(queryExtra, { schema: 'index' });
    return q ? `/categories?${q}` : '/categories';
  }

  if (view === VIEWS.BRANDS || view === 'brand') {
    const brand = extra[PATH_PARAMS.BRAND] || extra.brandSlug || extra.brand || '';
    const schema = brand ? 'productListing' : 'index';
    const { queryExtra } = partitionRouteParams(extra, schema);
    const q = buildQueryString(queryExtra, { schema });
    if (!brand) return q ? `/brands?${q}` : '/brands';
    return q ? `${brandListingPath(brand)}?${q}` : brandListingPath(brand);
  }

  if (view === VIEWS.PRODUCTS) {
    const { brand, category, queryExtra } = partitionRouteParams(extra);
    if (category) {
      return buildRoute(VIEWS.CATEGORY, { category, ...queryExtra });
    }
    if (brand) {
      return buildRoute(VIEWS.BRANDS, { brand, ...queryExtra });
    }
    const q = buildQueryString(queryExtra, { schema: 'productListing' });
    return q ? `/products?${q}` : '/products';
  }

  if (view === VIEWS.CATEGORY) {
    const { category, queryExtra } = partitionRouteParams(extra);
    if (!category || RESERVED_SEGMENTS.has(category)) return '/products';
    const q = buildQueryString(queryExtra, { schema: 'productListing' });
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

/** Build canonical URL from current location (for legacy URL upgrade). */
export function buildCanonicalUrl(pathname, searchParams, pathParams = {}) {
  const path = pathname || '/';
  const { view } = parsePath(path);
  const merged = new URLSearchParams(searchParams);

  if (pathParams[PATH_PARAMS.CATEGORY]) {
    merged.set(PATH_PARAMS.CATEGORY, pathParams[PATH_PARAMS.CATEGORY]);
  }
  if (pathParams[PATH_PARAMS.BRAND]) {
    merged.set(PATH_PARAMS.BRAND, pathParams[PATH_PARAMS.BRAND]);
  }

  const entries = Object.fromEntries(merged.entries());

  if (view === VIEWS.PRODUCTS) {
    const category = pathParams[PATH_PARAMS.CATEGORY] || entries.category;
    const brand = pathParams[PATH_PARAMS.BRAND] || entries.brand;
    if (category) {
      return buildRoute(VIEWS.CATEGORY, { category, ...entries });
    }
    if (brand) {
      return buildRoute(VIEWS.BRANDS, { brand, ...entries });
    }
    return buildRoute(VIEWS.PRODUCTS, entries);
  }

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
