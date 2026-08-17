/** Reserved first-path segments — must not be treated as brand slugs on product routes. */
export const RESERVED_PRODUCT_SEGMENTS = new Set([
  "products",
  "brands",
  "categories",
  "campaigns",
  "cart",
  "checkout",
  "confirmation",
  "login",
  "signup",
  "signin",
  "register",
  "verify-email",
  "saved",
  "wishlist",
  "admin",
  "product",
  "search",
  "account",
  "forgot-password",
  "reset-password",
]);

export function isReservedProductSegment(segment: string): boolean {
  return RESERVED_PRODUCT_SEGMENTS.has(String(segment || "").toLowerCase());
}

export function normalizeProductSku(sku: string | undefined | null): string {
  return String(sku || "")
    .trim()
    .toLowerCase();
}
