import { createSelector, createSlice } from "@reduxjs/toolkit";
import {
  addAsyncCases,
  initialAsyncState,
  type AsyncState,
} from "@/store/asyncState";
import {
  fetchCampaignProducts,
  fetchFeaturedProducts,
  fetchNewArrivals,
  fetchProductById,
  fetchProducts,
  fetchRecommendedProducts,
} from "@/services/thunks/productThunks";
import type {
  PaginationMeta,
  ProductDetailItem,
  ProductListItem,
} from "@/lib/api-types";
import type { RootState } from "@/store";

interface ProductsState {
  all: AsyncState<ProductListItem[]>;
  /** meta.pagination of the last fetchProducts call. */
  allPagination: PaginationMeta | null;
  recommended: AsyncState<ProductListItem[]>;
  featured: AsyncState<ProductListItem[]>;
  newArrivals: AsyncState<ProductListItem[]>;
  detail: AsyncState<ProductDetailItem | null>;
}

const initialState: ProductsState = {
  all: initialAsyncState<ProductListItem[]>([]),
  allPagination: null,
  recommended: initialAsyncState<ProductListItem[]>([]),
  featured: initialAsyncState<ProductListItem[]>([]),
  newArrivals: initialAsyncState<ProductListItem[]>([]),
  detail: initialAsyncState<ProductDetailItem | null>(null),
};

const productSlice = createSlice({
  name: "products",
  initialState,
  reducers: {
    clearProductDetail(state) {
      state.detail = initialAsyncState<ProductDetailItem | null>(null);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.all.status = "loading";
        state.all.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.all.status = "succeeded";
        state.all.data = action.payload.items;
        state.allPagination = action.payload.pagination;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.all.status = "failed";
        state.all.error =
          action.payload ?? action.error.message ?? "Request failed";
      })
      .addCase(fetchCampaignProducts.pending, (state) => {
        state.all.status = "loading";
        state.all.error = null;
      })
      .addCase(fetchCampaignProducts.fulfilled, (state, action) => {
        state.all.status = "succeeded";
        state.all.data = action.payload.items;
        state.allPagination = action.payload.pagination;
      })
      .addCase(fetchCampaignProducts.rejected, (state, action) => {
        state.all.status = "failed";
        state.all.error =
          action.payload ?? action.error.message ?? "Request failed";
      });
    addAsyncCases(builder, fetchRecommendedProducts, (s) => s.recommended);
    addAsyncCases(builder, fetchFeaturedProducts, (s) => s.featured);
    addAsyncCases(builder, fetchNewArrivals, (s) => s.newArrivals);
    addAsyncCases(builder, fetchProductById, (s) => s.detail);
  },
});

export const { clearProductDetail } = productSlice.actions;
export default productSlice.reducer;

export const selectAllProducts = (state: RootState) => state.products.all;
export const selectProductsPagination = (state: RootState) =>
  state.products.allPagination;
export const selectRecommended = (state: RootState) =>
  state.products.recommended;
export const selectFeatured = (state: RootState) => state.products.featured;
export const selectNewArrivals = (state: RootState) =>
  state.products.newArrivals;
export const selectProductDetail = (state: RootState) => state.products.detail;

export const selectDiscountedRecommended = createSelector(
  [(state: RootState) => state.products.recommended.data],
  (products) =>
    products.filter((product) => {
      const variant = product.variants[0];
      return (
        product.showMrp &&
        variant &&
        variant.price > (variant.finalPrice ?? variant.price)
      );
    })
);
