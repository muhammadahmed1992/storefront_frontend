/** Single source of truth for every API route. Never hardcode URLs elsewhere. */
export const ENDPOINTS = {
  PRODUCTS: "/products",
  PRODUCT_DETAIL: (id: string) => `/products/${id}`,
  FEATURED_PRODUCTS: "/products/featured",
  NEW_ARRIVALS: "/products/new-arrivals",
  RECOMMENDED_PRODUCTS: "/products/recommended",
  CURRENT_USER: "/user",
} as const;
