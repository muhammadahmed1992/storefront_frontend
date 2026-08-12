import { ENDPOINTS } from "@/services/endpoints";
import { serverGet, serverGetList } from "@/services/serverApi";
import type {
  BrandListItem,
  CampaignListItem,
  CategoryListItem,
  CategoryTreeNode,
  ProductListItem,
  StorefrontFeatures,
  StorefrontSettings,
  StorefrontReviewItem,
} from "@/lib/api-types";

export async function getStorefrontSettings(): Promise<StorefrontSettings> {
  const { data } = await serverGet<StorefrontSettings>(
    ENDPOINTS.STOREFRONT_SETTINGS
  );
  return data;
}

export async function getStorefrontFeatures(): Promise<StorefrontFeatures> {
  const { data } = await serverGet<StorefrontFeatures>(
    ENDPOINTS.STOREFRONT_FEATURES
  );
  return data;
}

export async function getCategoryTree(): Promise<CategoryTreeNode[]> {
  const { data } = await serverGet<CategoryTreeNode[]>(
    ENDPOINTS.CATEGORIES_TREE
  );
  return data;
}

export async function getCategories(
  pageSize = 8
): Promise<CategoryListItem[]> {
  const { items } = await serverGetList<CategoryListItem>(
    ENDPOINTS.CATEGORIES,
    { pageSize, sortBy: "display_order", sortDir: "asc" }
  );
  return items;
}

export async function getBrands(pageSize = 12): Promise<BrandListItem[]> {
  const { items } = await serverGetList<BrandListItem>(ENDPOINTS.BRANDS, {
    pageSize: Math.min(pageSize, 100),
    sortBy: "name",
    sortDir: "asc",
  });
  return items;
}

/** Resolve a brand by slug via catalog search (exact match). */
export async function findBrandBySlug(
  slug: string
): Promise<BrandListItem | null> {
  const { items } = await serverGetList<BrandListItem>(ENDPOINTS.BRANDS, {
    search: slug,
    pageSize: 10,
  });
  return items.find((brand) => brand.slug === slug) ?? null;
}

export async function getCampaigns(
  pageSize = 6
): Promise<CampaignListItem[]> {
  try {
    const features = await getStorefrontFeatures();
    if (!features.enabledFeatures.includes("campaigns")) return [];
    const { items } = await serverGetList<CampaignListItem>(
      ENDPOINTS.STOREFRONT_CAMPAIGNS,
      { pageSize }
    );
    return items;
  } catch {
    return [];
  }
}

export async function getStorefrontReviews(
  pageSize = 9
): Promise<StorefrontReviewItem[]> {
  try {
    const { items } = await serverGetList<StorefrontReviewItem>(
      ENDPOINTS.STOREFRONT_REVIEWS,
      { page: 1, limit: pageSize, sortBy: "newest" }
    );
    return items;
  } catch {
    return [];
  }
}

export async function getCampaignBySlug(
  slug: string
): Promise<CampaignListItem> {
  const { data } = await serverGet<CampaignListItem>(
    ENDPOINTS.STOREFRONT_CAMPAIGN_DETAIL(slug)
  );
  return data;
}

export async function getCampaignProducts(
  slug: string,
  pageSize = 24
): Promise<ProductListItem[]> {
  const { items } = await serverGetList<ProductListItem>(
    ENDPOINTS.STOREFRONT_CAMPAIGN_PRODUCTS(slug),
    { pageSize }
  );
  return items;
}

/** Depth-first search of the category tree for a slug. */
export function findCategoryBySlug(
  tree: CategoryTreeNode[],
  slug: string
): CategoryTreeNode | null {
  for (const node of tree) {
    if (node.slug === slug) return node;
    const child = findCategoryBySlug(node.children ?? [], slug);
    if (child) return child;
  }
  return null;
}

export async function getNewestProducts(
  pageSize = 20
): Promise<ProductListItem[]> {
  const { items } = await serverGetList<ProductListItem>(ENDPOINTS.PRODUCTS, {
    purchasable: true,
    pageSize,
    sortBy: "created_at",
    sortDir: "desc",
  });
  return items;
}

export async function getPopularProducts(
  pageSize = 10
): Promise<ProductListItem[]> {
  const { items } = await serverGetList<ProductListItem>(ENDPOINTS.PRODUCTS, {
    purchasable: true,
    pageSize,
    sortBy: "salesCount",
    sortDir: "desc",
  });
  return items;
}

export async function getProductsByCategory(
  categoryId: number,
  pageSize = 8
): Promise<ProductListItem[]> {
  const { items } = await serverGetList<ProductListItem>(ENDPOINTS.PRODUCTS, {
    purchasable: true,
    pageSize,
    "filter[categoryId][eq]": categoryId,
  });
  return items;
}

export const CATEGORY_SHOWCASE_LIMIT = 2;
export const CATEGORY_SHOWCASE_PRODUCT_LIMIT = 4;

/** Root categories with the most purchasable products — skips empty categories. */
export async function getCategoryShowcaseItems(
  categories: CategoryListItem[],
  categoryLimit = CATEGORY_SHOWCASE_LIMIT,
  productLimit = CATEGORY_SHOWCASE_PRODUCT_LIMIT
): Promise<Array<{ category: CategoryListItem; products: ProductListItem[] }>> {
  const roots = topNavCategories(categories);

  const ranked = await Promise.all(
    roots.map(async (category) => {
      const { items, pagination } = await serverGetList<ProductListItem>(
        ENDPOINTS.PRODUCTS,
        {
          purchasable: true,
          pageSize: productLimit,
          "filter[categoryId][eq]": category.id,
        }
      );

      return {
        category,
        products: items,
        productCount: pagination?.total ?? items.length,
      };
    })
  );

  return ranked
    .filter((entry) => entry.products.length > 0)
    .sort((a, b) => b.productCount - a.productCount)
    .slice(0, categoryLimit)
    .map(({ category, products }) => ({ category, products }));
}

export function rootCategories(
  tree: CategoryTreeNode[]
): CategoryTreeNode[] {
  return tree.filter((node) => !node.parentId);
}

export function topNavCategories(
  categories: CategoryListItem[]
): CategoryListItem[] {
  return categories.filter(
    (c) => (c.parent_id ?? c.parentId) == null
  );
}
