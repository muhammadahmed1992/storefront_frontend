/**
 * Tenant currency loaded from GET /api/storefront/settings.
 */
import StorefrontService from '../services/storefront.service.js';
import { DEFAULT_CURRENCY } from './currency.js';

let tenantCurrencyCode = DEFAULT_CURRENCY;
let settingsInflight = null;

export function getTenantCurrency() {
  return tenantCurrencyCode;
}

export function setTenantCurrency(code) {
  tenantCurrencyCode = String(code || DEFAULT_CURRENCY).toUpperCase() || DEFAULT_CURRENCY;
}

export async function loadTenantCurrency() {
  if (settingsInflight) return settingsInflight;

  settingsInflight = (async () => {
    try {
      const payload = await StorefrontService.getSettings();
      const code = payload?.currencyCode ?? payload?.data?.currencyCode;
      if (code) setTenantCurrency(code);
    } catch (err) {
      console.warn('[tenant-currency] Failed to load storefront settings:', err);
    }
    return tenantCurrencyCode;
  })();

  try {
    return await settingsInflight;
  } finally {
    settingsInflight = null;
  }
}

export async function refreshTenantCurrency() {
  settingsInflight = null;
  return loadTenantCurrency();
}
