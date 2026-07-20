/**
 * Load tenant platform features for the current storefront domain.
 * Used by public pages and admin UI before JWT is available.
 */
import StorefrontService from '../services/storefront.service.js';
import AuthService from '../services/auth.service.js';
import { setTenantFeatures, getTenantFeatures, getEnabledFeatures } from './features.js';
import { getAuthUser } from './auth.js';

/** Short TTL — avoids duplicate requests during rapid navigation. */
const FEATURES_CACHE_MS = 2000;

let featuresInflight = null;
let featuresLastFetch = 0;

function dispatchFeaturesChanged(previous, current) {
  window.dispatchEvent(new CustomEvent('features:changed', {
    detail: {
      previous: [...(previous || [])],
      current: [...(current || [])],
    },
  }));
}

export async function loadTenantFeatures() {
  try {
    const payload = await StorefrontService.getFeatures();
    const enabled = payload?.enabledFeatures ?? payload?.data?.enabledFeatures ?? [];
    setTenantFeatures(Array.isArray(enabled) ? enabled : []);
    featuresLastFetch = Date.now();
    return enabled;
  } catch (err) {
    console.warn('[tenant-features] Failed to load storefront features:', err);
    setTenantFeatures([]);
    featuresLastFetch = Date.now();
    return [];
  }
}

async function fetchTenantFeatures() {
  await loadTenantFeatures();

  const user = getAuthUser();
  if (user && !user.isPlatformAdmin) {
    try {
      await AuthService.me();
    } catch {
      // Session may have expired; auth:changed handles cleanup.
    }
  }

  return getTenantFeatures();
}

/**
 * Refresh tenant feature flags and JWT claims, then optionally notify listeners.
 * @param {{ emit?: boolean, force?: boolean }} options
 */
export async function refreshTenantFeatures({ emit = true, force = false } = {}) {
  const previous = [...getEnabledFeatures()];
  const now = Date.now();

  if (featuresInflight) {
    const result = await featuresInflight;
    if (emit) {
      dispatchFeaturesChanged(previous, getEnabledFeatures());
    }
    return result;
  }

  if (!force && featuresLastFetch && now - featuresLastFetch < FEATURES_CACHE_MS) {
    if (emit) {
      dispatchFeaturesChanged(previous, getEnabledFeatures());
    }
    return getTenantFeatures();
  }

  featuresInflight = fetchTenantFeatures();

  try {
    const result = await featuresInflight;
    if (emit) {
      dispatchFeaturesChanged(previous, getEnabledFeatures());
    }
    return result;
  } finally {
    featuresInflight = null;
  }
}
