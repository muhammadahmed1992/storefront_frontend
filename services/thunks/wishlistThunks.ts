import { createAsyncThunk } from "@reduxjs/toolkit";
import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import {
  getUserFacingErrorMessage,
  unwrap,
  unwrapPaginated,
  type ApiEnvelope,
} from "@/services/helpers";
import type { AddToWishlistResult, WishlistEntry } from "@/lib/api-types";

function normalizeWishlistEntry(raw: Record<string, unknown>): WishlistEntry {
  const productRaw =
    raw.product && typeof raw.product === "object"
      ? (raw.product as Record<string, unknown>)
      : {};
  const pricingRaw =
    raw.pricing && typeof raw.pricing === "object"
      ? (raw.pricing as Record<string, unknown>)
      : {};

  return {
    id: Number(raw.id),
    productId: Number(raw.productId ?? raw.product_id),
    variantId:
      raw.variantId != null || raw.variant_id != null
        ? Number(raw.variantId ?? raw.variant_id)
        : null,
    createdAt:
      (raw.createdAt as string | undefined) ??
      (raw.created_at as string | undefined) ??
      null,
    product: {
      name: String(productRaw.name ?? ""),
      slug: (productRaw.slug as string | null | undefined) ?? null,
      image: (productRaw.image as string | null | undefined) ?? null,
      brandName: (productRaw.brandName as string | null | undefined) ?? null,
      categoryName:
        (productRaw.categoryName as string | null | undefined) ?? null,
      categorySlug:
        (productRaw.categorySlug as string | null | undefined) ?? null,
    },
    pricing: {
      price:
        pricingRaw.price != null ? Number(pricingRaw.price) : null,
      comparePrice:
        pricingRaw.comparePrice != null
          ? Number(pricingRaw.comparePrice)
          : pricingRaw.compare_price != null
            ? Number(pricingRaw.compare_price)
            : null,
      discountPercent:
        pricingRaw.discountPercent != null
          ? Number(pricingRaw.discountPercent)
          : pricingRaw.discount_percent != null
            ? Number(pricingRaw.discount_percent)
            : null,
    },
    stockQuantity:
      raw.stockQuantity != null
        ? Number(raw.stockQuantity)
        : raw.stock_quantity != null
          ? Number(raw.stock_quantity)
          : null,
    averageRating: Number(raw.averageRating ?? raw.average_rating ?? 0),
    isPurchasable: Boolean(raw.isPurchasable ?? raw.is_purchasable ?? false),
  };
}

/** Full wishlist for the signed-in user — GET /wishlist. */
export const fetchWishlist = createAsyncThunk<
  WishlistEntry[],
  void,
  { rejectValue: string }
>("wishlist/fetchAll", async (_, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<
      ApiEnvelope<Record<string, unknown>[]>
    >(ENDPOINTS.WISHLIST);
    return unwrapPaginated(response).items.map((item) =>
      normalizeWishlistEntry(item)
    );
  } catch (error) {
    return rejectWithValue(getUserFacingErrorMessage(error));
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
    return rejectWithValue(getUserFacingErrorMessage(error));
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
    return rejectWithValue(getUserFacingErrorMessage(error));
  }
});

/** Add a product — POST /wishlist. */
export const addToWishlistApi = createAsyncThunk<
  AddToWishlistResult,
  { productId: number; variantId?: number },
  { rejectValue: string }
>("wishlist/addApi", async (body, { rejectWithValue }) => {
  try {
    const response = await apiClient.post<
      ApiEnvelope<Record<string, unknown>>
    >(ENDPOINTS.WISHLIST, body);
    const payload = unwrap(response);
    return {
      id: Number(payload.id),
      message: String(payload.message ?? "Added to wishlist"),
    };
  } catch (error) {
    return rejectWithValue(getUserFacingErrorMessage(error));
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
    return rejectWithValue(getUserFacingErrorMessage(error));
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
    return rejectWithValue(getUserFacingErrorMessage(error));
  }
});

export const toggleWishlistApi = createAsyncThunk<
  { inWishlist: boolean; message?: string },
  { productId: number; variantId?: number },
  { rejectValue: string }
>("wishlist/toggleApi", async (body, { rejectWithValue }) => {
  try {
    const response = await apiClient.post<
      ApiEnvelope<{ inWishlist: boolean; message?: string }>
    >(ENDPOINTS.WISHLIST_TOGGLE, body);
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(getUserFacingErrorMessage(error));
  }
});
