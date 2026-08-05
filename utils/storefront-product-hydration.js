/**
 * SSR product page hydration guards — shared by spa-router and product-detail-view.
 */

/** Resolve brand / slug / legacy id / variant SKU from route params. */
export function getProductRouteIdentity(params) {
  return {
    brand: params.get('brand') || '',
    slug: params.get('slug') || '',
    id: params.get('id') || '',
    sku: params.get('sku') || '',
  };
}

/**
 * True when SSR outlet + bootstrap describe the same product (brand + slug + sku or legacy id).
 * SKU mismatches are handled separately — SSR HTML is authoritative.
 */
export function matchesSsrProductIdentity(outlet, { brand, slug, id, sku }, bootstrap) {
  if (!bootstrap || bootstrap.page !== 'product') return false;
  if (outlet.getAttribute('data-storefront-ssr') !== 'product') return false;

  const outletSlug = outlet.getAttribute('data-product-slug') || '';
  const outletBrand = outlet.getAttribute('data-brand-slug') || '';
  const outletSku = outlet.getAttribute('data-variant-sku') || '';
  const bootstrapSlug = String(bootstrap.productSlug || '');
  const bootstrapBrand = String(bootstrap.brandSlug || '');
  const bootstrapSku = String(bootstrap.listingContext?.sku || '');

  if (brand && slug && sku) {
    return brand === outletBrand
      && brand === bootstrapBrand
      && slug === outletSlug
      && slug === bootstrapSlug
      && sku.toLowerCase() === outletSku.toLowerCase()
      && sku.toLowerCase() === bootstrapSku.toLowerCase();
  }

  if (slug && sku && bootstrapBrand) {
    return slug === outletSlug
      && slug === bootstrapSlug
      && sku.toLowerCase() === outletSku.toLowerCase()
      && sku.toLowerCase() === bootstrapSku.toLowerCase();
  }

  if (slug) {
    return slug === outletSlug && slug === bootstrapSlug;
  }
  if (id) {
    const productId = bootstrap.product?.id;
    return productId != null
      && String(productId) === String(id)
      && outletSlug === bootstrapSlug;
  }
  return false;
}

/**
 * Bootstrap SKU is the SSR-selected variant. Normalize URL when path sku differs or is invalid.
 * @returns {{ sku: string, shouldNormalizeUrl: boolean }}
 */
export function resolveHydrationSku(urlSku, bootstrap) {
  const resolved = String(bootstrap?.listingContext?.sku || '').trim();
  const requested = String(urlSku || '').trim();
  if (!requested) {
    return { sku: resolved, shouldNormalizeUrl: false };
  }
  if (requested.toLowerCase() === resolved.toLowerCase()) {
    return { sku: resolved, shouldNormalizeUrl: false };
  }
  return { sku: resolved, shouldNormalizeUrl: true };
}

/** Outlet still carries SSR product markup (bootstrap may already be consumed). */
export function isHydratedSsrProductOutlet(outlet) {
  return outlet?.getAttribute('data-storefront-ssr') === 'product'
    && Boolean(outlet.getAttribute('data-product-slug'))
    && Boolean(outlet.querySelector('#productContent'));
}

const OUTLET_SSR_ATTRS = [
  'data-storefront-ssr',
  'data-product-slug',
  'data-brand-slug',
  'data-variant-sku',
  'data-category-slug',
  'data-campaign-slug',
];

/** Remove SSR marker attributes when the outlet is replaced by CSR navigation. */
export function clearOutletSsrMarkers(outlet) {
  if (!outlet) return;
  for (const attr of OUTLET_SSR_ATTRS) {
    outlet.removeAttribute(attr);
  }
}
