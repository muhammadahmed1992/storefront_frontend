import {
  createSelector,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import type { ProductRef } from "@/lib/catalog";
import {
  fetchWishlistCount,
  fetchWishlistProductIds,
  toggleWishlistApi,
} from "@/services/thunks/wishlistThunks";
import type { RootState } from "@/store";

interface WishlistState {
  items: Record<string, ProductRef>;
  serverProductIds: number[];
  serverCount: number;
  synced: boolean;
}

const initialState: WishlistState = {
  items: {},
  serverProductIds: [],
  serverCount: 0,
  synced: false,
};

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,
  reducers: {
    toggleWishlistLocal(state, action: PayloadAction<ProductRef>) {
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
      state.serverProductIds = [];
      state.serverCount = 0;
    },
    setServerWishlistIds(state, action: PayloadAction<number[]>) {
      state.serverProductIds = action.payload;
      state.serverCount = action.payload.length;
      state.synced = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlistCount.fulfilled, (state, action) => {
        state.serverCount = action.payload;
      })
      .addCase(fetchWishlistProductIds.fulfilled, (state, action) => {
        state.serverProductIds = action.payload;
        state.serverCount = action.payload.length;
        state.synced = true;
      })
      .addCase(toggleWishlistApi.fulfilled, (state, action) => {
        const productId = action.meta.arg.productId;
        if (action.payload.inWishlist) {
          if (!state.serverProductIds.includes(productId)) {
            state.serverProductIds.push(productId);
          }
        } else {
          state.serverProductIds = state.serverProductIds.filter(
            (id) => id !== productId
          );
        }
        state.serverCount = state.serverProductIds.length;
      });
  },
});

export const {
  toggleWishlistLocal,
  removeFromWishlist,
  clearWishlist,
  setServerWishlistIds,
} = wishlistSlice.actions;

/** @deprecated Use toggleWishlistLocal or wishlist hook */
export const toggleWishlist = toggleWishlistLocal;

export default wishlistSlice.reducer;

const selectWishlistMap = (state: RootState) => state.wishlist.items;
const selectServerIds = (state: RootState) => state.wishlist.serverProductIds;

export const selectWishlistItems = createSelector([selectWishlistMap], (items) =>
  Object.values(items)
);

export const selectWishlistCount = createSelector(
  [
    selectWishlistMap,
    selectServerIds,
    (state: RootState) => state.user.isAuthenticated,
    (state: RootState) => state.wishlist.serverCount,
  ],
  (items, serverIds, isAuthenticated, serverCount) =>
    isAuthenticated ? serverCount : Object.keys(items).length
);

export const selectIsWishlisted =
  (id: string | number) => (state: RootState) => {
    const numericId = Number(id);
    if (state.user.isAuthenticated) {
      return state.wishlist.serverProductIds.includes(numericId);
    }
    return Boolean(state.wishlist.items[String(id)]);
  };
