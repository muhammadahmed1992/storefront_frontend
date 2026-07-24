/**
 * Server-rendered storefront bootstrap consumed by the SPA on first paint.
 */
import { setTenantFeatures } from './features.js';
import { setTenantCurrency } from './tenant-currency.js';

export function peekStorefrontBootstrap() {
  const payload = window.__STOREFRONT_BOOTSTRAP__;
  return payload?.preRendered ? payload : null;
}

export function peekHomeBootstrap() {
  const payload = peekStorefrontBootstrap();
  return payload?.page === 'home' ? payload : null;
}

export function peekCategoryBootstrap(categorySlug = null) {
  const payload = peekStorefrontBootstrap();
  if (payload?.page !== 'category') return null;
  if (categorySlug && payload.categorySlug !== categorySlug) return null;
  return payload;
}

export function peekBrandBootstrap(brandSlug = null) {
  const payload = peekStorefrontBootstrap();
  if (payload?.page !== 'brand') return null;
  if (brandSlug && payload.brandSlug !== brandSlug) return null;
  return payload;
}

export function peekProductsBootstrap() {
  const payload = peekStorefrontBootstrap();
  return payload?.page === 'products' ? payload : null;
}

export function peekCampaignBootstrap(campaignSlug = null) {
  const payload = peekStorefrontBootstrap();
  if (payload?.page !== 'campaign') return null;
  if (campaignSlug && payload.campaignSlug !== campaignSlug) return null;
  return payload;
}

export function peekProductBootstrap(productSlug = null) {
  const payload = peekStorefrontBootstrap();
  if (payload?.page !== 'product') return null;
  if (productSlug && payload.productSlug !== productSlug) return null;
  return payload;
}

/** Read and clear the one-time bootstrap payload. */
export function consumeStorefrontBootstrap() {
  const payload = peekStorefrontBootstrap();
  if (!payload) return null;
  delete window.__STOREFRONT_BOOTSTRAP__;
  return payload;
}

export function consumeHomeBootstrap() {
  const payload = peekHomeBootstrap();
  if (!payload) return null;
  delete window.__STOREFRONT_BOOTSTRAP__;
  return payload;
}

export function consumeCategoryBootstrap(categorySlug = null) {
  const payload = peekCategoryBootstrap(categorySlug);
  if (!payload) return null;
  delete window.__STOREFRONT_BOOTSTRAP__;
  return payload;
}

export function consumeBrandBootstrap(brandSlug = null) {
  const payload = peekBrandBootstrap(brandSlug);
  if (!payload) return null;
  delete window.__STOREFRONT_BOOTSTRAP__;
  return payload;
}

export function consumeProductsBootstrap() {
  const payload = peekProductsBootstrap();
  if (!payload) return null;
  delete window.__STOREFRONT_BOOTSTRAP__;
  return payload;
}

export function consumeCampaignBootstrap(campaignSlug = null) {
  const payload = peekCampaignBootstrap(campaignSlug);
  if (!payload) return null;
  delete window.__STOREFRONT_BOOTSTRAP__;
  return payload;
}

export function consumeProductBootstrap(productSlug = null) {
  const payload = peekProductBootstrap(productSlug);
  if (!payload) return null;
  delete window.__STOREFRONT_BOOTSTRAP__;
  return payload;
}

/** Seed tenant feature/currency state without extra API calls on SSR loads. */
export function applyStorefrontBootstrapTenantContext(bootstrap) {
  if (!bootstrap) return;
  if (Array.isArray(bootstrap.enabledFeatures)) {
    setTenantFeatures(bootstrap.enabledFeatures);
  }
  const code = bootstrap.tenantSettings?.currencyCode;
  if (code) setTenantCurrency(code);
}

export function applyHomeBootstrapTenantContext(bootstrap) {
  applyStorefrontBootstrapTenantContext(bootstrap);
}

/** Apply SSR navigation payload to the mega-menu cache. */
export function applyHomeBootstrapNavigation(bootstrap) {
  const items = bootstrap?.navigation?.items;
  if (!Array.isArray(items) || !items.length) return false;
  return items;
}

export function applyStorefrontBootstrapNavigation(bootstrap) {
  return applyHomeBootstrapNavigation(bootstrap);
}
