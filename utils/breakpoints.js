/** Canonical breakpoint constants for JavaScript (match design-tokens.css docs). */
export const BREAKPOINTS = {
  /** Mobile-first upper bound for max-sm utilities */
  sm: 640,
  /** UI Kit md — primary tablet/desktop threshold */
  md: 921,
  /** UI Kit lg — wide desktop */
  lg: 1201,
  /** Listing sidebar layout (spa-pages.css — legacy, do not change without audit) */
  spaListing: 1024,
};

/** @param {number} px */
export function minWidthQuery(px) {
  return `(min-width: ${px}px)`;
}

/** @param {number} px */
export function maxWidthQuery(px) {
  return `(max-width: ${px}px)`;
}
