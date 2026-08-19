import { StarHalfIcon, StarIcon } from "@/components/ui/icons";

const MAX_STARS = 5;

type StarFill = "full" | "half" | "empty";

interface RatingStarsProps {
  /** Rating on a 0–5 scale; supports half-star display. */
  rating: number;
  /** Optional text rendered after the stars, e.g. the numeric value. */
  value?: string;
  className?: string;
}

function starFillAt(index: number, rating: number): StarFill {
  const starValue = index + 1;
  if (rating >= starValue) return "full";
  if (rating >= starValue - 0.5) return "half";
  return "empty";
}

/** Star rating row with half-star support for fractional averages. */
export default function RatingStars({
  rating,
  value,
  className = "",
}: RatingStarsProps) {
  const clamped = Math.min(MAX_STARS, Math.max(0, rating));

  return (
    <span
      className={`inline-flex items-center gap-1 ${className}`.trim()}
      aria-label={`Rated ${clamped} out of ${MAX_STARS} stars`}
    >
      {Array.from({ length: MAX_STARS }, (_, index) => {
        const fill = starFillAt(index, clamped);
        const starClass = "h-4 w-4";

        if (fill === "half") {
          return (
            <StarHalfIcon
              key={index}
              aria-hidden
              className={`${starClass} fill-orange-400 text-orange-400`}
            />
          );
        }

        return (
          <StarIcon
            key={index}
            aria-hidden
            className={`${starClass} ${
              fill === "full"
                ? "fill-orange-400 text-orange-400"
                : "text-neutral-300"
            }`}
          />
        );
      })}
      {value && (
        <span className="ml-0.5 font-medium text-orange-600">{value}</span>
      )}
    </span>
  );
}
