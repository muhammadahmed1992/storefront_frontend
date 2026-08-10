import { createAsyncThunk } from "@reduxjs/toolkit";
import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import {
  getErrorMessage,
  unwrap,
  unwrapPaginated,
  type ApiEnvelope,
} from "@/services/helpers";
import type { ReviewItem, ReviewStats } from "@/lib/api-types";

export const fetchProductReviews = createAsyncThunk<
  ReviewItem[],
  number | string,
  { rejectValue: string }
>("reviews/fetchForProduct", async (productId, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<ReviewItem[]>>(
      ENDPOINTS.REVIEWS_BY_PRODUCT(productId)
    );
    return unwrapPaginated(response).items;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchReviewStats = createAsyncThunk<
  ReviewStats,
  number | string,
  { rejectValue: string }
>("reviews/fetchStats", async (productId, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<ReviewStats>>(
      ENDPOINTS.REVIEWS_STATS(productId)
    );
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

/** The signed-in user's own review for a product (404 → null). */
export const fetchMyReview = createAsyncThunk<
  ReviewItem | null,
  number | string,
  { rejectValue: string }
>("reviews/fetchMine", async (productId, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<ReviewItem | null>>(
      ENDPOINTS.REVIEWS_USER_FOR_PRODUCT(productId)
    );
    return unwrap(response);
  } catch (error) {
    const { status } = (error ?? {}) as { status?: number };
    if (status === 404) return null;
    return rejectWithValue(getErrorMessage(error));
  }
});

export interface ReviewInput {
  productId: number;
  rating: number;
  title?: string;
  comment?: string;
}

export const createReview = createAsyncThunk<
  ReviewItem,
  ReviewInput,
  { rejectValue: string }
>("reviews/create", async (body, { rejectWithValue }) => {
  try {
    const response = await apiClient.post<ApiEnvelope<ReviewItem>>(
      ENDPOINTS.REVIEWS,
      body
    );
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateReview = createAsyncThunk<
  ReviewItem,
  { id: number } & Omit<ReviewInput, "productId">,
  { rejectValue: string }
>("reviews/update", async ({ id, ...body }, { rejectWithValue }) => {
  try {
    const response = await apiClient.put<ApiEnvelope<ReviewItem>>(
      ENDPOINTS.REVIEW_DETAIL(id),
      body
    );
    return unwrap(response);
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
