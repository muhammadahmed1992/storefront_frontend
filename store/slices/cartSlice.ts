import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { cartLineKey, cartLinesToOrderItems } from "@/lib/cart";
import type { ProductRef } from "@/lib/catalog";
import { parsePrice } from "@/lib/product-display";
import { previewCart } from "@/services/thunks/cartThunks";
import {
  initialAsyncState,
  type AsyncState,
} from "@/store/asyncState";
import type { OrderPreview } from "@/lib/api-types";
import type { RootState } from "@/store";

export interface CartLine extends ProductRef {
  quantity: number;
}

interface CartState {
  /** Lines keyed by productId-variantId for O(1) lookups and updates. */
  lines: Record<string, CartLine>;
  /** Promo code validated via POST /promotions/validate; sent with preview/checkout. */
  promoCode: string | null;
  /** Authoritative totals from POST /orders/preview. */
  preview: AsyncState<OrderPreview | null>;
}

const initialState: CartState = {
  lines: {},
  promoCode: null,
  preview: initialAsyncState<OrderPreview | null>(null),
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    /** Adds the product (default: one unit), creating the line if needed. */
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
  },
  extraReducers: (builder) => {
    builder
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
      });
  },
});

export const {
  addToCart,
  removeFromCart,
  setQuantity,
  clearCart,
  setPromoCode,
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
  (productId: number, variantId?: number | null) => (state: RootState) =>
    Boolean(state.cart.lines[cartLineKey(productId, variantId)]);

export const selectPromoCode = (state: RootState) => state.cart.promoCode;

export const selectCartPreview = (state: RootState) => state.cart.preview;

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
