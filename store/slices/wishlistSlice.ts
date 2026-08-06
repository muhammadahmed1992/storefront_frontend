import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ProductRef } from "@/lib/catalog";
import type { RootState } from "@/store";

interface WishlistState {
  /** Saved products keyed by product id. */
  items: Record<string, ProductRef>;
}

const initialState: WishlistState = {
  items: {},
};

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,
  reducers: {
    /** Adds the product if absent, removes it if already saved. */
    toggleWishlist(state, action: PayloadAction<ProductRef>) {
      const product = action.payload;
      if (state.items[product.id]) {
        delete state.items[product.id];
      } else {
        state.items[product.id] = product;
      }
    },
    removeFromWishlist(state, action: PayloadAction<string>) {
      delete state.items[action.payload];
    },
    clearWishlist(state) {
      state.items = {};
    },
  },
});

export const { toggleWishlist, removeFromWishlist, clearWishlist } =
  wishlistSlice.actions;
export default wishlistSlice.reducer;

/* ---- Selectors ---- */
const selectWishlistMap = (state: RootState) => state.wishlist.items;

export const selectWishlistItems = createSelector([selectWishlistMap], (items) =>
  Object.values(items)
);

/** Number of saved products — drives the header badge. */
export const selectWishlistCount = createSelector([selectWishlistMap], (items) =>
  Object.keys(items).length
);

export const selectIsWishlisted = (id: string) => (state: RootState) =>
  Boolean(state.wishlist.items[id]);
