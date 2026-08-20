/** Backend DTO shapes consumed directly by the storefront UI. */

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface StorefrontSettings {
  currencyCode: string;
}

export interface StorefrontFeatures {
  enabledFeatures: string[];
}

export interface CategoryTreeNode {
  id: number;
  name: string;
  slug: string | null;
  description: string | null;
  imageUrl: string | null;
  parentId: number | null;
  displayOrder: number | null;
  isActive: boolean | null;
  status: string;
  children: CategoryTreeNode[];
}

export interface CategoryListItem {
  id: number;
  name: string;
  slug: string | null;
  description: string | null;
  image_url?: string | null;
  imageUrl?: string | null;
  parent_id?: number | null;
  parentId?: number | null;
  display_order?: number | null;
  displayOrder?: number | null;
  status: string;
  brandIds?: number[];
}

export interface ProductVariant {
  id: number;
  sku: string;
  price: number;
  sellingPrice: number;
  finalPrice: number;
  discountPercent: number | null;
  discountEnabled?: boolean;
  discount_enabled?: boolean;
  stockQuantity: number;
  isActive: boolean;
  /** Detail API — derived from variant attribute values. */
  displayName?: string;
  attributes?: VariantAttributeRef[];
}

export interface VariantAttributeRef {
  attributeTypeId: number;
  attributeTypeName: string;
  attributeValueId?: number | null;
  attributeValue?: string | null;
  value?: string | null;
}

export interface ProductListItem {
  id: number;
  name: string;
  slug: string;
  categoryId: number;
  categoryName?: string;
  categorySlug: string | null;
  brandId: number;
  brandName?: string;
  brandSlug: string | null;
  isPurchasable: boolean;
  showMrp: boolean;
  primaryImageUrl: string | null;
  /** Aggregates rendered on cards when the backend includes them. */
  averageRating?: number | null;
  reviewCount?: number | null;
  salesCount?: number | null;
  variants: ProductVariant[];
}

export interface BrandListItem {
  id: number;
  name: string;
  slug: string | null;
  logo_url?: string | null;
  logoUrl?: string | null;
  description?: string | null;
  status: string;
}

export interface CampaignListItem {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  priority: number;
  discountType: string;
  discountValue: string;
  validUntil: string | Date;
  status: string;
}

export interface ProductImage {
  id?: number;
  url?: string;
  imageUrl?: string;
  image_url?: string;
  isPrimary?: boolean;
  displayOrder?: number | null;
}

export interface ProductAttribute {
  id?: number;
  name?: string;
  value?: string;
  attributeTypeId?: number;
  attributeTypeName?: string;
  attributeValueId?: number | null;
  attributeValue?: string | null;
}

export interface ProductIngredient {
  id?: number;
  name: string;
  concentration?: string | null;
  displayOrder?: number | null;
}

/** Full product returned by GET /products/:id. */
export interface ProductDetailItem extends ProductListItem {
  description?: string | null;
  /** @deprecated Not populated by backend - field does not exist in DB schema */
  shortDescription?: string | null;
  images?: ProductImage[];
  /** 
   * Product attributes from admin. Backend excludes the special "Ingredients" 
   * attribute from this array - it's returned separately in `ingredients` field.
   */
  attributes?: ProductAttribute[];
  /** 
   * Parsed from the special "Ingredients" product attribute.
   * Backend extracts this from attribute system, not a separate DB table.
   */
  ingredients?: ProductIngredient[];
}

export interface StorefrontReviewItem {
  id: number;
  productId: number;
  userId: number | null;
  displayName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

/** Signed-in user's review context for a product (GET /reviews/user/product/:id). */
export interface UserReviewContext {
  review: ReviewItem | null;
  canReview: boolean;
}

/** @deprecated Use StorefrontReviewItem — legacy product-review shape. */
export interface ReviewItem {
  id: number;
  productId: number;
  userId?: number;
  rating: number;
  title?: string | null;
  comment: string | null;
  userName?: string | null;
  displayName?: string | null;
  verifiedPurchase?: boolean;
  status?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ReviewRatingDistribution {
  rating: number;
  count: number;
  percentage: number;
}

export interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingDistribution?: ReviewRatingDistribution[];
  /** @deprecated Prefer ratingDistribution from the API. */
  distribution?: Record<string, number>;
}

export interface WishlistProductSummary {
  name: string;
  slug: string | null;
  image: string | null;
  brandName: string | null;
  categoryName: string | null;
  categorySlug: string | null;
}

export interface WishlistPricing {
  price: number | null;
  comparePrice: number | null;
  discountPercent: number | null;
}

/** Row from GET /api/wishlist — matches backend WishlistResponse. */
export interface WishlistEntry {
  id: number;
  productId: number;
  variantId: number | null;
  createdAt?: string | null;
  product: WishlistProductSummary;
  pricing: WishlistPricing;
  stockQuantity: number | null;
  averageRating: number;
  isPurchasable: boolean;
}

export interface AddToWishlistResult {
  id: number;
  message: string;
}

/** Row from GET /cart — matches backend CartItemResponse. */
export interface CartItemResponse {
  id: number;
  productId: number;
  variantId: number;
  quantity: number;
  product: {
    id: number;
    name: string;
    slug: string | null;
    brandSlug: string | null;
  };
  variant: {
    id: number;
    sku: string;
  };
  image: string | null;
}

/** Response from GET /cart and cart mutations that return the full cart. */
export interface CartResponse {
  items: CartItemResponse[];
  itemCount: number;
}

export interface OrderItemInput {
  productId: number;
  variantId?: number;
  quantity: number;
}

export interface OrderPreviewPayload {
  items: OrderItemInput[];
  promoCode?: string;
  deliveryType?: string;
}

export interface OrderPreviewLineItem {
  productId: number;
  variantId: number;
  quantity: number;
  unitPrice: number;
  referencePrice: number;
  productName: string;
  sku: string;
}

/** Totals computed by POST /orders/preview — authoritative for cart/checkout. */
export interface OrderPreview {
  subtotal: number;
  campaignDiscount: number;
  promoDiscount: number;
  shipping: number;
  total: number;
  appliedPromoCode: string | null;
  appliedCampaignTitle: string | null;
  appliedCampaignCode: string | null;
  discountSource: "promo" | "campaign" | "none";
  lineItems: OrderPreviewLineItem[];
  /** Combined discounts for summary UI. */
  discount: number;
  /** Alias of shipping for existing checkout UI. */
  deliveryFee: number;
}

export interface CreateOrderPayload extends OrderPreviewPayload {
  phone: string;
  address: string;
  city?: string;
  country?: string;
  postalCode?: string;
  notes?: string;
  paymentMethod: "cod";
  expectedTotal: number;
}

export interface OrderCreated {
  id: number;
  orderNumber?: string;
  status?: string;
  total?: number;
}

export interface PromotionValidation {
  valid: boolean;
  promoCode?: string;
  discount?: number;
  discountType?: string;
  message?: string;
}

export interface AuthUser {
  id: number;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  role: string;
  roleId: number;
  tenantId?: number | null;
  isPlatformAdmin: boolean;
  enabledFeatures: string[];
}

export interface LoginResponse {
  message: string;
  token: string;
  user: AuthUser;
}
