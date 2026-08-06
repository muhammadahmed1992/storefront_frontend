/** Display prices are strings ("$1,970.00") — strip formatting to compute. */
export function parsePrice(price: string): number {
  return Number(price.replace(/[^0-9.]/g, "")) || 0;
}

/** Format a number back into the catalog's "$1,234.56" display style. */
export function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
