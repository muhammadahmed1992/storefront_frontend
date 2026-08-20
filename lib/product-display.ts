import { cartLineKey } from "@/lib/cart";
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

/** Effective listing price — matches backend min variant price used for sort/filter. */
export function getProductListingPrice(product: ProductListItem): number {
  const activeVariants = product.variants.filter((v) => v.isActive);
  const variants = activeVariants.length > 0 ? activeVariants : product.variants;
  if (variants.length === 0) return 0;

  return Math.min(...variants.map((v) => v.finalPrice ?? v.price));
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

  if (showDiscounts && reference > finalPrice && reference > 0) {
    const hasDiscountLabel =
      showMrp ||
      (variant.discountPercent != null && variant.discountPercent > 0) ||
      variant.discountEnabled === true ||
      variant.discount_enabled === true;

    if (hasDiscountLabel) {
      return {
        price: formatMoney(finalPrice, currencyCode),
        oldPrice: formatMoney(reference, currencyCode),
      };
    }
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
  const variant = getDefaultVariant(product);
  return getProductHrefForVariant(product, variant);
}

export function getProductHrefForVariant(
  product: ProductListItem,
  variant: ProductVariant | undefined
): string {
  const brand = product.brandSlug;
  const slug = product.slug;
  const sku = variant?.sku;
  if (brand && slug && sku) {
    return `/${encodeURIComponent(brand)}/${encodeURIComponent(slug)}/${encodeURIComponent(sku)}`;
  }
  return `/products/${product.id}`;
}

export function pickVariantBySku(
  product: ProductListItem,
  sku: string | undefined | null
): ProductVariant | undefined {
  if (!sku?.trim()) return getDefaultVariant(product);
  const normalized = sku.trim().toLowerCase();
  return (
    product.variants.find(
      (variant) => variant.sku.trim().toLowerCase() === normalized
    ) ?? getDefaultVariant(product)
  );
}

/** Rounded discount % for card badges — only when backend reports a real discount. */
export function getVariantDiscountPercent(
  variant: ProductVariant | undefined,
  showDiscounts = true
): number | null {
  if (!variant || !showDiscounts) return null;

  const enabled =
    variant.discountEnabled ??
    variant.discount_enabled ??
    (variant.discountPercent != null && variant.discountPercent > 0);

  if (
    !enabled ||
    variant.discountPercent == null ||
    variant.discountPercent <= 0
  ) {
    return null;
  }

  return Math.round(variant.discountPercent);
}

export function isProductPurchasable(product: ProductListItem): boolean {
  if (!product.isPurchasable) return false;
  const variant = getDefaultVariant(product);
  return Boolean(variant?.isActive && (variant.stockQuantity ?? 0) > 0);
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
    id: cartLineKey(product.id, variant?.id),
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
