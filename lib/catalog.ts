/**
 * Minimal product snapshot stored in the cart/wishlist slices.
 * Kept small on purpose so persisted state stays lean.
 */
export interface ProductRef {
  id: string;
  productId?: number;
  variantId?: number;
  /** Display-only variant SKU. */
  sku?: string;
  name: string;
  price: string;
  oldPrice?: string;
  image: string;
}
