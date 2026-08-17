import type { BrandListItem, CategoryTreeNode } from "@/lib/api-types";
import { brandsForListingFilters } from "@/lib/category-menu";
import type { ProductListingParams } from "@/lib/product-listing";

export interface ListingFacetIds {
  categoryIds: number[];
  brandIds: number[];
}

/** Whether category facets must be loaded for the current filter state. */
export function shouldFetchListingCategoryFacets(
  params: ProductListingParams
): boolean {
  return params.brandIds.length > 0;
}

function mergeAllowedIds(
  availableIds: number[],
  selectedIds: number[]
): Set<number> {
  return new Set([...availableIds, ...selectedIds]);
}

/** Keeps branches that match or contain an allowed category. */
export function pruneCategoryTree(
  nodes: CategoryTreeNode[],
  allowedIds: Set<number>
): CategoryTreeNode[] {
  return nodes.flatMap((node) => {
    const children = node.children?.length
      ? pruneCategoryTree(node.children, allowedIds)
      : [];

    if (allowedIds.has(node.id) || children.length > 0) {
      return [{ ...node, children }];
    }

    return [];
  });
}

/**
 * Category tree for listing filters.
 * When brand(s) are active, narrows to backend facet IDs while keeping the
 * selected category visible.
 */
export function categoriesForListingFilters(
  categoryTree: CategoryTreeNode[],
  facetCategoryIds: number[] | undefined,
  selectedCategoryId: number | undefined
): CategoryTreeNode[] {
  if (!facetCategoryIds?.length) return categoryTree;

  const allowedIds = mergeAllowedIds(
    facetCategoryIds,
    selectedCategoryId != null ? [selectedCategoryId] : []
  );

  return pruneCategoryTree(categoryTree, allowedIds);
}

/**
 * Brand options for listing filters.
 * Category → brand scoping uses the existing category_brands junction data.
 * Selected brands always remain visible so users can remove them.
 */
export function brandsForListingFiltersWithSelection(
  params: ProductListingParams,
  categoryBrandIds: Record<number, number[]>,
  brands: BrandListItem[]
): BrandListItem[] {
  const scoped = brandsForListingFilters(
    params.categoryId,
    categoryBrandIds,
    brands
  );

  if (!params.brandIds.length) return scoped;

  const byId = new Map(brands.map((brand) => [brand.id, brand]));
  const seen = new Set(scoped.map((brand) => brand.id));
  const withSelected = [...scoped];

  for (const brandId of params.brandIds) {
    if (seen.has(brandId)) continue;
    const brand = byId.get(brandId);
    if (brand) {
      withSelected.push(brand);
      seen.add(brandId);
    }
  }

  return withSelected;
}
