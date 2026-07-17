/**
 * Load tenant platform features for the current storefront domain.
 * Used by public pages and admin UI before JWT is available.
 */
import StorefrontService from '../services/storefront.service.js';
import { setTenantFeatures } from './features.js';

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
