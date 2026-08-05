/**
 * Listing composition facade — delegates to ListingContext (resource-oriented routing).
 */
import {
  mergeListingContext,
  listingContextToHref,
  listingContextToNavigation,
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

export { mergeListingContext } from './listing-context.js';
