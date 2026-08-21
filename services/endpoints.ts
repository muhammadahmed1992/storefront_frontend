/** Single source of truth for every API route. Never hardcode URLs elsewhere. */
export const ENDPOINTS = {
  PRODUCTS: "/products",
  PRODUCT_FACETS: "/products/facets",
  PRODUCT_DETAIL: (id: number | string) => `/products/${id}`,
  CATEGORIES: "/categories",
  CATEGORIES_TREE: "/categories/tree",
  CATEGORY_DETAIL: (id: number | string) => `/categories/${id}`,
  BRANDS: "/brands",
  BRAND_DETAIL: (id: number | string) => `/brands/${id}`,
  STOREFRONT_SETTINGS: "/storefront/settings",
  STOREFRONT_FEATURES: "/storefront/features",
  STOREFRONT_NAVIGATION: "/storefront/navigation",
  STOREFRONT_CAMPAIGNS: "/storefront/campaigns",
  STOREFRONT_CAMPAIGN_DETAIL: (slug: string) =>
    `/storefront/campaigns/${slug}`,
  STOREFRONT_CAMPAIGN_PRODUCTS: (slug: string) =>
    `/storefront/campaigns/${slug}/products`,
  STOREFRONT_CAMPAIGN_PRODUCT_FACETS: (slug: string) =>
    `/storefront/campaigns/${slug}/products/facets`,
  STOREFRONT_REVIEWS: "/storefront/reviews",
  ORDERS_PREVIEW: "/orders/preview",
  ORDERS: "/orders",
  ORDERS_MINE: "/orders/mine",
  ORDER_MINE: (orderNumber: string) =>
    `/orders/mine/${encodeURIComponent(orderNumber)}`,
  PROMOTIONS_VALIDATE: "/promotions/validate",
  REVIEWS: "/reviews",
  REVIEW_DETAIL: (id: number | string) => `/reviews/${id}`,
  REVIEWS_BY_PRODUCT: (productId: number | string) =>
    `/reviews/product/${productId}`,
  REVIEWS_STATS: (productId: number | string) =>
    `/reviews/product/${productId}/stats`,
  REVIEWS_USER_FOR_PRODUCT: (productId: number | string) =>
    `/reviews/user/product/${productId}`,
  AUTH_LOGIN: "/auth/login",
  AUTH_ME: "/auth/me",
  AUTH_LOGOUT: "/auth/logout",
  AUTH_REGISTER: "/auth/register",
  AUTH_VERIFY_EMAIL: "/auth/verify-email",
  AUTH_RESEND_VERIFICATION: "/auth/resend-verification",
  AUTH_FORGOT_PASSWORD: "/auth/forgot-password",
  AUTH_RESET_PASSWORD: "/auth/reset-password",
  WISHLIST: "/wishlist",
  WISHLIST_COUNT: "/wishlist/count",
  WISHLIST_TOGGLE: "/wishlist/toggle",
  WISHLIST_PRODUCT_IDS: "/wishlist/product-ids",
  WISHLIST_CHECK: (productId: number | string) =>
    `/wishlist/check/${productId}`,
  WISHLIST_REMOVE: (productId: number | string) => `/wishlist/${productId}`,
  CART: "/cart",
  CART_ITEMS: "/cart/items",
  CART_ITEM: (id: number | string) => `/cart/items/${id}`,
} as const;
