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
    <li className="border-b py-4 last:border-b-0">
      <div className="flex flex-wrap items-center gap-2">
        <RatingStars rating={review.rating} />
        <span className="font-semibold">
          {review.userName ?? "Verified customer"}
        </span>
        {review.createdAt && (
          <span className="text-sm text-secondary">
            {formatDate(review.createdAt)}
          </span>
        )}
      </div>
      {review.title && <p className="mt-1 font-semibold">{review.title}</p>}
      {review.comment && (
        <p className="mt-1 text-secondary">{review.comment}</p>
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
    <form onSubmit={submit} className="grid gap-3">
      <h6>{mine ? "Your review" : "Write a review"}</h6>
      <StarPicker value={rating} onChange={setRating} />
      <input
        type="text"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Title (optional)"
        aria-label="Review title"
        className="form-control"
      />
      <textarea
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        placeholder="Share your experience with this product"
        aria-label="Review comment"
        rows={3}
        className="form-control h-auto py-2"
      />
      {mutation.status === "failed" && mutation.error && (
        <p className="text-sm text-red-600">{mutation.error}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={rating < 1 || mutation.status === "loading"}
          className="btn btn-primary disabled:opacity-50"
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
            className="btn btn-default"
          >
            <TrashIcon />
            Delete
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

/** Product reviews: stats + list + the signed-in user's own review form. */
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
    <section aria-label="Customer reviews" className="card mt-6 p-5 lg:p-8">
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <h4>Customer reviews</h4>
        {stats && (
          <span className="flex items-center gap-2">
            <RatingStars
              rating={stats.averageRating}
              value={stats.averageRating.toFixed(1)}
            />
            <span className="text-secondary">
              ({stats.totalReviews}{" "}
              {stats.totalReviews === 1 ? "review" : "reviews"})
            </span>
          </span>
        )}
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          {status === "loading" || status === "idle" ? (
            <div aria-busy className="grid gap-3">
              {Array.from({ length: 3 }, (_, index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-base bg-neutral-200"
                />
              ))}
            </div>
          ) : status === "failed" ? (
            <p className="text-secondary">Could not load reviews: {error}</p>
          ) : reviews.length === 0 ? (
            <p className="text-secondary">
              No reviews yet — be the first to share your experience.
            </p>
          ) : (
            <ul>
              {reviews.map((review) => (
                <ReviewRow key={review.id} review={review} />
              ))}
            </ul>
          )}
        </div>

        <aside className="rounded-base border p-4">
          {isAuthenticated ? (
            <MyReviewSection productId={productId} />
          ) : (
            <p className="text-secondary">
              <Link href="/signin" className="text-primary">
                Sign in
              </Link>{" "}
              to write a review.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
