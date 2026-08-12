import type { ProductListItem } from "@/lib/api-types";

export type ProductCardVariant = "default" | "compact" | "featured";

export interface ProductCardLayout {
  imageAspect: string;
  imagePadding: string;
  bodyPadding: string;
  bodyGap: string;
  metaClass: string;
  nameClass: string;
  nameMinHeight: string;
  ratingClass: string;
  priceClass: string;
  oldPriceClass: string;
  discountClass: string;
  buttonClass: string;
  wishlistClass: string;
}

export const PRODUCT_CARD_LAYOUT: Record<ProductCardVariant, ProductCardLayout> =
  {
    default: {
      imageAspect: "aspect-square",
      imagePadding: "p-4 sm:p-5",
      bodyPadding: "p-3.5 pt-3",
      bodyGap: "gap-2",
      metaClass: "text-[11px] leading-tight",
      nameClass: "text-sm font-medium leading-snug",
      nameMinHeight: "min-h-[2.5rem]",
      ratingClass: "text-xs [&_svg]:h-3.5 [&_svg]:w-3.5",
      priceClass: "text-base tracking-tight",
      oldPriceClass: "text-xs font-normal",
      discountClass: "text-[11px] font-semibold",
      buttonClass: "h-9 min-h-9 py-2 text-sm",
      wishlistClass: "h-8 w-8",
    },
    compact: {
      imageAspect: "aspect-square",
      imagePadding: "p-3",
      bodyPadding: "p-2.5 pt-2",
      bodyGap: "gap-1.5",
      metaClass: "text-[10px] leading-tight",
      nameClass: "text-xs font-medium leading-snug",
      nameMinHeight: "min-h-[2.25rem]",
      ratingClass: "text-[10px] [&_svg]:h-3 [&_svg]:w-3",
      priceClass: "text-sm tracking-tight",
      oldPriceClass: "text-[11px] font-normal",
      discountClass: "text-[10px] font-semibold",
      buttonClass: "h-8 min-h-8 py-1.5 text-xs",
      wishlistClass: "h-7 w-7",
    },
    featured: {
      imageAspect: "aspect-[4/5] min-h-72 lg:min-h-80",
      imagePadding: "p-6 lg:p-8",
      bodyPadding: "p-4 lg:p-5 pt-3.5",
      bodyGap: "gap-2.5",
      metaClass: "text-xs leading-tight",
      nameClass: "text-base font-semibold leading-snug lg:text-lg",
      nameMinHeight: "min-h-[3rem] lg:min-h-[3.5rem]",
      ratingClass: "text-sm [&_svg]:h-4 [&_svg]:w-4",
      priceClass: "text-xl tracking-tight lg:text-2xl",
      oldPriceClass: "text-sm font-normal",
      discountClass: "text-xs font-semibold",
      buttonClass: "h-10 min-h-10",
      wishlistClass: "h-9 w-9",
    },
  };

export function getProductBrandName(product: ProductListItem): string | null {
  const name = product.brandName?.trim();
  return name || null;
}

export function getProductCategoryName(product: ProductListItem): string | null {
  const name = product.categoryName?.trim();
  return name || null;
}

/** Only returns rating data when the backend supplies a real average rating. */
export function getProductRating(product: ProductListItem): {
  averageRating: number;
  reviewCount?: number;
} | null {
  const rating = product.averageRating;
  if (rating == null || Number.isNaN(Number(rating)) || Number(rating) <= 0) {
    return null;
  }

  const reviewCount = product.reviewCount;
  return {
    averageRating: Number(rating),
    reviewCount:
      reviewCount != null && reviewCount > 0 ? reviewCount : undefined,
  };
}

export function formatProductMetaLine(
  brandName: string | null,
  categoryName: string | null
): string | null {
  if (brandName && categoryName) return `${brandName} · ${categoryName}`;
  return brandName ?? categoryName;
}
