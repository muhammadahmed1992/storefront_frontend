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

      {hasRating && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <RatingStars
            rating={ratingSummary!.averageRating}
            value={ratingSummary!.averageRating.toFixed(1)}
          />
          <span className="text-neutral-400" aria-hidden="true">
            •
          </span>
          <span className="inline-flex items-center gap-1.5 text-secondary">
            <svg
              className="h-4 w-4 text-violet-300"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M4 5.5C4 4.12 5.12 3 6.5 3h11C18.88 3 20 4.12 20 5.5v9c0 1.38-1.12 2.5-2.5 2.5H9l-4.5 3v-3H6.5C5.12 17 4 15.88 4 14.5v-9z" />
            </svg>
            {ratingSummary!.reviewCount}{" "}
            {ratingSummary!.reviewCount === 1 ? "review" : "reviews"}
          </span>
          {product.salesCount != null && product.salesCount > 0 && (
            <>
              <span className="text-neutral-400" aria-hidden="true">
                •
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-green-700">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path d="M6 6h15l-1.5 9h-12z" />
                  <circle cx="9" cy="20" r="1" />
                  <circle cx="18" cy="20" r="1" />
                  <path d="M2 2h3l1 4" />
                </svg>
                {product.salesCount} sold
              </span>
            </>
          )}
        </div>
      )}

      {!hasRating && product.salesCount != null && product.salesCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 font-medium text-green-700">
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M6 6h15l-1.5 9h-12z" />
              <circle cx="9" cy="20" r="1" />
              <circle cx="18" cy="20" r="1" />
              <path d="M2 2h3l1 4" />
            </svg>
            {product.salesCount} sold
          </span>
        </div>
      )}

      <p
        className={`inline-flex items-center gap-2 text-sm font-medium ${
          inStock ? "text-green-600" : "text-red-600"
        }`}
      >
        {inStock ? (
          <svg
            className="h-4.5 w-4.5 shrink-0"
            viewBox="0 0 20 21"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M18.3333 10.4999C18.3333 5.89754 14.6024 2.16658 10 2.16658C5.39763 2.16658 1.66667 5.89754 1.66667 10.4999C1.66667 15.1023 5.39763 18.8333 10 18.8333C14.6024 18.8333 18.3333 15.1023 18.3333 10.4999Z"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M6.66667 10.9167L8.75 13L13.3333 8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <svg
            className="h-4.5 w-4.5 shrink-0"
            viewBox="0 0 20 21"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M18.3333 10.4999C18.3333 5.89754 14.6024 2.16658 10 2.16658C5.39763 2.16658 1.66667 5.89754 1.66667 10.4999C1.66667 15.1023 5.39763 18.8333 10 18.8333C14.6024 18.8333 18.3333 15.1023 18.3333 10.4999Z"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M7.5 7.5L12.5 12.5M12.5 7.5L7.5 12.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        )}
        {inStock
          ? "In stock"
          : "Out of stock"}
      </p>
    </div>
  );
}
