import { createSelector, createSlice } from "@reduxjs/toolkit";
import {
  addAsyncCases,
  initialAsyncState,
  type AsyncState,
} from "@/store/asyncState";
import {
  fetchFeaturedProducts,
  fetchNewArrivals,
  fetchProductById,
  fetchProducts,
  fetchRecommendedProducts,
} from "@/services/thunks/productThunks";
import type { ProductListItem } from "@/lib/api-types";
import type { RootState } from "@/store";

interface ProductsState {
  all: AsyncState<ProductListItem[]>;
  recommended: AsyncState<ProductListItem[]>;
  featured: AsyncState<ProductListItem[]>;
  newArrivals: AsyncState<ProductListItem[]>;
  detail: AsyncState<ProductListItem | null>;
}

const initialState: ProductsState = {
  all: initialAsyncState<ProductListItem[]>([]),
  recommended: initialAsyncState<ProductListItem[]>([]),
  featured: initialAsyncState<ProductListItem[]>([]),
  newArrivals: initialAsyncState<ProductListItem[]>([]),
  detail: initialAsyncState<ProductListItem | null>(null),
};

const productSlice = createSlice({
  name: "products",
  initialState,
  reducers: {
    clearProductDetail(state) {
      state.detail = initialAsyncState<ProductListItem | null>(null);
    },
  },
  extraReducers: (builder) => {
    addAsyncCases(builder, fetchProducts, (s) => s.all);
    addAsyncCases(builder, fetchRecommendedProducts, (s) => s.recommended);
    addAsyncCases(builder, fetchFeaturedProducts, (s) => s.featured);
    addAsyncCases(builder, fetchNewArrivals, (s) => s.newArrivals);
    addAsyncCases(builder, fetchProductById, (s) => s.detail);
  },
});

export const { clearProductDetail } = productSlice.actions;
export default productSlice.reducer;

export const selectAllProducts = (state: RootState) => state.products.all;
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
