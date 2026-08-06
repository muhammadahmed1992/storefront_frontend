import {
  featuredProducts,
  newArrivals,
  recommendedProducts,
  type Product,
} from "@/lib/home-data";

export type ProductCollection = "recommended" | "featured" | "new-arrivals";

export interface CatalogProduct extends Product {
  id: string;
  collection: ProductCollection;
}

function tag(
  products: Product[],
  collection: ProductCollection
): CatalogProduct[] {
  return products.map((product, index) => ({
    ...product,
    id: `${collection}-${index + 1}`,
    collection,
  }));
}

/** Flat product catalog with stable ids — the mock database. */
export const catalog: CatalogProduct[] = [
  ...tag(recommendedProducts, "recommended"),
  ...tag(featuredProducts, "featured"),
  ...tag(newArrivals, "new-arrivals"),
];

export function getCollection(collection: ProductCollection): CatalogProduct[] {
  return catalog.filter((product) => product.collection === collection);
}

export function getProductById(id: string): CatalogProduct | undefined {
  return catalog.find((product) => product.id === id);
}

export function searchCatalog(query: string): CatalogProduct[] {
  const q = query.trim().toLowerCase();
  if (!q) return catalog;
  return catalog.filter((product) => product.name.toLowerCase().includes(q));
}
