import { ENDPOINTS } from "@/services/endpoints";
import { serverGet, serverGetList } from "@/services/serverApi";
import { normalizeProductSku } from "@/lib/product-routes";
import type { ProductDetailItem, ProductListItem } from "@/lib/api-types";

async function getProductDetailById(id: number): Promise<ProductDetailItem | null> {
  try {
    const { data } = await serverGet<ProductDetailItem>(ENDPOINTS.PRODUCT_DETAIL(id));
    return data;
  } catch {
    return null;
  }
}

async function findProductIdBySlug(productSlug: string): Promise<number | null> {
  const { items } = await serverGetList<ProductListItem>(ENDPOINTS.PRODUCTS, {
    "filter[slug][eq]": productSlug,
    purchasable: true,
    pageSize: 1,
  });
  return items[0]?.id ?? null;
}

export interface ResolvedCanonicalProduct {
  product: ProductDetailItem;
  variantSku: string;
}

export async function findProductByCanonicalRoute(
  brandSlug: string,
  productSlug: string,
  sku: string
): Promise<ResolvedCanonicalProduct | null> {
  const productId = await findProductIdBySlug(productSlug);
  if (!productId) return null;

  const product = await getProductDetailById(productId);
  if (!product) return null;

  if (product.brandSlug !== brandSlug) return null;

  const normalizedSku = normalizeProductSku(sku);
  const variant = product.variants.find(
    (entry) => normalizeProductSku(entry.sku) === normalizedSku
  );
  if (!variant) return null;

  return { product, variantSku: variant.sku };
}

export async function findProductByLegacyId(
  id: string
): Promise<ProductDetailItem | null> {
  if (!/^\d+$/.test(id)) return null;
  return getProductDetailById(Number(id));
}

export async function getRelatedProducts(
  product: ProductDetailItem,
  limit = 8
): Promise<ProductListItem[]> {
  const related: ProductListItem[] = [];
  const seen = new Set<number>([product.id]);

  if (product.categoryId) {
    const { items } = await serverGetList<ProductListItem>(ENDPOINTS.PRODUCTS, {
      "filter[categoryId][eq]": product.categoryId,
      purchasable: true,
      pageSize: limit,
      sortBy: "created_at",
      sortDir: "desc",
    });

    for (const item of items) {
      if (seen.has(item.id)) continue;
      related.push(item);
      seen.add(item.id);
    }
  }

  if (related.length < 4 && product.brandId) {
    const { items } = await serverGetList<ProductListItem>(ENDPOINTS.PRODUCTS, {
      "filter[brandId][eq]": product.brandId,
      purchasable: true,
      pageSize: limit,
      sortBy: "created_at",
      sortDir: "desc",
    });

    for (const item of items) {
      if (seen.has(item.id)) continue;
      related.push(item);
      seen.add(item.id);
      if (related.length >= limit) break;
    }
  }

  return related.slice(0, limit);
}
