import { createAsyncThunk } from "@reduxjs/toolkit";
import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import {
  getErrorMessage,
  unwrap,
  unwrapPaginated,
  type ApiEnvelope,
} from "@/services/helpers";
import type { ReviewItem, ReviewStats, UserReviewContext } from "@/lib/api-types";

function normalizeReview(raw: Record<string, unknown>): ReviewItem {
  return {
    id: Number(raw.id),
    productId: Number(raw.productId ?? raw.product_id),
    userId: raw.userId != null ? Number(raw.userId) : undefined,
    rating: Number(raw.rating),
    comment: String(raw.comment ?? ""),
    userName:
      (raw.displayName as string | undefined) ??
      (raw.userName as string | undefined) ??
      null,
    displayName:
      (raw.displayName as string | undefined) ??
      (raw.userName as string | undefined) ??
      null,
    verifiedPurchase: Boolean(raw.verifiedPurchase ?? raw.verified_purchase),
    status: raw.status as string | undefined,
    createdAt: String(raw.createdAt ?? raw.created_at ?? ""),
    updatedAt: (raw.updatedAt ?? raw.updated_at) as string | undefined,
  };
}

function normalizeReviewContext(raw: Record<string, unknown>): UserReviewContext {
  const review = raw.review;
  return {
    review:
      review && typeof review === "object"
        ? normalizeReview(review as Record<string, unknown>)
        : null,
    canReview: Boolean(raw.canReview ?? raw.can_review),
  };
}

export const fetchProductReviews = createAsyncThunk<
  ReviewItem[],
  number | string,
  { rejectValue: string }
>("reviews/fetchForProduct", async (productId, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<Record<string, unknown>[]>>(
      ENDPOINTS.REVIEWS_BY_PRODUCT(productId)
    );
    return unwrapPaginated(response).items.map((item) => normalizeReview(item));
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

function normalizeReviewStats(raw: Record<string, unknown>): ReviewStats {
  const totalReviews = Number(raw.totalReviews ?? raw.total_reviews ?? 0);
  const averageRating = Number(raw.averageRating ?? raw.average_rating ?? 0);

  let ratingDistribution: ReviewStats["ratingDistribution"];
  if (Array.isArray(raw.ratingDistribution)) {
    ratingDistribution = raw.ratingDistribution.map((entry) => {
      const row = entry as Record<string, unknown>;
      return {
        rating: Number(row.rating),
        count: Number(row.count ?? 0),
        percentage: Number(row.percentage ?? 0),
      };
    });
  } else if (raw.distribution && typeof raw.distribution === "object") {
    const distribution = raw.distribution as Record<string, number>;
    ratingDistribution = [5, 4, 3, 2, 1].map((rating) => {
      const count = Number(distribution[String(rating)] ?? 0);
      return {
        rating,
        count,
        percentage:
          totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0,
      };
    });
  }

  return { averageRating, totalReviews, ratingDistribution };
}

export const fetchReviewStats = createAsyncThunk<
  ReviewStats,
  number | string,
  { rejectValue: string }
>("reviews/fetchStats", async (productId, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<Record<string, unknown>>>(
      ENDPOINTS.REVIEWS_STATS(productId)
    );
    return normalizeReviewStats(unwrap(response));
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

/** The signed-in user's review context for a product. */
export const fetchMyReview = createAsyncThunk<
  UserReviewContext,
  number | string,
  { rejectValue: string }
>("reviews/fetchMine", async (productId, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<Record<string, unknown>>>(
      ENDPOINTS.REVIEWS_USER_FOR_PRODUCT(productId)
    );
    return normalizeReviewContext(unwrap(response));
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export interface ReviewInput {
  productId: number;
  rating: number;
  comment: string;
}

export const createReview = createAsyncThunk<
  ReviewItem,
  ReviewInput,
  { rejectValue: string }
>("reviews/create", async (body, { rejectWithValue }) => {
  try {
    const response = await apiClient.post<ApiEnvelope<Record<string, unknown>>>(
      ENDPOINTS.REVIEWS,
      {
        productId: body.productId,
        rating: body.rating,
        comment: body.comment.trim(),
      }
    );
    return normalizeReview(unwrap(response));
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateReview = createAsyncThunk<
  ReviewItem,
  { id: number; rating: number; comment: string },
  { rejectValue: string }
>("reviews/update", async ({ id, rating, comment }, { rejectWithValue }) => {
  try {
    const response = await apiClient.put<ApiEnvelope<Record<string, unknown>>>(
      ENDPOINTS.REVIEW_DETAIL(id),
      {
        rating,
        comment: comment.trim(),
      }
    );
    return normalizeReview(unwrap(response));
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const deleteReview = createAsyncThunk<
  number,
  number,
  { rejectValue: string }
>("reviews/delete", async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(ENDPOINTS.REVIEW_DETAIL(id));
    return id;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});
