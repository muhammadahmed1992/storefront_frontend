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
import type { CatalogProduct } from "@/lib/catalog";
import type { RootState } from "@/store";

interface ProductsState {
  all: AsyncState<CatalogProduct[]>;
  recommended: AsyncState<CatalogProduct[]>;
  featured: AsyncState<CatalogProduct[]>;
  newArrivals: AsyncState<CatalogProduct[]>;
  detail: AsyncState<CatalogProduct | null>;
}

const initialState: ProductsState = {
  all: initialAsyncState<CatalogProduct[]>([]),
  recommended: initialAsyncState<CatalogProduct[]>([]),
  featured: initialAsyncState<CatalogProduct[]>([]),
  newArrivals: initialAsyncState<CatalogProduct[]>([]),
  detail: initialAsyncState<CatalogProduct | null>(null),
};

const productSlice = createSlice({
  name: "products",
  initialState,
  reducers: {
    /** Reset the detail slot when leaving a product page. */
    clearProductDetail(state) {
      state.detail = initialAsyncState<CatalogProduct | null>(null);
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

/* ---- Selectors ---- */
export const selectAllProducts = (state: RootState) => state.products.all;
export const selectRecommended = (state: RootState) =>
  state.products.recommended;
export const selectFeatured = (state: RootState) => state.products.featured;
export const selectNewArrivals = (state: RootState) =>
  state.products.newArrivals;
export const selectProductDetail = (state: RootState) => state.products.detail;

/** Memoized derived data — recomputes only when the recommended list changes. */
export const selectDiscountedRecommended = createSelector(
  [(state: RootState) => state.products.recommended.data],
  (products) => products.filter((product) => Boolean(product.oldPrice))
);
