import { createAsyncThunk } from "@reduxjs/toolkit";
import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import {
  getErrorMessage,
  unwrap,
  type ApiEnvelope,
} from "@/services/helpers";

export const fetchWishlistCount = createAsyncThunk<
  number,
  void,
  { rejectValue: string }
>("wishlist/fetchCount", async (_, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<{ count: number }>>(
      ENDPOINTS.WISHLIST_COUNT
    );
    const payload = unwrap(response);
    return payload.count;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchWishlistProductIds = createAsyncThunk<
  number[],
  void,
  { rejectValue: string }
>("wishlist/fetchProductIds", async (_, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<
      ApiEnvelope<{ productIds: number[] }>
    >(ENDPOINTS.WISHLIST_PRODUCT_IDS);
    const payload = unwrap(response);
    return payload.productIds ?? [];
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const toggleWishlistApi = createAsyncThunk<
  { inWishlist: boolean },
  { productId: number; variantId?: number },
  { rejectValue: string }
>("wishlist/toggleApi", async (body, { rejectWithValue }) => {
  try {
    const response = await apiClient.post<
      ApiEnvelope<{ inWishlist: boolean }>
    >(ENDPOINTS.WISHLIST_TOGGLE, body);
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});
