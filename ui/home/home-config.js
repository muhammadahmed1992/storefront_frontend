/**
 * CMS-ready home page content defaults.
 * Override via bootstrap.homeContent or future admin CMS.
 */
export const HOME_DEFAULT_CONTENT = {
  hero: {
    eyebrow: 'Curated skincare & beauty',
    title: 'Discover your next essential',
    subtitle: 'Explore dermatologist-trusted formulas, new arrivals, and exclusive offers — all in one place.',
    imageUrl: 'uikit-images/banners/main-phone.png',
    primaryCta: { label: 'Shop all products', href: null },
    secondaryCta: { label: 'Browse categories', href: null },
  },
  sections: {
    campaigns: { title: 'Current offers', subtitle: 'Limited-time promotions', viewAllLabel: 'View all offers' },
    featured: { title: 'Featured picks', subtitle: 'Hand-selected for you' },
    categories: { title: 'Shop by category', subtitle: 'Find what your routine needs', viewAllLabel: 'View all categories' },
    newArrivals: { title: 'New arrivals', subtitle: 'The latest additions to our catalog', viewAllLabel: 'See all new' },
    recommended: { title: 'Recommended for you', subtitle: 'Popular choices right now' },
  },
  promo: {
    enabled: true,
    eyebrow: 'Seasonal edit',
    title: 'Build a routine that works',
    subtitle: 'Explore collections designed for every skin concern.',
    cta: { label: 'Explore collections', href: null },
    imageUrl: 'uikit-images/banners/office.png',
  },
  trust: [
    { icon: 'secure', title: 'Secure checkout', description: 'Encrypted payments' },
    { icon: 'authentic', title: 'Authentic products', description: 'Sourced from verified suppliers' },
    { icon: 'shipping', title: 'Fast shipping', description: 'Tracked delivery options' },
    { icon: 'returns', title: 'Easy returns', description: 'Hassle-free policy' },
  ],
  newsletter: {
    title: 'Stay in the loop',
    subtitle: 'Be first to know about new arrivals, offers, and skincare tips.',
    placeholder: 'Your email address',
    buttonLabel: 'Subscribe',
    successMessage: 'Thank you — you\'re on the list.',
    errorMessage: 'Something went wrong. Please try again.',
    cmsNote: 'Newsletter signup — backend integration coming soon',
  },
};

/** Merge CMS / bootstrap content over defaults. */
export function resolveHomeContent(bootstrap) {
  const fromBootstrap = bootstrap?.homeContent;
  if (!fromBootstrap || typeof fromBootstrap !== 'object') {
    return structuredClone(HOME_DEFAULT_CONTENT);
  }
  return {
    ...HOME_DEFAULT_CONTENT,
    ...fromBootstrap,
    hero: { ...HOME_DEFAULT_CONTENT.hero, ...fromBootstrap.hero },
    sections: {
      ...HOME_DEFAULT_CONTENT.sections,
      ...fromBootstrap.sections,
      campaigns: { ...HOME_DEFAULT_CONTENT.sections.campaigns, ...fromBootstrap.sections?.campaigns },
      featured: { ...HOME_DEFAULT_CONTENT.sections.featured, ...fromBootstrap.sections?.featured },
      categories: { ...HOME_DEFAULT_CONTENT.sections.categories, ...fromBootstrap.sections?.categories },
      newArrivals: { ...HOME_DEFAULT_CONTENT.sections.newArrivals, ...fromBootstrap.sections?.newArrivals },
      recommended: { ...HOME_DEFAULT_CONTENT.sections.recommended, ...fromBootstrap.sections?.recommended },
    },
    promo: { ...HOME_DEFAULT_CONTENT.promo, ...fromBootstrap.promo },
    newsletter: { ...HOME_DEFAULT_CONTENT.newsletter, ...fromBootstrap.newsletter },
    trust: Array.isArray(fromBootstrap.trust) ? fromBootstrap.trust : HOME_DEFAULT_CONTENT.trust,
  };
}
