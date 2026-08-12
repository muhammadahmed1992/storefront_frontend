import type { BrandListItem, CategoryTreeNode } from "@/lib/api-types";

export function categoryHref(slug: string | null | undefined): string {
  return slug ? `/categories/${encodeURIComponent(slug)}` : "/products";
}

export function hasCategoryChildren(category: CategoryTreeNode): boolean {
  return (category.children?.length ?? 0) > 0;
}

export function hasCategoryImage(category: CategoryTreeNode): boolean {
  return Boolean(String(category.imageUrl ?? "").trim());
}

/** Build categoryId → brandIds from flat GET /categories rows. */
export function buildCategoryBrandIds(
  categories: Array<{ id: number; brandIds?: number[] }>
): Record<number, number[]> {
  const map: Record<number, number[]> = {};
  for (const category of categories) {
    if (category.brandIds?.length) {
      map[category.id] = category.brandIds;
    }
  }
  return map;
}

/** Resolve brand list items for a category using one shared brands fetch. */
export function brandsForCategory(
  categoryId: number,
  categoryBrandIds: Record<number, number[]>,
  brands: BrandListItem[]
): BrandListItem[] {
  const ids = categoryBrandIds[categoryId];
  if (!ids?.length) return [];

  const byId = new Map(brands.map((brand) => [brand.id, brand]));
  return ids
    .map((id) => byId.get(id))
    .filter((brand): brand is BrandListItem => Boolean(brand));
}

/** Brands shown in listing filters — scoped when a category is active. */
export function brandsForListingFilters(
  categoryId: number | undefined,
  categoryBrandIds: Record<number, number[]>,
  brands: BrandListItem[]
): BrandListItem[] {
  if (categoryId == null) return brands;
  return brandsForCategory(categoryId, categoryBrandIds, brands);
}

export interface CategoryMenuLayoutFlags {
  hasChildren: boolean;
  hasImage: boolean;
  hasBrands: boolean;
  brands: BrandListItem[];
}

export function getCategoryMenuLayout(
  category: CategoryTreeNode,
  categoryBrandIds: Record<number, number[]>,
  brands: BrandListItem[]
): CategoryMenuLayoutFlags {
  const resolvedBrands = brandsForCategory(
    category.id,
    categoryBrandIds,
    brands
  );
  return {
    hasChildren: hasCategoryChildren(category),
    hasImage: hasCategoryImage(category),
    hasBrands: resolvedBrands.length > 0,
    brands: resolvedBrands,
  };
}
