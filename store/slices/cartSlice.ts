import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ProductRef } from "@/lib/catalog";
import { parsePrice } from "@/lib/format";
import type { RootState } from "@/store";

export interface CartLine extends ProductRef {
  quantity: number;
}

interface CartState {
  /** Lines keyed by product/variant ref id for O(1) lookups and updates. */
  lines: Record<string, CartLine>;
  /** Promo code validated via POST /promotions/validate; sent with checkout. */
  promoCode: string | null;
}

const initialState: CartState = {
  lines: {},
  promoCode: null,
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
      const line = state.lines[product.id];
      if (line) {
        line.quantity += quantity;
      } else {
        state.lines[product.id] = { ...product, quantity };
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
    },
    setPromoCode(state, action: PayloadAction<string | null>) {
      state.promoCode = action.payload;
    },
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

export const selectIsInCart = (id: string) => (state: RootState) =>
  Boolean(state.cart.lines[id]);

export const selectPromoCode = (state: RootState) => state.cart.promoCode;

/** Cart subtotal in currency units — drives the header dropdown and cart page. */
export const selectCartSubtotal = createSelector([selectCartLineMap], (lines) =>
  Object.values(lines).reduce(
    (total, line) => total + parsePrice(line.price) * line.quantity,
    0
  )
);
