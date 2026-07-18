/**
 * Storefront catalog helpers — map API shapes for display only.
 */
import { BASE_URL } from '../services/http.js';
import { formatCurrency } from './currency.js';
import { hasFeature, getTenantFeatures, FEATURES } from './features.js';

function isStorefrontDiscountsAllowed() {
  const tenantFeatures = getTenantFeatures();
  if (tenantFeatures !== null) {
    return tenantFeatures.includes(FEATURES.DISCOUNTS);
  }
  return hasFeature(FEATURES.DISCOUNTS);
}

export const DEFAULT_PAGE_SIZE = 12;
export const PAGE_SIZE_OPTIONS = [12, 24, 48];

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function previewUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw) || raw.startsWith('data:') || raw.startsWith('blob:')) {
    return raw;
  }
  const base = (BASE_URL || '').replace(/\/$/, '');
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  return base ? `${base}${path}` : raw;
}

export function resolveBySlug(records, slug) {
  if (!slug) return null;
  const needle = slug.toLowerCase();
  return (
    records.find((r) => String(r.slug || '').toLowerCase() === needle) ||
    records.find((r) => slugify(r.name) === needle) ||
    null
  );
}

export function mapSortToApi(sortKey) {
  switch (sortKey) {
    case 'price_asc':
      return { sort: 'selling_price', order: 'asc' };
    case 'price_desc':
      return { sort: 'selling_price', order: 'desc' };
    case 'name_asc':
      return { sort: 'name', order: 'asc' };
    case 'newest':
    default:
      return { sort: 'created_at', order: 'desc' };
  }
}

export function variantStock(variant) {
  return Number(variant?.stockQuantity ?? variant?.stock_quantity ?? 0);
}

export function isPurchasableVariant(variant) {
  return variant?.isActive !== false && variantStock(variant) > 0;
}

/** Default variant for display: single active, else first in-stock active, else first active. */
export function pickDefaultVariant(variants = []) {
  const active = (Array.isArray(variants) ? variants : []).filter((v) => v.isActive !== false);
  if (active.length === 1) return active[0];
  const inStock = active.filter((v) => variantStock(v) > 0);
  if (inStock.length) return inStock[0];
  return active[0] || null;
}

/** @deprecated Use pickDefaultVariant */
export function pickCheapestVariant(variants = []) {
  return pickDefaultVariant(variants);
}

export function mapVariantPricing(variant, productFlags = {}) {
  if (!variant) {
    return {
      referencePrice: 0,
      finalPrice: 0,
      discountPercent: 0,
      hasDiscount: false,
      showReference: false,
    };
  }
  const referencePrice = Number(variant.price ?? variant.sellingPrice ?? variant.selling_price ?? 0);
  const discountsAllowed = isStorefrontDiscountsAllowed();
  let finalPrice = Number(variant.finalPrice ?? referencePrice);
  let discountPercent = Number(variant.discountPercent ?? variant.discount_percent ?? 0);
  const showMrp = productFlags.showMrp === true || productFlags.show_mrp === true;

  if (!discountsAllowed) {
    finalPrice = referencePrice;
    discountPercent = 0;
  }

  const hasDiscount =
    discountsAllowed
    && Boolean(variant.discountEnabled ?? variant.discount_enabled)
    && finalPrice < referencePrice;
  return {
    referencePrice,
    finalPrice,
    discountPercent,
    hasDiscount,
    showReference: showMrp && hasDiscount,
  };
}

export function mapListProduct(p) {
  const variant = pickDefaultVariant(p.variants);
  const pricing = mapVariantPricing(variant, p);
  const categorySlug = slugify(p.categoryName || p.category_name || '');
  return {
    ...p,
    price: pricing.finalPrice,
    finalPrice: pricing.finalPrice,
    referencePrice: pricing.referencePrice,
    mrp: pricing.referencePrice,
    discountPercent: pricing.discountPercent,
    showMrp: pricing.showReference,
    discountEnabled: pricing.hasDiscount,
    image: previewUrl(p.primaryImageUrl || p.primary_image_url),
    categorySlug,
    slug: p.slug || String(p.id),
    variant,
    brandName: p.brandName || p.brand_name || '',
    categoryName: p.categoryName || p.category_name || '',
    isPurchasable: p.isPurchasable ?? p.is_purchasable ?? true,
  };
}

export function pricingBadgeHtml(pricing) {
  if (!pricing?.hasDiscount || !pricing.discountPercent) return '';
  return `<span class="bg-red-100 text-red px-2 py-1 rounded-full" style="font-size:11px;">-${Math.round(pricing.discountPercent)}%</span>`;
}

export function pricingHtml(pricing, currency = 'PKR', { size = 'md' } = {}) {
  const strongClass = size === 'lg' ? 'text-xl text-primary' : 'text-lg text-primary';
  if (pricing?.showReference) {
    return `
      <del class="text-secondary mr-2">${formatCurrency(pricing.referencePrice, currency)}</del>
      <strong class="${strongClass}">${formatCurrency(pricing.finalPrice, currency)}</strong>
      ${pricingBadgeHtml(pricing)}`;
  }
  return `<strong class="${strongClass}">${formatCurrency(pricing.finalPrice, currency)}</strong>`;
}

export function productHref(p) {
  const catSlug = p.categorySlug || slugify(p.categoryName || p.category_name || '');
  if (p.slug && catSlug) return `/${catSlug}/${p.slug}`;
  if (p.slug) return `/product/${p.slug}`;
  return `/product/${p.id}`;
}

export function buildPageUrl(basePath, params) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v != null && v !== '' && !(k === 'page' && Number(v) <= 1)) {
      if (k === 'limit' && Number(v) === DEFAULT_PAGE_SIZE) return;
      sp.set(k, String(v));
    }
  });
  const q = sp.toString();
  return q ? `${basePath}?${q}` : basePath;
}

export function paginationControls(pagination, { buildHref, limit }) {
  if (!pagination) return '';
  const { page, totalPages, total } = pagination;
  const currentLimit = Number(limit || pagination.limit || DEFAULT_PAGE_SIZE);

  const pageNav = totalPages > 1 ? (() => {
    const pages = [];
    const windowSize = 5;
    let start = Math.max(1, page - Math.floor(windowSize / 2));
    let end = Math.min(totalPages, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);
    for (let i = start; i <= end; i += 1) pages.push(i);
    return `
      <a href="${buildHref(Math.max(1, page - 1))}" class="btn btn-default ${page <= 1 ? 'disabled' : ''}" data-spa ${page <= 1 ? 'aria-disabled="true" style="opacity:.4;pointer-events:none"' : ''}>Prev</a>
      <nav class="d-flex gap-1 flex-wrap">
        ${pages.map((n) => `<a href="${buildHref(n)}" class="btn min-w-10 btn-default ${n === page ? 'bg-neutral-300' : ''}" data-spa>${n}</a>`).join('')}
      </nav>
      <span class="text-secondary" style="font-size:13px;">Page ${page} of ${totalPages}</span>`;
  })() : `<span class="text-secondary" style="font-size:13px;">${total || 0} items</span>`;

  const limitOptions = PAGE_SIZE_OPTIONS.map((n) =>
    `<option value="${n}" ${n === currentLimit ? 'selected' : ''}>${n} / page</option>`,
  ).join('');

  return `
<div class="d-flex align-items-center gap-3 w-100 flex-wrap pagination-controls">
  ${pageNav}
  <div class="ml-auto d-flex align-items-center gap-2">
    <label class="text-secondary" style="font-size:13px;">Show</label>
    <select class="form-select form-select-sm page-size-select" style="width:auto;min-width:110px;">
      ${limitOptions}
    </select>
  </div>
</div>`;
}

export function paginationHtml(pagination, buildHref) {
  return paginationControls(pagination, { buildHref, limit: pagination?.limit });
}

export function bindPaginationControls(root, onLimitChange) {
  root.querySelectorAll('.page-size-select').forEach((select) => {
    select.addEventListener('change', () => {
      const nextLimit = Number(select.value) || DEFAULT_PAGE_SIZE;
      if (typeof onLimitChange === 'function') onLimitChange(nextLimit);
    });
  });
}

export function navCacheKey() {
  const host = window.location.hostname || 'localhost';
  return `storefront_nav:${host.split(':')[0].toLowerCase()}`;
}
