/**
 * Product URL builders and slug resolution for catalog items.
 */
import { buildCanonicalProductPath } from '../../storefront_shared/routes/product-routes.js';
import { slugifyCategory } from './category-slug.js';

function pickDefaultVariant(variants = []) {
  const active = (Array.isArray(variants) ? variants : []).filter((v) => v.isActive !== false);
  if (active.length === 1) return active[0];
  const inStock = active.filter((v) => Number(v.stockQuantity ?? v.stock_quantity ?? 0) > 0);
  if (inStock.length) return inStock[0];
  return active[0] || null;
}

export function resolveBrandSlug(product) {
  const explicit = product?.brandSlug ?? product?.brand_slug;
  if (explicit) return String(explicit);
  return slugifyCategory(product?.brandName ?? product?.brand_name ?? '');
}

export function resolveVariantSku(product, variant = null) {
  const selected = variant || pickDefaultVariant(product?.variants);
  return String(selected?.sku || '').trim();
}

/** Build canonical PDP href from a catalog/list product record. */
export function buildProductHrefFromCatalog(product, extra = {}) {
  const brandSlug = resolveBrandSlug(product);
  const productSlug = product?.slug || String(product?.id || '');
  const sku = extra.sku || resolveVariantSku(product, extra.variant);
  if (brandSlug && productSlug && sku) {
    return buildCanonicalProductPath(brandSlug, productSlug, sku);
  }
  return '/products';
}

export { buildCanonicalProductPath };
