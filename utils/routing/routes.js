/**
 * Single source of truth for storefront route paths and views.
 */
import { QUERY_PARAMS, PATH_PARAMS } from './query-params.js';
import { buildQueryString, stripNonQueryParams, ROUTE_INPUT_KEYS } from './query-builder.js';
import { sortCompositeToQuery } from './sort-mapper.js';
import {
  RESERVED_SEGMENTS,
  buildCanonicalProductPath,
  isCanonicalProductPath,
  isPhase5ProductPath,
  parseProductPath,
} from '../../../storefront_shared/routes/product-routes.js';
import { buildProductHrefFromCatalog } from '../product-route.js';

export { QUERY_PARAMS, LISTING_DEFAULTS, DEFAULT_PAGE_SIZE } from './query-params.js';
export { RESERVED_SEGMENTS, buildCanonicalProductPath } from '../../../storefront_shared/routes/product-routes.js';

export const VIEWS = Object.freeze({
  HOME: 'home',
  PRODUCTS: 'products',
  PRODUCT: 'product',
  CATEGORIES: 'categories',
  CATEGORY: 'category',
  BRANDS: 'brands',
  CAMPAIGNS: 'campaigns',
  CAMPAIGN: 'campaign',
  CART: 'cart',
  CHECKOUT: 'checkout',
  CONFIRMATION: 'confirmation',
  LOGIN: 'login',
  SIGNUP: 'signup',
  VERIFY_EMAIL: 'verify-email',
  SAVED: 'saved',
  ADMIN: 'admin',
});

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

/** @deprecated Use buildCanonicalProductPath(brandSlug, productSlug, variantSku). */
export function productDetailPath(_categorySlug, productSlug, _query = {}) {
  return buildCanonicalProductPath('', productSlug, '');
}

/** @deprecated Legacy paths are redirect-only — do not use for new links. */
export function legacyProductPath(slugOrId) {
  return `/product/${enc(String(slugOrId))}`;
}

/** Build query params for product listing routes with path/query composition. */
function buildListingQuery(extra, pathSlot = {}) {
  const {
    category, brand, categorySlug, brandSlug,
    view: _v, primary: _p, setPrimary: _s, slug: _sl, id: _id,
    sort, pageSize,
    ...rest
  } = extra;

  const normalized = stripNonQueryParams(rest);

  if (sort && !normalized.sortBy) {
    Object.assign(normalized, sortCompositeToQuery(sort, 'productListing'));
  }
  if (pageSize != null && normalized.pageSize == null) normalized.pageSize = pageSize;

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
  if (view === VIEWS.VERIFY_EMAIL) {
    const email = extra.email || '';
    const base = '/verify-email';
    return email ? `${base}?email=${encodeURIComponent(email)}` : base;
  }
  if (view === VIEWS.SAVED) return '/saved';
  if (view === VIEWS.ADMIN) return '/admin';

  if (view === VIEWS.CAMPAIGNS) return '/campaigns';

  if (view === VIEWS.CAMPAIGN) {
    const slug = extra.slug || extra.campaignSlug || '';
    return slug ? `/campaigns/${enc(slug)}` : '/campaigns';
  }

  if (view === VIEWS.CATEGORIES) {
    const qParams = buildListingQuery(extra, {});
    const q = buildQueryString(qParams, { schema: 'index' });
    return q ? `/categories?${q}` : '/categories';
  }

  if (view === VIEWS.BRANDS || view === 'brand') {
    const brand = extra[PATH_PARAMS.BRAND] || extra.brand || extra.brandSlug || '';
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
    const brand = extra.brand || extra.brandSlug || '';
    const slug = extra.slug || extra.productSlug || '';
    const sku = extra.sku || extra.variantSku || '';
    if (brand && slug && sku) {
      return buildCanonicalProductPath(brand, slug, sku);
    }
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
  if (path === '/verify-email') return { view: VIEWS.VERIFY_EMAIL, pathParams: {} };
  if (path === '/saved') return { view: VIEWS.SAVED, pathParams: {} };
  if (path === '/campaigns') return { view: VIEWS.CAMPAIGNS, pathParams: {} };
  if (path === '/admin' || path.startsWith('/admin/')) {
    return { view: VIEWS.ADMIN, pathParams: {} };
  }

  const campaignDetailM = path.match(/^\/campaigns\/([^/]+)$/);
  if (campaignDetailM) {
    return {
      view: VIEWS.CAMPAIGN,
      pathParams: { slug: decodeURIComponent(campaignDetailM[1]) },
    };
  }

  const parsedProduct = parseProductPath(path);
  if (parsedProduct) {
    const { params } = parsedProduct;
    if (params.brand && params.slug && params.sku) {
      return {
        view: VIEWS.PRODUCT,
        pathParams: {
          [PATH_PARAMS.BRAND]: params.brand,
          [PATH_PARAMS.SLUG]: params.slug,
          [PATH_PARAMS.SKU]: params.sku,
        },
      };
    }
    if (params.id) {
      return {
        view: VIEWS.PRODUCT,
        pathParams: { [PATH_PARAMS.ID]: params.id },
      };
    }
    if (params.category) {
      return {
        view: VIEWS.PRODUCT,
        pathParams: {
          [PATH_PARAMS.CATEGORY]: params.category,
          [PATH_PARAMS.SLUG]: params.slug,
        },
      };
    }
    return {
      view: VIEWS.PRODUCT,
      pathParams: { [PATH_PARAMS.SLUG]: params.slug },
    };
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
  productFromCatalog: (p, extra = {}) => buildProductHrefFromCatalog(p, extra),
  cart: () => buildRoute(VIEWS.CART),
  checkout: () => buildRoute(VIEWS.CHECKOUT),
  confirmation: () => buildRoute(VIEWS.CONFIRMATION),
  login: () => buildRoute(VIEWS.LOGIN),
  signup: () => buildRoute(VIEWS.SIGNUP),
  verifyEmail: (email = '') => buildRoute(VIEWS.VERIFY_EMAIL, { email }),
  saved: () => buildRoute(VIEWS.SAVED),
  admin: () => buildRoute(VIEWS.ADMIN),
  campaigns: () => buildRoute(VIEWS.CAMPAIGNS),
  campaign: (slug) => buildRoute(VIEWS.CAMPAIGN, { slug }),
};

export function isSpaPath(pathname) {
  const path = pathname || '/';
  if (['/', '/products', '/categories', '/brands', '/campaigns', '/cart', '/checkout', '/confirmation',
    '/login', '/signup', '/verify-email', '/saved', '/admin'].includes(path)) return true;
  if (path.startsWith('/admin/')) return true;
  if (path.startsWith('/categories/')) return true;
  if (path.startsWith('/campaigns/')) return true;
  if (/^\/product\/.+/.test(path)) return true;
  if (isCanonicalProductPath(path)) return true;
  if (isPhase5ProductPath(path)) return true;

  const brandsListing = path.match(/^\/brands\/([^/]+)$/);
  if (brandsListing) return true;

  const segs = path.slice(1).split('/').filter(Boolean);
  if (segs.length === 2 && !RESERVED_SEGMENTS.has(segs[0])) return true;

  return false;
}
