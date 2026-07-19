/**
 * Lightweight SPA router — delegates URL building/parsing to utils/routing/.
 *
 *   /                                   → Home
 *   /products                           → All-products listing (+ query filters)
 *   /categories                         → Categories index
 *   /categories/:categorySlug           → Category product listing (canonical)
 *   /brands                             → Brands index
 *   /brands/:brandSlug                  → Brand product listing
 *   /:categorySlug/:productSlug         → Product detail page
 *   /:categorySlug/:productSlug?sku=XYZ → Specific variant selected
 *   /:categorySlug                      → Legacy category listing (still resolves)
 *   /cart  /checkout  /confirmation     → Utility pages
 *   /login  /signup  /saved             → Auth / account pages
 *   /admin[/*]                          → Admin dashboard
 */

import {
  buildRoute,
  buildCanonicalUrl,
  parsePath,
  isSpaPath,
} from '../utils/routing/routes.js';
import {
  mergePathParams,
  hasLegacyQueryParams,
} from '../utils/routing/query-parser.js';
import { isLegacyCategoryPath, isProductListingPath } from '../utils/routing/listing-config.js';
import {
  isProductListingNavigateView,
  resolveListingNavigationFromLocation,
  resolveListingNavigateTarget,
} from '../utils/routing/listing-route.js';

const OUTLET_ID = 'spa-outlet';
const ASSET_PATH_RE = /\.(json|js|mjs|cjs|css|png|jpe?g|gif|webp|svg|ico|woff2?|map|pdf|txt)$/i;
const LAST_SPA_ROUTE_KEY = 'spa:lastRoute';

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

/** Resolve navigation target + canonical URL (listing routes use ListingContext). */
function resolveNavigateTarget(view, extraParams = {}) {
  if (isProductListingNavigateView(view, extraParams)) {
    return resolveListingNavigateTarget(view, extraParams);
  }
  return { view, params: extraParams, url: buildRoute(view, extraParams) };
}

/** Parse current location into view + URLSearchParams (render view may differ from navigate view). */
export function parseRoute() {
  const u = new URL(window.location.href);
  const path = normalizePathname(u.pathname);
  const { view, pathParams } = parsePath(path);
  const params = mergePathParams(u.searchParams, pathParams);
  return { view, params, url: u };
}

export function navigate(view, extraParams = {}) {
  const target = resolveNavigateTarget(view, extraParams);
  const current = `${normalizePathname(window.location.pathname)}${window.location.search || ''}`;
  if (target.url === current) return renderCurrent();
  history.pushState({ view: target.view, ...target.params }, '', target.url);
  return renderCurrent();
}

export function replace(view, extraParams = {}) {
  const target = resolveNavigateTarget(view, extraParams);
  history.replaceState({ view: target.view, ...target.params }, '', target.url);
  return renderCurrent();
}

/** Update URL without re-rendering — use for variant sku selection. */
export function silentReplace(view, extraParams = {}) {
  const target = resolveNavigateTarget(view, extraParams);
  history.replaceState({ view: target.view, ...target.params }, '', target.url);
}

function isSpaHref(href) {
  if (!href || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) return false;
  try {
    const u = new URL(href, window.location.origin);
    if (u.origin !== window.location.origin) return false;
    if (ASSET_PATH_RE.test(u.pathname)) return false;
    return isSpaPath(normalizePathname(u.pathname));
  } catch {
    return false;
  }
}

function hrefToView(urlStr) {
  const u = new URL(urlStr, window.location.origin);
  const path = normalizePathname(u.pathname);
  const { view, pathParams } = parsePath(path);
  const params = mergePathParams(u.searchParams, pathParams);

  /* Legacy .html files */
  const file = u.pathname.split('/').pop() || '';
  if (file === 'products.html') return { view: 'products', params: new URLSearchParams(u.searchParams) };
  if (file === 'product.html') return { view: 'product', params: new URLSearchParams(u.searchParams) };

  if (file === 'index.html' || path === '/' || (u.pathname.endsWith('/') && file === '')) {
    const v = u.searchParams.get('view') || 'home';
    const p = new URLSearchParams(u.searchParams);
    p.delete('view');
    if (v === 'home') return { view: 'home', params: new URLSearchParams() };
    return { view: v, params: p };
  }

  return { view, params };
}

function upgradeLegacyQueryRouting() {
  const u = new URL(window.location.href);
  if (!u.searchParams.has('view')) return;
  const v = u.searchParams.get('view') || 'home';
  const extra = Object.fromEntries(
    [...u.searchParams.entries()].filter(([k]) => k !== 'view'),
  );
  const target = resolveNavigateTarget(v, extra);
  history.replaceState(history.state, '', target.url);
}

/** Upgrade non-canonical listing URLs (legacy + resource promotion) without re-render. */
function canonicalizeListingUrl() {
  const u = new URL(window.location.href);
  const path = normalizePathname(u.pathname);
  const { pathParams } = parsePath(path);

  const isListing = isProductListingPath(path);
  const hasLegacy = hasLegacyQueryParams(u.searchParams) || isLegacyCategoryPath(path);

  if (!isListing && !hasLegacy) return;

  const canonical = buildCanonicalUrl(path, u.searchParams, pathParams);
  const current = `${path}${u.search || ''}`;
  if (canonical !== current) {
    history.replaceState(history.state, '', canonical);
  }
}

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
    }),
  );
  if (typeof _onRoute === 'function') _onRoute(view, params);
}

export function registerView(name, fn) { _views[name] = fn; }
export function onRoute(cb) { _onRoute = cb; }

export function initSpaRouter() {
  restoreLastRouteAfterFallback();
  upgradeLegacyQueryRouting();
  canonicalizeListingUrl();

  document.addEventListener(
    'click',
    (e) => {
      const path = e.composedPath();
      let anchor = null;
      for (const el of path) {
        if (el && el.tagName === 'A' && el.href) { anchor = el; break; }
      }
      if (!anchor) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const hrefAttr = anchor.getAttribute('href');
      if (!hrefAttr || hrefAttr === '#') return;
      if (!isSpaHref(anchor.href)) return;

      e.preventDefault();
      const u = new URL(anchor.href, window.location.origin);
      const pathname = normalizePathname(u.pathname);

      if (isProductListingPath(pathname)) {
        const target = resolveListingNavigationFromLocation(pathname, u.searchParams);
        navigate(target.view, target.params);
        return;
      }

      const { view, params } = hrefToView(anchor.href);
      navigate(view, Object.fromEntries(params.entries()));
    },
    true,
  );

  window.addEventListener('popstate', () => renderCurrent());
  return renderCurrent();
}
