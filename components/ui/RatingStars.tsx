import { StarIcon } from "@/components/ui/icons";

const MAX_STARS = 5;

interface RatingStarsProps {
  /** Rating on a 0–5 scale; fractions are rounded to the nearest star. */
  rating: number;
  /** Optional text rendered after the stars, e.g. the numeric value. */
  value?: string;
  className?: string;
}

/** Star rating row — replaces the old emoji stars everywhere. */
export default function RatingStars({
  rating,
  value,
  className = "",
}: RatingStarsProps) {
  const filled = Math.min(MAX_STARS, Math.max(0, Math.round(rating)));

  return (
    <span
      className={`inline-flex items-center gap-1 ${className}`.trim()}
      aria-label={`Rated ${rating} out of ${MAX_STARS} stars`}
    >
      {Array.from({ length: MAX_STARS }, (_, index) => (
        <StarIcon
          key={index}
          aria-hidden
          className={`h-4 w-4 ${
            index < filled
              ? "text-orange-400 fill-orange-400"
              : "text-neutral-300"
          }`}
        />
      ))}
      {value && <span className="ml-1 text-orange-400">{value}</span>}
    </span>
  );
}
