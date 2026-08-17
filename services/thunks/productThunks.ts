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
import type {
  PaginationMeta,
  ProductDetailItem,
  ProductListItem,
} from "@/lib/api-types";

export interface ProductQueryParams {
  pageSize?: number;
  page?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  purchasable?: boolean;
  search?: string;
  categoryId?: number;
  brandIds?: number[];
  minPrice?: number;
  maxPrice?: number;
  onSale?: boolean;
}

function appendInFilter(
  query: Record<string, string | number | boolean>,
  field: string,
  values: number[]
) {
  if (values.length === 1) {
    query[`filter[${field}][eq]`] = values[0];
  } else if (values.length > 1) {
    query[`filter[${field}][in]`] = values.join(",");
  }
}

function buildProductListQuery(
  params: ProductQueryParams = {}
): Record<string, string | number | boolean> {
  const {
    pageSize = 20,
    page = 1,
    sortBy,
    sortDir,
    purchasable = true,
    search,
    categoryId,
    brandIds,
    minPrice,
    maxPrice,
    onSale,
  } = params;

  const query: Record<string, string | number | boolean> = {
    pageSize,
    page,
  };
  if (purchasable) query.purchasable = true;
  if (sortBy) query.sortBy = sortBy;
  if (sortDir) query.sortDir = sortDir;
  if (search) query.search = search;
  if (categoryId != null) query["filter[categoryId][eq]"] = categoryId;
  if (brandIds?.length) appendInFilter(query, "brandId", brandIds);
  if (minPrice != null) query["filter[minPrice][gte]"] = minPrice;
  if (maxPrice != null) query["filter[maxPrice][lte]"] = maxPrice;
  if (onSale) query["filter[onSale][eq]"] = true;

  return query;
}

function productsUrl(params: ProductQueryParams = {}): string {
  return ENDPOINTS.PRODUCTS + buildQuery(buildProductListQuery(params));
}

function campaignProductsUrl(slug: string, params: ProductQueryParams = {}): string {
  return (
    ENDPOINTS.STOREFRONT_CAMPAIGN_PRODUCTS(slug) +
    buildQuery(buildProductListQuery(params))
  );
}

async function fetchProductList(params: ProductQueryParams) {
  const response = await apiClient.get<ApiEnvelope<ProductListItem[]>>(
    productsUrl(params)
  );
  return unwrapPaginated(response).items;
}

export interface PaginatedProducts {
  items: ProductListItem[];
  pagination: PaginationMeta | null;
}

export const fetchProducts = createAsyncThunk<
  PaginatedProducts,
  ProductQueryParams | undefined,
  { rejectValue: string }
>("products/fetchAll", async (args, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<ProductListItem[]>>(
      productsUrl(args ?? {})
    );
    return unwrapPaginated(response);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export interface CampaignProductsQuery extends ProductQueryParams {
  slug: string;
}

export const fetchCampaignProducts = createAsyncThunk<
  PaginatedProducts,
  CampaignProductsQuery,
  { rejectValue: string }
>("products/fetchCampaign", async ({ slug, ...params }, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<ProductListItem[]>>(
      campaignProductsUrl(slug, params)
    );
    return unwrapPaginated(response);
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
  ProductDetailItem,
  string,
  { rejectValue: string }
>("products/fetchById", async (id, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<ProductDetailItem>>(
      ENDPOINTS.PRODUCT_DETAIL(id)
    );
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});
