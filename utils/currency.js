/**
 * Shared storefront currency formatting (default PKR / Rs.)
 */
const DEFAULT_CURRENCY = 'PKR';

const SYMBOLS = {
  PKR: 'Rs.',
  USD: '$',
  EUR: '€',
  GBP: '£',
};

export function formatCurrency(amount, currency = DEFAULT_CURRENCY) {
  const value = Number(amount || 0);
  const code = String(currency || DEFAULT_CURRENCY).toUpperCase();
  const symbol = SYMBOLS[code] || `${code} `;
  const formatted = value.toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${symbol}${formatted}`;
}

export { DEFAULT_CURRENCY };
