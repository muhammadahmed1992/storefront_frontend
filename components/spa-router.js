/**
 * Lightweight SPA router — clean, SEO-friendly URL scheme:
 *
 *   /                                   → Home
 *   /products                           → All-products listing (+ ?search= ?sort= ?brand= ?category=)
 *   /categories                         → Categories index
 *   /brands                             → Brands index
 *   /brands/:brandSlug                  → Brand landing page
 *   /:categorySlug                      → Category listing   (+ ?brand= ?search= ?sort=)
 *   /:categorySlug/:productSlug         → Product detail page
 *   /:categorySlug/:productSlug?sku=XYZ → Specific variant selected
 *   /cart  /checkout  /confirmation     → Utility pages
 *   /login  /signup  /saved             → Auth / account pages
 *   /admin[/*]                          → Admin dashboard
 *
 * Reserved path segments (cannot be used as category/product slugs):
 *   products, brands, categories, cart, checkout, confirmation,
 *   login, signup, saved, admin, product (legacy)
 */

const OUTLET_ID = 'spa-outlet';
const ASSET_PATH_RE = /\.(json|js|mjs|cjs|css|png|jpe?g|gif|webp|svg|ico|woff2?|map|pdf|txt)$/i;
const LAST_SPA_ROUTE_KEY = 'spa:lastRoute';

/** Segments that are reserved and must not be treated as category slugs */
const RESERVED = new Set([
  'products', 'brands', 'categories', 'cart', 'checkout', 'confirmation',
  'login', 'signup', 'saved', 'admin', 'product',
]);

let _outlet  = null;
let _views   = {};
let _onRoute = null;

function persistCurrentRoute() {
  try {
    const current = `${window.location.pathname || '/'}${window.location.search || ''}${window.location.hash || ''}`;
    if (!current || current.startsWith('/index.html')) return;
    sessionStorage.setItem(LAST_SPA_ROUTE_KEY, current);
  } catch {
    // ignore storage errors
  }
}

function restoreLastRouteAfterFallback() {
  try {
    const path = normalizePathname(window.location.pathname);
    if (path !== '/index.html') return;
    const last = sessionStorage.getItem(LAST_SPA_ROUTE_KEY);
    if (!last || last.startsWith('/index.html')) return;
    history.replaceState(history.state, '', last);
  } catch {
    // ignore storage/history errors
  }
}

function getOutlet() {
  if (!_outlet) _outlet = document.getElementById(OUTLET_ID);
  return _outlet;
}

/** Normalize pathname: strip trailing slash, /index.html → /. */
export function normalizePathname(pathname) {
  let p = pathname || '/';
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  if (p === '/index.html' || p.endsWith('/index.html')) {
    p = p.replace(/\/?index\.html$/i, '') || '/';
  }
  return p || '/';
}

/** URL-encode a slug segment. */
const enc = (s) => encodeURIComponent(String(s));

/* ─── buildUrl ───────────────────────────────────────────────────── */
export function buildUrl(view, extra = {}) {
  if (view === 'home')         return '/';
  if (view === 'cart')         return '/cart';
  if (view === 'checkout')     return '/checkout';
  if (view === 'confirmation') return '/confirmation';
  if (view === 'login')        return '/login';
  if (view === 'signup')       return '/signup';
  if (view === 'saved')        return '/saved';
  if (view === 'admin')        return '/admin';

  if (view === 'categories') {
    const { search, sort, order, page, limit, ...rest } = extra;
    const sp = new URLSearchParams();
    if (search) sp.set('search', search);
    if (sort) sp.set('sort', sort);
    if (order) sp.set('order', order);
    if (limit && Number(limit) !== 12) sp.set('limit', String(limit));
    if (page && Number(page) > 1) sp.set('page', String(page));
    Object.entries(rest).forEach(([k, v]) => {
      if (k !== 'view' && v != null && v !== '') sp.set(k, String(v));
    });
    const q = sp.toString();
    return q ? `/categories?${q}` : '/categories';
  }

  // /brands/:slug
  if (view === 'brands' || view === 'brand') {
    const slug = extra.brand || extra.slug || '';
    const { search, sort, order, page, minPrice, maxPrice, limit, ...rest } = extra;
    const sp = new URLSearchParams();
    if (search) sp.set('search', search);
    if (sort) sp.set('sort', sort);
    if (order) sp.set('order', order);
    if (minPrice != null && minPrice !== '') sp.set('minPrice', String(minPrice));
    if (maxPrice != null && maxPrice !== '') sp.set('maxPrice', String(maxPrice));
    if (limit && Number(limit) !== 12) sp.set('limit', String(limit));
    if (page && Number(page) > 1) sp.set('page', String(page));
    Object.entries(rest).forEach(([k, v]) => {
      if (!['view', 'brand', 'slug'].includes(k) && v != null && v !== '') sp.set(k, String(v));
    });
    const q = sp.toString();
    if (!slug) return q ? `/brands?${q}` : '/brands';
    return q ? `/brands/${enc(slug)}?${q}` : `/brands/${enc(slug)}`;
  }

  // /products  (all-products hub, filters as query params)
  if (view === 'products') {
    const { brand, category, search, sort, order, page, minPrice, maxPrice, limit, ...rest } = extra;
    const sp = new URLSearchParams();
    if (brand)    sp.set('brand',    brand);
    if (category) sp.set('category', category);
    if (search)   sp.set('search',   search);
    if (sort)     sp.set('sort',     sort);
    if (order)    sp.set('order',    order);
    if (minPrice != null && minPrice !== '') sp.set('minPrice', String(minPrice));
    if (maxPrice != null && maxPrice !== '') sp.set('maxPrice', String(maxPrice));
    if (limit && Number(limit) !== 12) sp.set('limit', String(limit));
    if (page && Number(page) > 1) sp.set('page', String(page));
    Object.entries(rest).forEach(([k, v]) => {
      if (k !== 'view' && v != null && v !== '') sp.set(k, String(v));
    });
    const q = sp.toString();
    return q ? `/products?${q}` : '/products';
  }

  // /:category  (category listing, optional query filters)
  if (view === 'category') {
    const { category, brand, search, sort, order, page, minPrice, maxPrice, ...rest } = extra;
    if (!category || RESERVED.has(category)) return '/products';
    const base = `/${enc(category)}`;
    const sp = new URLSearchParams();
    if (brand)  sp.set('brand',  brand);
    if (search) sp.set('search', search);
    if (sort)   sp.set('sort',   sort);
    if (order)  sp.set('order',  order);
    if (minPrice != null && minPrice !== '') sp.set('minPrice', String(minPrice));
    if (maxPrice != null && maxPrice !== '') sp.set('maxPrice', String(maxPrice));
    if (limit && Number(limit) !== 12) sp.set('limit', String(limit));
    if (page && Number(page) > 1) sp.set('page', String(page));
    Object.entries(rest).forEach(([k, v]) => {
      if (k !== 'view' && v != null && v !== '') sp.set(k, String(v));
    });
    const q = sp.toString();
    return q ? `${base}?${q}` : base;
  }

  // /:category/:productSlug[?sku=SKU]
  if (view === 'product') {
    const { slug, id, category, sku } = extra;
    if (slug && category && !RESERVED.has(category)) {
      const base = `/${enc(category)}/${enc(slug)}`;
      return sku ? `${base}?sku=${enc(sku)}` : base;
    }
    // Legacy fallback — /product/:slug
    if (slug) return `/product/${enc(slug)}`;
    if (id)   return `/product/${enc(String(id))}`;
    return '/products';
  }

  return '/';
}

/* ─── parseRoute ─────────────────────────────────────────────────── */
export function parseRoute() {
  const u    = new URL(window.location.href);
  const path = normalizePathname(u.pathname);

  /* Exact reserved paths */
  if (path === '/')             return { view: 'home',         params: new URLSearchParams(), url: u };
  if (path === '/products')     return { view: 'products',     params: u.searchParams,        url: u };
  if (path === '/categories')   return { view: 'categories',   params: u.searchParams,        url: u };
  if (path === '/brands')       return { view: 'brands',       params: u.searchParams,        url: u };
  if (path === '/cart')         return { view: 'cart',         params: u.searchParams,        url: u };
  if (path === '/checkout')     return { view: 'checkout',     params: u.searchParams,        url: u };
  if (path === '/confirmation') return { view: 'confirmation', params: u.searchParams,        url: u };
  if (path === '/login')        return { view: 'login',        params: u.searchParams,        url: u };
  if (path === '/signup')       return { view: 'signup',       params: u.searchParams,        url: u };
  if (path === '/saved')        return { view: 'saved',        params: u.searchParams,        url: u };
  if (path === '/admin' || path.startsWith('/admin/')) {
    return { view: 'admin', params: u.searchParams, url: u };
  }

  /* /brands/:brandSlug */
  const brandsM = path.match(/^\/brands\/([^/]+)$/);
  if (brandsM) {
    const p = new URLSearchParams(u.search);
    p.set('brand', decodeURIComponent(brandsM[1]));
    return { view: 'products', params: p, url: u };
  }

  /* Legacy /product/:slugOrId  (keeps old links working) */
  const legacyM = path.match(/^\/product\/(.+)$/);
  if (legacyM) {
    const seg = decodeURIComponent(legacyM[1]);
    const p   = new URLSearchParams(u.search);
    if (/^\d+$/.test(seg)) p.set('id', seg); else p.set('slug', seg);
    return { view: 'product', params: p, url: u };
  }

  /* /:categorySlug/:productSlug  → product detail */
  const catProdM = path.match(/^\/([^/]+)\/([^/]+)$/);
  if (catProdM) {
    const catSeg  = decodeURIComponent(catProdM[1]);
    const prodSeg = decodeURIComponent(catProdM[2]);
    if (!RESERVED.has(catSeg)) {
      const p = new URLSearchParams(u.search); // preserves ?sku= from URL
      p.set('category', catSeg);
      p.set('slug',     prodSeg);
      return { view: 'product', params: p, url: u };
    }
  }

  /* /:categorySlug  → category listing */
  const catM = path.match(/^\/([^/]+)$/);
  if (catM) {
    const catSeg = decodeURIComponent(catM[1]);
    if (!RESERVED.has(catSeg)) {
      const p = new URLSearchParams(u.search);
      p.set('category', catSeg);
      return { view: 'products', params: p, url: u };
    }
  }

  return { view: 'home', params: new URLSearchParams(), url: u };
}

/* ─── navigate / replace helpers ─────────────────────────────────── */
export function navigate(view, extraParams = {}) {
  const url = buildUrl(view, extraParams);
  history.pushState({ view, ...extraParams }, '', url);
  return renderCurrent();
}

export function replace(view, extraParams = {}) {
  const url = buildUrl(view, extraParams);
  history.replaceState({ view, ...extraParams }, '', url);
  return renderCurrent();
}

/** Update URL without re-rendering — use for variant sku selection. */
export function silentReplace(view, extraParams = {}) {
  const url = buildUrl(view, extraParams);
  history.replaceState({ view, ...extraParams }, '', url);
}

/* ─── isSpaHref ──────────────────────────────────────────────────── */
function isSpaHref(href) {
  if (!href || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) return false;
  try {
    const u    = new URL(href, window.location.origin);
    if (u.origin !== window.location.origin) return false;
    if (ASSET_PATH_RE.test(u.pathname))       return false;

    const path = normalizePathname(u.pathname);

    /* Exact reserved + known prefixes */
    if (['/', '/products', '/categories', '/brands', '/cart', '/checkout', '/confirmation',
         '/login', '/signup', '/saved', '/admin'].includes(path)) return true;
    if (path.startsWith('/admin/'))  return true;
    if (path.startsWith('/brands/')) return true;
    if (/^\/product\/.+/.test(path)) return true; // legacy

    /* Category (/:slug) or product (/:cat/:slug) — if first segment not reserved */
    const segs = path.slice(1).split('/').filter(Boolean);
    if ((segs.length === 1 || segs.length === 2) && !RESERVED.has(segs[0])) return true;

    return false;
  } catch {
    return false;
  }
}

/* ─── hrefToView ─────────────────────────────────────────────────── */
function hrefToView(urlStr) {
  const u    = new URL(urlStr, window.location.origin);
  const path = normalizePathname(u.pathname);

  if (path === '/products')     return { view: 'products',     params: new URLSearchParams(u.searchParams) };
  if (path === '/categories')   return { view: 'categories',   params: new URLSearchParams(u.searchParams) };
  if (path === '/brands')       return { view: 'brands',       params: new URLSearchParams(u.searchParams) };
  if (path === '/cart')         return { view: 'cart',         params: new URLSearchParams() };
  if (path === '/checkout')     return { view: 'checkout',     params: new URLSearchParams() };
  if (path === '/confirmation') return { view: 'confirmation', params: new URLSearchParams() };
  if (path === '/login')        return { view: 'login',        params: new URLSearchParams() };
  if (path === '/signup')       return { view: 'signup',       params: new URLSearchParams() };
  if (path === '/saved')        return { view: 'saved',        params: new URLSearchParams() };
  if (path === '/admin' || path.startsWith('/admin/')) return { view: 'admin', params: new URLSearchParams() };

  const brandsM = path.match(/^\/brands\/([^/]+)$/);
  if (brandsM) {
    const p = new URLSearchParams(u.search);
    p.set('brand', decodeURIComponent(brandsM[1]));
    return { view: 'products', params: p };
  }

  const legacyM = path.match(/^\/product\/(.+)$/);
  if (legacyM) {
    const seg = decodeURIComponent(legacyM[1]);
    const p   = new URLSearchParams(u.search);
    if (/^\d+$/.test(seg)) p.set('id', seg); else p.set('slug', seg);
    return { view: 'product', params: p };
  }

  const catProdM = path.match(/^\/([^/]+)\/([^/]+)$/);
  if (catProdM) {
    const catSeg  = decodeURIComponent(catProdM[1]);
    const prodSeg = decodeURIComponent(catProdM[2]);
    if (!RESERVED.has(catSeg)) {
      const p = new URLSearchParams(u.search);
      p.set('category', catSeg);
      p.set('slug',     prodSeg);
      return { view: 'product', params: p };
    }
  }

  const catM = path.match(/^\/([^/]+)$/);
  if (catM) {
    const catSeg = decodeURIComponent(catM[1]);
    if (!RESERVED.has(catSeg)) {
      const p = new URLSearchParams(u.search);
      p.set('category', catSeg);
      return { view: 'products', params: p };
    }
  }

  /* Legacy .html files */
  const file = u.pathname.split('/').pop() || '';
  if (file === 'products.html') return { view: 'products', params: new URLSearchParams(u.searchParams) };
  if (file === 'product.html')  return { view: 'product',  params: new URLSearchParams(u.searchParams) };

  if (file === 'index.html' || path === '/' || (u.pathname.endsWith('/') && file === '')) {
    const v = u.searchParams.get('view') || 'home';
    const p = new URLSearchParams(u.searchParams);
    p.delete('view');
    if (v === 'home') return { view: 'home', params: new URLSearchParams() };
    return { view: v, params: p };
  }

  return { view: 'home', params: new URLSearchParams() };
}

/* ─── Legacy query-param routing upgrade ─────────────────────────── */
function upgradeLegacyQueryRouting() {
  const u = new URL(window.location.href);
  if (!u.searchParams.has('view')) return;
  const v     = u.searchParams.get('view') || 'home';
  const extra = Object.fromEntries(
    [...u.searchParams.entries()].filter(([k]) => k !== 'view')
  );
  const clean = buildUrl(v, extra);
  history.replaceState(history.state, '', clean);
}

/* ─── Core render ────────────────────────────────────────────────── */
export async function renderCurrent() {
  const outlet = getOutlet();
  if (!outlet) return;

  const { view, params } = parseRoute();

  if (view === 'admin') {
    const { canAccessAdmin, getAuthUser } = await import('../utils/auth.js');
    const user = getAuthUser();
    if (!user) {
      try {
        sessionStorage.setItem('auth:redirect', '/admin');
      } catch {
        /* ignore */
      }
      return navigate('login');
    }
    if (!canAccessAdmin(user)) {
      return navigate('home');
    }
  }

  const handler = _views[view] || _views.home;
  persistCurrentRoute();
  window.scrollTo(0, 0);

  outlet.innerHTML = '';
  await handler(outlet, params);

  document.dispatchEvent(
    new CustomEvent('spa:rendered', {
      detail: { view, params: Object.fromEntries(params.entries()) },
    })
  );
  if (typeof _onRoute === 'function') _onRoute(view, params);
}

export function registerView(name, fn) { _views[name]  = fn; }
export function onRoute(cb)            { _onRoute = cb; }

/* ─── Init ───────────────────────────────────────────────────────── */
export function initSpaRouter() {
  restoreLastRouteAfterFallback();
  upgradeLegacyQueryRouting();

  /* Intercept anchor clicks */
  document.addEventListener(
    'click',
    (e) => {
      const path = e.composedPath();
      let anchor = null;
      for (const el of path) {
        if (el && el.tagName === 'A' && el.href) { anchor = el; break; }
      }
      if (!anchor)                                         return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const hrefAttr = anchor.getAttribute('href');
      if (!hrefAttr || hrefAttr === '#')                   return;
      if (!isSpaHref(anchor.href))                         return;

      e.preventDefault();
      const { view, params } = hrefToView(anchor.href);
      navigate(view, Object.fromEntries(params.entries()));
    },
    true
  );

  window.addEventListener('popstate', () => renderCurrent());
  return renderCurrent();
}
