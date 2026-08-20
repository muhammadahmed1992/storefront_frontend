"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import RatingStars from "@/components/ui/RatingStars";
import { PencilIcon, StarIcon, TrashIcon } from "@/components/ui/icons";
import type { ReviewItem, ReviewStats } from "@/lib/api-types";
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

function getRatingDistribution(stats: ReviewStats) {
  if (stats.ratingDistribution?.length) {
    return stats.ratingDistribution;
  }

  return [5, 4, 3, 2, 1].map((rating) => {
    const count = Number(stats.distribution?.[String(rating)] ?? 0);
    return {
      rating,
      count,
      percentage:
        stats.totalReviews > 0
          ? Math.round((count / stats.totalReviews) * 100)
          : 0,
    };
  });
}

function ReviewStatsSummary({
  stats,
  onWriteReview,
  className = "",
}: {
  stats: ReviewStats;
  onWriteReview?: () => void;
  className?: string;
}) {
  const distribution = getRatingDistribution(stats);

  return (
    <div
      className={`rounded-lg border border-neutral-200 bg-white p-4 ${className}`.trim()}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <RatingStars
          rating={stats.averageRating}
          className="[&_svg]:h-5 [&_svg]:w-5"
        />
        <span className="text-sm font-medium text-neutral-900">
          {stats.averageRating.toFixed(1)} out of 5
        </span>
      </div>
      <p className="mt-1.5 text-xs text-neutral-600">
        {stats.totalReviews}{" "}
        {stats.totalReviews === 1 ? "rating" : "ratings"}
      </p>

      <div className="mt-4 grid gap-1.5" aria-label="Rating breakdown">
        {distribution.map((row) => (
          <div
            key={row.rating}
            className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-2"
          >
            <span className="flex items-center gap-0.5 text-xs text-neutral-700">
              {row.rating}
              <StarIcon
                aria-hidden
                className="h-3 w-3 fill-orange-400 text-orange-400"
              />
            </span>
            <div
              className="h-2.5 overflow-hidden rounded-sm bg-neutral-200"
              role="presentation"
            >
              <div
                className="h-full rounded-sm bg-orange-400"
                style={{ width: `${row.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {onWriteReview && (
        <button
          type="button"
          onClick={onWriteReview}
          className="btn btn-default mt-4 w-full gap-2 rounded-lg border-neutral-300 bg-white text-sm font-medium text-neutral-900 hover:bg-neutral-50"
        >
          <PencilIcon aria-hidden className="h-4 w-4" />
          Write a review
        </button>
      )}
    </div>
  );
}

function ReviewStatsSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-busy
      className={`animate-pulse rounded-lg border border-neutral-200 bg-white p-4 ${className}`.trim()}
    >
      <div className="h-5 w-36 rounded bg-neutral-200" />
      <div className="mt-2 h-3 w-24 rounded bg-neutral-200" />
      <div className="mt-4 grid gap-2">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="h-2.5 rounded bg-neutral-200" />
        ))}
      </div>
      <div className="mt-4 h-10 rounded-lg bg-neutral-200" />
    </div>
  );
}

function ReviewFormSection({
  productId,
  compact = false,
}: {
  productId: number;
  compact?: boolean;
}) {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  return (
    <div id="product-review-form">
      {isAuthenticated ? (
        <MyReviewSection productId={productId} compact={compact} />
      ) : (
        <SignInReviewPrompt prominent={!compact} />
      )}
    </div>
  );
}

function NoReviewsPrompt({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`flex flex-col items-center text-center ${
        compact ? "px-4 py-6" : "rounded-lg border border-neutral-200 bg-neutral-50 px-6 py-10 lg:items-start lg:text-left"
      }`}
    >
      <span
        aria-hidden
        className={`mb-4 flex items-center justify-center rounded-full bg-orange-100 ${
          compact ? "h-12 w-12" : "h-14 w-14"
        }`}
      >
        <StarIcon
          className={`text-orange-400 fill-orange-400 ${
            compact ? "h-6 w-6" : "h-7 w-7"
          }`}
        />
      </span>
      <h3 className={`font-bold text-neutral-900 ${compact ? "text-base" : "text-lg"}`}>
        No reviews yet
      </h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-neutral-600">
        Be the first to share your experience with this product.
      </p>
    </div>
  );
}

function SignInReviewPrompt({ prominent = false }: { prominent?: boolean }) {
  return (
    <div className={prominent ? "" : "rounded-lg border border-neutral-200 bg-white p-4 text-center"}>
      <h3 className={`font-semibold text-neutral-900 ${prominent ? "text-base" : "text-sm"}`}>
        {prominent ? "Write the first review" : "Have you used this product?"}
      </h3>
      <p className="mt-1.5 text-sm text-neutral-600">
        Sign in to tell others what you think.
      </p>
      <Link
        href="/signin"
        className={`btn btn-primary mt-4 w-full ${prominent ? "" : "btn-sm"}`}
      >
        Sign in to write a review
      </Link>
    </div>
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
  onCancel,
}: {
  productId: number;
  review: ReviewItem | null;
  compact?: boolean;
  onCancel?: () => void;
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
        {isEditing ? "Edit your review" : "Add a review"}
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
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={mutation.status === "loading"}
            className="btn btn-ghost btn-sm w-full"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function MyReviewDisplay({
  review,
  onEdit,
  compact = false,
}: {
  review: ReviewItem;
  onEdit: () => void;
  compact?: boolean;
}) {
  const dispatch = useAppDispatch();
  const mutation = useAppSelector(selectReviewMutation);
  const name = reviewerName(review);

  return (
    <article
      className={`rounded-lg border border-neutral-200 bg-neutral-50 p-4 ${compact ? "" : ""}`.trim()}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-neutral-900">Your review</h3>
        <button
          type="button"
          onClick={onEdit}
          className="btn btn-ghost btn-sm shrink-0 gap-1.5 text-neutral-700"
        >
          <PencilIcon aria-hidden className="h-3.5 w-3.5" />
          Edit
        </button>
      </div>

      <div className="mb-3 flex items-start gap-3">
        <span
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-neutral-600"
        >
          {reviewerInitials(name)}
        </span>
        <div className="min-w-0 flex-1">
          <RatingStars
            rating={review.rating}
            value={review.rating.toFixed(1)}
            className="[&_svg]:h-3.5 [&_svg]:w-3.5"
          />
          {review.verifiedPurchase && (
            <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-green-600">
              Verified buyer
            </span>
          )}
        </div>
      </div>

      {review.comment && (
        <p className="text-sm leading-relaxed text-neutral-600">{review.comment}</p>
      )}
      {review.createdAt && (
        <p className="mt-2 text-xs text-secondary">{formatDate(review.createdAt)}</p>
      )}

      <button
        type="button"
        onClick={() => dispatch(deleteReview(review.id))}
        disabled={mutation.status === "loading"}
        className="btn btn-ghost btn-sm mt-3 w-full text-red-600 hover:bg-red-50"
      >
        <TrashIcon />
        Delete review
      </button>
    </article>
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
  const mutation = useAppSelector(selectReviewMutation);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (mutation.status === "succeeded") {
      setIsEditing(false);
    }
  }, [mutation.status]);

  useEffect(() => {
    if (!context?.review) {
      setIsEditing(false);
    }
  }, [context?.review]);

  if (status === "loading" || status === "idle") {
    return (
      <div aria-busy className="h-24 animate-pulse rounded-base bg-neutral-200" />
    );
  }

  if (!context) return null;

  if (!context.review && !context.canReview) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-5 text-center">
        <p className="text-sm font-medium text-neutral-900">
          Verified buyers only
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
          Only verified buyers who have received this product can leave a
          review.
        </p>
      </div>
    );
  }

  if (context.review && !isEditing) {
    return (
      <MyReviewDisplay
        review={context.review}
        onEdit={() => setIsEditing(true)}
        compact={compact}
      />
    );
  }

  return (
    <MyReviewForm
      key={context.review?.id ?? "new"}
      productId={productId}
      review={context.review}
      compact={compact}
      onCancel={context.review ? () => setIsEditing(false) : undefined}
    />
  );
}

function ProductReviewsSidebar({ productId }: { productId: number }) {
  const { data: reviews, status, error } = useAppSelector(selectProductReviews);
  const { data: stats, status: statsStatus } = useAppSelector(selectReviewStats);
  const [showAll, setShowAll] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const visibleReviews = showAll
    ? reviews
    : reviews.slice(0, SIDEBAR_PREVIEW_COUNT);
  const totalReviews = stats?.totalReviews ?? reviews.length;
  const hasMore = reviews.length > SIDEBAR_PREVIEW_COUNT;

  return (
    <section aria-label="Customer reviews">
      <h2 className="mb-4 text-sm font-medium text-secondary">Reviews</h2>

      {statsStatus === "loading" || statsStatus === "idle" ? (
        <ReviewStatsSkeleton className="mb-4" />
      ) : stats && stats.totalReviews > 0 ? (
        <ReviewStatsSummary
          stats={stats}
          onWriteReview={scrollToForm}
          className="mb-4"
        />
      ) : null}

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
        <NoReviewsPrompt compact />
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

      <div ref={formRef} className="mt-5">
        <ReviewFormSection productId={productId} compact />
      </div>
    </section>
  );
}

function ProductReviewsWide({ productId }: { productId: number }) {
  const { data: reviews, status, error } = useAppSelector(selectProductReviews);
  const { data: stats, status: statsStatus } = useAppSelector(selectReviewStats);
  const [showAll, setShowAll] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const visibleReviews = showAll
    ? reviews
    : reviews.slice(0, SIDEBAR_PREVIEW_COUNT);
  const totalReviews = stats?.totalReviews ?? reviews.length;
  const hasMore = reviews.length > SIDEBAR_PREVIEW_COUNT;

  return (
    <section aria-label="Customer reviews" className="card p-6 lg:p-8">
      <h2 className="mb-6 text-xl font-bold text-neutral-900">Reviews</h2>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
        {statsStatus === "loading" || statsStatus === "idle" ? (
          <ReviewStatsSkeleton />
        ) : stats && stats.totalReviews > 0 ? (
          <ReviewStatsSummary stats={stats} onWriteReview={scrollToForm} />
        ) : null}

        <div className="min-w-0">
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
            <p className="text-sm text-secondary">
              Could not load reviews: {error}
            </p>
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

          <div ref={formRef} className="mt-6">
            <ReviewFormSection productId={productId} />
          </div>
        </div>
      </div>
    </section>
  );
}

function ProductReviewsProminent({ productId }: { productId: number }) {
  const { status } = useAppSelector(selectProductReviews);

  return (
    <section aria-label="Customer reviews">
      <div className="card overflow-hidden">
        <div className="border-b border-neutral-200 px-6 py-5 lg:px-8">
          <h2 className="text-xl font-bold text-neutral-900">Reviews</h2>
        </div>
        <div className="grid gap-6 p-6 lg:grid-cols-2 lg:items-stretch lg:gap-8 lg:p-8">
          {status === "loading" || status === "idle" ? (
            <div aria-busy className="h-40 animate-pulse rounded-lg bg-neutral-100 lg:col-span-2" />
          ) : (
            <>
              <NoReviewsPrompt />
              <aside className="rounded-lg border border-neutral-200 bg-white p-5 lg:p-6">
                <ReviewFormSection productId={productId} compact />
              </aside>
            </>
          )}
        </div>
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
            <NoReviewsPrompt />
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
            <SignInReviewPrompt prominent />
          )}
        </aside>
      </div>
    </section>
  );
}

interface ProductReviewsProps {
  productId: number;
  layout?: "sidebar" | "wide" | "full" | "prominent";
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

  if (layout === "wide") {
    return <ProductReviewsWide productId={productId} />;
  }

  if (layout === "prominent") {
    return <ProductReviewsProminent productId={productId} />;
  }

  return <ProductReviewsFull productId={productId} />;
}
