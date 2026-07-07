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
};

/**
 * Check if a feature is enabled for the current user's tenant
 * Super admins always have access to all features
 * @param {string} featureSlug - Feature slug from FEATURES constant
 * @returns {boolean}
 */
export function hasFeature(featureSlug) {
  const user = getAuthUser();
  
  console.log(`[DEBUG] hasFeature("${featureSlug}") - user:`, user);
  
  if (!user) {
    console.log(`[DEBUG] hasFeature("${featureSlug}") - NO USER - returning false`);
    return false;
  }

  // Super admins have access to all features
  if (user.isPlatformAdmin) {
    console.log(`[DEBUG] hasFeature("${featureSlug}") - SUPER ADMIN - returning true`);
    return true;
  }

  // Check enabled features array
  const enabledFeatures = user.enabledFeatures || [];
  const result = enabledFeatures.includes(featureSlug);
  
  console.log(`[DEBUG] hasFeature("${featureSlug}") - enabledFeatures:`, enabledFeatures, '- result:', result);
  
  return result;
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
 * Get all enabled features for the current user
 * @returns {string[]}
 */
export function getEnabledFeatures() {
  const user = getAuthUser();
  if (!user) return [];
  
  // Super admins get all features
  if (user.isPlatformAdmin) {
    return Object.values(FEATURES);
  }

  return user.enabledFeatures || [];
}
