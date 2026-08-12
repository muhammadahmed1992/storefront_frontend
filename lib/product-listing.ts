import type { ProductQueryParams } from "@/services/thunks/productThunks";

export const PRODUCT_LISTING_PAGE_SIZE = 24;

export const PRODUCT_LISTING_SORT_OPTIONS = [
  { value: "created_at:desc", label: "Newest" },
  { value: "price:asc", label: "Price: low to high" },
  { value: "price:desc", label: "Price: high to low" },
  { value: "name:asc", label: "Name A–Z" },
  { value: "salesCount:desc", label: "Best selling" },
] as const;

export type ProductListingSortValue =
  (typeof PRODUCT_LISTING_SORT_OPTIONS)[number]["value"];

export interface ProductListingParams {
  page: number;
  categoryId?: number;
  brandId?: number;
  sortBy: string;
  sortDir: "asc" | "desc";
  minPrice?: number;
  maxPrice?: number;
  onSale?: boolean;
  /** When true, omits purchasable=true so out-of-stock products may appear. */
  includeUnavailable?: boolean;
}

export function parseSortParam(
  searchParams: URLSearchParams
): Pick<ProductListingParams, "sortBy" | "sortDir"> {
  const sortParam = searchParams.get("sort");
  if (sortParam?.includes(":")) {
    const [sortBy, sortDir] = sortParam.split(":");
    return {
      sortBy,
      sortDir: sortDir === "asc" ? "asc" : "desc",
    };
  }

  const sortBy = searchParams.get("sortBy");
  if (sortBy) {
    const sortDir = searchParams.get("sortDir");
    return {
      sortBy,
      sortDir: sortDir === "asc" ? "asc" : "desc",
    };
  }

  return { sortBy: "created_at", sortDir: "desc" };
}

export function parseProductListingParams(
  searchParams: URLSearchParams
): ProductListingParams {
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const categoryId = Number(searchParams.get("categoryId")) || undefined;
  const brandId = Number(searchParams.get("brandId")) || undefined;
  const minPrice = parseOptionalNumber(searchParams.get("minPrice"));
  const maxPrice = parseOptionalNumber(searchParams.get("maxPrice"));
  const onSale =
    searchParams.get("onSale") === "1" ||
    searchParams.get("onSale") === "true";
  const includeUnavailable = searchParams.get("availability") === "all";
  const { sortBy, sortDir } = parseSortParam(searchParams);

  return {
    page,
    categoryId,
    brandId,
    sortBy,
    sortDir,
    minPrice,
    maxPrice,
    onSale: onSale || undefined,
    includeUnavailable: includeUnavailable || undefined,
  };
}

function parseOptionalNumber(value: string | null): number | undefined {
  if (!value?.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export type ProductListingParamUpdates = Partial<
  Omit<ProductListingParams, "page">
> & {
  page?: number;
};

export function productListingParamsToSearchParams(
  params: ProductListingParams,
  updates: ProductListingParamUpdates = {}
): URLSearchParams {
  const merged: ProductListingParams = { ...params, ...updates };

  const next = new URLSearchParams();
  if (merged.page > 1) next.set("page", String(merged.page));
  if (merged.categoryId != null) next.set("categoryId", String(merged.categoryId));
  if (merged.brandId != null) next.set("brandId", String(merged.brandId));
  if (merged.minPrice != null) next.set("minPrice", String(merged.minPrice));
  if (merged.maxPrice != null) next.set("maxPrice", String(merged.maxPrice));
  if (merged.onSale) next.set("onSale", "1");
  if (merged.includeUnavailable) next.set("availability", "all");

  const sortValue = `${merged.sortBy}:${merged.sortDir}`;
  if (sortValue !== "created_at:desc") next.set("sort", sortValue);

  return next;
}

export function productListingParamsToFetchParams(
  params: ProductListingParams
): ProductQueryParams {
  return {
    page: params.page,
    pageSize: PRODUCT_LISTING_PAGE_SIZE,
    sortBy: params.sortBy,
    sortDir: params.sortDir,
    categoryId: params.categoryId,
    brandId: params.brandId,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    onSale: params.onSale,
    purchasable: params.includeUnavailable ? false : undefined,
  };
}

export function countActiveListingFilters(
  params: ProductListingParams
): number {
  let count = 0;
  if (params.categoryId != null) count += 1;
  if (params.brandId != null) count += 1;
  if (params.minPrice != null || params.maxPrice != null) count += 1;
  return count;
}

export function formatSortLabel(sortBy: string, sortDir: "asc" | "desc"): string {
  const match = PRODUCT_LISTING_SORT_OPTIONS.find(
    (option) => option.value === `${sortBy}:${sortDir}`
  );
  return match?.label ?? "Sort";
}

/** Round catalog max price up to a sensible slider step. */
export function roundCatalogPriceMax(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 100;
  return Math.ceil(value / 10) * 10;
}
