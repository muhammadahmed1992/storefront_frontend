import './components/toast-notification.js';
import { initSpaRouter, registerView, parseRoute, renderCurrent } from './components/spa-router.js';
import { cartStore } from './components/api.js';
import { Routes, goToSearch, navigate } from './utils/routing/navigation.js';
import './components/thumbnail.js';
import { mountHome }         from './views/home-view.js';
import { mountProducts }     from './views/products-view.js';
import { mountProduct }      from './views/product-detail-view.js';
import { mountCategories }   from './views/categories-view.js';
import { mountBrands }       from './views/brands-view.js';
import { mountCart }         from './views/cart-view.js';
import { mountCheckout }     from './views/checkout-view.js';
import { mountConfirmation } from './views/confirmation-view.js';
import { mountAdmin }        from './views/admin-view.js';
import { mountLogin }        from './views/login-view.js';
import { mountSignup }       from './views/signup-view.js';
import { mountSaved }        from './views/saved-view.js';
import { mountCampaigns }    from './views/campaigns-view.js';
import { mountCampaignDetail } from './views/campaign-detail-view.js';
import { MEGA_CATEGORIES, hydrateMegaMenuFromApi } from './components/nav-catalog.js';
import AuthService from './services/auth.service.js';
import { loadTenantFeatures, refreshTenantFeatures } from './utils/tenant-features.js';
import { loadTenantCurrency, getTenantCurrency } from './utils/tenant-currency.js';
import { peekStorefrontBootstrap, applyStorefrontBootstrapTenantContext } from './utils/storefront-bootstrap.js';
import { setAdminMenuConfig, refreshMegaCategoriesFromStorage } from './components/nav-catalog.js';
import { getCurrencyLabel } from './utils/currency.js';
import {
  showStorefrontToast,
  redirectCampaignUnavailable,
  featureFlagsChanged,
  wasFeatureDisabled,
  wasPricingFeatureDisabled,
  FEATURE_RERENDER_VIEWS,
} from './utils/feature-ux.js';
import { FEATURES, getEnabledFeatures, hasFeature } from './utils/features.js';
import {
  getAuthUser,
  canAccessAdmin,
  displayName,
} from './utils/auth.js';

/* ── Register all routes ─────────────────────────────────────────── */
registerView('home',         mountHome);
registerView('products',     mountProducts);
registerView('product',      mountProduct);
registerView('categories',   mountCategories);
registerView('brands',       mountBrands);
registerView('cart',         mountCart);
registerView('checkout',     mountCheckout);
registerView('confirmation', mountConfirmation);
registerView('admin',        mountAdmin);
registerView('login',        mountLogin);
registerView('signup',       mountSignup);
registerView('saved',        mountSaved);
registerView('campaigns',    mountCampaigns);
registerView('campaign',     mountCampaignDetail);

function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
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
    .map(x => x[0]?.toUpperCase() || '')
    .join('') || 'NA';
}

/* ── Mega-menu dropdown HTML ─────────────────────────────────────── */
function buildMegaDropdown() {
  return `
<div class="mega-dropdown" id="megaDropdown" hidden>
  <div class="mega-layout">

    <!-- Left category rail -->
    <ul class="mega-left-rail" id="megaLeftRail">
      ${MEGA_CATEGORIES.map((cat, i) => `
        <li class="mega-cat-item ${i === 0 ? 'is-active' : ''}" data-cat="${cat.id}">
          <span class="mega-cat-icon">
            ${cat.thumbnailUrl
              ? `<img class="mega-cat-thumb" src="${esc(toPreviewUrl(cat.thumbnailUrl))}" alt="${esc(cat.label)}">`
              : `<span class="mega-cat-fallback">${esc(initials(cat.label || cat.icon || 'C'))}</span>`}
          </span>
          <span class="mega-cat-label">${esc(cat.label)}</span>
          <svg class="mega-cat-arrow" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="m9 18 6-6-6-6"/>
          </svg>
        </li>
      `).join('')}
    </ul>

    <!-- Right panels -->
    <div class="mega-right-panel">
      ${MEGA_CATEGORIES.map((cat, i) => `
        <div class="mega-panel ${i === 0 ? 'is-active' : ''}" data-panel="${cat.id}">

          <div class="mega-panel-header">
            <h6 class="mega-panel-title">
              <span>${cat.icon}</span>
              ${esc(cat.label)}
              <span style="font-weight:400;font-size:12px;color:var(--neutral-400);">— ${esc(cat.tagline)}</span>
            </h6>
            <a href="${cat.featured?.href || Routes.products()}" class="mega-panel-see-all" data-spa>See all →</a>
          </div>

          <div class="mega-panel-grid">
            ${cat.groups.map(g => `
              <div>
                <div class="mega-group-title">${esc(g.title)}</div>
                <div class="mega-card-grid">
                  ${g.links.map(l => `
                    <a href="${l.href}" class="mega-card-link" data-spa>
                      <div class="mega-card-thumb-wrap">
                        ${l.thumbnailUrl
                          ? `<img class="mega-card-thumb" src="${esc(toPreviewUrl(l.thumbnailUrl))}" alt="${esc(l.label)}">`
                          : `<div class="mega-card-fallback">${esc(initials(l.label))}</div>`}
                      </div>
                      <div class="mega-card-meta">
                        <span class="mega-card-title">${esc(l.label)}</span>
                        ${(l.itemCount ?? null) !== null
                          ? `<span class="mega-card-sub">${esc(String(l.itemCount))} items</span>`
                          : ''}
                      </div>
                    </a>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>

          <div class="mega-panel-footer">
            <a href="${cat.featured?.href || Routes.products()}" class="btn btn-primary btn-sm" data-spa>
              ${esc(cat.featured?.label || `Shop all ${cat.label}`)} &rarr;
            </a>
          </div>

        </div>
      `).join('')}
    </div>

  </div>
</div>`;
}

function buildMobileNavShell() {
  return `
<div class="mobile-nav-overlay" id="mobileNavOverlay" hidden aria-hidden="true"></div>
<aside class="mobile-nav-drawer" id="mobileNavDrawer" aria-hidden="true" aria-label="Mobile navigation">
  <div class="mobile-nav-head">
    Browse
    <button type="button" class="mobile-nav-close" id="mobileNavClose" aria-label="Close menu">✕</button>
  </div>
  <div class="mobile-nav-body">
    ${(MEGA_CATEGORIES || []).map((cat) => `
      <div class="mobile-nav-block">
        <div class="mobile-nav-block-title">${esc(cat.icon || '')} ${esc(cat.label)}</div>
        ${cat.groups.flatMap((g) => g.links).map((l) =>
          `<a href="${l.href}" data-spa>${esc(l.label)}</a>`,
        ).join('')}
        <a class="mobile-nav-featured" href="${cat.featured?.href || Routes.products()}" data-spa>
          ${esc(cat.featured?.label || `Shop all ${cat.label}`)} →
        </a>
      </div>
    `).join('')}
  </div>
</aside>`;
}

/* ── Full header HTML ────────────────────────────────────────────── */
function renderHeader() {
  const count = cartStore.count;
  const badge = count > 0
    ? `<span class="cart-badge">${count > 99 ? '99+' : count}</span>`
    : '';
  const user = getAuthUser();

  /* Auth section: signed-in user dropdown vs sign-in button */
  const userLabel = esc(displayName(user));
  const authSection = user ? `
    <div class="relative group hdr-action-item" style="cursor:pointer;">
      <button class="btn btn-default btn-icon" style="border-radius:50%;width:40px;height:40px;" title="${userLabel}">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" fill="none">
          <path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke-width="1.5"/>
          <path d="M15 10C15 11.6569 13.6569 13 12 13C10.3431 13 9 11.6569 9 10C9 8.34315 10.3431 7 12 7C13.6569 7 15 8.34315 15 10Z" stroke-width="1.5"/>
          <path d="M5.5 19C6.4 17.46 8.6 15.5 10.4 15.5H13.6C15.4 15.5 17.6 17.46 18.5 19" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
      <div class="dropdown right-0 group-hover:d-block d-none hdr-user-dropdown">
        <div class="px-3 py-2 border-bottom">
          <div class="fw-medium" style="font-size:14px;">${userLabel}</div>
          <div class="text-secondary" style="font-size:12px;">${esc(user.email)}</div>
        </div>
        ${canAccessAdmin(user) ? `
        <a href="${Routes.admin()}" class="dropdown-item d-flex align-items-center gap-2" data-spa style="font-size:14px;">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
          </svg>
          Admin dashboard
        </a>` : ''}
        <a href="${Routes.saved()}" class="dropdown-item d-flex align-items-center gap-2" data-spa style="font-size:14px;">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 20.5C12 20.5 2 14.5 2 8.69C2 5.83 4.11 3.5 7 3.5C8.5 3.5 10 4 12 6C14 4 15.5 3.5 17 3.5C19.89 3.5 22 5.83 22 8.69C22 14.5 12 20.5 12 20.5Z"/>
          </svg>
          Saved Items
        </a>
        <hr style="margin:4px 0;">
        <button class="dropdown-item d-flex align-items-center gap-2" id="signOutBtn" style="font-size:14px;color:#dc3545;width:100%;text-align:left;background:none;border:none;cursor:pointer;">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          Sign out
        </button>
      </div>
    </div>
  ` : `
    <a href="${Routes.login()}" class="btn btn-default hdr-signin-btn" data-spa>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none">
        <path d="M6.58 15.48C5.16 16.32 1.45 18.04 3.71 20.2C4.82 21.25 6.05 22 7.59 22H16.41C17.95 22 19.18 21.25 20.29 20.2C22.55 18.04 18.84 16.32 17.42 15.48C14.1 13.51 9.9 13.51 6.58 15.48Z" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M16.5 6.5C16.5 8.985 14.485 11 12 11C9.515 11 7.5 8.985 7.5 6.5C7.5 4.015 9.515 2 12 2C14.485 2 16.5 4.015 16.5 6.5Z" stroke-width="1.5"/>
      </svg>
      Sign in
    </a>
  `;

  const dynamicTopLinks = (MEGA_CATEGORIES || [])
    .slice(0, 5)
    .map(cat => ({
      label: cat?.label || 'Category',
      href: cat?.featured?.href || Routes.products(),
    }));

  return `
<!-- ══ Main header row ══════════════════════════════════════════ -->
<header class="border-bottom bg-base" id="site-header">
  <div class="container max-sm:px-2">
    <div class="d-flex max-sm:flex-wrap py-3 gap-3 align-items-center justify-content-between">

      <!-- Logo -->
      <div class="d-flex align-items-center" style="flex-shrink:0;">
        <button class="btn btn-default btn-icon mr-2 sm:d-none" id="mobileMenuBtn" style="border-radius:8px;">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="none">
            <path d="M4 5L20 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <path d="M4 12L20 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <path d="M4 19L20 19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>
        <a href="${Routes.home()}" class="d-flex align-items-center text-decoration-none" data-spa style="gap:8px;">
          <div style="width:38px;height:38px;background:var(--primary-500);border-radius:9px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="white"/>
            </svg>
          </div>
          <div style="font-size:20px;font-weight:700;line-height:1;" class="max-lg:hidden text-neutral-1000">
            Store<span class="text-primary">Front</span>
          </div>
        </a>
      </div>

      <!-- Search bar -->
      <div class="flex-grow max-sm:order-3 max-sm:w-full" style="max-width:600px;">
        <form class="d-flex w-full" id="searchForm">
          <input type="search" id="searchInput"
            class="form-control bg-neutral-100 rounded-right-0"
            style="border:2px solid var(--primary-500);border-right:none;border-radius:10px 0 0 10px;height:42px;"
            placeholder="Search products, brands…" />
          <button type="submit" class="btn btn-primary"
            style="margin-left:-1px;border-radius:0 10px 10px 0;height:42px;padding:0 18px;display:flex;align-items:center;gap:6px;">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.3-4.3"/>
            </svg>
            <span class="max-sm:d-none">Search</span>
          </button>
        </form>
      </div>

      <!-- Action icons -->
      <div class="d-flex align-items-center gap-2" style="flex-shrink:0;">

        <!-- Admin (tenant / platform admins only) -->
        ${canAccessAdmin(user) ? `
        <a href="${Routes.admin()}" class="hdr-action-item btn btn-default btn-icon" data-spa
          style="border-radius:50%;width:40px;height:40px;" title="Admin dashboard">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5z" stroke-width="1.5" stroke-linejoin="round"/>
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke-width="1.5" stroke-linejoin="round"/>
          </svg>
        </a>` : ''}

        <!-- Saved / Wishlist -->
        <a href="${Routes.saved()}" class="hdr-action-item btn btn-default btn-icon" data-spa
          style="border-radius:50%;width:40px;height:40px;" title="Saved items">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" fill="none">
            <path d="M12 20.5C12 20.5 2 14.5 2 8.69C2 5.83 4.11 3.5 7 3.5C8.5 3.5 10 4 12 6C14 4 15.5 3.5 17 3.5C19.89 3.5 22 5.83 22 8.69C22 14.5 12 20.5 12 20.5Z" stroke-width="1.5"/>
          </svg>
        </a>

        <!-- Auth: sign-in button OR user avatar with dropdown -->
        ${authSection}

        <!-- Cart — opens drawer; drawer has a "View Cart" link to /cart -->
        <button type="button" class="hdr-action-item btn btn-primary btn-icon" id="cartIconBtn"
          style="border-radius:50%;width:40px;height:40px;position:relative;" title="My cart (click to open cart, use View Cart inside to see full page)">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" fill="none">
            <path d="M3.87 17.02L2.67 9.84C2.49 8.75 2.4 8.21 2.69 7.86C2.98 7.5 3.51 7.5 4.59 7.5H19.41C20.49 7.5 21.02 7.5 21.31 7.86C21.6 8.21 21.51 8.75 21.33 9.84L20.13 17.02C19.73 19.4 19.53 20.59 18.71 21.29C17.9 22 16.73 22 14.38 22H9.62C7.27 22 6.1 22 5.29 21.29C4.47 20.59 4.27 19.4 3.87 17.02Z" stroke-width="1.5"/>
            <path d="M17.5 7.5C17.5 4.46 15.04 2 12 2C8.96 2 6.5 4.46 6.5 7.5" stroke-width="1.5"/>
          </svg>
          ${badge}
        </button>

      </div>
    </div>
  </div>
</header>

<!-- ══ Categories nav row ════════════════════════════════════════ -->
<nav class="bg-base border-bottom max-sm:hidden" id="siteNav">
  <div class="container" style="position:relative;">
    <ul class="nav" style="gap:0;flex-wrap:nowrap;">

      <!-- Mega menu trigger -->
      <li class="mega-menu-wrap" id="megaWrap">
        <button class="mega-trigger-btn" id="megaTrigger">
          <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>
          </svg>
          All Categories
          <svg class="mega-chevron" xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </button>
        ${buildMegaDropdown()}
      </li>

      ${dynamicTopLinks.length
        ? dynamicTopLinks.map(link => `<li><a class="nav-link" href="${link.href}" data-spa style="font-size:13.5px;">${esc(link.label)}</a></li>`).join('')
        : `<li><a class="nav-link" href="${Routes.products()}" data-spa style="font-size:13.5px;">Products</a></li>`
      }

      <li class="ml-auto">
        <a class="nav-link text-secondary" href="#" style="font-size:13px;">${esc(getCurrencyLabel(getTenantCurrency()))}</a>
      </li>
    </ul>
  </div>
</nav>
${buildMobileNavShell()}`;
}

/* ── Mount / refresh header ──────────────────────────────────────── */
function mountHeader() {
  const slot = document.getElementById('spa-header-slot');
  if (!slot) return;
  slot.innerHTML = renderHeader();
  attachHeaderListeners(slot);
}

function refreshHeader() {
  const slot = document.getElementById('spa-header-slot');
  if (!slot) return;
  slot.innerHTML = renderHeader();
  attachHeaderListeners(slot);
}

function attachHeaderListeners(slot) {
  /* Search */
  slot.querySelector('#searchForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = slot.querySelector('#searchInput')?.value.trim();
    if (q) goToSearch(q);
  });

  /* Cart icon → open drawer */
  slot.querySelector('#cartIconBtn')?.addEventListener('click', () => {
    const drawer = document.querySelector('cart-drawer');
    if (drawer) drawer.open();
  });

  /* Sign out */
  slot.querySelector('#signOutBtn')?.addEventListener('click', async () => {
    await AuthService.logout();
    navigate('home');
  });

  /* ── Mega-menu interactions ───────────────────────────────────── */
  const trigger  = slot.querySelector('#megaTrigger');
  const dropdown = slot.querySelector('#megaDropdown');
  const catItems = slot.querySelectorAll('.mega-cat-item');
  const panels   = slot.querySelectorAll('.mega-panel');

  if (trigger && dropdown) {
    /* Toggle on click */
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = !dropdown.hidden;
      dropdown.hidden = isOpen;
      trigger.classList.toggle('is-open', !isOpen);
    });

    /* Switch panel on hover */
    catItems.forEach(item => {
      item.addEventListener('mouseenter', () => {
        const cat = item.dataset.cat;
        catItems.forEach(i => i.classList.remove('is-active'));
        panels.forEach(p => p.classList.remove('is-active'));
        item.classList.add('is-active');
        slot.querySelector(`.mega-panel[data-panel="${cat}"]`)?.classList.add('is-active');
      });
    });

    /* Close when clicking outside */
    document.addEventListener('click', (e) => {
      if (!slot.querySelector('#megaWrap')?.contains(e.target)) {
        dropdown.hidden = true;
        trigger.classList.remove('is-open');
      }
    });

    /* Close when a mega-link is clicked (SPA navigation takes over) */
    dropdown.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        dropdown.hidden = true;
        trigger.classList.remove('is-open');
      }
    });
  }

  /* ── Mobile navigation ─────────────────────────────────────────── */
  const mobileBtn = slot.querySelector('#mobileMenuBtn');
  const mobileOverlay = slot.querySelector('#mobileNavOverlay');
  const mobileDrawer = slot.querySelector('#mobileNavDrawer');
  const mobileClose = slot.querySelector('#mobileNavClose');

  const closeMobileNav = () => {
    mobileOverlay?.classList.remove('is-open');
    mobileDrawer?.classList.remove('is-open');
    mobileOverlay?.setAttribute('hidden', '');
    mobileOverlay?.setAttribute('aria-hidden', 'true');
    mobileDrawer?.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  const openMobileNav = () => {
    mobileOverlay?.removeAttribute('hidden');
    mobileOverlay?.classList.add('is-open');
    mobileDrawer?.classList.add('is-open');
    mobileOverlay?.setAttribute('aria-hidden', 'false');
    mobileDrawer?.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  mobileBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    openMobileNav();
  });
  mobileClose?.addEventListener('click', () => closeMobileNav());
  mobileOverlay?.addEventListener('click', () => closeMobileNav());
  mobileDrawer?.addEventListener('click', (e) => {
    if (e.target.closest('a[data-spa]')) closeMobileNav();
  });

  if (!slot.dataset.mobileEscapeBound) {
    slot.dataset.mobileEscapeBound = '1';
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer?.classList.contains('is-open')) {
        closeMobileNav();
      }
    });
  }
}

/* ── Cart badge live update ──────────────────────────────────────── */
function updateCartBadge() {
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
  } else {
    badge?.remove();
  }
}

async function restoreAuthSession() {
  const token = localStorage.getItem('pharma_token');
  if (!token) return;
  try {
    await AuthService.me();
  } catch {
    AuthService.clearAuthSession();
  }
}

/* ── Bootstrap: sync mega-menu from API, then paint header + router ── */
(async function bootstrap() {
  await restoreAuthSession();

  const storefrontBootstrap = peekStorefrontBootstrap();
  if (storefrontBootstrap) {
    applyStorefrontBootstrapTenantContext(storefrontBootstrap);
    const navItems = storefrontBootstrap.navigation?.items;
    if (Array.isArray(navItems) && navItems.length) {
      setAdminMenuConfig(navItems);
      refreshMegaCategoriesFromStorage();
    }
  }

  await Promise.all([
    storefrontBootstrap ? Promise.resolve(getEnabledFeatures()) : loadTenantFeatures(),
    storefrontBootstrap?.tenantSettings?.currencyCode
      ? Promise.resolve(getTenantCurrency())
      : loadTenantCurrency(),
    storefrontBootstrap?.navigation?.items?.length
      ? Promise.resolve()
      : hydrateMegaMenuFromApi(),
  ]);
  mountHeader();
  window.addEventListener('mega-menu:updated', () => {
    refreshHeader();
    updateCartBadge();
  });

  window.addEventListener('cart:updated', updateCartBadge);
  window.addEventListener('auth:changed', () => {
    refreshHeader();
    loadTenantFeatures();
  });

  window.addEventListener('features:changed', async (e) => {
    refreshHeader();

    const previous = e.detail?.previous ?? [];
    const current = e.detail?.current ?? getEnabledFeatures();
    const { view } = parseRoute();

    if (!featureFlagsChanged(previous, current)) {
      return;
    }

    if ((view === 'campaigns' || view === 'campaign') && !hasFeature(FEATURES.CAMPAIGNS)) {
      redirectCampaignUnavailable();
      return;
    }

    if (view !== 'checkout' && cartStore.items.length && wasPricingFeatureDisabled(previous, current)) {
      try {
        await cartStore.refreshPricingPreview();
        if (wasFeatureDisabled(previous, current, FEATURES.PROMOTIONS)) {
          showStorefrontToast('Promotions are no longer available.');
        } else {
          showStorefrontToast('Your cart has been updated.');
        }
      } catch (err) {
        console.warn('[features:changed] cart preview refresh failed:', err);
      }
    }

    if (view !== 'checkout' && FEATURE_RERENDER_VIEWS.includes(view)) {
      renderCurrent();
    }
  });

  window.addEventListener('focus', () => {
    void refreshTenantFeatures({ force: false });
  });

  initSpaRouter();
})();
