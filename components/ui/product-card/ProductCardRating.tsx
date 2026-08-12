import RatingStars from "@/components/ui/RatingStars";
import type { ProductCardLayout } from "@/components/ui/product-card/product-card-config";

interface ProductCardRatingProps {
  averageRating: number;
  reviewCount?: number;
  layout: ProductCardLayout;
}

export default function ProductCardRating({
  averageRating,
  reviewCount,
  layout,
}: ProductCardRatingProps) {
  const hasRating = averageRating > 0;

  return (
    <div
      className={`${layout.ratingClass} flex min-h-[1.125rem] items-center gap-1.5`}
      aria-hidden={!hasRating}
    >
      <RatingStars
        rating={averageRating}
        value={hasRating ? averageRating.toFixed(1) : undefined}
        className="gap-0.5"
      />
      {hasRating && reviewCount != null && reviewCount > 0 && (
        <span className="text-secondary">
          ({reviewCount.toLocaleString()} review{reviewCount === 1 ? "" : "s"})
        </span>
      )}
    </div>
  );
}
