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
  stockQuantity: number;
  isActive: boolean;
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
