/**
 * Load tenant platform features for the current storefront domain.
 * Used by public pages and admin UI before JWT is available.
 */
import StorefrontService from '../services/storefront.service.js';
import AuthService from '../services/auth.service.js';
import { setTenantFeatures, getTenantFeatures } from './features.js';
import { getAuthUser } from './auth.js';

export async function loadTenantFeatures() {
  try {
    const payload = await StorefrontService.getFeatures();
    const enabled = payload?.enabledFeatures ?? payload?.data?.enabledFeatures ?? [];
    setTenantFeatures(Array.isArray(enabled) ? enabled : []);
    return enabled;
  } catch (err) {
    console.warn('[tenant-features] Failed to load storefront features:', err);
    setTenantFeatures([]);
    return [];
  }
}

/**
 * Refresh tenant feature flags and JWT claims, then notify listeners.
 * @param {{ emit?: boolean }} options
 */
export async function refreshTenantFeatures({ emit = true } = {}) {
  await loadTenantFeatures();

  const user = getAuthUser();
  if (user && !user.isPlatformAdmin) {
    try {
      await AuthService.me();
    } catch {
      // Session may have expired; auth:changed handles cleanup.
    }
  }

  if (emit) {
    window.dispatchEvent(new CustomEvent('features:changed'));
  }

  return getTenantFeatures();
}
