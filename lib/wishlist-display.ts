import type { ProductListItem, ProductVariant, WishlistEntry } from "@/lib/api-types";
import { resolveMediaUrl } from "@/lib/media";
import { formatMoney } from "@/lib/product-display";

/**
 * Maps GET /wishlist rows into a ProductListItem shape for ProductCard.
 * Uses backend pricing/stock — no fabricated variant catalog.
 */
export function wishlistEntryToProductListItem(
  entry: WishlistEntry,
  currencyCode: string
): ProductListItem {
  const price = entry.pricing.price ?? 0;
  const comparePrice = entry.pricing.comparePrice ?? price;
  const stock = entry.stockQuantity ?? 0;

  const variant: ProductVariant = {
    id: entry.variantId ?? entry.productId,
    sku: String(entry.productId),
    price: comparePrice,
    sellingPrice: price,
    finalPrice: price,
    discountPercent: entry.pricing.discountPercent,
    stockQuantity: stock,
    isActive: entry.isPurchasable || stock > 0,
  };

  return {
    id: entry.productId,
    name: entry.product.name,
    slug: entry.product.slug ?? String(entry.productId),
    categoryId: 0,
    categoryName: entry.product.categoryName ?? undefined,
    categorySlug: entry.product.categorySlug,
    brandId: 0,
    brandName: entry.product.brandName ?? undefined,
    brandSlug: null,
    isPurchasable: entry.isPurchasable,
    showMrp: Boolean(
      entry.pricing.comparePrice != null &&
        entry.pricing.price != null &&
        entry.pricing.comparePrice > entry.pricing.price
    ),
    primaryImageUrl: entry.product.image,
    averageRating: entry.averageRating,
    reviewCount: undefined,
    variants: [variant],
  };
}

export function wishlistEntryDisplayPrice(
  entry: WishlistEntry,
  currencyCode: string
): { price: string; oldPrice?: string } {
  const price = entry.pricing.price;
  if (price == null) return { price: formatMoney(0, currencyCode) };

  const compare = entry.pricing.comparePrice;
  if (compare != null && compare > price) {
    return {
      price: formatMoney(price, currencyCode),
      oldPrice: formatMoney(compare, currencyCode),
    };
  }

  return { price: formatMoney(price, currencyCode) };
}

export function wishlistEntryHref(entry: WishlistEntry): string {
  const brand = entry.product.brandName;
  const slug = entry.product.slug;
  if (brand && slug) {
    return `/products/${entry.productId}`;
  }
  return `/products/${entry.productId}`;
}

export function wishlistEntryImage(entry: WishlistEntry): string {
  return resolveMediaUrl(entry.product.image);
}
