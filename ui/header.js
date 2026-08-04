import { cartStore } from '../components/api.js';
import { Routes, goToSearch } from '../utils/routing/navigation.js';
import { MEGA_CATEGORIES, resolveNavBrandSlug, resolveNavBrandShopHref } from '../components/nav-catalog.js';
import { useWishlistStore } from '../stores/wishlistStore.js';
import {
  resolveMegaEditorial,
  splitMegaGroups,
  renderMegaLinkList,
  buildMegaDiscoverLinks,
} from './mega-menu-config.js';
import AuthService from '../services/auth.service.js';
import { getTenantCurrency } from '../utils/tenant-currency.js';
import { getCurrencyLabel } from '../utils/currency.js';
import { navigate } from '../components/spa-router.js';
import {
  getAuthUser,
  canAccessAdmin,
  displayName,
} from '../utils/auth.js';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function toPreviewUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw) || raw.startsWith('data:') || raw.startsWith('blob:')) return raw;
  const appConfigBaseUrl = window?.__APP_CONFIG__?.apiBaseUrl;
  const metaTag = document.querySelector('meta[name="api-base-url"]');
  const base = (appConfigBaseUrl || metaTag?.content || 'http://localhost:5113').replace(/\/$/, '');
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  return `${base}${path}`;
}

function initials(label = '') {
  return String(label)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0]?.toUpperCase() || '')
    .join('') || 'NA';
}

function isNavActive(href) {
  const path = (window.location.pathname || '/').replace(/\/$/, '') || '/';
  const target = String(href || '/').replace(/\/$/, '') || '/';
  if (path === target) return true;
  if (target !== '/' && path.startsWith(`${target}/`)) return true;
  if (target.startsWith('/products') && path.startsWith('/products')) return path === target;
  return false;
}

function navLinkClass(href) {
  return isNavActive(href) ? 'nav-link shell-nav-link is-active' : 'nav-link shell-nav-link';
}

export function buildMegaDropdown() {
  const linkHelpers = { esc, toPreviewUrl, showCount: true };

  return `
<div class="mega-dropdown" id="megaDropdown" hidden role="menu" aria-label="Browse categories">
  <div class="mega-layout">
    <ul class="mega-left-rail" id="megaLeftRail" role="list">
      ${MEGA_CATEGORIES.map((cat, i) => `
        <li class="mega-cat-item ${i === 0 ? 'is-active' : ''}" data-cat="${cat.id}" role="menuitem" tabindex="${i === 0 ? '0' : '-1'}" aria-controls="megaPanel-${cat.id}">
          <span class="mega-cat-icon">
            ${cat.thumbnailUrl
              ? `<img class="mega-cat-thumb" src="${esc(toPreviewUrl(cat.thumbnailUrl))}" alt="" loading="lazy">`
              : `<span class="mega-cat-fallback">${esc(initials(cat.label || cat.icon || 'C'))}</span>`}
          </span>
          <span class="mega-cat-label">${esc(cat.label)}</span>
          <svg class="mega-cat-arrow icon icon-sm" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <path d="m9 18 6-6-6-6"/>
          </svg>
        </li>
      `).join('')}
    </ul>
    <div class="mega-content-area" id="megaContentArea">
      ${MEGA_CATEGORIES.map((cat, i) => {
        // Merge admin-configured groups with auto-discovered categories
        const adminGroups = (cat.groups || []).filter((g) => g?.links?.length > 0);
        const autoCategories = cat.categories || [];
        
        // Determine content strategy
        const hasAdminGroups = adminGroups.length > 0;
        const hasAutoCategories = autoCategories.length > 0;
        const hasContent = hasAdminGroups || hasAutoCategories;
        
        const editorial = resolveMegaEditorial(cat);
        const editorialImg = editorial.imageUrl ? toPreviewUrl(editorial.imageUrl) : '';
        const shopHref = resolveNavBrandShopHref(cat);
        const shopLabel = cat.featured?.label || `Shop all ${cat.label}`;
        const brandThumb = cat.thumbnailUrl ? toPreviewUrl(cat.thumbnailUrl) : '';

        // Determine layout
        const layoutType = !hasContent ? 'C' 
                         : (adminGroups.length === 1 && !hasAutoCategories) ? 'B'
                         : (hasAdminGroups || autoCategories.length > 6) ? 'A'
                         : 'B';

        return `
        <div class="mega-panel mega-panel--layout-${layoutType} ${i === 0 ? 'is-active' : ''}" id="megaPanel-${cat.id}" data-panel="${cat.id}" role="region" aria-label="${esc(cat.label)}" ${i === 0 ? '' : 'aria-hidden="true" hidden'}>
          <div class="mega-panel-body">
            ${(() => {
              // Layout C: No content — Premium brand showcase
              if (layoutType === 'C') {
                return `
            <div class="mega-brand-showcase">
              ${brandThumb ? `
              <div class="mega-brand-logo">
                <img src="${esc(brandThumb)}" alt="${esc(cat.label)}" loading="lazy" />
              </div>` : ''}
              <h3 class="mega-brand-name">${esc(cat.label)}</h3>
              ${cat.tagline ? `<p class="mega-brand-tagline">${esc(cat.tagline)}</p>` : ''}
              <a href="${esc(shopHref)}" class="btn btn-primary mega-brand-cta" data-spa>
                ${esc(shopLabel)}
                <svg class="icon icon-sm" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="m9 18 6-6-6-6"/>
                </svg>
              </a>
            </div>`;
              }

              // Layout B: Curated navigation — Real categories + contextual routes
              if (layoutType === 'B') {
                const brandSlug = resolveNavBrandSlug(cat);
                
                // Build curated navigation sections
                const sections = [];
                
                // Section 1: Real categories (if any exist)
                if (hasAdminGroups) {
                  sections.push({
                    title: adminGroups[0].title || 'Categories',
                    links: adminGroups[0].links,
                  });
                } else if (hasAutoCategories) {
                  sections.push({
                    title: 'Shop by Category',
                    links: autoCategories.map(c => ({
                      label: c.name,
                      href: brandSlug
                        ? `/categories/${c.slug}?brand=${brandSlug}`
                        : `/categories/${c.slug}`,
                      thumbnailUrl: c.imageUrl,
                      itemCount: null,
                    })),
                  });
                }
                
                // Section 2: Curated storefront routes (brand-filtered)
                sections.push({
                  title: 'Discover',
                  links: buildMegaDiscoverLinks(cat),
                });

                return `
            <div class="mega-content-curated">
              <header class="mega-curated-head">
                ${brandThumb ? `
                <div class="mega-brand-logo mega-brand-logo--compact">
                  <img src="${esc(brandThumb)}" alt="${esc(cat.label)}" loading="lazy" />
                </div>` : ''}
                <h3 class="mega-brand-name mega-brand-name--compact">${esc(cat.label)}</h3>
              </header>
              <div class="mega-curated-nav">
                ${sections.map(section => `
                <div class="mega-nav-section">
                  <h4 class="mega-nav-section-title">${esc(section.title)}</h4>
                  <ul class="mega-nav-list">
                    ${section.links.map(link => `
                    <li>
                      <a href="${esc(link.href)}" class="mega-nav-link" data-spa>
                        ${esc(link.label)}
                      </a>
                    </li>`).join('')}
                  </ul>
                </div>`).join('')}
              </div>
            </div>`;
              }

              // Layout A: Multiple groups OR many categories — Two balanced columns
              let primaryGroups, secondaryContent;
              
              if (hasAdminGroups) {
                // Use admin-configured groups
                const midpoint = Math.ceil(adminGroups.length / 2);
                primaryGroups = adminGroups.slice(0, midpoint);
                secondaryContent = adminGroups.slice(midpoint).map((g) => `
                <div class="mega-link-group">
                  <h4 class="mega-group-title type-label">${esc(g.title)}</h4>
                  ${renderMegaLinkList(g.links, linkHelpers)}
                </div>`).join('');
              } else {
                // Use auto-discovered categories, split across columns
                const categoryLinks = autoCategories.map(c => ({
                  label: c.name,
                  href: `/categories/${c.slug}`,
                  thumbnailUrl: c.imageUrl,
                  itemCount: null,
                }));
                const midpoint = Math.ceil(categoryLinks.length / 2);
                primaryGroups = [{
                  title: `Explore ${cat.label}`,
                  links: categoryLinks.slice(0, midpoint),
                }];
                secondaryContent = categoryLinks.slice(midpoint).length > 0
                  ? `<div class="mega-link-group">
                    <h4 class="mega-group-title type-label">More Categories</h4>
                    ${renderMegaLinkList(categoryLinks.slice(midpoint), linkHelpers)}
                  </div>`
                  : '';
              }

              return `
            <div class="mega-content-grid">
              <div class="mega-content-col">
                <header class="mega-content-head">
                  ${brandThumb ? `
                  <div class="mega-brand-logo mega-brand-logo--sm">
                    <img src="${esc(brandThumb)}" alt="${esc(cat.label)}" loading="lazy" />
                  </div>` : ''}
                  <div>
                    <h3 class="mega-brand-name">${esc(cat.label)}</h3>
                    ${cat.tagline ? `<p class="mega-brand-tagline">${esc(cat.tagline)}</p>` : ''}
                  </div>
                </header>
                ${primaryGroups.map((g) => `
                <div class="mega-link-group">
                  <h4 class="mega-group-title type-label">${esc(g.title)}</h4>
                  ${renderMegaLinkList(g.links, linkHelpers)}
                </div>`).join('')}
              </div>
              <div class="mega-content-col">
                ${secondaryContent}
                <a href="${esc(shopHref)}" class="mega-view-all" data-spa>
                  ${esc(shopLabel)} <span aria-hidden="true">→</span>
                </a>
              </div>
            </div>`;
            })()}
            <aside class="mega-editorial" aria-label="Featured">
              <div class="mega-editorial-media">
                ${editorialImg
                  ? `<img class="mega-editorial-image" src="${esc(editorialImg)}" alt="" loading="lazy">`
                  : brandThumb
                  ? `<img class="mega-editorial-image" src="${esc(brandThumb)}" alt="" loading="lazy">`
                  : `<div class="mega-editorial-placeholder" aria-hidden="true"></div>`}
              </div>
              <div class="mega-editorial-copy">
                <h4 class="mega-editorial-title">${esc(editorial.title)}</h4>
                <p class="mega-editorial-text type-caption">${esc(editorial.subtitle)}</p>
                <a href="${esc(editorial.ctaHref)}" class="btn btn-primary btn-sm mega-editorial-cta" data-spa>${esc(editorial.ctaLabel)}</a>
              </div>
            </aside>
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>
</div>`;
}

function buildMobileNavRoot() {
  return `
<div class="mobile-nav-panel is-active" data-mobile-panel="root">
  <div class="mobile-nav-block">
    <a class="mobile-nav-root-link" href="${Routes.products()}" data-spa>All products</a>
    <a class="mobile-nav-root-link" href="${Routes.categoryIndex()}" data-spa>Browse categories</a>
    <a class="mobile-nav-root-link" href="${Routes.brandIndex()}" data-spa>Browse brands</a>
    <a class="mobile-nav-root-link" href="${Routes.campaigns()}" data-spa>Campaigns</a>
  </div>
  ${(MEGA_CATEGORIES || []).map((cat) => `
    <button type="button" class="mobile-nav-category-btn" data-mobile-cat="${esc(cat.id)}">
      <span>${esc(cat.icon || '')} ${esc(cat.label)}</span>
      <svg class="icon icon-sm" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
    </button>
  `).join('')}
</div>`;
}

function buildMobileNavCategoryPanels() {
  return (MEGA_CATEGORIES || []).map((cat) => `
<div class="mobile-nav-panel" data-mobile-panel="${esc(cat.id)}" hidden>
  <button type="button" class="mobile-nav-back" data-mobile-back aria-label="Back to menu">
    <svg class="icon icon-sm" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
    Back
  </button>
  <div class="mobile-nav-block-title">${esc(cat.icon || '')} ${esc(cat.label)}</div>
  ${cat.groups.flatMap((g) => g.links).map((l) =>
    `<a href="${l.href}" data-spa>${esc(l.label)}</a>`,
  ).join('')}
  <a class="mobile-nav-featured" href="${esc(resolveNavBrandShopHref(cat))}" data-spa>
    ${esc(cat.featured?.label || `Shop all ${cat.label}`)} →
  </a>
</div>`).join('');
}

export function buildMobileNavShell() {
  return `
<div class="mobile-nav-overlay" id="mobileNavOverlay" hidden aria-hidden="true"></div>
<aside class="mobile-nav-drawer" id="mobileNavDrawer" aria-hidden="true" aria-label="Mobile navigation" role="dialog">
  <div class="mobile-nav-head">
    <span class="type-label">Menu</span>
    <button type="button" class="mobile-nav-close" id="mobileNavClose" aria-label="Close menu">
      <svg class="icon icon-sm" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
    </button>
  </div>
  <div class="mobile-nav-body" id="mobileNavBody">
    ${buildMobileNavRoot()}
    ${buildMobileNavCategoryPanels()}
  </div>
</aside>`;
}

function renderAuthSection(user) {
  const userLabel = esc(displayName(user));
  if (user) {
    return `
    <div class="relative group hdr-action-item shell-account-wrap">
      <button type="button" class="btn btn-default btn-icon shell-action-btn" id="userMenuBtn" aria-haspopup="true" aria-expanded="false" aria-label="Account menu for ${userLabel}" title="${userLabel}">
        <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke-width="1.5"/>
          <path d="M15 10C15 11.6569 13.6569 13 12 13C10.3431 13 9 11.6569 9 10C9 8.34315 10.3431 7 12 7C13.6569 7 15 8.34315 15 10Z" stroke-width="1.5"/>
          <path d="M5.5 19C6.4 17.46 8.6 15.5 10.4 15.5H13.6C15.4 15.5 17.6 17.46 18.5 19" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
      <div class="dropdown right-0 group-hover:d-block d-none hdr-user-dropdown shell-user-dropdown" id="userMenuDropdown" role="menu">
        <div class="shell-user-dropdown-head">
          <div class="fw-medium">${userLabel}</div>
          <div class="type-caption">${esc(user.email)}</div>
        </div>
        ${canAccessAdmin(user) ? `
        <a href="${Routes.admin()}" class="dropdown-item shell-dropdown-item" data-spa role="menuitem">
          Admin dashboard
        </a>` : ''}
        <a href="${Routes.saved()}" class="dropdown-item shell-dropdown-item" data-spa role="menuitem">
          Wishlist
        </a>
        <hr class="shell-dropdown-divider">
        <button type="button" class="dropdown-item shell-dropdown-item shell-dropdown-item--danger" id="signOutBtn" role="menuitem">
          Sign out
        </button>
      </div>
    </div>`;
  }

  return `
    <a href="${Routes.login()}" class="btn btn-default hdr-signin-btn shell-signin-btn" data-spa>
      <svg class="icon icon-sm" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="M6.58 15.48C5.16 16.32 1.45 18.04 3.71 20.2C4.82 21.25 6.05 22 7.59 22H16.41C17.95 22 19.18 21.25 20.29 20.2C22.55 18.04 18.84 16.32 17.42 15.48C14.1 13.51 9.9 13.51 6.58 15.48Z" stroke-width="1.5"/>
        <path d="M16.5 6.5C16.5 8.985 14.485 11 12 11C9.515 11 7.5 8.985 7.5 6.5C7.5 4.015 9.515 2 12 2C14.485 2 16.5 4.015 16.5 6.5Z" stroke-width="1.5"/>
      </svg>
      <span class="max-sm:d-none">Sign in</span>
    </a>`;
}

export function renderHeader() {
  const count = cartStore.count;
  const wishlistCount = useWishlistStore.getState().count;
  const badge = count > 0
    ? `<span class="cart-badge" aria-label="${count} items in cart">${count > 99 ? '99+' : count}</span>`
    : '';
  const wishBadge = wishlistCount > 0
    ? `<span class="wishlist-badge" aria-label="${wishlistCount} saved items">${wishlistCount > 99 ? '99+' : wishlistCount}</span>`
    : '';
  const user = getAuthUser();

  const dynamicTopLinks = (MEGA_CATEGORIES || [])
    .slice(0, 5)
    .map((cat) => ({
      label: cat?.label || 'Category',
      href: resolveNavBrandShopHref(cat),
    }));

  return `
<div class="shell-header-wrap" id="shellHeaderWrap">
<header class="shell-header" id="site-header">
  <div class="container shell-header-inner">
    <div class="shell-header-row">
      <div class="shell-header-brand">
        <button type="button" class="btn btn-default btn-icon shell-menu-btn sm:d-none" id="mobileMenuBtn" aria-label="Open menu" aria-expanded="false" aria-controls="mobileNavDrawer">
          <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M4 5L20 5" stroke-width="2" stroke-linecap="round"/>
            <path d="M4 12L20 12" stroke-width="2" stroke-linecap="round"/>
            <path d="M4 19L20 19" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>
        <a href="${Routes.home()}" class="shell-logo" data-spa aria-label="StoreFront home">
          <span class="shell-logo-mark" aria-hidden="true"></span>
          <span class="shell-logo-text max-lg:d-none">Store<span class="text-primary">Front</span></span>
        </a>
      </div>

      <div class="shell-search-wrap">
        <form class="shell-search" id="searchForm" role="search">
          <label class="visually-hidden" for="searchInput">Search products and brands</label>
          <span class="shell-search-icon" aria-hidden="true">
            <svg class="icon icon-sm" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </span>
          <input type="search" id="searchInput" class="form-control shell-search-input" placeholder="Search products, brands…" autocomplete="off" enterkeyhint="search" />
          <button type="submit" class="btn btn-primary shell-search-submit" aria-label="Search">
            <span class="max-sm:d-none">Search</span>
            <svg class="icon icon-sm sm:d-none" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </button>
        </form>
      </div>

      <div class="shell-actions">
        ${canAccessAdmin(user) ? `
        <a href="${Routes.admin()}" class="hdr-action-item btn btn-default btn-icon shell-action-btn max-md:d-none" data-spa title="Admin dashboard" aria-label="Admin dashboard">
          <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M12 2L2 7l10 5 10-5-10-5z" stroke-width="1.5"/>
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke-width="1.5"/>
          </svg>
        </a>` : ''}
        <a href="${Routes.saved()}" id="wishlistIconBtn" class="hdr-action-item btn btn-default btn-icon shell-action-btn" data-spa title="Wishlist" aria-label="Wishlist${wishlistCount > 0 ? `, ${wishlistCount} items` : ''}">
          <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M12 20.5C12 20.5 2 14.5 2 8.69C2 5.83 4.11 3.5 7 3.5C8.5 3.5 10 4 12 6C14 4 15.5 3.5 17 3.5C19.89 3.5 22 5.83 22 8.69C22 14.5 12 20.5 12 20.5Z" stroke-width="1.5"/>
          </svg>
          ${wishBadge}
        </a>
        ${renderAuthSection(user)}
        <button type="button" class="hdr-action-item btn btn-primary btn-icon shell-action-btn shell-cart-btn" id="cartIconBtn" aria-label="Open cart${count > 0 ? `, ${count} items` : ''}" title="My cart">
          <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M3.87 17.02L2.67 9.84C2.49 8.75 2.4 8.21 2.69 7.86C2.98 7.5 3.51 7.5 4.59 7.5H19.41C20.49 7.5 21.02 7.5 21.31 7.86C21.6 8.21 21.51 8.75 21.33 9.84L20.13 17.02C19.73 19.4 19.53 20.59 18.71 21.29C17.9 22 16.73 22 14.38 22H9.62C7.27 22 6.1 22 5.29 21.29C4.47 20.59 4.27 19.4 3.87 17.02Z" stroke-width="1.5"/>
            <path d="M17.5 7.5C17.5 4.46 15.04 2 12 2C8.96 2 6.5 4.46 6.5 7.5" stroke-width="1.5"/>
          </svg>
          ${badge}
        </button>
      </div>
    </div>
  </div>
</header>

<nav class="shell-nav max-sm:d-none" id="siteNav" aria-label="Main">
  <div class="container shell-nav-inner">
    <ul class="shell-nav-list">
      <li class="mega-menu-wrap" id="megaWrap">
        <button type="button" class="mega-trigger-btn" id="megaTrigger" aria-haspopup="true" aria-expanded="false" aria-controls="megaDropdown">
          <svg class="icon icon-sm" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>
          </svg>
          All Categories
          <svg class="mega-chevron icon icon-sm" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </button>
        ${buildMegaDropdown()}
      </li>
      ${dynamicTopLinks.length
        ? dynamicTopLinks.map((link) => `<li><a class="${navLinkClass(link.href)}" href="${link.href}" data-spa>${esc(link.label)}</a></li>`).join('')
        : `<li><a class="${navLinkClass(Routes.products())}" href="${Routes.products()}" data-spa>Products</a></li>`
      }
      <li class="shell-nav-spacer" aria-hidden="true"></li>
      <li>
        <span class="shell-currency-label type-caption" aria-label="Currency">${esc(getCurrencyLabel(getTenantCurrency()))}</span>
      </li>
    </ul>
  </div>
</nav>
${buildMobileNavShell()}
</div>`;
}

export function attachHeaderListeners(slot) {
  slot.querySelector('#searchForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = slot.querySelector('#searchInput')?.value.trim();
    if (q) goToSearch(q);
  });

  slot.querySelector('#cartIconBtn')?.addEventListener('click', () => {
    document.querySelector('cart-drawer')?.open();
  });

  slot.querySelector('#signOutBtn')?.addEventListener('click', async () => {
    await AuthService.logout();
    navigate('home');
  });

  const trigger = slot.querySelector('#megaTrigger');
  const dropdown = slot.querySelector('#megaDropdown');
  const catItems = slot.querySelectorAll('.mega-cat-item');
  const panels = slot.querySelectorAll('.mega-panel');

  const closeMega = () => {
    if (!dropdown || !trigger) return;
    dropdown.hidden = true;
    trigger.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
  };

  const openMega = () => {
    if (!dropdown || !trigger) return;
    dropdown.hidden = false;
    trigger.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
  };

  if (trigger && dropdown) {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      if (dropdown.hidden) openMega();
      else closeMega();
    });

    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && dropdown.hidden) {
        e.preventDefault();
        openMega();
        catItems[0]?.focus();
      }
    });

    catItems.forEach((item) => {
      item.addEventListener('mouseenter', () => activateMegaPanel(slot, item));
      item.addEventListener('focus', () => activateMegaPanel(slot, item));
      item.addEventListener('keydown', (e) => {
        const idx = [...catItems].indexOf(item);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          catItems[Math.min(idx + 1, catItems.length - 1)]?.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          catItems[Math.max(idx - 1, 0)]?.focus();
        } else if (e.key === 'Escape') {
          closeMega();
          trigger.focus();
        }
      });
    });

    if (!slot.dataset.megaOutsideBound) {
      slot.dataset.megaOutsideBound = '1';
      document.addEventListener('click', (e) => {
        if (!slot.querySelector('#megaWrap')?.contains(e.target)) closeMega();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !dropdown.hidden) {
          closeMega();
          trigger.focus();
        }
      });
    }

    dropdown.addEventListener('click', (e) => {
      if (e.target.closest('a')) closeMega();
    });
  }

  const mobileBtn = slot.querySelector('#mobileMenuBtn');
  const mobileOverlay = slot.querySelector('#mobileNavOverlay');
  const mobileDrawer = slot.querySelector('#mobileNavDrawer');
  const mobileClose = slot.querySelector('#mobileNavClose');
  const mobileBody = slot.querySelector('#mobileNavBody');

  const showMobilePanel = (panelId) => {
    mobileBody?.querySelectorAll('.mobile-nav-panel').forEach((panel) => {
      const isTarget = panel.dataset.mobilePanel === panelId;
      panel.hidden = !isTarget;
      panel.classList.toggle('is-active', isTarget);
    });
  };

  const closeMobileNav = () => {
    mobileOverlay?.classList.remove('is-open');
    mobileDrawer?.classList.remove('is-open');
    mobileOverlay?.setAttribute('hidden', '');
    mobileOverlay?.setAttribute('aria-hidden', 'true');
    mobileDrawer?.setAttribute('aria-hidden', 'true');
    mobileBtn?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('shell-nav-open');
    showMobilePanel('root');
  };

  const openMobileNav = () => {
    mobileOverlay?.removeAttribute('hidden');
    mobileOverlay?.classList.add('is-open');
    mobileDrawer?.classList.add('is-open');
    mobileOverlay?.setAttribute('aria-hidden', 'false');
    mobileDrawer?.setAttribute('aria-hidden', 'false');
    mobileBtn?.setAttribute('aria-expanded', 'true');
    document.body.classList.add('shell-nav-open');
    mobileClose?.focus();
  };

  mobileBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    openMobileNav();
  });
  mobileClose?.addEventListener('click', () => closeMobileNav());
  mobileOverlay?.addEventListener('click', () => closeMobileNav());

  mobileBody?.querySelectorAll('[data-mobile-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      showMobilePanel(btn.dataset.mobileCat);
    });
  });

  mobileBody?.querySelectorAll('[data-mobile-back]').forEach((btn) => {
    btn.addEventListener('click', () => showMobilePanel('root'));
  });

  mobileDrawer?.addEventListener('click', (e) => {
    if (e.target.closest('a[data-spa]')) closeMobileNav();
  });

  if (!slot.dataset.mobileEscapeBound) {
    slot.dataset.mobileEscapeBound = '1';
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer?.classList.contains('is-open')) {
        closeMobileNav();
        mobileBtn?.focus();
      }
    });
  }
}

function activateMegaPanel(slot, item) {
  const cat = item.dataset.cat;
  slot.querySelectorAll('.mega-cat-item').forEach((i) => {
    i.classList.remove('is-active');
    i.setAttribute('tabindex', i === item ? '0' : '-1');
  });
  slot.querySelectorAll('.mega-panel').forEach((p) => {
    const isActive = p.dataset.panel === cat;
    p.classList.toggle('is-active', isActive);
    if (isActive) {
      p.removeAttribute('hidden');
      p.setAttribute('aria-hidden', 'false');
    } else {
      p.setAttribute('hidden', '');
      p.setAttribute('aria-hidden', 'true');
    }
  });
  item.classList.add('is-active');
}

export function mountHeader() {
  const slot = document.getElementById('spa-header-slot');
  if (!slot) return;
  slot.innerHTML = renderHeader();
  attachHeaderListeners(slot);
}

export function refreshHeader() {
  mountHeader();
}

export function updateWishlistBadge() {
  const count = useWishlistStore.getState().count;
  const wishBtn = document.querySelector('#wishlistIconBtn');
  if (!wishBtn) return;
  let badge = wishBtn.querySelector('.wishlist-badge');
  if (count > 0) {
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'wishlist-badge';
      wishBtn.appendChild(badge);
    }
    badge.textContent = count > 99 ? '99+' : count;
    badge.setAttribute('aria-label', `${count} saved items`);
    wishBtn.setAttribute('aria-label', `Wishlist, ${count} items`);
  } else {
    badge?.remove();
    wishBtn.setAttribute('aria-label', 'Wishlist');
  }
}

export function updateCartBadge() {
  const count = cartStore.count;
  const cartBtn = document.querySelector('#cartIconBtn');
  if (!cartBtn) return;
  let badge = cartBtn.querySelector('.cart-badge');
  if (count > 0) {
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'cart-badge';
      cartBtn.appendChild(badge);
    }
    badge.textContent = count > 99 ? '99+' : count;
    badge.setAttribute('aria-label', `${count} items in cart`);
    cartBtn.setAttribute('aria-label', `Open cart, ${count} items`);
  } else {
    badge?.remove();
    cartBtn.setAttribute('aria-label', 'Open cart');
  }
}
