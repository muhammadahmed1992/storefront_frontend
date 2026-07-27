/**
 * Centralized feature access utility
 * Checks if a specific platform feature is enabled for the current tenant
 */
import { getAuthUser } from './auth.js';

// Only three tenant-configurable features
export const FEATURES = {
  DISCOUNTS: 'discounts',
  CAMPAIGNS: 'campaigns',
  PROMOTIONS: 'promotions',
  CURRENCY_CONFIGURATION: 'currency_configuration',
};

/** Tenant features loaded from GET /api/storefront/features (public storefront). */
let cachedTenantFeatures = null;

/**
 * Store enabled feature slugs for the current tenant domain (storefront).
 * @param {string[]|null} features
 */
export function setTenantFeatures(features) {
  cachedTenantFeatures = Array.isArray(features) ? features : null;
}

/**
 * @returns {string[]|null}
 */
export function getTenantFeatures() {
  return cachedTenantFeatures;
}

/**
 * Resolve enabled features: storefront cache, then JWT for logged-in users.
 * @returns {string[]}
 */
function resolveEnabledFeatures() {
  const user = getAuthUser();

  if (user?.isPlatformAdmin) {
    return Object.values(FEATURES);
  }

  if (cachedTenantFeatures !== null) {
    return cachedTenantFeatures;
  }

  return user?.enabledFeatures || [];
}

/**
 * Check if a feature is enabled for the current tenant
 * @param {string} featureSlug - Feature slug from FEATURES constant
 * @returns {boolean}
 */
export function hasFeature(featureSlug) {
  return resolveEnabledFeatures().includes(featureSlug);
}

/**
 * Check multiple features at once (OR logic - at least one must be enabled)
 * @param {string[]} featureSlugs - Array of feature slugs
 * @returns {boolean}
 */
export function hasAnyFeature(featureSlugs) {
  return featureSlugs.some(slug => hasFeature(slug));
}

/**
 * Check multiple features at once (AND logic - all must be enabled)
 * @param {string[]} featureSlugs - Array of feature slugs
 * @returns {boolean}
 */
export function hasAllFeatures(featureSlugs) {
  return featureSlugs.every(slug => hasFeature(slug));
}

/**
 * Get all enabled features for the current tenant
 * @returns {string[]}
 */
export function getEnabledFeatures() {
  return resolveEnabledFeatures();
}
