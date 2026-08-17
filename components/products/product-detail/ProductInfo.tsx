import Link from "next/link";
import RatingStars from "@/components/ui/RatingStars";
import { brandHref } from "@/lib/product-listing";
import type { ProductDetailItem, ProductVariant } from "@/lib/api-types";

interface ProductRatingSummary {
  averageRating: number;
  reviewCount: number;
}

interface ProductInfoProps {
  product: ProductDetailItem;
  variant: ProductVariant | undefined;
  inStock: boolean;
  ratingSummary: ProductRatingSummary | null;
}

export default function ProductInfo({
  product,
  variant,
  inStock,
  ratingSummary,
}: ProductInfoProps) {
  const hasRating =
    ratingSummary != null &&
    ratingSummary.averageRating > 0 &&
    ratingSummary.reviewCount > 0;

  return (
    <div className="grid content-start gap-4">
      <div>
        {product.brandSlug && product.brandName && (
          <Link
            href={brandHref(product.brandSlug)}
            className="text-sm font-semibold uppercase tracking-wide text-primary hover:underline"
          >
            {product.brandName}
          </Link>
        )}
        <h1 className="mt-1 text-xl font-semibold sm:text-2xl">{product.name}</h1>
      </div>

      {(hasRating || (product.salesCount != null && product.salesCount > 0)) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {hasRating && (
            <>
              <RatingStars
                rating={ratingSummary!.averageRating}
                value={ratingSummary!.averageRating.toFixed(1)}
              />
              <span className="text-secondary">
                {ratingSummary!.reviewCount}{" "}
                {ratingSummary!.reviewCount === 1 ? "review" : "reviews"}
              </span>
            </>
          )}
          {product.salesCount != null && product.salesCount > 0 && (
            <span className="font-medium text-green-700">
              {product.salesCount} sold
            </span>
          )}
        </div>
      )}

      <p
        className={`text-sm font-semibold ${
          inStock ? "text-green-700" : "text-red-600"
        }`}
      >
        {inStock
          ? `In stock${
              variant?.stockQuantity
                ? ` (${variant.stockQuantity} available)`
                : ""
            }`
          : "Out of stock"}
      </p>
    </div>
  );
}
