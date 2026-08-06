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

/**
 * Minimal product snapshot stored in the cart/wishlist slices.
 * Kept small on purpose so persisted state stays lean.
 */
export interface ProductRef {
  id: string;
  name: string;
  price: string;
  oldPrice?: string;
  image: string;
}

/**
 * Normalizes any product shape used by <ProductCard> into a `ProductRef`.
 * Static home-data products have no id, so the (unique) image path is used
 * as a stable fallback key.
 */
export function toProductRef(product: Product & { id?: string }): ProductRef {
  return {
    id: product.id ?? product.image,
    name: product.name,
    price: product.price,
    oldPrice: product.oldPrice,
    image: product.image,
  };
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
