import { createAsyncThunk } from "@reduxjs/toolkit";
import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import { buildQuery, getErrorMessage, unwrap, type ApiEnvelope } from "@/services/helpers";
import type { CatalogProduct } from "@/lib/catalog";

/** Shared factory: a GET-collection thunk differs only by name and endpoint. */
function createCollectionThunk(typePrefix: string, endpoint: string) {
  return createAsyncThunk<CatalogProduct[], void, { rejectValue: string }>(
    typePrefix,
    async (_, { rejectWithValue }) => {
      try {
        const response = await apiClient.get<ApiEnvelope<CatalogProduct[]>>(endpoint);
        return unwrap(response);
      } catch (error) {
        return rejectWithValue(getErrorMessage(error));
      }
    }
  );
}

export const fetchRecommendedProducts = createCollectionThunk(
  "products/fetchRecommended",
  ENDPOINTS.RECOMMENDED_PRODUCTS
);

export const fetchFeaturedProducts = createCollectionThunk(
  "products/fetchFeatured",
  ENDPOINTS.FEATURED_PRODUCTS
);

export const fetchNewArrivals = createCollectionThunk(
  "products/fetchNewArrivals",
  ENDPOINTS.NEW_ARRIVALS
);

export const fetchProducts = createAsyncThunk<
  CatalogProduct[],
  { search?: string } | undefined,
  { rejectValue: string }
>("products/fetchAll", async (args, { rejectWithValue }) => {
  try {
    const url = ENDPOINTS.PRODUCTS + buildQuery({ search: args?.search });
    const response = await apiClient.get<ApiEnvelope<CatalogProduct[]>>(url);
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchProductById = createAsyncThunk<
  CatalogProduct,
  string,
  { rejectValue: string }
>("products/fetchById", async (id, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<CatalogProduct>>(
      ENDPOINTS.PRODUCT_DETAIL(id)
    );
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});
