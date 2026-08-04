/**
 * Admin → storefront cache invalidation helpers.
 * Each function clears only the caches affected by that CRUD domain.
 */
import {
  invalidateStorefrontCache,
  refreshNavigationCache,
  CACHE_SCOPES,
} from './storefront-cache.js';

export function invalidateAfterProductChange() {
  invalidateStorefrontCache(CACHE_SCOPES.PRODUCTS);
}

export function invalidateAfterCategoryChange() {
  invalidateStorefrontCache(CACHE_SCOPES.CATEGORIES);
}

export function invalidateAfterBrandChange() {
  invalidateStorefrontCache(CACHE_SCOPES.BRANDS);
}

export function invalidateAfterCampaignChange() {
  invalidateStorefrontCache(CACHE_SCOPES.CAMPAIGNS);
}

export function invalidateAfterMenuChange() {
  void refreshNavigationCache();
}
