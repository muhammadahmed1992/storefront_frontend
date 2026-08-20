import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { cartLineKey, cartLinesToOrderItems, cartResponseToLines } from "@/lib/cart";
import { isCartHydrating } from "@/lib/cart-hydration";
import type { ProductRef } from "@/lib/catalog";
import { parsePrice } from "@/lib/product-display";
import {
  addCartItem,
  applyPromoCode,
  clearCartApi,
  fetchCart,
  previewCart,
  removeCartItem,
  updateCartItem,
} from "@/services/thunks/cartThunks";
import { fetchCurrentUser, logout } from "@/services/thunks/userThunks";
import {
  initialAsyncState,
  type AsyncState,
} from "@/store/asyncState";
import type { OrderPreview } from "@/lib/api-types";
import type { RootState } from "@/store";

export interface CartLine extends ProductRef {
  /** Backend cart_items.id — present for authenticated server-backed lines. */
  cartItemId?: number;
  quantity: number;
  productSlug?: string;
  brandSlug?: string;
}

interface CartState {
  /** Lines keyed by cart item id (auth) or product-variant key (guest). */
  lines: Record<string, CartLine>;
  /** Promo code validated via POST /promotions/validate; sent with preview/checkout. */
  promoCode: string | null;
  /** Authoritative totals from POST /orders/preview. */
  preview: AsyncState<OrderPreview | null>;
  /** Server cart hydration status. */
  sync: AsyncState<null>;
}

const initialState: CartState = {
  lines: {},
  promoCode: null,
  preview: initialAsyncState<OrderPreview | null>(null),
  sync: { data: null, status: "loading", error: null },
};

function applyServerCart(
  state: CartState,
  items: Parameters<typeof cartResponseToLines>[0]
) {
  state.lines = cartResponseToLines(items);
}

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    /** Guest-only: adds the product (default one unit), creating the line if needed. */
    addToCart(
      state,
      action: PayloadAction<ProductRef & { quantity?: number }>
    ) {
      const { quantity = 1, ...product } = action.payload;
      if (product.productId == null) return;

      const id = cartLineKey(product.productId, product.variantId);
      const line = state.lines[id];
      if (line) {
        line.quantity += quantity;
      } else {
        state.lines[id] = { ...product, id, quantity };
      }
    },
    removeFromCart(state, action: PayloadAction<string>) {
      delete state.lines[action.payload];
    },
    setQuantity(
      state,
      action: PayloadAction<{ id: string; quantity: number }>
    ) {
      const { id, quantity } = action.payload;
      if (quantity <= 0) {
        delete state.lines[id];
      } else if (state.lines[id]) {
        state.lines[id].quantity = quantity;
      }
    },
    clearCart(state) {
      state.lines = {};
      state.promoCode = null;
      state.preview = initialAsyncState<OrderPreview | null>(null);
    },
    setPromoCode(state, action: PayloadAction<string | null>) {
      state.promoCode = action.payload;
    },
    /** Hydrate guest cart from localStorage on app init. */
    hydrateGuestCart(
      state,
      action: PayloadAction<Record<string, CartLine>>
    ) {
      state.lines = action.payload;
      state.sync.status = "succeeded";
      state.sync.error = null;
    },
    /** Mark guest cart hydration complete when localStorage has no items. */
    completeCartHydration(state) {
      state.sync.status = "succeeded";
      state.sync.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.sync.status = "loading";
        state.sync.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.sync.status = "succeeded";
        applyServerCart(state, action.payload.items);
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.sync.status = "failed";
        state.sync.error =
          action.payload ?? action.error.message ?? "Request failed";
      })
      .addCase(addCartItem.fulfilled, (state, action) => {
        applyServerCart(state, action.payload.items);
      })
      .addCase(updateCartItem.fulfilled, (state, action) => {
        applyServerCart(state, action.payload.items);
      })
      .addCase(removeCartItem.fulfilled, (state, action) => {
        applyServerCart(state, action.payload.items);
      })
      .addCase(clearCartApi.fulfilled, (state) => {
        state.lines = {};
        state.promoCode = null;
        state.preview = initialAsyncState<OrderPreview | null>(null);
      })
      .addCase(applyPromoCode.pending, (state) => {
        state.preview.status = "loading";
        state.preview.error = null;
      })
      .addCase(applyPromoCode.fulfilled, (state, action) => {
        state.promoCode = action.meta.arg.promoCode;
        state.preview.status = "succeeded";
        state.preview.data = action.payload;
        state.preview.error = null;
      })
      .addCase(applyPromoCode.rejected, (state, action) => {
        state.preview.status = "failed";
        state.preview.error =
          action.payload ?? action.error.message ?? "Request failed";
      })
      .addCase(previewCart.pending, (state) => {
        state.preview.status = "loading";
        state.preview.error = null;
      })
      .addCase(previewCart.fulfilled, (state, action) => {
        state.preview.status = "succeeded";
        state.preview.data = action.payload;
      })
      .addCase(previewCart.rejected, (state, action) => {
        state.preview.status = "failed";
        state.preview.error =
          action.payload ?? action.error.message ?? "Request failed";
      })
      .addCase(logout.fulfilled, (state) => {
        state.lines = {};
        state.promoCode = null;
        state.preview = initialAsyncState<OrderPreview | null>(null);
        state.sync = { data: null, status: "succeeded", error: null };
      });
  },
});

export const {
  addToCart,
  removeFromCart,
  setQuantity,
  clearCart,
  setPromoCode,
  hydrateGuestCart,
  completeCartHydration,
} = cartSlice.actions;
export default cartSlice.reducer;

/* ---- Selectors ---- */
const selectCartLineMap = (state: RootState) => state.cart.lines;

export const selectCartLines = createSelector([selectCartLineMap], (lines) =>
  Object.values(lines)
);

/** Total units in the cart — drives the header badge. */
export const selectCartCount = createSelector([selectCartLineMap], (lines) =>
  Object.values(lines).reduce((total, line) => total + line.quantity, 0)
);

export const selectIsInCart =
  (productId: number, variantId?: number | null) => (state: RootState) => {
    const key = cartLineKey(productId, variantId);
    if (state.cart.lines[key]) return true;

    return Object.values(state.cart.lines).some(
      (line) =>
        line.productId === productId &&
        (variantId == null || line.variantId === variantId)
    );
  };

export const selectPromoCode = (state: RootState) => state.cart.promoCode;

export const selectCartPreview = (state: RootState) => state.cart.preview;

export const selectCartSync = (state: RootState) => state.cart.sync;

export const selectIsCartHydrating = createSelector(
  [selectCartSync, selectCartLineMap],
  (sync, lines) => isCartHydrating(sync.status, Object.keys(lines).length)
);

/** Changes when cart lines or promo change — drives preview refetch. */
export const selectCartPreviewKey = createSelector(
  [selectCartLineMap, selectPromoCode],
  (lines, promoCode) =>
    JSON.stringify({
      items: cartLinesToOrderItems(Object.values(lines)),
      promoCode: promoCode ?? null,
    })
);

/** Prefer backend subtotal; fall back to local display prices while loading. */
export const selectCartSubtotal = createSelector(
  [selectCartLineMap, (state: RootState) => state.cart.preview.data],
  (lines, preview) => {
    if (preview) return preview.subtotal;
    return Object.values(lines).reduce(
      (total, line) => total + parsePrice(line.price) * line.quantity,
      0
    );
  }
);

export const selectCartTotal = createSelector(
  [(state: RootState) => state.cart.preview.data, selectCartSubtotal],
  (preview, fallbackSubtotal) => preview?.total ?? fallbackSubtotal
);
