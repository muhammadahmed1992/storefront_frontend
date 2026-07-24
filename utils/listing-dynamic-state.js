/**
 * ESM bridge to shared/listing-dynamic-state.js (UMD bundle).
 */
import '../../shared/listing-dynamic-state.js';

const rules = globalThis.StorefrontListingDynamicState;

export const LISTING_SSR_PAGES = rules.LISTING_SSR_PAGES;
export const isDynamicListingState = rules.isDynamicListingState;
export const productListingSkeletonHtml = rules.productListingSkeletonHtml;
