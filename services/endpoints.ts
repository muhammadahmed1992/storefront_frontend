/** Single source of truth for every API route. Never hardcode URLs elsewhere. */
export const ENDPOINTS = {
  PRODUCTS: "/products",
  PRODUCT_DETAIL: (id: number | string) => `/products/${id}`,
  CATEGORIES: "/categories",
  CATEGORIES_TREE: "/categories/tree",
  BRANDS: "/brands",
  STOREFRONT_SETTINGS: "/storefront/settings",
  STOREFRONT_FEATURES: "/storefront/features",
  STOREFRONT_CAMPAIGNS: "/storefront/campaigns",
  AUTH_LOGIN: "/auth/login",
  AUTH_ME: "/auth/me",
  AUTH_LOGOUT: "/auth/logout",
  AUTH_REGISTER: "/auth/register",
  WISHLIST: "/wishlist",
  WISHLIST_COUNT: "/wishlist/count",
  WISHLIST_TOGGLE: "/wishlist/toggle",
  WISHLIST_PRODUCT_IDS: "/wishlist/product-ids",
} as const;
