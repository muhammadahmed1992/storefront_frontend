import {
  createSelector,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import type { ProductRef } from "@/lib/catalog";
import {
  addToWishlistApi,
  checkWishlistApi,
  fetchWishlist,
  fetchWishlistCount,
  fetchWishlistProductIds,
  removeFromWishlistApi,
  toggleWishlistApi,
} from "@/services/thunks/wishlistThunks";
import {
  fetchCurrentUser,
  login,
  logout,
} from "@/services/thunks/userThunks";
import {
  initialAsyncState,
  type AsyncState,
} from "@/store/asyncState";
import type { WishlistEntry } from "@/lib/api-types";
import type { RootState } from "@/store";

interface WishlistState {
  items: Record<string, ProductRef>;
  serverProductIds: number[];
  serverCount: number;
  synced: boolean;
  /** Full GET /wishlist payload for the wishlist page (auth users). */
  list: AsyncState<WishlistEntry[]>;
}

const initialState: WishlistState = {
  items: {},
  serverProductIds: [],
  serverCount: 0,
  synced: false,
  list: initialAsyncState<WishlistEntry[]>([]),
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
      state.synced = false;
      state.list = initialAsyncState<WishlistEntry[]>([]);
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
          state.list.data = state.list.data.filter(
            (entry) => entry.productId !== productId
          );
        }
        state.serverCount = state.serverProductIds.length;
      })
      .addCase(fetchWishlist.pending, (state) => {
        state.list.status = "loading";
        state.list.error = null;
      })
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.list.status = "succeeded";
        state.list.data = action.payload;
        state.serverProductIds = action.payload.map((entry) => entry.productId);
        state.serverCount = state.serverProductIds.length;
        state.synced = true;
      })
      .addCase(fetchWishlist.rejected, (state, action) => {
        state.list.status = "failed";
        state.list.error =
          action.payload ?? action.error.message ?? "Request failed";
      })
      .addCase(addToWishlistApi.fulfilled, (state, action) => {
        const productId = action.meta.arg.productId;
        if (!state.serverProductIds.includes(productId)) {
          state.serverProductIds.push(productId);
        }
        state.serverCount = state.serverProductIds.length;
      })
      .addCase(removeFromWishlistApi.fulfilled, (state, action) => {
        state.serverProductIds = state.serverProductIds.filter(
          (id) => id !== action.payload
        );
        state.list.data = state.list.data.filter(
          (entry) => entry.productId !== action.payload
        );
        state.serverCount = state.serverProductIds.length;
      })
      .addCase(checkWishlistApi.fulfilled, (state, action) => {
        const { productId, inWishlist } = action.payload;
        const present = state.serverProductIds.includes(productId);
        if (inWishlist && !present) {
          state.serverProductIds.push(productId);
        } else if (!inWishlist && present) {
          state.serverProductIds = state.serverProductIds.filter(
            (id) => id !== productId
          );
        }
        state.serverCount = state.serverProductIds.length;
      })
      .addCase(login.fulfilled, (state) => {
        state.items = {};
      })
      .addCase(fetchCurrentUser.fulfilled, (state) => {
        state.items = {};
      })
      .addCase(logout.fulfilled, (state) => {
        state.items = {};
        state.serverProductIds = [];
        state.serverCount = 0;
        state.synced = false;
        state.list = initialAsyncState<WishlistEntry[]>([]);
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

export const selectWishlistList = (state: RootState) => state.wishlist.list;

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
