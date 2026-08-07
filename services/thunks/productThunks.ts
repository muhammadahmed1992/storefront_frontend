import { createAsyncThunk } from "@reduxjs/toolkit";
import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import {
  buildQuery,
  getErrorMessage,
  unwrap,
  unwrapPaginated,
  type ApiEnvelope,
} from "@/services/helpers";
import type { ProductListItem } from "@/lib/api-types";

export interface ProductQueryParams {
  pageSize?: number;
  page?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  purchasable?: boolean;
  search?: string;
  categoryId?: number;
}

function productsUrl(params: ProductQueryParams = {}): string {
  const {
    pageSize = 20,
    page = 1,
    sortBy,
    sortDir,
    purchasable = true,
    search,
    categoryId,
  } = params;

  const query: Record<string, string | number | boolean> = {
    pageSize,
    page,
    purchasable,
  };
  if (sortBy) query.sortBy = sortBy;
  if (sortDir) query.sortDir = sortDir;
  if (search) query.search = search;
  if (categoryId != null) query["filter[categoryId][eq]"] = categoryId;

  return ENDPOINTS.PRODUCTS + buildQuery(query);
}

async function fetchProductList(params: ProductQueryParams) {
  const response = await apiClient.get<ApiEnvelope<ProductListItem[]>>(
    productsUrl(params)
  );
  return unwrapPaginated(response).items;
}

export const fetchProducts = createAsyncThunk<
  ProductListItem[],
  ProductQueryParams | undefined,
  { rejectValue: string }
>("products/fetchAll", async (args, { rejectWithValue }) => {
  try {
    return await fetchProductList(args ?? {});
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchNewArrivals = createAsyncThunk<
  ProductListItem[],
  void,
  { rejectValue: string }
>("products/fetchNewArrivals", async (_, { rejectWithValue }) => {
  try {
    return await fetchProductList({
      pageSize: 8,
      sortBy: "created_at",
      sortDir: "desc",
    });
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchFeaturedProducts = createAsyncThunk<
  ProductListItem[],
  void,
  { rejectValue: string }
>("products/fetchFeatured", async (_, { rejectWithValue }) => {
  try {
    return await fetchProductList({
      pageSize: 5,
      sortBy: "created_at",
      sortDir: "desc",
    });
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchRecommendedProducts = createAsyncThunk<
  ProductListItem[],
  void,
  { rejectValue: string }
>("products/fetchRecommended", async (_, { rejectWithValue }) => {
  try {
    return await fetchProductList({
      pageSize: 10,
      sortBy: "salesCount",
      sortDir: "desc",
    });
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchProductById = createAsyncThunk<
  ProductListItem,
  string,
  { rejectValue: string }
>("products/fetchById", async (id, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<ProductListItem>>(
      ENDPOINTS.PRODUCT_DETAIL(id)
    );
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});
