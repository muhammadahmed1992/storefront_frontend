"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import RatingStars from "@/components/ui/RatingStars";
import { StarIcon, TrashIcon } from "@/components/ui/icons";
import type { ReviewItem } from "@/lib/api-types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearReviews,
  selectIsAuthenticated,
  selectMyReview,
  selectProductReviews,
  selectReviewMutation,
  selectReviewStats,
} from "@/store/slices";
import {
  createReview,
  deleteReview,
  fetchMyReview,
  fetchProductReviews,
  fetchReviewStats,
  updateReview,
} from "@/services/thunks/reviewThunks";

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function StarPicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Your rating" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star > 1 ? "s" : ""}`}
          onClick={() => onChange(star)}
          className="p-0.5"
        >
          <StarIcon
            className={`h-6 w-6 ${
              star <= value
                ? "text-orange-400 fill-orange-400"
                : "text-neutral-300"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function ReviewRow({ review }: { review: ReviewItem }) {
  return (
    <li className="bg-white p-4 first:rounded-t-lg last:rounded-b-lg">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <RatingStars rating={review.rating} />
        <span className="text-sm font-semibold text-neutral-900">
          {review.userName ?? "Verified customer"}
        </span>
        {review.createdAt && (
          <span className="text-xs text-secondary">
            · {formatDate(review.createdAt)}
          </span>
        )}
      </div>
      {review.title && (
        <p className="mb-1 text-sm font-semibold text-neutral-900">{review.title}</p>
      )}
      {review.comment && (
        <p className="text-sm leading-relaxed text-secondary">{review.comment}</p>
      )}
    </li>
  );
}

/**
 * Review form for the signed-in user — creates or updates their review.
 * Mounted with key={mine?.id} so the fields re-seed when the review loads.
 */
function MyReviewForm({
  productId,
  mine,
}: {
  productId: number;
  mine: ReviewItem | null;
}) {
  const dispatch = useAppDispatch();
  const mutation = useAppSelector(selectReviewMutation);
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [title, setTitle] = useState(mine?.title ?? "");
  const [comment, setComment] = useState(mine?.comment ?? "");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (rating < 1) return;
    if (mine) {
      dispatch(updateReview({ id: mine.id, rating, title, comment }));
    } else {
      dispatch(createReview({ productId, rating, title, comment }));
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-3.5">
      <h3 className="text-base font-semibold text-neutral-900">
        {mine ? "Your review" : "Write a review"}
      </h3>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
          Rating
        </label>
        <StarPicker value={rating} onChange={setRating} />
      </div>
      <div>
        <label htmlFor="review-title" className="mb-1.5 block text-xs font-semibold text-neutral-700">
          Title (optional)
        </label>
        <input
          id="review-title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Summarize your experience"
          className="form-control"
        />
      </div>
      <div>
        <label htmlFor="review-comment" className="mb-1.5 block text-xs font-semibold text-neutral-700">
          Review
        </label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Share your experience with this product"
          rows={4}
          className="form-control h-auto py-2 text-sm"
        />
      </div>
      {mutation.status === "failed" && mutation.error && (
        <p className="text-sm text-red-600">{mutation.error}</p>
      )}
      <div className="flex flex-col gap-2">
        <button
          type="submit"
          disabled={rating < 1 || mutation.status === "loading"}
          className="btn btn-primary w-full disabled:opacity-50"
        >
          {mutation.status === "loading"
            ? "Saving…"
            : mine
              ? "Update review"
              : "Submit review"}
        </button>
        {mine && (
          <button
            type="button"
            onClick={() => dispatch(deleteReview(mine.id))}
            disabled={mutation.status === "loading"}
            className="btn btn-ghost btn-sm w-full text-red-600 hover:bg-red-50"
          >
            <TrashIcon />
            Delete review
          </button>
        )}
      </div>
    </form>
  );
}

/** Loads the user's review, then mounts the form keyed by it. */
function MyReviewSection({ productId }: { productId: number }) {
  const { data: mine, status } = useAppSelector(selectMyReview);

  if (status === "loading" || status === "idle") {
    return (
      <div aria-busy className="h-24 animate-pulse rounded-base bg-neutral-200" />
    );
  }

  return (
    <MyReviewForm key={mine?.id ?? "new"} productId={productId} mine={mine} />
  );
}

/**
 * Product reviews section with stats, list, and review form.
 * Always renders (even with 0 reviews) to allow users to write first review.
 * Displays proper empty state when no reviews exist.
 */
export default function ProductReviews({ productId }: { productId: number }) {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const { data: reviews, status, error } = useAppSelector(selectProductReviews);
  const { data: stats } = useAppSelector(selectReviewStats);

  useEffect(() => {
    dispatch(fetchProductReviews(productId));
    dispatch(fetchReviewStats(productId));
    return () => {
      dispatch(clearReviews());
    };
  }, [dispatch, productId]);

  useEffect(() => {
    if (isAuthenticated) dispatch(fetchMyReview(productId));
  }, [dispatch, isAuthenticated, productId]);

  return (
    <section aria-label="Customer reviews" className="card mt-8 p-6 lg:p-8">
      <header className="mb-5 flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold">Customer reviews</h2>
        {stats && (
          <span className="flex items-center gap-2">
            <RatingStars
              rating={stats.averageRating}
              value={stats.averageRating.toFixed(1)}
            />
            <span className="text-sm text-secondary">
              ({stats.totalReviews}{" "}
              {stats.totalReviews === 1 ? "review" : "reviews"})
            </span>
          </span>
        )}
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div>
          {status === "loading" || status === "idle" ? (
            <div aria-busy className="grid gap-3">
              {Array.from({ length: 3 }, (_, index) => (
                <div
                  key={index}
                  className="h-20 animate-pulse rounded-lg bg-neutral-100"
                />
              ))}
            </div>
          ) : status === "failed" ? (
            <p className="text-sm text-secondary">Could not load reviews: {error}</p>
          ) : reviews.length === 0 ? (
            <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 p-8 text-center">
              <svg
                className="mx-auto mb-3 h-12 w-12 text-neutral-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                />
              </svg>
              <p className="text-sm text-secondary">
                No reviews yet — be the first to share your experience.
              </p>
            </div>
          ) : (
            <ul className="rounded-lg border divide-y">
              {reviews.map((review) => (
                <ReviewRow key={review.id} review={review} />
              ))}
            </ul>
          )}
        </div>

        <aside className="rounded-lg border bg-neutral-50 p-5">
          {isAuthenticated ? (
            <MyReviewSection productId={productId} />
          ) : (
            <div className="text-center">
              <p className="mb-2 text-sm text-secondary">
                Have you used this product?
              </p>
              <Link
                href="/signin"
                className="btn btn-primary btn-sm w-full"
              >
                Sign in to write a review
              </Link>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
