import { Routes } from '../../utils/routing/navigation.js';
import { previewUrl, slugify } from '../../utils/storefront-catalog.js';
import { campaignDiscountLabel, campaignBadgeLabel, campaignEndsInDays } from '../../utils/campaign-storefront.js';
import { escHtml } from '../html.js';
import { renderProductCard } from '../product/product-card.js';

function trustIcon(type) {
  const icons = {
    secure: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke-width="1.5"/>',
    authentic: '<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10" stroke-width="1.5"/>',
    shipping: '<path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v1"/><path d="M14 9h4l3 3v5c0 .6-.4 1-1 1h-2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    returns: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
  };
  const body = icons[type] || icons.secure;
  return `<svg class="icon home-trust-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">${body}</svg>`;
}

export function renderHomeSectionHeader({ title, subtitle = '', href = '', linkLabel = '', className = 'home-section-head' }) {
  const link = href
    ? `<a href="${escHtml(href)}" class="home-section-link" data-spa>${escHtml(linkLabel || 'View all')} <span aria-hidden="true">→</span></a>`
    : '';
  return `
<header class="${escHtml(className)}">
  <div class="home-section-head-text">
    <h2 class="home-section-title">${escHtml(title)}</h2>
    ${subtitle ? `<p class="home-section-subtitle">${escHtml(subtitle)}</p>` : ''}
  </div>
  ${link}
</header>`;
}

export function renderHomeProductSkeleton(count = 4) {
  return Array.from({ length: count }, () => `
<div class="home-grid-item">
  <article class="home-skeleton-card" aria-hidden="true">
    <div class="home-skeleton-img vl-img-placeholder listing-skeleton-pulse"></div>
    <div class="home-skeleton-body">
      <div class="home-skeleton-line listing-skeleton-pulse"></div>
      <div class="home-skeleton-line home-skeleton-line--sm listing-skeleton-pulse"></div>
    </div>
  </article>
</div>`).join('');
}

export function renderHomeCategorySkeleton(count = 4) {
  return Array.from({ length: count }, () => `
<div class="home-grid-item">
  <article class="home-skeleton-card home-skeleton-card--category" aria-hidden="true">
    <div class="home-skeleton-img home-skeleton-img--category vl-img-placeholder listing-skeleton-pulse"></div>
    <div class="home-skeleton-line listing-skeleton-pulse"></div>
  </article>
</div>`).join('');
}

export function renderHomeCampaignSkeleton(count = 3) {
  return Array.from({ length: count }, () => `
<div class="home-grid-item">
  <article class="home-skeleton-card home-skeleton-card--campaign" aria-hidden="true">
    <div class="home-skeleton-img home-skeleton-img--campaign vl-img-placeholder listing-skeleton-pulse"></div>
    <div class="home-skeleton-body">
      <div class="home-skeleton-line listing-skeleton-pulse"></div>
      <div class="home-skeleton-line home-skeleton-line--sm listing-skeleton-pulse"></div>
    </div>
  </article>
</div>`).join('');
}

export function renderHomeEmpty(message, { compact = false } = {}) {
  const cls = compact ? 'home-empty home-empty--compact' : 'home-empty';
  return `<div class="${cls}"><p class="type-caption">${escHtml(message)}</p></div>`;
}

export function renderHomeHero(content, { primaryCampaign = null } = {}) {
  const hero = content.hero;
  const image = primaryCampaign?.imageUrl
    ? previewUrl(primaryCampaign.imageUrl)
    : hero.imageUrl;
  const campaignHref = primaryCampaign
    ? Routes.campaign(primaryCampaign.slug || primaryCampaign.id)
    : null;

  const eyebrow = primaryCampaign
    ? (campaignDiscountLabel(primaryCampaign) || hero.eyebrow)
    : hero.eyebrow;
  const title = primaryCampaign?.title || hero.title;
  const subtitle = primaryCampaign?.description || hero.subtitle;
  const primaryHref = campaignHref || hero.primaryCta?.href || Routes.products();
  const primaryLabel = primaryCampaign
    ? 'Shop offer'
    : (hero.primaryCta?.label || 'Shop all products');
  const secondaryHref = hero.secondaryCta?.href || Routes.categoryIndex();
  const showTimer = Boolean(primaryCampaign?.validUntil);
  const showCampaignLink = Boolean(campaignHref && !primaryCampaign);

  return `
<section class="home-hero vl-section" id="homeHero" aria-labelledby="homeHeroTitle">
  <div class="container">
    <div class="home-hero-grid">
      <div class="home-hero-copy">
        <p class="home-hero-eyebrow type-label">${escHtml(eyebrow)}</p>
        <h1 class="home-hero-title type-hero" id="homeHeroTitle">${escHtml(title)}</h1>
        <p class="home-hero-subtitle type-body-lg">${escHtml(subtitle)}</p>
        <div class="home-hero-ctas">
          <a href="${escHtml(primaryHref)}" class="btn btn-primary btn-lg home-hero-cta-primary" data-spa>${escHtml(primaryLabel)}</a>
          <a href="${escHtml(secondaryHref)}" class="btn btn-outline-primary home-hero-cta-secondary" data-spa>${escHtml(hero.secondaryCta?.label || 'Browse categories')}</a>
          ${showCampaignLink ? `<a href="${escHtml(campaignHref)}" class="btn btn-link home-hero-cta-campaign" data-spa>${escHtml(campaignDiscountLabel(primaryCampaign) || 'View offer')}</a>` : ''}
        </div>
        ${showTimer ? `
        <div class="home-hero-timer" aria-live="polite" aria-label="Offer countdown">
          <span class="home-hero-timer-label type-label">Offer ends in</span>
          <div class="home-timer" role="timer">
            <div><span class="home-timer-num" id="timerD">00</span><small>Days</small></div>
            <div><span class="home-timer-num" id="timerH">00</span><small>Hrs</small></div>
            <div><span class="home-timer-num" id="timerM">00</span><small>Min</small></div>
            <div><span class="home-timer-num" id="timerS">00</span><small>Sec</small></div>
          </div>
        </div>` : ''}
      </div>
      <div class="home-hero-media">
        <figure class="home-hero-figure">
          <img src="${escHtml(image)}" alt="" class="home-hero-image" loading="eager" decoding="async">
        </figure>
        ${primaryCampaign ? `
        <div class="home-hero-badge vl-badge vl-badge-campaign">${escHtml(campaignBadgeLabel(primaryCampaign))}</div>` : ''}
      </div>
    </div>
  </div>
</section>`;
}

export function renderHomeTrustBar(trustItems) {
  if (!trustItems?.length) return '';
  return `
<section class="home-trust" id="homeTrustBar" aria-label="Store benefits">
  <div class="container">
    <ul class="home-trust-list">
      ${trustItems.map((item) => `
      <li class="home-trust-item">
        ${trustIcon(item.icon)}
        <div>
          <strong class="home-trust-title">${escHtml(item.title)}</strong>
          <span class="home-trust-desc type-caption">${escHtml(item.description)}</span>
        </div>
      </li>`).join('')}
    </ul>
  </div>
</section>`;
}

export function renderHomeCampaignCard(campaign) {
  const href = Routes.campaign(campaign.slug || campaign.id);
  const img = previewUrl(campaign.imageUrl);
  const daysLeft = campaignEndsInDays(campaign.validUntil);
  const countdown = daysLeft !== null && daysLeft >= 0
    ? `<span class="home-campaign-countdown"><span class="home-campaign-countdown-pill">${daysLeft === 0 ? 'Ends today' : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}</span></span>`
    : '';

  return `
<article class="home-campaign-card card-interactive">
  <a href="${escHtml(href)}" class="home-campaign-media" data-spa tabindex="-1" aria-hidden="true">
    ${img
      ? `<img src="${escHtml(img)}" alt="" class="home-campaign-image" loading="lazy">`
      : `<div class="home-campaign-image home-campaign-image--placeholder vl-img-placeholder"></div>`}
    <span class="home-campaign-badge vl-badge vl-badge-sale">${escHtml(campaignBadgeLabel(campaign))}</span>
  </a>
  <div class="home-campaign-body">
    <p class="home-campaign-discount type-label">${escHtml(campaignDiscountLabel(campaign))}</p>
    <h3 class="home-campaign-title type-h4">
      <a href="${escHtml(href)}" class="text-initial text-decoration-none" data-spa>${escHtml(campaign.title)}</a>
    </h3>
    ${campaign.description ? `<p class="home-campaign-desc type-caption">${escHtml(campaign.description)}</p>` : ''}
    ${countdown}
    <a href="${escHtml(href)}" class="btn btn-primary btn-sm home-campaign-cta" data-spa>Shop offer</a>
  </div>
</article>`;
}

export function renderHomeCategoryCard(category) {
  const slug = category.slug || slugify(category.name);
  const href = Routes.categoryListing(slug);
  const img = previewUrl(category.imageUrl || category.image_url || category.thumbnailUrl || category.thumbnail_url);
  const initials = String(category.name || '?').trim().slice(0, 2).toUpperCase();

  return `
<a href="${escHtml(href)}" class="home-category-card card-interactive" data-spa>
  <span class="home-category-kicker type-label">Explore</span>
  <div class="home-category-media">
    ${img
      ? `<img src="${escHtml(img)}" alt="" class="home-category-image" loading="lazy">`
      : `<span class="home-category-fallback" aria-hidden="true">${escHtml(initials)}</span>`}
  </div>
  <span class="home-category-name type-h4">${escHtml(category.name)}</span>
</a>`;
}

export function renderHomePromoBlock(content, promoOverride = null) {
  const promo = promoOverride || content.promo;
  if (promo?.enabled === false) return '';
  const href = promo.cta?.href || Routes.products();
  const image = promo.imageUrl;

  return `
<section class="home-promo vl-section" id="homePromo" aria-labelledby="homePromoTitle">
  <div class="container">
    <article class="home-promo-card">
      <div class="home-promo-copy">
        <p class="type-label">${escHtml(promo.eyebrow)}</p>
        <h2 class="type-h2" id="homePromoTitle">${escHtml(promo.title)}</h2>
        <p class="section-subtitle">${escHtml(promo.subtitle)}</p>
        <a href="${escHtml(href)}" class="btn btn-primary home-promo-cta" data-spa>${escHtml(promo.cta?.label || 'Learn more')}</a>
      </div>
      ${image ? `<div class="home-promo-media"><img src="${escHtml(image)}" alt="" class="home-promo-image" loading="lazy"></div>` : ''}
    </article>
  </div>
</section>`;
}

export function renderHomeNewsletter(content) {
  const nl = content.newsletter;
  return `
<section class="home-newsletter" id="homeNewsletter" aria-labelledby="homeNewsletterTitle">
  <div class="container">
    <div class="home-newsletter-card">
      <div class="home-newsletter-copy">
        <h2 class="type-h3" id="homeNewsletterTitle">${escHtml(nl.title)}</h2>
        <p class="type-caption">${escHtml(nl.subtitle)}</p>
      </div>
      <form class="home-newsletter-form" id="homeNewsletterForm" novalidate>
        <label class="visually-hidden" for="homeNewsletterEmail">${escHtml(nl.placeholder)}</label>
        <input type="email" id="homeNewsletterEmail" class="form-control" placeholder="${escHtml(nl.placeholder)}" autocomplete="email" required>
        <button type="submit" class="btn btn-primary" id="homeNewsletterSubmit">${escHtml(nl.buttonLabel)}</button>
      </form>
      <p class="home-newsletter-status type-caption" id="homeNewsletterStatus" role="status" aria-live="polite"></p>
      <p class="home-newsletter-cms type-caption">${escHtml(nl.cmsNote)}</p>
    </div>
  </div>
</section>`;
}

export function renderHomeProductGrid(products, { variant = 'home' } = {}) {
  if (!products.length) return renderHomeEmpty('No products available yet.');
  return products.map((p) => `<div class="home-grid-item">${renderProductCard(p, { variant })}</div>`).join('');
}

/** Full home page shell with loading skeletons. */
export function renderHomePageShell(content) {
  const sections = content.sections;
  return `
<div class="home-page">
${renderHomeHero(content)}
${renderHomeTrustBar(content.trust)}
<section class="home-section vl-section" id="campaignsSection" aria-labelledby="homeCampaignsTitle">
  <div class="container">
    ${renderHomeSectionHeader({ title: sections.campaigns.title, subtitle: sections.campaigns.subtitle })}
    <div class="home-grid home-grid--campaigns" id="campaignsGrid">${renderHomeCampaignSkeleton(3)}</div>
  </div>
</section>
<section class="home-section" id="featuredProductsSection" aria-labelledby="homeFeaturedTitle">
  <div class="container">
    ${renderHomeSectionHeader({ title: sections.featured.title, subtitle: sections.featured.subtitle })}
    <div class="home-grid home-grid--products" id="featuredProductsGrid">${renderHomeProductSkeleton(5)}</div>
  </div>
</section>
<section class="home-section" id="categoryHighlights" aria-labelledby="homeCategoriesTitle">
  <div class="container">
    ${renderHomeSectionHeader({
    title: sections.categories.title,
    subtitle: sections.categories.subtitle,
    href: Routes.categoryIndex(),
    linkLabel: sections.categories.viewAllLabel,
  })}
    <div class="home-grid home-grid--categories" id="categoryGrid">${renderHomeCategorySkeleton(4)}</div>
  </div>
</section>
<section class="home-section" id="newArrivalsSection" aria-labelledby="homeNewArrivalsTitle">
  <div class="container">
    ${renderHomeSectionHeader({
    title: sections.newArrivals.title,
    subtitle: sections.newArrivals.subtitle,
    href: Routes.products({ sort: 'newest' }),
    linkLabel: sections.newArrivals.viewAllLabel,
  })}
    <div class="home-grid home-grid--products" id="newArrivalsGrid">${renderHomeProductSkeleton(4)}</div>
  </div>
</section>
${renderHomePromoBlock(content)}
<section class="home-section" id="recommendedSection" aria-labelledby="homeRecommendedTitle">
  <div class="container">
    ${renderHomeSectionHeader({ title: sections.recommended.title, subtitle: sections.recommended.subtitle })}
    <div class="home-grid home-grid--products home-grid--recommended" id="recommendedGrid">${renderHomeProductSkeleton(5)}</div>
  </div>
</section>
${renderHomeNewsletter(content)}
</div>`;
}
