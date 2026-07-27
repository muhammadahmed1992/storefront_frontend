/**
 * Tenant-configurable mega menu editorial panel (CMS-ready via bootstrap).
 * No backend changes — reads optional bootstrap.homeContent.megaMenu / branding.
 */
import { Routes } from '../utils/routing/navigation.js';
import { resolveNavBrandSlug, resolveNavBrandShopHref } from '../components/nav-catalog.js';
import { peekStorefrontBootstrap } from '../utils/storefront-bootstrap.js';

const DEFAULT_EDITORIAL = {
  imageUrl: 'uikit-images/banners/office.png',
  title: 'Discover the collection',
  subtitle: 'Curated essentials and seasonal edits, hand-picked for your store.',
  ctaLabel: 'Explore store',
  ctaHref: null,
};

let tenantEditorial = null;

/** Seed from SSR bootstrap (call once during app bootstrap). */
export function setMegaMenuEditorialConfig(config) {
  tenantEditorial = config && typeof config === 'object' ? config : null;
}

function readBootstrapEditorial() {
  if (tenantEditorial) return tenantEditorial;
  const bootstrap = peekStorefrontBootstrap();
  return bootstrap?.homeContent?.megaMenu?.editorial
    || bootstrap?.homeContent?.megaMenu
    || bootstrap?.branding?.megaMenuEditorial
    || bootstrap?.branding?.megaMenu
    || null;
}

/** Brand-scoped curated links for mega menu Discover section. */
export function buildMegaDiscoverLinks(navItem) {
  const brandSlug = resolveNavBrandSlug(navItem);
  if (!brandSlug) return [];
  return [
    {
      label: 'Best Sellers',
      href: Routes.brandListing(brandSlug, { sortBy: 'sales_count', sortDir: 'desc' }),
    },
    {
      label: 'New Arrivals',
      href: Routes.brandListing(brandSlug, { sortBy: 'newest', sortDir: 'desc' }),
    },
    {
      label: 'Special Offers',
      href: Routes.brandListing(brandSlug, { onSale: true }),
    },
  ];
}

/** Resolve editorial panel for a category rail item. */
export function resolveMegaEditorial(cat) {
  const tenant = readBootstrapEditorial() || {};
  const catKey = cat?.id ?? cat?.brand_id;
  const perCat = (tenant.byCategory && catKey != null)
    ? (tenant.byCategory[String(catKey)] || tenant.byCategory[catKey])
    : null;

  const imageUrl = perCat?.imageUrl
    || cat?.editorialImageUrl
    || cat?.thumbnailUrl
    || tenant.imageUrl
    || DEFAULT_EDITORIAL.imageUrl;

  return {
    imageUrl,
    title: perCat?.title || cat?.label || tenant.title || DEFAULT_EDITORIAL.title,
    subtitle: perCat?.subtitle || cat?.tagline || tenant.subtitle || DEFAULT_EDITORIAL.subtitle,
    ctaLabel: perCat?.ctaLabel || cat?.featured?.label || tenant.ctaLabel || DEFAULT_EDITORIAL.ctaLabel,
    ctaHref: perCat?.ctaHref || resolveNavBrandShopHref(cat) || tenant.ctaHref || DEFAULT_EDITORIAL.ctaHref || Routes.products(),
  };
}

/** Split groups into primary (col 1) and secondary (col 2) columns. */
export function splitMegaGroups(cat) {
  const groups = Array.isArray(cat?.groups) ? cat.groups : [];
  if (!groups.length) {
    return { primary: null, secondary: [] };
  }
  return {
    primary: groups[0],
    secondary: groups.slice(1),
  };
}

export function renderMegaLinkList(links, { esc, toPreviewUrl, showCount = true } = {}) {
  if (!links?.length) {
    return ''; // Return empty string — caller should filter groups before rendering
  }
  return `
<ul class="mega-link-list" role="list">
  ${links.map((l) => `
  <li>
    <a href="${l.href}" class="mega-link" data-spa>
      <span class="mega-link-label">${esc(l.label)}</span>
      ${showCount && (l.itemCount ?? null) !== null
        ? `<span class="mega-link-meta type-caption">${esc(String(l.itemCount))} items</span>`
        : ''}
    </a>
  </li>`).join('')}
</ul>`;
}
