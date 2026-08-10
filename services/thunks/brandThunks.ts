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
import type { BrandListItem } from "@/lib/api-types";

export const fetchBrands = createAsyncThunk<
  BrandListItem[],
  { pageSize?: number } | undefined,
  { rejectValue: string }
>("brands/fetchAll", async (args, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<BrandListItem[]>>(
      ENDPOINTS.BRANDS +
        buildQuery({
          pageSize: args?.pageSize ?? 100,
          sortBy: "name",
          sortDir: "asc",
        })
    );
    return unwrapPaginated(response).items;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchBrandById = createAsyncThunk<
  BrandListItem,
  number | string,
  { rejectValue: string }
>("brands/fetchById", async (id, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<BrandListItem>>(
      ENDPOINTS.BRAND_DETAIL(id)
    );
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});
