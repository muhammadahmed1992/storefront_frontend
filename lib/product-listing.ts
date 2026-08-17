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
 *   ProductListingParams (filter state, numeric IDs)
 *     → determineCanonicalScope() (route ownership from filter state)
 *     → ProductListingQueryState (slug query on canonical path)
 *     → ProductQueryParams (API)
 *
 * Campaign scope is fixed by route. All other scopes are derived from filters:
 *   category present → /categories/{slug}
 *   else single brand → /brands/{slug}
 *   else → /products
 * Category + brand(s) → /categories/{slug}?brand=...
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

function scopeKey(scope: ListingScope): string {
  if (scope.type === "products") return "products";
  return `${scope.type}:${scope.slug}`;
}

export function scopesEqual(a: ListingScope, b: ListingScope): boolean {
  return scopeKey(a) === scopeKey(b);
}

export interface CanonicalScopeOptions {
  /** When set, scope is always the campaign route regardless of filters. */
  campaignSlug?: string;
}

/**
 * Derives the canonical listing scope from the current filter state.
 * Priority: campaign (fixed) → category → single brand → products.
 */
export function determineCanonicalScope(
  params: ProductListingParams,
  categoryTree: CategoryTreeNode[],
  brands: BrandListItem[],
  options: CanonicalScopeOptions = {}
): ListingScope {
  if (options.campaignSlug) {
    return { type: "campaign", slug: options.campaignSlug };
  }

  const flatCategories = flattenCategoryTree(categoryTree);

  if (params.categoryId != null) {
    const categorySlug = flatCategories.find(
      (category) => category.id === params.categoryId
    )?.slug;
    if (categorySlug) {
      return { type: "category", slug: categorySlug };
    }
  }

  if (params.brandIds.length === 1) {
    const brandSlug = brands.find((brand) => brand.id === params.brandIds[0])?.slug;
    if (brandSlug) {
      return { type: "brand", slug: brandSlug };
    }
  }

  return { type: "products" };
}

function resolveCategoryIdFromSlug(
  slug: string | undefined,
  categoryTree: CategoryTreeNode[]
): number | undefined {
  if (!slug) return undefined;
  return flattenCategoryTree(categoryTree).find((category) => category.slug === slug)
    ?.id;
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
  routeScope: ListingScope,
  categoryTree: CategoryTreeNode[],
  brands: BrandListItem[]
): ProductListingParams {
  const queryCategorySlug = parseSlugList(searchParams, "category")[0];
  const queryBrandSlugs = parseSlugList(searchParams, "brand");

  let categoryId: number | undefined;
  let brandIds: number[] = [];

  switch (routeScope.type) {
    case "campaign":
      categoryId = resolveCategoryIdFromSlug(queryCategorySlug, categoryTree);
      brandIds = slugsToIds(queryBrandSlugs, brands);
      break;
    case "category":
      categoryId = resolveScopeCategoryId(routeScope, categoryTree);
      brandIds = slugsToIds(queryBrandSlugs, brands);
      break;
    case "brand": {
      const scopeBrandId = resolveScopeBrandId(routeScope, brands);
      brandIds = uniqueNumbers([
        ...(scopeBrandId != null ? [scopeBrandId] : []),
        ...slugsToIds(queryBrandSlugs, brands),
      ]);
      categoryId = resolveCategoryIdFromSlug(queryCategorySlug, categoryTree);
      break;
    }
    default:
      categoryId = resolveCategoryIdFromSlug(queryCategorySlug, categoryTree);
      brandIds = slugsToIds(queryBrandSlugs, brands);
      if (routeScope.type === "products") {
        const legacyCategoryId =
          Number(searchParams.get("categoryId")) || undefined;
        const legacyBrandId = Number(searchParams.get("brandId")) || undefined;
        if (legacyCategoryId && categoryId == null) {
          categoryId = legacyCategoryId;
        }
        if (legacyBrandId) {
          brandIds = uniqueNumbers([...brandIds, legacyBrandId]);
        }
      }
      break;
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
  const base: ProductListingQueryState = {
    page: params.page,
    sortBy: params.sortBy,
    sortDir: params.sortDir,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    onSale: params.onSale,
    includeUnavailable: params.includeUnavailable,
  };

  if (scope.type === "campaign") {
    const categorySlug =
      params.categoryId != null
        ? flatCategories.find((category) => category.id === params.categoryId)
            ?.slug ?? undefined
        : undefined;
    const brandSlugs = idsToSlugs(params.brandIds, brands);
    return {
      ...base,
      categorySlug,
      brandSlugs: brandSlugs.length ? brandSlugs : undefined,
    };
  }

  if (scope.type === "category") {
    const brandSlugs = idsToSlugs(params.brandIds, brands);
    return {
      ...base,
      brandSlugs: brandSlugs.length ? brandSlugs : undefined,
    };
  }

  if (scope.type === "brand") {
    const canonicalBrandId = resolveScopeBrandId(scope, brands);
    const extraBrandIds = params.brandIds.filter((id) => id !== canonicalBrandId);
    const brandSlugs = idsToSlugs(extraBrandIds, brands);
    return {
      ...base,
      brandSlugs: brandSlugs.length ? brandSlugs : undefined,
    };
  }

  const categorySlug =
    params.categoryId != null
      ? flatCategories.find((category) => category.id === params.categoryId)
          ?.slug ?? undefined
      : undefined;
  const brandSlugs = idsToSlugs(params.brandIds, brands);

  return {
    ...base,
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

/** Builds the canonical URL for the current filter state. */
export function buildCanonicalListingUrl(
  params: ProductListingParams,
  categoryTree: CategoryTreeNode[],
  brands: BrandListItem[],
  options: CanonicalScopeOptions = {}
): string {
  const scope = determineCanonicalScope(params, categoryTree, brands, options);
  return buildListingUrl(
    scope,
    paramsToQueryState(params, scope, categoryTree, brands)
  );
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

/** Filter params for facet lookups — excludes pagination and sort. */
export function productListingParamsToFacetFetchParams(
  params: ProductListingParams
): Pick<
  ProductQueryParams,
  "categoryId" | "brandIds" | "minPrice" | "maxPrice" | "onSale" | "purchasable"
> {
  return {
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
 * Merges filter updates and resolves the canonical scope + URL from resulting state.
 * Scope is never chosen by UI entry point or selection order.
 */
export function resolveListingNavigation(
  currentScope: ListingScope,
  currentParams: ProductListingParams,
  updates: ProductListingParamUpdates,
  context: ListingNavigationContext,
  resetPage = false
): ListingNavigationTarget {
  const merged: ProductListingParams = {
    ...currentParams,
    ...updates,
    page: resetPage ? 1 : updates.page ?? currentParams.page,
  };

  const campaignSlug =
    currentScope.type === "campaign" ? currentScope.slug : undefined;
  const canonicalScope = determineCanonicalScope(
    merged,
    context.categoryTree,
    context.brands,
    { campaignSlug }
  );

  const kind = scopesEqual(currentScope, canonicalScope) ? "replace" : "push";

  return { kind, scope: canonicalScope, params: merged };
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

/** Redirect non-campaign URLs that do not match filter-derived canonical scope. */
export function getCanonicalListingRedirectUrl(
  routeScope: ListingScope,
  params: ProductListingParams,
  categoryTree: CategoryTreeNode[],
  brands: BrandListItem[]
): string | null {
  if (routeScope.type === "campaign") return null;

  const canonicalScope = determineCanonicalScope(
    params,
    categoryTree,
    brands
  );
  if (scopesEqual(routeScope, canonicalScope)) return null;

  return buildCanonicalListingUrl(params, categoryTree, brands);
}

export function countActiveListingFilters(
  scope: ListingScope,
  params: ProductListingParams
): number {
  let count = 0;

  if (scope.type === "campaign") {
    if (params.categoryId != null) count += 1;
    count += params.brandIds.length;
  } else if (scope.type === "category") {
    count += params.brandIds.length;
  } else if (scope.type === "products") {
    if (params.categoryId != null) count += 1;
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

  return buildCanonicalListingUrl(params, categoryTree, brands);
}
