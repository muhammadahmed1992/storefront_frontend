import RatingStars from "@/components/ui/RatingStars";
import type { StorefrontReviewItem } from "@/lib/api-types";

const accentClasses = [
  "bg-primary-100 text-primary-700",
  "bg-orange-100 text-orange-700",
  "bg-green-100 text-green-700",
  "bg-blue-100 text-blue-700",
] as const;

function reviewAccentClass(id: number): string {
  return accentClasses[Math.abs(id) % accentClasses.length];
}

function reviewInitials(displayName: string): string {
  return displayName
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function ReviewCard({
  review,
}: {
  review: StorefrontReviewItem;
}) {
  const initials = reviewInitials(review.displayName);
  const subtitle = review.verifiedPurchase ? "Verified purchase" : null;

  return (
    <figure className="card h-full p-4 shadow-card sm:p-6">
      <RatingStars rating={review.rating} />
      <blockquote className="mt-3 text-secondary">
        “{review.comment}”
      </blockquote>
      <figcaption className="mt-5 flex items-center gap-3">
        <span
          aria-hidden
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-semibold ${reviewAccentClass(review.id)}`}
        >
          {initials}
        </span>
        <span>
          <span className="block font-semibold">{review.displayName}</span>
          {subtitle && (
            <span className="text-sm text-secondary">{subtitle}</span>
          )}
        </span>
      </figcaption>
    </figure>
  );
}
