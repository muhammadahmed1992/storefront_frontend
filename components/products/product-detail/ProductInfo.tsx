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
            className="text-xs font-bold uppercase tracking-wider text-primary hover:underline"
          >
            {product.brandName}
          </Link>
        )}
        <h1 className="mt-2 text-2xl font-bold leading-tight text-neutral-900 sm:text-2xl lg:text-3xl">
          {product.name}
        </h1>
      </div>

      {(hasRating || (product.salesCount != null && product.salesCount > 0)) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
          {hasRating && (
            <>
              <RatingStars
                rating={ratingSummary!.averageRating}
                value={ratingSummary!.averageRating.toFixed(1)}
              />
              <span className="text-sm text-secondary">
                {ratingSummary!.reviewCount}{" "}
                {ratingSummary!.reviewCount === 1 ? "review" : "reviews"}
              </span>
            </>
          )}
          {product.salesCount != null && product.salesCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">
              <svg
                className="h-3.5 w-3.5"
                fill="currentColor"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path d="M1 1.5A1.5 1.5 0 012.5 0h3A1.5 1.5 0 017 1.5v3A1.5 1.5 0 015.5 6h-3A1.5 1.5 0 011 4.5v-3zM2.5 1a.5.5 0 00-.5.5v3a.5.5 0 00.5.5h3a.5.5 0 00.5-.5v-3a.5.5 0 00-.5-.5h-3zm9-1A1.5 1.5 0 0010 1.5v3A1.5 1.5 0 0011.5 6h3A1.5 1.5 0 0016 4.5v-3A1.5 1.5 0 0014.5 0h-3zm.5 1.5a.5.5 0 01.5-.5h3a.5.5 0 01.5.5v3a.5.5 0 01-.5.5h-3a.5.5 0 01-.5-.5v-3zM1 11.5A1.5 1.5 0 012.5 10h3A1.5 1.5 0 017 11.5v3A1.5 1.5 0 015.5 16h-3A1.5 1.5 0 011 14.5v-3zm1.5-.5a.5.5 0 00-.5.5v3a.5.5 0 00.5.5h3a.5.5 0 00.5-.5v-3a.5.5 0 00-.5-.5h-3zm9-1A1.5 1.5 0 0010 11.5v3A1.5 1.5 0 0011.5 16h3a1.5 1.5 0 001.5-1.5v-3A1.5 1.5 0 0014.5 10h-3zm.5 1.5a.5.5 0 01.5-.5h3a.5.5 0 01.5.5v3a.5.5 0 01-.5.5h-3a.5.5 0 01-.5-.5v-3z" />
              </svg>
              {product.salesCount} sold
            </span>
          )}
        </div>
      )}

      <div
        className={`inline-flex w-fit items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${
          inStock
            ? "bg-green-50 text-green-700"
            : "bg-red-50 text-red-600"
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
