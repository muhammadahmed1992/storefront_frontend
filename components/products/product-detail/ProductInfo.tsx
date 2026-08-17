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

  const shortDesc = product.shortDescription?.trim();
  const fullDesc = product.description?.trim();
  const showShortDesc = shortDesc && shortDesc !== fullDesc && shortDesc.length < 200;

  return (
    <div className="grid content-start gap-3">
      <div>
        {product.brandSlug && product.brandName && (
          <Link
            href={brandHref(product.brandSlug)}
            className="text-xs font-semibold uppercase tracking-wider text-primary hover:underline"
          >
            {product.brandName}
          </Link>
        )}
        <h1 className="mt-1.5 text-xl font-semibold leading-tight sm:text-2xl">
          {product.name}
        </h1>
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
            <span className="text-xs font-medium text-green-700">
              {product.salesCount} sold
            </span>
          )}
        </div>
      )}

      {showShortDesc && (
        <p className="text-sm leading-relaxed text-secondary">{shortDesc}</p>
      )}

      <div
        className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
          inStock ? "text-green-700" : "text-red-600"
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            inStock ? "bg-green-600" : "bg-red-500"
          }`}
          aria-hidden="true"
        />
        {inStock
          ? `In stock${
              variant?.stockQuantity
                ? ` (${variant.stockQuantity} available)`
                : ""
            }`
          : "Out of stock"}
      </div>
    </div>
  );
}
