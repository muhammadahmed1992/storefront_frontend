/**
 * Shared helpers for SSR listing bootstrap hydration vs dynamic CSR listing state.
 */
import { LISTING_PRIMARY } from './routing/listing-config.js';
import { getBrandSlug, getCategorySlug } from './routing/listing-context.js';

function parseIntParam(value, fallback) {
  const n = parseInt(value || '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** True when URL query state differs from the canonical SSR listingContext. */
export function hasDynamicListingQuery(params, bootstrap) {
  const listing = bootstrap?.listingContext;
  if (!listing || !bootstrap?.page) return false;

  const page = bootstrap.page;

  if (page === 'category' && params.get('brand')) return true;
  if (page === 'brand' && params.get('category')) return true;
  if (page === 'products' && params.get('brand')) return true;
  if (page === 'products' && params.get('category')) return true;

  if (params.get('search')) return true;
  if (params.get('minPrice') || params.get('maxPrice')) return true;

  const pageNum = parseIntParam(params.get('page'), 1);
  if (pageNum !== listing.page) return true;

  const pageSize = parseIntParam(params.get('pageSize'), listing.pageSize);
  if (pageSize !== listing.pageSize) return true;

  const sortBy = params.get('sortBy') || listing.sortBy;
  const sortDir = params.get('sortDir') || listing.sortDir;
  if (sortBy !== listing.sortBy || sortDir !== listing.sortDir) return true;

  return false;
}

export function matchesCategoryBootstrapContext(ctx, bootstrap) {
  const listing = bootstrap?.listingContext;
  if (!listing) return false;
  return ctx.primary === LISTING_PRIMARY.CATEGORY
    && ctx.primarySlug === listing.categorySlug
    && ctx.page === listing.page
    && ctx.pageSize === listing.pageSize
    && ctx.sortBy === listing.sortBy
    && ctx.sortDir === listing.sortDir
    && !ctx.filters.search
    && !ctx.filters.minPrice
    && !ctx.filters.maxPrice
    && !getBrandSlug(ctx);
}

export function matchesBrandBootstrapContext(ctx, bootstrap) {
  const listing = bootstrap?.listingContext;
  if (!listing) return false;
  return ctx.primary === LISTING_PRIMARY.BRAND
    && ctx.primarySlug === listing.brandSlug
    && ctx.page === listing.page
    && ctx.pageSize === listing.pageSize
    && ctx.sortBy === listing.sortBy
    && ctx.sortDir === listing.sortDir
    && !ctx.filters.search
    && !ctx.filters.minPrice
    && !ctx.filters.maxPrice
    && !getCategorySlug(ctx);
}

export function matchesProductsBootstrapContext(ctx, bootstrap) {
  const listing = bootstrap?.listingContext;
  if (!listing) return false;
  return ctx.primary === LISTING_PRIMARY.PRODUCTS
    && ctx.page === listing.page
    && ctx.pageSize === listing.pageSize
    && ctx.sortBy === listing.sortBy
    && ctx.sortDir === listing.sortDir
    && !ctx.filters.search
    && !ctx.filters.minPrice
    && !ctx.filters.maxPrice
    && !getCategorySlug(ctx)
    && !getBrandSlug(ctx);
}

const SKELETON_CARD = `
<div aria-hidden="true" class="listing-grid-skeleton-card">
  <div class="rounded bg-neutral-200 h-80 max-sm:h-60 listing-skeleton-pulse"></div>
  <div class="py-3 d-grid gap-1">
    <div class="rounded bg-neutral-200 listing-skeleton-pulse listing-skeleton-line listing-skeleton-line--title"></div>
    <div class="rounded bg-neutral-200 listing-skeleton-pulse listing-skeleton-line listing-skeleton-line--brand"></div>
    <div class="rounded bg-neutral-200 listing-skeleton-pulse listing-skeleton-line listing-skeleton-line--price"></div>
    <div class="rounded bg-neutral-200 listing-skeleton-pulse listing-skeleton-line listing-skeleton-line--btn"></div>
  </div>
</div>`;

export function productListingGridSkeletonHtml(cardCount = 6) {
  return Array.from({ length: cardCount }, () => SKELETON_CARD).join('');
}

export function clearListingCsrPending() {
  document.documentElement.removeAttribute('data-storefront-listing-csr');
}

export function applyProductListingGridSkeleton(root) {
  const grid = root.querySelector('#productGrid');
  const countEl = root.querySelector('#resultsCount');
  if (countEl) countEl.textContent = 'Loading…';
  if (grid) grid.innerHTML = productListingGridSkeletonHtml();
}
