import { createAsyncThunk } from "@reduxjs/toolkit";
import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import {
  getUserFacingErrorMessage,
  unwrap,
  type ApiEnvelope,
} from "@/services/helpers";
import type { CartResponse, OrderItemInput, OrderPreview } from "@/lib/api-types";
import { previewOrder } from "@/services/orders";
import {
  clearGuestCart,
  mergeGuestLinesIntoBackend,
  readGuestCart,
  writeGuestCart,
} from "@/lib/guest-cart";

function normalizeCartResponse(raw: Record<string, unknown>): CartResponse {
  const itemsRaw = Array.isArray(raw.items) ? raw.items : [];
  const items = itemsRaw.map((entry) => {
    const item = entry as Record<string, unknown>;
    const product =
      item.product && typeof item.product === "object"
        ? (item.product as Record<string, unknown>)
        : {};
    const variant =
      item.variant && typeof item.variant === "object"
        ? (item.variant as Record<string, unknown>)
        : {};

    return {
      id: Number(item.id),
      productId: Number(item.productId ?? item.product_id),
      variantId: Number(item.variantId ?? item.variant_id),
      quantity: Number(item.quantity),
      product: {
        id: Number(product.id ?? item.productId ?? item.product_id),
        name: String(product.name ?? ""),
        slug: (product.slug as string | null | undefined) ?? null,
        brandSlug:
          (product.brandSlug as string | null | undefined) ??
          (product.brand_slug as string | null | undefined) ??
          null,
      },
      variant: {
        id: Number(variant.id ?? item.variantId ?? item.variant_id),
        sku: String(variant.sku ?? ""),
      },
      image: (item.image as string | null | undefined) ?? null,
    };
  });

  return {
    items,
    itemCount: Number(raw.itemCount ?? raw.item_count ?? 0),
  };
}

/** Hydrate cart from GET /cart — authenticated users only. */
export const fetchCart = createAsyncThunk<
  CartResponse,
  void,
  { rejectValue: string }
>("cart/fetch", async (_, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<Record<string, unknown>>>(
      ENDPOINTS.CART
    );
    return normalizeCartResponse(unwrap(response));
  } catch (error) {
    return rejectWithValue(getUserFacingErrorMessage(error));
  }
});

export const addCartItem = createAsyncThunk<
  CartResponse,
  { productId: number; variantId?: number; quantity?: number },
  { rejectValue: string }
>("cart/addItem", async (body, { rejectWithValue }) => {
  try {
    const response = await apiClient.post<ApiEnvelope<Record<string, unknown>>>(
      ENDPOINTS.CART_ITEMS,
      {
        productId: body.productId,
        variantId: body.variantId,
        quantity: body.quantity ?? 1,
      }
    );
    return normalizeCartResponse(unwrap(response));
  } catch (error) {
    return rejectWithValue(getUserFacingErrorMessage(error));
  }
});

export const updateCartItem = createAsyncThunk<
  CartResponse,
  { cartItemId: number; quantity: number },
  { rejectValue: string }
>("cart/updateItem", async ({ cartItemId, quantity }, { rejectWithValue }) => {
  try {
    const response = await apiClient.patch<ApiEnvelope<Record<string, unknown>>>(
      ENDPOINTS.CART_ITEM(cartItemId),
      { quantity }
    );
    return normalizeCartResponse(unwrap(response));
  } catch (error) {
    return rejectWithValue(getUserFacingErrorMessage(error));
  }
});

export const removeCartItem = createAsyncThunk<
  CartResponse,
  number,
  { rejectValue: string }
>("cart/removeItem", async (cartItemId, { rejectWithValue }) => {
  try {
    const response = await apiClient.delete<ApiEnvelope<Record<string, unknown>>>(
      ENDPOINTS.CART_ITEM(cartItemId)
    );
    return normalizeCartResponse(unwrap(response));
  } catch (error) {
    return rejectWithValue(getUserFacingErrorMessage(error));
  }
});

/** Clear server cart — DELETE /cart. */
export const clearCartApi = createAsyncThunk<void, void, { rejectValue: string }>(
  "cart/clearApi",
  async (_, { rejectWithValue }) => {
    try {
      await apiClient.delete(ENDPOINTS.CART);
    } catch (error) {
      return rejectWithValue(getUserFacingErrorMessage(error));
    }
  }
);

/** Validate and apply a promo code via POST /orders/preview. */
export const applyPromoCode = createAsyncThunk<
  OrderPreview,
  { items: OrderItemInput[]; promoCode: string },
  { rejectValue: string }
>("cart/applyPromo", async ({ items, promoCode }, { rejectWithValue }) => {
  try {
    return await previewOrder({ items, promoCode });
  } catch (error) {
    return rejectWithValue(getUserFacingErrorMessage(error));
  }
});

/**
 * Merge localStorage guest cart into the backend cart (guest → auth transition).
 * Failed items remain in localStorage; successful items rely on backend merge rules.
 */
export const mergeGuestCart = createAsyncThunk<
  CartResponse,
  void,
  { rejectValue: string }
>("cart/mergeGuest", async (_, { dispatch, rejectWithValue }) => {
  const guestLines = readGuestCart();

  if (Object.keys(guestLines).length === 0) {
    try {
      return await dispatch(fetchCart()).unwrap();
    } catch (error) {
      return rejectWithValue(getUserFacingErrorMessage(error));
    }
  }

  const failed = await mergeGuestLinesIntoBackend(guestLines, async (item) => {
    await apiClient.post(ENDPOINTS.CART_ITEMS, item);
  });

  if (Object.keys(failed).length === 0) {
    clearGuestCart();
  } else {
    writeGuestCart(failed);
  }

  try {
    return await dispatch(fetchCart()).unwrap();
  } catch (error) {
    return rejectWithValue(getUserFacingErrorMessage(error));
  }
});

export const previewCart = createAsyncThunk<
  OrderPreview | null,
  { items: OrderItemInput[]; promoCode?: string | null },
  { rejectValue: string }
>("cart/preview", async ({ items, promoCode }, { rejectWithValue }) => {
  if (items.length === 0) return null;

  try {
    return await previewOrder({
      items,
      promoCode: promoCode ?? undefined,
    });
  } catch (error) {
    return rejectWithValue(getUserFacingErrorMessage(error));
  }
});
