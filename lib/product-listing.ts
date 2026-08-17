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
  /** Secondary category slug (canonical route slug excluded). */
  categorySlug?: string;
  /** Brand slugs (canonical route slug excluded on brand pages). */
  brandSlugs?: string[];
}

/** Resolved listing state used for API requests. */
export interface ProductListingParams {
  page: number;
  categoryId?: number;
  brandIds: number[];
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
    { page: 1, sortBy: "created_at", sortDir: "desc", brandSlugs: [brandSlug] }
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

export function parseSlugList(
  searchParams: URLSearchParams,
  key: string
): string[] {
  const raw = searchParams.getAll(key);
  if (!raw.length) return [];
  return [
    ...new Set(
      raw.flatMap((value) =>
        value
          .split(",")
          .map((part) => decodeURIComponent(part.trim()))
          .filter(Boolean)
      )
    ),
  ];
}

function slugsToIds(
  slugs: string[],
  items: Array<{ id: number; slug: string | null }>
): number[] {
  const bySlug = new Map(
    items
      .filter((item) => item.slug)
      .map((item) => [item.slug!, item.id] as const)
  );
  return [
    ...new Set(
      slugs
        .map((slug) => bySlug.get(slug))
        .filter((id): id is number => id != null)
    ),
  ];
}

function idsToSlugs(
  ids: number[],
  items: Array<{ id: number; slug: string | null }>
): string[] {
  const byId = new Map(items.map((item) => [item.id, item.slug]));
  return ids
    .map((id) => byId.get(id))
    .filter((slug): slug is string => Boolean(slug));
}

function uniqueNumbers(values: number[]): number[] {
  return [...new Set(values)];
}

export function resolveScopeCategoryId(
  scope: ListingScope,
  categoryTree: CategoryTreeNode[]
): number | undefined {
  if (scope.type !== "category") return undefined;
  return flattenCategoryTree(categoryTree).find(
    (category) => category.slug === scope.slug
  )?.id;
}

export function resolveScopeBrandId(
  scope: ListingScope,
  brands: BrandListItem[]
): number | undefined {
  if (scope.type !== "brand") return undefined;
  return brands.find((brand) => brand.slug === scope.slug)?.id;
}

export function resolveProductListingParams(
  searchParams: URLSearchParams,
  scope: ListingScope,
  categoryTree: CategoryTreeNode[],
  brands: BrandListItem[]
): ProductListingParams {
  const flatCategories = flattenCategoryTree(categoryTree);
  const queryCategorySlug = parseSlugList(searchParams, "category")[0];
  const queryBrandSlugs = parseSlugList(searchParams, "brand");

  let categoryId: number | undefined;
  let brandIds: number[] = slugsToIds(queryBrandSlugs, brands);

  if (scope.type === "category") {
    categoryId = resolveScopeCategoryId(scope, categoryTree);
  } else if (queryCategorySlug) {
    categoryId = flatCategories.find(
      (category) => category.slug === queryCategorySlug
    )?.id;
  }

  if (scope.type === "brand") {
    const scopeBrandId = resolveScopeBrandId(scope, brands);
    brandIds = scopeBrandId != null ? [scopeBrandId] : [];
  }

  if (scope.type === "products") {
    const legacyCategoryId = Number(searchParams.get("categoryId")) || undefined;
    const legacyBrandId = Number(searchParams.get("brandId")) || undefined;
    if (legacyCategoryId && categoryId == null) {
      categoryId = legacyCategoryId;
    }
    if (legacyBrandId) {
      brandIds = uniqueNumbers([...brandIds, legacyBrandId]);
    }
  }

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
    categoryId,
    brandIds,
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
  let categorySlug =
    params.categoryId != null
      ? flatCategories.find((category) => category.id === params.categoryId)
          ?.slug ?? undefined
      : undefined;
  let brandSlugs = idsToSlugs(params.brandIds, brands);

  if (scope.type === "category") {
    categorySlug = undefined;
  } else if (scope.type === "brand") {
    brandSlugs = brandSlugs.filter((slug) => slug !== scope.slug);
  }

  return {
    page: params.page,
    sortBy: params.sortBy,
    sortDir: params.sortDir,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    onSale: params.onSale,
    includeUnavailable: params.includeUnavailable,
    categorySlug,
    brandSlugs: brandSlugs.length ? brandSlugs : undefined,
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

  if (state.categorySlug) {
    next.set("category", state.categorySlug);
  }
  if (state.brandSlugs?.length) {
    next.set("brand", state.brandSlugs.join(","));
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
    brandIds: params.brandIds.length ? params.brandIds : undefined,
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
  if (scope.type === "category") {
    count += params.brandIds.length;
  } else if (scope.type !== "brand") {
    count += params.brandIds.length;
  }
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
    const flatCategories = flattenCategoryTree(categoryTree);
    const category = flatCategories.find((item) => item.id === legacyCategoryId);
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
      const remainingBrands = params.brandIds.filter((id) => id !== legacyBrandId);
      return buildListingUrl(
        { type: "brand", slug: brand.slug },
        {
          ...queryState,
          brandSlugs: idsToSlugs(remainingBrands, brands).filter(
            (slug) => slug !== brand.slug
          ),
          page: 1,
        }
      );
    }
  }

  return null;
}
