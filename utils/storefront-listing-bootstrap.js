/**
 * Shared helpers for SSR listing bootstrap hydration vs dynamic CSR listing state.
 */
import { LISTING_PRIMARY } from './routing/listing-config.js';
import { getBrandSlug, getCategorySlug } from './routing/listing-context.js';
import { isDynamicListingState, productListingSkeletonHtml } from './listing-dynamic-state.js';

const LISTING_BOOTSTRAP_MATCHERS = {
  [LISTING_PRIMARY.CATEGORY]: {
    primary: LISTING_PRIMARY.CATEGORY,
    slugKey: 'categorySlug',
    ignoreCrossFilter: getBrandSlug,
  },
  [LISTING_PRIMARY.BRAND]: {
    primary: LISTING_PRIMARY.BRAND,
    slugKey: 'brandSlug',
    ignoreCrossFilter: getCategorySlug,
  },
  [LISTING_PRIMARY.PRODUCTS]: {
    primary: LISTING_PRIMARY.PRODUCTS,
    ignoreCrossFilter: (ctx) => getCategorySlug(ctx) || getBrandSlug(ctx),
  },
};

/** True when URL query state differs from the canonical SSR listingContext. */
export function hasDynamicListingQuery(params, bootstrap) {
  if (!bootstrap?.listingContext || !bootstrap?.page) return false;
  return isDynamicListingState(bootstrap.page, bootstrap.listingContext, params);
}

export function matchesListingBootstrapContext(ctx, bootstrap, primary = ctx.primary) {
  const listing = bootstrap?.listingContext;
  const config = LISTING_BOOTSTRAP_MATCHERS[primary];
  if (!listing || !config || ctx.primary !== config.primary) return false;

  const slugMatches = config.slugKey
    ? ctx.primarySlug === listing[config.slugKey]
    : true;

  return slugMatches
    && ctx.page === listing.page
    && ctx.pageSize === listing.pageSize
    && ctx.sortBy === listing.sortBy
    && ctx.sortDir === listing.sortDir
    && !ctx.filters.search
    && !ctx.filters.minPrice
    && !ctx.filters.maxPrice
    && !ctx.filters.onSale
    && !config.ignoreCrossFilter(ctx);
}

export function matchesCategoryBootstrapContext(ctx, bootstrap) {
  return matchesListingBootstrapContext(ctx, bootstrap, LISTING_PRIMARY.CATEGORY);
}

export function matchesBrandBootstrapContext(ctx, bootstrap) {
  return matchesListingBootstrapContext(ctx, bootstrap, LISTING_PRIMARY.BRAND);
}

export function matchesProductsBootstrapContext(ctx, bootstrap) {
  return matchesListingBootstrapContext(ctx, bootstrap, LISTING_PRIMARY.PRODUCTS);
}

export function productListingGridSkeletonHtml(cardCount = 6) {
  return productListingSkeletonHtml(cardCount);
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
