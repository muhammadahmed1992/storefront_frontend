/**
 * Shared currency definitions and formatting.
 * Tenant default comes from tenant-currency.js (loaded at bootstrap).
 */
import { getTenantCurrency } from './tenant-currency.js';

export const DEFAULT_CURRENCY = 'PKR';

export const SUPPORTED_CURRENCIES = {
  PKR: { code: 'PKR', symbol: 'Rs.', name: 'Pakistani Rupee' },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro' },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound' },
  AED: { code: 'AED', symbol: 'AED ', name: 'UAE Dirham' },
  SAR: { code: 'SAR', symbol: 'SAR ', name: 'Saudi Riyal' },
};

export const SUPPORTED_CURRENCY_CODES = Object.keys(SUPPORTED_CURRENCIES);

function normalizeCode(code) {
  const normalized = String(code || getTenantCurrency() || DEFAULT_CURRENCY).toUpperCase();
  return SUPPORTED_CURRENCIES[normalized] ? normalized : DEFAULT_CURRENCY;
}

export function getCurrencyDefinition(code) {
  return SUPPORTED_CURRENCIES[normalizeCode(code)];
}

export function getCurrencySymbol(code) {
  return getCurrencyDefinition(code).symbol;
}

export function getCurrencyName(code) {
  return getCurrencyDefinition(code).name;
}

export function getCurrencyLabel(code) {
  const def = getCurrencyDefinition(code);
  return `${def.name} (${def.code})`;
}

/**
 * Format a monetary amount using tenant or explicit currency code.
 * @param {number|string} amount
 * @param {string} [currencyCode]
 */
export function formatCurrency(amount, currencyCode) {
  const value = Number(amount || 0);
  const code = normalizeCode(currencyCode);
  const symbol = SUPPORTED_CURRENCIES[code].symbol;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `${symbol}${formatted}`;
}

/** Alias for formatCurrency. */
export const formatMoney = formatCurrency;
