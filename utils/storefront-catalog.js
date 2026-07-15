/**
 * Storefront catalog helpers — map API shapes for display only.
 * Filtering, sorting, pagination, and lifecycle are server-side.
 */
import { BASE_URL } from '../services/http.js';

export const DEFAULT_PAGE_SIZE = 12;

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
    records.find(
      (r) => slugify(r.name) === needle,
    ) ||
    null
  );
}

/** Map UI sort keys to backend sort/order params. */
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

export function pickCheapestVariant(variants = []) {
  const list = Array.isArray(variants) ? variants : [];
  if (!list.length) return null;
  return list.reduce((best, cur) => {
    const curPrice = Number(cur.price ?? cur.sellingPrice ?? cur.selling_price ?? Infinity);
    const bestPrice = Number(best.price ?? best.sellingPrice ?? best.selling_price ?? Infinity);
    return curPrice < bestPrice ? cur : best;
  }, list[0]);
}

/** Normalize a product list item from GET /api/products for card display. */
export function mapListProduct(p) {
  const variant = pickCheapestVariant(p.variants);
  const price = Number(variant?.price ?? variant?.sellingPrice ?? 0);
  const mrp = Number(variant?.mrp ?? price);
  const categorySlug = slugify(p.categoryName || p.category_name || '');
  return {
    ...p,
    price,
    mrp,
    showMrp: mrp > price,
    discountEnabled: mrp > price,
    image: previewUrl(p.primaryImageUrl || p.primary_image_url),
    categorySlug,
    slug: p.slug || String(p.id),
    variant,
    brandName: p.brandName || p.brand_name || '',
    categoryName: p.categoryName || p.category_name || '',
    isPurchasable: p.isPurchasable ?? p.is_purchasable ?? true,
  };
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
      sp.set(k, String(v));
    }
  });
  const q = sp.toString();
  return q ? `${basePath}?${q}` : basePath;
}

export function paginationHtml(pagination, buildHref) {
  if (!pagination || pagination.totalPages <= 1) return '';
  const { page, totalPages } = pagination;
  const pages = [];
  const windowSize = 5;
  let start = Math.max(1, page - Math.floor(windowSize / 2));
  let end = Math.min(totalPages, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);

  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }

  return `
<div class="d-flex align-items-center gap-2 w-100 flex-wrap">
  <a href="${buildHref(page - 1)}" class="btn btn-default ${page <= 1 ? 'disabled' : ''}" data-spa ${page <= 1 ? 'aria-disabled="true" style="opacity:.4;pointer-events:none"' : ''}>Prev</a>
  <nav class="d-flex gap-1 flex-wrap">
    ${pages
      .map(
        (n) =>
          `<a href="${buildHref(n)}" class="btn min-w-10 btn-default ${n === page ? 'bg-neutral-300' : ''}" data-spa>${n}</a>`,
      )
      .join('')}
  </nav>
  <span class="text-secondary ml-auto" style="font-size:13px;">Page ${page} of ${totalPages}</span>
</div>`;
}
