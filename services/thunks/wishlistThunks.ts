import { createAsyncThunk } from "@reduxjs/toolkit";
import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import {
  getErrorMessage,
  unwrap,
  unwrapPaginated,
  type ApiEnvelope,
} from "@/services/helpers";
import type { WishlistEntry } from "@/lib/api-types";

/** Full wishlist for the signed-in user — GET /wishlist. */
export const fetchWishlist = createAsyncThunk<
  WishlistEntry[],
  void,
  { rejectValue: string }
>("wishlist/fetchAll", async (_, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<WishlistEntry[]>>(
      ENDPOINTS.WISHLIST
    );
    return unwrapPaginated(response).items;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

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

/** Add a product — POST /wishlist. */
export const addToWishlistApi = createAsyncThunk<
  WishlistEntry,
  { productId: number; variantId?: number },
  { rejectValue: string }
>("wishlist/addApi", async (body, { rejectWithValue }) => {
  try {
    const response = await apiClient.post<ApiEnvelope<WishlistEntry>>(
      ENDPOINTS.WISHLIST,
      body
    );
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

/** Remove a product — DELETE /wishlist/:productId. */
export const removeFromWishlistApi = createAsyncThunk<
  number,
  number,
  { rejectValue: string }
>("wishlist/removeApi", async (productId, { rejectWithValue }) => {
  try {
    await apiClient.delete(ENDPOINTS.WISHLIST_REMOVE(productId));
    return productId;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

/** Membership check — GET /wishlist/check/:productId. */
export const checkWishlistApi = createAsyncThunk<
  { productId: number; inWishlist: boolean },
  number,
  { rejectValue: string }
>("wishlist/checkApi", async (productId, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<
      ApiEnvelope<{ inWishlist: boolean }>
    >(ENDPOINTS.WISHLIST_CHECK(productId));
    return { productId, inWishlist: unwrap(response).inWishlist };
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
