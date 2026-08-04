/**
 * Lightweight SPA router — delegates URL building/parsing to utils/routing/.
 *
 *   /                                   → Home
 *   /products                           → All-products listing (+ query filters)
 *   /categories                         → Categories index
 *   /categories/:categorySlug           → Category product listing
 *   /brands                             → Brands index
 *   /brands/:brandSlug                  → Brand product listing
 *   /:categorySlug/:productSlug         → Product detail page
 *   /:categorySlug/:productSlug?sku=XYZ → Specific variant selected
 *   /cart  /checkout  /confirmation     → Utility pages
 *   /login  /signup  /saved             → Auth / account pages
 *   /admin[/*]                          → Admin dashboard
 */

import {
  buildRoute,
  parsePath,
  isSpaPath,
} from '../utils/routing/routes.js';
import { mergePathParams } from '../utils/routing/query-parser.js';
import { isProductListingPath } from '../utils/routing/listing-config.js';
import {
  isProductListingNavigateView,
  resolveListingNavigationFromLocation,
  resolveListingNavigateTarget,
} from '../utils/routing/listing-route.js';
import { refreshTenantFeatures } from '../utils/tenant-features.js';
import { refreshTenantCurrency } from '../utils/tenant-currency.js';
import { hasFeature, FEATURES } from '../utils/features.js';
import { redirectCampaignUnavailable } from '../utils/feature-ux.js';

const OUTLET_ID = 'spa-outlet';
const ASSET_PATH_RE = /\.(json|js|mjs|cjs|css|png|jpe?g|gif|webp|svg|ico|woff2?|map|pdf|txt)$/i;
const LAST_SPA_ROUTE_KEY = 'spa:lastRoute';

let _outlet  = null;
let _views   = {};
let _onRoute = null;
let _renderGeneration = 0;

/** Generation token for the active render — async mounts bail out when stale. */
export function getRenderGeneration() {
  return _renderGeneration;
}

export function isActiveRender(generation) {
  return generation === _renderGeneration;
}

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

export async function renderCurrent() {
  const outlet = getOutlet();
  if (!outlet) return;

  await refreshTenantFeatures({ emit: false, force: false }).catch((err) => {
    console.warn('[spa-router] feature refresh failed:', err);
  });
  await refreshTenantCurrency().catch((err) => {
    console.warn('[spa-router] currency refresh failed:', err);
  });

  let { view, params } = parseRoute();

  if ((view === 'campaigns' || view === 'campaign') && !hasFeature(FEATURES.CAMPAIGNS)) {
    redirectCampaignUnavailable();
    return;
  }

  if (view === 'admin') {
    const { canAccessAdmin, getAuthUser } = await import('../utils/auth.js');
    const user = getAuthUser();
    if (!user) {
      const { setAuthRedirect } = await import('../utils/auth.js');
      setAuthRedirect('/admin');
      return navigate('login');
    }
    if (!canAccessAdmin(user)) {
      return navigate('home');
    }
  }

  if (view === 'checkout') {
    const { isAuthenticated, setAuthRedirect } = await import('../utils/auth.js');
    if (!isAuthenticated()) {
      setAuthRedirect('/checkout');
      return navigate('login');
    }
  }

  if (view === 'confirmation') {
    const { isAuthenticated, setAuthRedirect } = await import('../utils/auth.js');
    if (!isAuthenticated()) {
      setAuthRedirect('/confirmation');
      return navigate('login');
    }
  }

  if (view === 'saved') {
    const { isAuthenticated, setAuthRedirect } = await import('../utils/auth.js');
    if (!isAuthenticated()) {
      setAuthRedirect('/saved');
      return navigate('login');
    }
  }

  const handler = _views[view] || _views.home;
  persistCurrentRoute();
  window.scrollTo(0, 0);

  const generation = ++_renderGeneration;
  const isSsrHome =
    view === 'home'
    && outlet.getAttribute('data-storefront-ssr') === 'home'
    && window.__STOREFRONT_BOOTSTRAP__?.page === 'home';

  const categorySlugParam = params.get('category') || '';
  const brandSlugParam = params.get('brand') || '';
  const path = normalizePathname(window.location.pathname);
  const isSsrProductsShell =
    view === 'products'
    && path === '/products'
    && outlet.getAttribute('data-storefront-ssr') === 'products';

  const isSsrCategoryShell =
    view === 'products'
    && categorySlugParam
    && outlet.getAttribute('data-storefront-ssr') === 'category'
    && outlet.getAttribute('data-category-slug') === categorySlugParam;

  const isSsrBrandShell =
    view === 'products'
    && brandSlugParam
    && outlet.getAttribute('data-storefront-ssr') === 'brand'
    && outlet.getAttribute('data-brand-slug') === brandSlugParam;

  const campaignSlugParam = params.get('slug') || '';
  const isSsrCampaignDetail =
    view === 'campaign'
    && campaignSlugParam
    && outlet.getAttribute('data-storefront-ssr') === 'campaign'
    && outlet.getAttribute('data-campaign-slug') === campaignSlugParam
    && window.__STOREFRONT_BOOTSTRAP__?.page === 'campaign'
    && window.__STOREFRONT_BOOTSTRAP__?.campaignSlug === campaignSlugParam;

  const productSlugParam = params.get('slug') || '';
  const productSkuParam = params.get('sku') || '';
  const bootstrapSku = String(window.__STOREFRONT_BOOTSTRAP__?.listingContext?.sku || '').toLowerCase();
  const isSsrProductDetail =
    view === 'product'
    && productSlugParam
    && outlet.getAttribute('data-storefront-ssr') === 'product'
    && outlet.getAttribute('data-product-slug') === productSlugParam
    && window.__STOREFRONT_BOOTSTRAP__?.page === 'product'
    && window.__STOREFRONT_BOOTSTRAP__?.productSlug === productSlugParam
    && String(productSkuParam || '').toLowerCase() === bootstrapSku;

  if (!isSsrHome && !isSsrProductsShell && !isSsrCategoryShell && !isSsrBrandShell && !isSsrCampaignDetail && !isSsrProductDetail) {
    outlet.innerHTML = '';
  }

  try {
    await handler(outlet, params);
  } catch (err) {
    if (!isActiveRender(generation)) return;
    console.error('[spa-router] view mount failed:', err);
    outlet.innerHTML = `
<section class="py-10">
  <div class="container text-center">
    <h5 class="mb-3">Something went wrong</h5>
    <p class="text-secondary mb-4">This page could not be loaded. Please try again.</p>
    <button class="btn btn-primary" id="spaMountRetryBtn">Retry</button>
  </div>
</section>`;
    outlet.querySelector('#spaMountRetryBtn')?.addEventListener('click', () => renderCurrent());
    return;
  }

  if (!isActiveRender(generation)) return;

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
