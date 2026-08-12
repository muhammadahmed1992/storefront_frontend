import type { BrandListItem, CategoryTreeNode } from "@/lib/api-types";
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

export type ListingScope =
  | { type: "products" }
  | { type: "category"; slug: string }
  | { type: "brand"; slug: string }
  | { type: "campaign"; slug: string };

/** Browser-visible query state — uses slugs, never numeric IDs. */
export interface ProductListingQueryState {
  page: number;
  sortBy: string;
  sortDir: "asc" | "desc";
  minPrice?: number;
  maxPrice?: number;
  onSale?: boolean;
  includeUnavailable?: boolean;
  brandSlug?: string;
  categorySlug?: string;
}

/** Resolved listing state used for API requests. */
export interface ProductListingParams {
  page: number;
  categoryId?: number;
  brandId?: number;
  sortBy: string;
  sortDir: "asc" | "desc";
  minPrice?: number;
  maxPrice?: number;
  onSale?: boolean;
  includeUnavailable?: boolean;
}

export type ProductListingParamUpdates = Partial<
  Omit<ProductListingParams, "page">
> & {
  page?: number;
};

export function flattenCategoryTree(
  nodes: CategoryTreeNode[]
): CategoryTreeNode[] {
  return nodes.flatMap((node) => [
    node,
    ...flattenCategoryTree(node.children ?? []),
  ]);
}

export function brandHref(slug: string | null | undefined): string {
  return slug ? `/brands/${encodeURIComponent(slug)}` : "/brands";
}

/** Brand filter while staying on a category listing route. */
export function categoryBrandFilterHref(
  categorySlug: string,
  brandSlug: string
): string {
  return buildListingUrl(
    { type: "category", slug: categorySlug },
    { page: 1, sortBy: "created_at", sortDir: "desc", brandSlug }
  );
}

export function listingBasePath(scope: ListingScope): string {
  switch (scope.type) {
    case "category":
      return `/categories/${encodeURIComponent(scope.slug)}`;
    case "brand":
      return `/brands/${encodeURIComponent(scope.slug)}`;
    case "campaign":
      return `/campaigns/${encodeURIComponent(scope.slug)}`;
    default:
      return "/products";
  }
}

export function parseSortParam(
  searchParams: URLSearchParams
): Pick<ProductListingQueryState, "sortBy" | "sortDir"> {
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

function parseOptionalNumber(value: string | null): number | undefined {
  if (!value?.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function resolveProductListingParams(
  searchParams: URLSearchParams,
  scope: ListingScope,
  categoryTree: CategoryTreeNode[],
  brands: BrandListItem[]
): ProductListingParams {
  const flatCategories = flattenCategoryTree(categoryTree);
  let categorySlug: string | undefined;
  let brandSlug: string | undefined;

  if (scope.type === "category") {
    categorySlug = scope.slug;
    brandSlug = searchParams.get("brand") ?? undefined;
  } else if (scope.type === "brand") {
    brandSlug = scope.slug;
    categorySlug = searchParams.get("category") ?? undefined;
  } else {
    categorySlug = searchParams.get("category") ?? undefined;
    brandSlug = searchParams.get("brand") ?? undefined;

    if (scope.type === "products") {
      const legacyCategoryId = Number(searchParams.get("categoryId")) || undefined;
      const legacyBrandId = Number(searchParams.get("brandId")) || undefined;
      if (!categorySlug && legacyCategoryId) {
        categorySlug =
          flatCategories.find((category) => category.id === legacyCategoryId)
            ?.slug ?? undefined;
      }
      if (!brandSlug && legacyBrandId) {
        brandSlug =
          brands.find((brand) => brand.id === legacyBrandId)?.slug ?? undefined;
      }
    }
  }

  const category = categorySlug
    ? flatCategories.find((item) => item.slug === categorySlug)
    : undefined;
  const brand = brandSlug
    ? brands.find((item) => item.slug === brandSlug)
    : undefined;

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const minPrice = parseOptionalNumber(searchParams.get("minPrice"));
  const maxPrice = parseOptionalNumber(searchParams.get("maxPrice"));
  const onSale =
    searchParams.get("onSale") === "1" ||
    searchParams.get("onSale") === "true";
  const includeUnavailable = searchParams.get("availability") === "all";
  const { sortBy, sortDir } = parseSortParam(searchParams);

  return {
    page,
    categoryId: category?.id,
    brandId: brand?.id,
    sortBy,
    sortDir,
    minPrice,
    maxPrice,
    onSale: onSale || undefined,
    includeUnavailable: includeUnavailable || undefined,
  };
}

export function paramsToQueryState(
  params: ProductListingParams,
  scope: ListingScope,
  categoryTree: CategoryTreeNode[],
  brands: BrandListItem[]
): ProductListingQueryState {
  const flatCategories = flattenCategoryTree(categoryTree);

  let brandSlug: string | undefined;
  let categorySlug: string | undefined;

  if (params.brandId != null) {
    brandSlug = brands.find((brand) => brand.id === params.brandId)?.slug ?? undefined;
  }
  if (params.categoryId != null) {
    categorySlug = flatCategories.find(
      (category) => category.id === params.categoryId
    )?.slug ?? undefined;
  }

  if (scope.type === "category") {
    categorySlug = undefined;
  } else if (scope.type === "brand") {
    brandSlug = undefined;
  }

  return {
    page: params.page,
    sortBy: params.sortBy,
    sortDir: params.sortDir,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    onSale: params.onSale,
    includeUnavailable: params.includeUnavailable,
    brandSlug,
    categorySlug,
  };
}

export function queryStateToSearchParams(
  scope: ListingScope,
  state: ProductListingQueryState
): URLSearchParams {
  const next = new URLSearchParams();

  if (state.page > 1) next.set("page", String(state.page));
  if (state.minPrice != null) next.set("minPrice", String(state.minPrice));
  if (state.maxPrice != null) next.set("maxPrice", String(state.maxPrice));
  if (state.onSale) next.set("onSale", "1");
  if (state.includeUnavailable) next.set("availability", "all");

  const sortValue = `${state.sortBy}:${state.sortDir}`;
  if (sortValue !== "created_at:desc") next.set("sort", sortValue);

  if (scope.type === "category" && state.brandSlug) {
    next.set("brand", state.brandSlug);
  } else if (scope.type === "brand" && state.categorySlug) {
    next.set("category", state.categorySlug);
  } else if (scope.type === "products" || scope.type === "campaign") {
    if (state.categorySlug) next.set("category", state.categorySlug);
    if (state.brandSlug) next.set("brand", state.brandSlug);
  }

  return next;
}

export function buildListingUrl(
  scope: ListingScope,
  state: ProductListingQueryState
): string {
  const query = queryStateToSearchParams(scope, state).toString();
  const base = listingBasePath(scope);
  return query ? `${base}?${query}` : base;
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
  scope: ListingScope,
  params: ProductListingParams
): number {
  let count = 0;

  if (scope.type !== "category" && params.categoryId != null) count += 1;
  if (scope.type !== "brand" && params.brandId != null) count += 1;
  if (params.minPrice != null || params.maxPrice != null) count += 1;

  return count;
}

export function formatSortLabel(sortBy: string, sortDir: "asc" | "desc"): string {
  const match = PRODUCT_LISTING_SORT_OPTIONS.find(
    (option) => option.value === `${sortBy}:${sortDir}`
  );
  return match?.label ?? "Sort";
}

export function roundCatalogPriceMax(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 100;
  return Math.ceil(value / 10) * 10;
}

export function getLegacyListingRedirectUrl(
  searchParams: URLSearchParams,
  categoryTree: CategoryTreeNode[],
  brands: BrandListItem[]
): string | null {
  const legacyCategoryId = Number(searchParams.get("categoryId")) || undefined;
  const legacyBrandId = Number(searchParams.get("brandId")) || undefined;
  if (!legacyCategoryId && !legacyBrandId) return null;

  const params = resolveProductListingParams(
    searchParams,
    { type: "products" },
    categoryTree,
    brands
  );
  const queryState = paramsToQueryState(
    params,
    { type: "products" },
    categoryTree,
    brands
  );

  if (legacyCategoryId) {
    const category = flattenCategoryTree(categoryTree).find(
      (item) => item.id === legacyCategoryId
    );
    if (category?.slug) {
      return buildListingUrl(
        { type: "category", slug: category.slug },
        { ...queryState, categorySlug: undefined, page: 1 }
      );
    }
  }

  if (legacyBrandId) {
    const brand = brands.find((item) => item.id === legacyBrandId);
    if (brand?.slug) {
      return buildListingUrl(
        { type: "brand", slug: brand.slug },
        { ...queryState, brandSlug: undefined, page: 1 }
      );
    }
  }

  return null;
}
