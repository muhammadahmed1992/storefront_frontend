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

const SIDEBAR_PREVIEW_COUNT = 2;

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

function reviewerInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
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

function reviewerName(review: ReviewItem): string {
  return (
    review.displayName?.trim() ||
    review.userName?.trim() ||
    "Verified customer"
  );
}

function SidebarReviewCard({ review }: { review: ReviewItem }) {
  const name = reviewerName(review);

  return (
    <article className="rounded-lg border border-neutral-200 bg-white p-4">
      <div className="mb-3 flex items-start gap-3">
        <span
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-sm font-semibold text-neutral-600"
        >
          {reviewerInitials(name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-neutral-900">{name}</span>
            <RatingStars
              rating={review.rating}
              value={review.rating.toFixed(1)}
              className="[&_svg]:h-3.5 [&_svg]:w-3.5"
            />
          </div>
          {review.verifiedPurchase && (
            <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-green-600">
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 20 21"
                fill="none"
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
              Verified buyer
            </span>
          )}
        </div>
      </div>
      {review.comment && (
        <p className="text-sm leading-relaxed text-neutral-600">
          {review.comment}
        </p>
      )}
      {review.createdAt && (
        <p className="mt-2 text-xs text-secondary">
          {formatDate(review.createdAt)}
        </p>
      )}
    </article>
  );
}

function ReviewRow({ review }: { review: ReviewItem }) {
  const name = reviewerName(review);

  return (
    <li className="bg-white p-4 first:rounded-t-lg last:rounded-b-lg">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <RatingStars rating={review.rating} />
        <span className="text-sm font-semibold text-neutral-900">{name}</span>
        {review.verifiedPurchase && (
          <span className="text-xs font-medium text-green-600">
            Verified buyer
          </span>
        )}
        {review.createdAt && (
          <span className="text-xs text-secondary">
            · {formatDate(review.createdAt)}
          </span>
        )}
      </div>
      {review.comment && (
        <p className="text-sm leading-relaxed text-secondary">{review.comment}</p>
      )}
    </li>
  );
}

function MyReviewForm({
  productId,
  review,
  compact = false,
}: {
  productId: number;
  review: ReviewItem | null;
  compact?: boolean;
}) {
  const dispatch = useAppDispatch();
  const mutation = useAppSelector(selectReviewMutation);
  const isEditing = review != null;
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? "");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (rating < 1) return;
    const trimmedComment = comment.trim();
    if (!trimmedComment) return;

    if (isEditing && review) {
      dispatch(updateReview({ id: review.id, rating, comment: trimmedComment }));
    } else {
      dispatch(createReview({ productId, rating, comment: trimmedComment }));
    }
  };

  return (
    <form
      onSubmit={submit}
      className={`grid gap-3.5 ${compact ? "rounded-lg border border-neutral-200 bg-neutral-50 p-4" : ""}`}
    >
      <h3 className="text-base font-semibold text-neutral-900">
        {isEditing ? "Your review" : "Add a review"}
      </h3>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
          Rating
        </label>
        <StarPicker value={rating} onChange={setRating} />
      </div>
      <div>
        <label
          htmlFor="review-comment"
          className="mb-1.5 block text-xs font-semibold text-neutral-700"
        >
          Review
        </label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Share your experience with this product"
          rows={compact ? 3 : 4}
          maxLength={200}
          required
          className="form-control h-auto py-2 text-sm"
        />
        <p className="mt-1 text-xs text-secondary">
          {comment.trim().length}/200 characters
        </p>
      </div>
      {mutation.status === "failed" && mutation.error && (
        <p className="text-sm text-red-600">{mutation.error}</p>
      )}
      <div className="flex flex-col gap-2">
        <button
          type="submit"
          disabled={
            rating < 1 ||
            !comment.trim() ||
            mutation.status === "loading"
          }
          className="btn btn-primary w-full disabled:opacity-50"
        >
          {mutation.status === "loading"
            ? "Saving…"
            : isEditing
              ? "Update review"
              : "Submit review"}
        </button>
        {isEditing && review && (
          <button
            type="button"
            onClick={() => dispatch(deleteReview(review.id))}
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

function MyReviewSection({
  productId,
  compact = false,
}: {
  productId: number;
  compact?: boolean;
}) {
  const { data: context, status } = useAppSelector(selectMyReview);

  if (status === "loading" || status === "idle") {
    return (
      <div aria-busy className="h-24 animate-pulse rounded-base bg-neutral-200" />
    );
  }

  if (!context) return null;

  if (!context.review && !context.canReview) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-center">
        <p className="text-sm text-secondary">
          Only verified buyers who have received this product can leave a
          review.
        </p>
      </div>
    );
  }

  return (
    <MyReviewForm
      key={context.review?.id ?? "new"}
      productId={productId}
      review={context.review}
      compact={compact}
    />
  );
}

function ProductReviewsSidebar({ productId }: { productId: number }) {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const { data: reviews, status, error } = useAppSelector(selectProductReviews);
  const { data: stats } = useAppSelector(selectReviewStats);
  const [showAll, setShowAll] = useState(false);

  const visibleReviews = showAll
    ? reviews
    : reviews.slice(0, SIDEBAR_PREVIEW_COUNT);
  const totalReviews = stats?.totalReviews ?? reviews.length;
  const hasMore = reviews.length > SIDEBAR_PREVIEW_COUNT;

  return (
    <section aria-label="Customer reviews">
      <h2 className="mb-4 text-sm font-medium text-secondary">Reviews</h2>

      {status === "loading" || status === "idle" ? (
        <div aria-busy className="grid gap-3">
          {Array.from({ length: 2 }, (_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-lg bg-neutral-100"
            />
          ))}
        </div>
      ) : status === "failed" ? (
        <p className="text-sm text-secondary">Could not load reviews: {error}</p>
      ) : reviews.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 p-6 text-center">
          <p className="text-sm text-secondary">
            No reviews yet — be the first to share your experience.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {visibleReviews.map((review) => (
            <SidebarReviewCard key={review.id} review={review} />
          ))}
          {hasMore && !showAll && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="btn btn-default w-full rounded-lg bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
            >
              View all {totalReviews}{" "}
              {totalReviews === 1 ? "review" : "reviews"}
            </button>
          )}
        </div>
      )}

      <div className="mt-5">
        {isAuthenticated ? (
          <MyReviewSection productId={productId} compact />
        ) : (
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-center">
            <p className="mb-2 text-sm text-secondary">
              Have you used this product?
            </p>
            <Link href="/signin" className="btn btn-primary btn-sm w-full">
              Sign in to write a review
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

function ProductReviewsFull({ productId }: { productId: number }) {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const { data: reviews, status, error } = useAppSelector(selectProductReviews);
  const { data: stats } = useAppSelector(selectReviewStats);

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
            <p className="text-sm text-secondary">
              Could not load reviews: {error}
            </p>
          ) : reviews.length === 0 ? (
            <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 p-8 text-center">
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
              <Link href="/signin" className="btn btn-primary btn-sm w-full">
                Sign in to write a review
              </Link>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}

interface ProductReviewsProps {
  productId: number;
  layout?: "sidebar" | "full";
}

export default function ProductReviews({
  productId,
  layout = "full",
}: ProductReviewsProps) {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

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

  if (layout === "sidebar") {
    return <ProductReviewsSidebar productId={productId} />;
  }

  return <ProductReviewsFull productId={productId} />;
}
