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

/**
 * Listing architecture:
 *   ListingScope (canonical route) + ProductListingParams (filters)
 *     → ProductListingQueryState (slug-based URL query)
 *     → ProductQueryParams (numeric API filters)
 *
 * Scope changes only when navigation rules explicitly require it (e.g. picking a
 * category from /products). All other filter updates stay on the current scope.
 */

export function listingScopeFromProps(props: {
  campaignSlug?: string;
  categorySlug?: string;
  brandSlug?: string;
}): ListingScope {
  if (props.campaignSlug) return { type: "campaign", slug: props.campaignSlug };
  if (props.categorySlug) return { type: "category", slug: props.categorySlug };
  if (props.brandSlug) return { type: "brand", slug: props.brandSlug };
  return { type: "products" };
}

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

export type ListingFetchTarget =
  | { kind: "campaign"; slug: string; params: ProductQueryParams }
  | { kind: "products"; params: ProductQueryParams };

/** Maps scope + resolved filters to the correct product API call shape. */
export function resolveListingFetch(
  scope: ListingScope,
  params: ProductListingParams
): ListingFetchTarget {
  const fetchParams = productListingParamsToFetchParams(params);
  if (scope.type === "campaign") {
    return { kind: "campaign", slug: scope.slug, params: fetchParams };
  }
  return { kind: "products", params: fetchParams };
}

export type ListingNavigationTarget =
  | { kind: "replace"; scope: ListingScope; params: ProductListingParams }
  | { kind: "push"; scope: ListingScope; params: ProductListingParams };

export interface ListingNavigationContext {
  scope: ListingScope;
  categoryTree: CategoryTreeNode[];
  brands: BrandListItem[];
}

/**
 * Decides scope + params after a filter update.
 * Preserves the current scope unless the update intentionally changes it.
 */
export function resolveListingNavigation(
  currentScope: ListingScope,
  currentParams: ProductListingParams,
  updates: ProductListingParamUpdates,
  context: ListingNavigationContext,
  resetPage = false
): ListingNavigationTarget | null {
  const merged: ProductListingParams = {
    ...currentParams,
    ...updates,
    page: resetPage ? 1 : updates.page ?? currentParams.page,
  };

  if ("categoryId" in updates) {
    // Secondary category filter — stay on campaign/brand scope.
    if (
      currentScope.type === "campaign" ||
      currentScope.type === "brand"
    ) {
      return {
        kind: "replace",
        scope: currentScope,
        params: {
          ...merged,
          categoryId: updates.categoryId ?? undefined,
        },
      };
    }

    if (updates.categoryId == null) {
      return {
        kind: "push",
        scope: { type: "products" },
        params: {
          ...merged,
          categoryId: undefined,
          brandIds: currentParams.brandIds,
        },
      };
    }

    // Primary category selection from /products → canonical category route.
    const category = flattenCategoryTree(context.categoryTree).find(
      (item) => item.id === updates.categoryId
    );
    if (!category?.slug) return null;

    return {
      kind: "push",
      scope: { type: "category", slug: category.slug },
      params: { ...merged, categoryId: category.id, brandIds: [] },
    };
  }

  if ("brandIds" in updates) {
    if (updates.brandIds?.length === 0 && currentScope.type === "brand") {
      return {
        kind: "push",
        scope: { type: "products" },
        params: {
          ...merged,
          brandIds: [],
          categoryId: currentParams.categoryId,
        },
      };
    }

    return { kind: "replace", scope: currentScope, params: merged };
  }

  return { kind: "replace", scope: currentScope, params: merged };
}

export function listingNavigationToUrl(
  target: ListingNavigationTarget,
  categoryTree: CategoryTreeNode[],
  brands: BrandListItem[]
): string {
  return buildListingUrl(
    target.scope,
    paramsToQueryState(target.params, target.scope, categoryTree, brands)
  );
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
