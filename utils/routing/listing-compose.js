/**
 * Listing composition facade — delegates to ListingContext (resource-oriented routing).
 */
import { LISTING_PRIMARY } from './listing-config.js';
import { buildRoute, VIEWS } from './routes.js';
import {
  mergeListingContext,
  listingContextToHref,
  listingContextToNavigation,
  getCategorySlug,
  getBrandSlug,
  createEmptyListingContext,
} from './listing-context.js';

export { shouldResetListingPage as shouldResetPage } from './listing-context.js';

/** @deprecated Use mergeListingContext */
export function mergeListingState(current, updates = {}) {
  return mergeListingContext(current, updates);
}

/** Map listing context to navigate() view + params. */
export function composeListingNavigation(ctx) {
  return listingContextToNavigation(ctx);
}

/** Build canonical href from listing context. */
export function composeListingHref(ctx) {
  return listingContextToHref(ctx);
}

/** Build breadcrumb trail from ListingContext + optional metadata. */
export function buildListingBreadcrumbs(ctx, meta = {}) {
  const items = [
    { label: 'Home', href: buildRoute(VIEWS.HOME) },
    { label: 'Products', href: buildRoute(VIEWS.PRODUCTS) },
  ];

  const categorySlug = getCategorySlug(ctx);
  const brandSlug = getBrandSlug(ctx);
  const categoryName = meta.categoryName || categorySlug;
  const brandName = meta.brandName || brandSlug;

  if (categorySlug) {
    items.push({
      label: categoryName,
      href: listingContextToHref({
        ...createEmptyListingContext(),
        primary: LISTING_PRIMARY.CATEGORY,
        primarySlug: categorySlug,
      }),
    });
  }

  if (brandSlug) {
    items.push({
      label: brandName,
      href: listingContextToHref({
        ...createEmptyListingContext(),
        primary: LISTING_PRIMARY.BRAND,
        primarySlug: brandSlug,
      }),
    });
  }

  if (meta.productName) {
    items.push({ label: meta.productName, href: null });
  }

  return items;
}

/** Render breadcrumb HTML from items. Optional item.id for dynamic labels. */
export function renderBreadcrumbsHtml(items) {
  return items.map((item, i) => {
    const sep = i > 0 ? '<li><span class="px-1">/</span></li>' : '';
    if (item.href) {
      return `${sep}<li><a href="${item.href}" data-spa>${item.label}</a></li>`;
    }
    const idAttr = item.id ? ` id="${item.id}"` : '';
    return `${sep}<li><span${idAttr}>${item.label}</span></li>`;
  }).join('');
}

export { mergeListingContext } from './listing-context.js';
