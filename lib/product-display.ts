import type { ProductListItem, ProductVariant } from "@/lib/api-types";
import { resolveMediaUrl } from "@/lib/media";

const CURRENCY_SYMBOLS: Record<string, string> = {
  PKR: "Rs.",
  USD: "$",
  EUR: "€",
  GBP: "£",
  AED: "AED ",
  SAR: "SAR ",
};

/** Display prices are strings ("$1,970.00") — strip formatting to compute. */
export function parsePrice(price: string): number {
  return Number(price.replace(/[^0-9.]/g, "")) || 0;
}

/** Format a numeric amount with the tenant currency code. */
export function formatMoney(amount: number, currencyCode = "EUR"): string {
  const code = currencyCode.toUpperCase();
  const symbol = CURRENCY_SYMBOLS[code] ?? `${code} `;
  const formatted = amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${symbol}${formatted}`;
}

export function getDefaultVariant(product: ProductListItem): ProductVariant | undefined {
  const active = product.variants.filter((v) => v.isActive);
  const inStock = active.filter((v) => v.stockQuantity > 0);
  return inStock[0] ?? active[0] ?? product.variants[0];
}

export function getVariantDisplayPrice(
  variant: ProductVariant | undefined,
  showMrp: boolean,
  currencyCode: string,
  showDiscounts = true
): { price: string; oldPrice?: string } {
  if (!variant) return { price: formatMoney(0, currencyCode) };

  const finalPrice = variant.finalPrice ?? variant.price;
  const reference = variant.price;

  if (showDiscounts && showMrp && reference > finalPrice && reference > 0) {
    return {
      price: formatMoney(finalPrice, currencyCode),
      oldPrice: formatMoney(reference, currencyCode),
    };
  }

  return { price: formatMoney(finalPrice, currencyCode) };
}

export function getProductDisplayPrice(
  product: ProductListItem,
  currencyCode: string,
  showDiscounts = true
): { price: string; oldPrice?: string } {
  return getVariantDisplayPrice(
    getDefaultVariant(product),
    product.showMrp,
    currencyCode,
    showDiscounts
  );
}

export function getProductHref(product: ProductListItem): string {
  const brand = product.brandSlug;
  const slug = product.slug;
  const sku = getDefaultVariant(product)?.sku;
  if (brand && slug && sku) {
    return `/${encodeURIComponent(brand)}/${encodeURIComponent(slug)}/${encodeURIComponent(sku)}`;
  }
  return `/products/${product.id}`;
}

export function toCartRef(
  product: ProductListItem,
  currencyCode: string,
  variant: ProductVariant | undefined = getDefaultVariant(product)
) {
  const { price, oldPrice } = getVariantDisplayPrice(
    variant,
    product.showMrp,
    currencyCode
  );
  return {
    id: variant ? `${product.id}-${variant.id}` : String(product.id),
    productId: product.id,
    variantId: variant?.id,
    sku: variant?.sku,
    name: product.name,
    price,
    oldPrice,
    image: resolveMediaUrl(product.primaryImageUrl),
  };
}

/** Wishlist snapshot — keyed by product id (wishlists are product-level). */
export function toWishlistRef(product: ProductListItem, currencyCode: string) {
  return { ...toCartRef(product, currencyCode), id: String(product.id) };
}
