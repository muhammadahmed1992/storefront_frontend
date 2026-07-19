/**
 * Single source of truth for storefront route paths and views.
 */
import { QUERY_PARAMS } from './query-params.js';
import { buildQueryString } from './query-builder.js';

export { QUERY_PARAMS, LISTING_DEFAULTS } from './query-params.js';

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
    const q = buildQueryString(extra, { schema: 'index' });
    return q ? `/categories?${q}` : '/categories';
  }

  if (view === VIEWS.BRANDS || view === 'brand') {
    const slug = extra.brand || extra.slug || '';
    const { brand, slug: _s, view: _v, ...queryExtra } = extra;
    const q = buildQueryString(queryExtra, { schema: 'productListing' });
    if (!slug) return q ? `/brands?${q}` : '/brands';
    return q ? `${brandListingPath(slug)}?${q}` : brandListingPath(slug);
  }

  if (view === VIEWS.PRODUCTS) {
    const { view: _v, ...queryExtra } = extra;
    const q = buildQueryString(queryExtra, { schema: 'productListing' });
    return q ? `/products?${q}` : '/products';
  }

  if (view === VIEWS.CATEGORY) {
    const { category, view: _v, ...queryExtra } = extra;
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

  /* /brands/:brandSlug */
  const brandsM = path.match(/^\/brands\/([^/]+)$/);
  if (brandsM) {
    return {
      view: VIEWS.PRODUCTS,
      pathParams: { brand: decodeURIComponent(brandsM[1]) },
    };
  }

  /* Canonical /categories/:categorySlug */
  const catListingM = path.match(/^\/categories\/([^/]+)$/);
  if (catListingM) {
    return {
      view: VIEWS.PRODUCTS,
      pathParams: { category: decodeURIComponent(catListingM[1]) },
    };
  }

  /* Legacy /product/:slugOrId */
  const legacyM = path.match(/^\/product\/(.+)$/);
  if (legacyM) {
    const seg = decodeURIComponent(legacyM[1]);
    return {
      view: VIEWS.PRODUCT,
      pathParams: /^\d+$/.test(seg) ? { id: seg } : { slug: seg },
    };
  }

  /* /:categorySlug/:productSlug → product detail */
  const catProdM = path.match(/^\/([^/]+)\/([^/]+)$/);
  if (catProdM) {
    const catSeg = decodeURIComponent(catProdM[1]);
    const prodSeg = decodeURIComponent(catProdM[2]);
    if (!RESERVED_SEGMENTS.has(catSeg)) {
      return {
        view: VIEWS.PRODUCT,
        pathParams: { category: catSeg, slug: prodSeg },
      };
    }
  }

  /* Legacy /:categorySlug → category listing */
  const catM = path.match(/^\/([^/]+)$/);
  if (catM) {
    const catSeg = decodeURIComponent(catM[1]);
    if (!RESERVED_SEGMENTS.has(catSeg)) {
      return {
        view: VIEWS.PRODUCTS,
        pathParams: { category: catSeg },
      };
    }
  }

  return { view: VIEWS.HOME, pathParams: {} };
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
  saved: () => buildRoute(VIEWS.SAVED),
  admin: () => buildRoute(VIEWS.ADMIN),
};

/* ─── isSpaPath — whether a pathname is handled by the SPA router ─ */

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
