import { createSlice } from "@reduxjs/toolkit";
import {
  addAsyncCases,
  initialAsyncState,
  type AsyncState,
} from "@/store/asyncState";
import {
  createReview,
  deleteReview,
  fetchMyReview,
  fetchProductReviews,
  fetchReviewStats,
  updateReview,
} from "@/services/thunks/reviewThunks";
import type { ReviewItem, ReviewStats, UserReviewContext } from "@/lib/api-types";
import type { RootState } from "@/store";

interface ReviewsState {
  list: AsyncState<ReviewItem[]>;
  stats: AsyncState<ReviewStats | null>;
  mine: AsyncState<UserReviewContext | null>;
  /** Create/update/delete progress for the review form. */
  mutation: { status: "idle" | "loading" | "succeeded" | "failed"; error: string | null };
}

const initialState: ReviewsState = {
  list: initialAsyncState<ReviewItem[]>([]),
  stats: initialAsyncState<ReviewStats | null>(null),
  mine: initialAsyncState<UserReviewContext | null>(null),
  mutation: { status: "idle", error: null },
};

const reviewSlice = createSlice({
  name: "reviews",
  initialState,
  reducers: {
    clearReviews() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    addAsyncCases(builder, fetchProductReviews, (s) => s.list);
    addAsyncCases(builder, fetchReviewStats, (s) => s.stats);
    addAsyncCases(builder, fetchMyReview, (s) => s.mine);

    const mutations = [createReview, updateReview, deleteReview] as const;
    for (const thunk of mutations) {
      builder
        .addCase(thunk.pending, (state) => {
          state.mutation = { status: "loading", error: null };
        })
        .addCase(thunk.rejected, (state, action) => {
          state.mutation = {
            status: "failed",
            error: action.payload ?? action.error.message ?? "Request failed",
          };
        });
    }

    builder
      .addCase(createReview.fulfilled, (state, action) => {
        state.mutation = { status: "succeeded", error: null };
        state.mine.data = { review: action.payload, canReview: false };
        state.mine.status = "succeeded";
        state.list.data = [action.payload, ...state.list.data];
      })
      .addCase(updateReview.fulfilled, (state, action) => {
        state.mutation = { status: "succeeded", error: null };
        state.mine.data = { review: action.payload, canReview: false };
        state.list.data = state.list.data.map((review) =>
          review.id === action.payload.id ? action.payload : review
        );
      })
      .addCase(deleteReview.fulfilled, (state, action) => {
        state.mutation = { status: "succeeded", error: null };
        state.mine.data = { review: null, canReview: true };
        state.list.data = state.list.data.filter(
          (review) => review.id !== action.payload
        );
      });
  },
});

export const { clearReviews } = reviewSlice.actions;
export default reviewSlice.reducer;

export const selectProductReviews = (state: RootState) => state.reviews.list;
export const selectReviewStats = (state: RootState) => state.reviews.stats;
export const selectMyReview = (state: RootState) => state.reviews.mine;
export const selectReviewMutation = (state: RootState) =>
  state.reviews.mutation;
