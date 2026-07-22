/**
 * Server-rendered homepage bootstrap consumed by the SPA on first paint.
 */
import { setTenantFeatures } from './features.js';
import { setTenantCurrency } from './tenant-currency.js';

export function peekHomeBootstrap() {
  const payload = window.__STOREFRONT_BOOTSTRAP__;
  return payload?.page === 'home' && payload?.preRendered ? payload : null;
}

/** Read and clear the one-time bootstrap payload. */
export function consumeHomeBootstrap() {
  const payload = peekHomeBootstrap();
  if (!payload) return null;
  delete window.__STOREFRONT_BOOTSTRAP__;
  return payload;
}

/** Seed tenant feature/currency state without extra API calls on SSR home loads. */
export function applyHomeBootstrapTenantContext(bootstrap) {
  if (!bootstrap) return;
  if (Array.isArray(bootstrap.enabledFeatures)) {
    setTenantFeatures(bootstrap.enabledFeatures);
  }
  const code = bootstrap.tenantSettings?.currencyCode;
  if (code) setTenantCurrency(code);
}

/** Apply SSR navigation payload to the mega-menu cache. */
export function applyHomeBootstrapNavigation(bootstrap) {
  const items = bootstrap?.navigation?.items;
  if (!Array.isArray(items) || !items.length) return false;
  return items;
}
