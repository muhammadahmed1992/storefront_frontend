import type { Review } from "@/lib/home-data";

const accentClasses: Record<Review["accent"], string> = {
  primary: "bg-primary-100 text-primary-700",
  orange: "bg-orange-100 text-orange-700",
  green: "bg-green-100 text-green-700",
  blue: "bg-blue-100 text-blue-700",
};

function Stars({ rating }: { rating: number }) {
  return (
    <span
      className="text-orange-400 tracking-wide"
      aria-label={`Rated ${rating} out of 5 stars`}
    >
      {"★".repeat(rating)}
      <span className="text-neutral-300">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

export default function ReviewCard({ review }: { review: Review }) {
  const initials = review.name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("");

  return (
    <figure className="card h-full p-6 shadow-card">
      <Stars rating={review.rating} />
      <blockquote className="mt-3 text-secondary">
        “{review.text}”
      </blockquote>
      <figcaption className="mt-5 flex items-center gap-3">
        <span
          aria-hidden
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-semibold ${accentClasses[review.accent]}`}
        >
          {initials}
        </span>
        <span>
          <span className="block font-semibold">{review.name}</span>
          <span className="text-sm text-secondary">{review.location}</span>
        </span>
      </figcaption>
    </figure>
  );
}
