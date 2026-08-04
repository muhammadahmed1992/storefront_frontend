/**
 * CMS-ready home page content defaults.
 * Override via bootstrap.homeContent or future admin CMS / tenant branding.
 */
export const HOME_DEFAULT_CONTENT = {
  hero: {
    eyebrow: 'Welcome',
    title: 'Shop what you love',
    subtitle: 'Discover curated products, seasonal collections, and offers tailored to your store.',
    /** Prefer bootstrap.branding.heroImageUrl / lifestyleImageUrl when available. */
    imageUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&h=800&fit=crop&q=85',
    primaryCta: { label: 'Shop now', href: null },
    secondaryCta: { label: 'Browse categories', href: null },
  },
  sections: {
    campaigns: { title: 'Current offers', subtitle: 'Limited-time promotions', viewAllLabel: 'View all offers' },
    featured: { title: 'Featured picks', subtitle: 'Hand-selected for you' },
    categories: { title: 'Shop by category', subtitle: 'Find what you need', viewAllLabel: 'View all categories' },
    newArrivals: { title: 'New arrivals', subtitle: 'The latest additions to our catalog', viewAllLabel: 'See all new' },
    recommended: { title: 'Recommended for you', subtitle: 'Popular choices right now' },
  },
  promo: {
    enabled: true,
    eyebrow: 'Featured collection',
    title: 'Explore the edit',
    subtitle: 'Thoughtfully curated pieces for every occasion.',
    cta: { label: 'Explore collection', href: null },
    imageUrl: 'uikit-images/banners/office.png',
  },
  trust: [
    { icon: 'secure', title: 'Secure checkout', description: 'Encrypted payments' },
    { icon: 'authentic', title: 'Quality assured', description: 'Verified suppliers' },
    { icon: 'shipping', title: 'Fast shipping', description: 'Tracked delivery' },
    { icon: 'returns', title: 'Easy returns', description: 'Hassle-free policy' },
  ],
  newsletter: {
    title: 'Stay in the loop',
    subtitle: 'Be first to know about new arrivals, offers, and inspiration.',
    placeholder: 'Your email address',
    buttonLabel: 'Subscribe',
    successMessage: 'Thank you — you\'re on the list.',
    errorMessage: 'Something went wrong. Please try again.',
    cmsNote: 'Newsletter signup — backend integration coming soon',
  },
};

/**
 * Resolve brand hero image from CMS / tenant branding, with graceful fallback.
 * Never uses campaign imagery.
 */
export function resolveHeroImageUrl(hero = {}, branding = {}) {
  const candidates = [
    hero.imageUrl,
    branding.heroImageUrl,
    branding.hero_image_url,
    branding.lifestyleImageUrl,
    branding.lifestyle_image_url,
    branding.bannerImageUrl,
    branding.banner_image_url,
  ];
  for (const url of candidates) {
    if (typeof url === 'string' && url.trim()) return url.trim();
  }
  return null;
}

/** Merge CMS / bootstrap content over defaults. */
export function resolveHomeContent(bootstrap) {
  const fromBootstrap = bootstrap?.homeContent;
  const branding = bootstrap?.branding || bootstrap?.tenantBranding || {};
  const base = structuredClone(HOME_DEFAULT_CONTENT);

  if (!fromBootstrap || typeof fromBootstrap !== 'object') {
    base.hero.imageUrl = resolveHeroImageUrl(base.hero, branding);
    return base;
  }

  const merged = {
    ...base,
    ...fromBootstrap,
    hero: { ...base.hero, ...fromBootstrap.hero },
    sections: {
      ...base.sections,
      ...fromBootstrap.sections,
      campaigns: { ...base.sections.campaigns, ...fromBootstrap.sections?.campaigns },
      featured: { ...base.sections.featured, ...fromBootstrap.sections?.featured },
      categories: { ...base.sections.categories, ...fromBootstrap.sections?.categories },
      newArrivals: { ...base.sections.newArrivals, ...fromBootstrap.sections?.newArrivals },
      recommended: { ...base.sections.recommended, ...fromBootstrap.sections?.recommended },
    },
    promo: { ...base.promo, ...fromBootstrap.promo },
    newsletter: { ...base.newsletter, ...fromBootstrap.newsletter },
    trust: Array.isArray(fromBootstrap.trust) ? fromBootstrap.trust : base.trust,
  };

  merged.hero.imageUrl = resolveHeroImageUrl(merged.hero, branding);
  return merged;
}
