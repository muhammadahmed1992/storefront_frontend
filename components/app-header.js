/**
 * <app-header> — marketplace-like two-row header (similar visual hierarchy to provided template).
 */

import { cartStore } from './api.js';
import { MEGA_CATEGORIES, SPA } from './nav-catalog.js';
import { navigate } from './spa-router.js';

const TOP_NAV = [
  { label: 'Recommends', href: SPA.products({ sort: 'newest' }) },
  { label: 'New arrivals', href: SPA.products({ sort: 'newest' }) },
  { label: 'Bestsellers', href: SPA.products({ deals: '1' }) },
  { label: 'Gift boxes', href: SPA.products({ search: 'gift' }) },
  { label: 'Articles', href: '#' },
];

/** UI kit style: solid blue bag + wordmark */
const LOGO = `
<span class="logo-badge" aria-hidden="true">
  <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="36" height="36" rx="10" fill="#0d6efd"/>
    <path d="M9 14h18v9a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V14Z" fill="#fff" fill-opacity="0.95"/>
    <path d="M12 14a6 6 0 0 1 12 0" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
  </svg>
</span>
<span class="logo-word">Brandname</span>`;

const CHEV = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function icon(type) {
  const map = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>',
    orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
    saved: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s-7-4.5-9-8.5a5.5 5.5 0 0 1 9-6.2 5.5 5.5 0 0 1 9 6.2c-2 4-9 8.5-9 8.5Z"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 7H7"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg>',
  };
  return map[type] || '';
}

function megaPanel() {
  return `
  <div class="allcat-panel" id="allcatPanel" hidden>
    <div class="allcat-grid">
      ${MEGA_CATEGORIES.map(
        (cat) => `
        <section class="allcat-block">
          <h3>${cat.icon} ${cat.label}</h3>
          ${cat.groups
            .map(
              (group) => `
              <p class="allcat-sub">${group.title}</p>
              ${group.links.map((l) => `<a href="${l.href}">${l.label}</a>`).join('')}
            `
            )
            .join('')}
          <a class="allcat-featured" href="${cat.featured.href}">${cat.featured.label}</a>
        </section>`
      ).join('')}
    </div>
  </div>`;
}

function mobileMenuHtml() {
  return `
  <div class="mobile-menu" id="mobileMenu">
    <div class="mobile-menu-head">Browse</div>
    ${MEGA_CATEGORIES.map(
      (cat) => `
      <div class="mobile-block">
        <div class="mobile-block-title">${cat.icon} ${cat.label}</div>
        ${cat.groups.flatMap((g) => g.links).map((l) => `<a href="${l.href}">${l.label}</a>`).join('')}
      </div>`
    ).join('')}
  </div>`;
}

class AppHeader extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._mobileOpen = false;
  }

  connectedCallback() {
    this._render();
    this._bind();
    window.addEventListener('cart:updated', () => this._syncCart());
  }

  _syncCart() {
    const badge = this.shadowRoot.querySelector('.cart-badge');
    if (!badge) return;
    badge.textContent = cartStore.count;
    badge.hidden = cartStore.count === 0;
  }

  _render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host { display:block; }
        * { box-sizing:border-box; margin:0; padding:0; }
        .header { position: sticky; top:0; z-index:240; background:#fff; border-bottom:1px solid #e6e8ec; }
        .wrap { max-width:1320px; margin:0 auto; padding:0 10px; }

        .row-top { min-height:56px; display:flex; align-items:center; gap:12px; border-bottom:1px solid #eceff3; }
        .mobile-toggle {
          display:inline-flex; width:36px; height:36px; border:0; background:transparent; color:#4b5563; border-radius:6px; align-items:center; justify-content:center; cursor:pointer;
        }
        .mobile-toggle svg { width:18px; height:18px; }
        @media (min-width: 992px) { .mobile-toggle { display:none; } }
        .logo { display:flex; align-items:center; gap:8px; flex-shrink:0; text-decoration:none; }
        .logo-badge { width:30px; height:30px; display:inline-flex; }
        .logo-badge svg { width:100%; height:100%; display:block; }
        .logo-word {
          font:700 28px/1 Inter,system-ui,sans-serif;
          color:#212529;
          letter-spacing:-0.02em;
        }
        @media (max-width: 900px) { .logo-word { font-size:24px; } }

        .search { flex:1; display:none; align-items:center; gap:0; max-width:640px; margin:0 auto; }
        @media (min-width: 768px) { .search { display:flex; } }
        .search input {
          flex:1; height:36px; border:1px solid #e0e0e0; border-right:none; border-radius:6px 0 0 6px;
          padding:0 12px; outline:none; font:500 13px/1 Inter,system-ui,sans-serif; color:#212529; background:#fff;
        }
        .search input:focus { border-color:#86b7fe; box-shadow:0 0 0 0.2rem rgba(13,110,253,.12); }
        .search button {
          height:36px; padding:0 16px; border:1px solid #0d6efd; border-radius:0 6px 6px 0;
          background:#0d6efd; color:#fff; font:600 13px/1 Inter,system-ui,sans-serif; cursor:pointer;
        }
        .search button:hover { background:#0b5ed7; border-color:#0b5ed7; }

        .tools { margin-left:auto; display:flex; align-items:center; gap:6px; }
        .tool-link, .tool-btn {
          border:0; background:none; text-decoration:none; color:#374151; width:56px; display:flex; flex-direction:column; align-items:center; gap:3px; font:500 10.5px/1.08 Inter,system-ui,sans-serif; cursor:pointer;
        }
        .tool-ico { width:19px; height:19px; display:flex; position:relative; }
        .tool-ico svg { width:19px; height:19px; }
        .cart-badge {
          position:absolute; right:-6px; top:-5px; min-width:16px; height:16px; padding:0 4px; border-radius:999px;
          background:#0d6efd; color:#fff; font-size:10px; font-weight:700; display:flex; align-items:center; justify-content:center;
        }
        @media (max-width: 880px) { .tool-text { display:none; } .tool-link, .tool-btn { width:34px; } }

        .row-nav { position:relative; min-height:39px; display:flex; align-items:center; justify-content:space-between; gap:10px; }
        .nav-main { display:flex; align-items:center; gap:16px; overflow:auto; scrollbar-width:none; }
        .nav-main::-webkit-scrollbar { display:none; }
        .allcat-trigger, .nav-main a, .more-btn {
          flex-shrink:0; border:0; background:none; text-decoration:none; color:#343a40; font:500 13px/1 Inter,system-ui,sans-serif;
          display:inline-flex; align-items:center; gap:6px; padding:4px 0; cursor:pointer;
        }
        .allcat-trigger { font-weight:500; }
        .allcat-trigger svg, .more-btn svg { width:13px; height:13px; color:#6b7280; }
        .nav-main a:hover, .allcat-trigger:hover, .more-btn:hover { color:#0d6efd; }
        .region { color:#4b5563; font:500 12px/1 Inter,system-ui,sans-serif; white-space:nowrap; display:none; }
        @media (min-width: 992px) { .region { display:inline-flex; align-items:center; gap:6px; } }

        .allcat-panel {
          position:absolute; left:0; right:0; top:100%; margin-top:1px; background:#fff; border:1px solid #e5e7eb; border-radius:0 0 10px 10px;
          box-shadow:0 14px 40px rgba(0,0,0,.1); z-index:250; padding:16px;
        }
        .allcat-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:18px; }
        .allcat-block h3 { font:700 14px/1.4 Inter,system-ui,sans-serif; margin-bottom:8px; color:#111827; }
        .allcat-sub { font:700 11px/1.2 Inter,system-ui,sans-serif; color:#6b7280; text-transform:uppercase; letter-spacing:.06em; margin:8px 0 6px; }
        .allcat-block a { display:block; padding:4px 0; color:#374151; text-decoration:none; font:500 13px/1.35 Inter,system-ui,sans-serif; }
        .allcat-block a:hover { color:#0d6efd; }
        .allcat-featured { margin-top:8px; font-weight:700 !important; color:#0d6efd !important; }

        .overlay { position:fixed; inset:0; z-index:220; background:rgba(0,0,0,.42); opacity:0; pointer-events:none; transition:opacity .2s ease; }
        .overlay.open { opacity:1; pointer-events:auto; }
        .mobile-menu {
          position:fixed; left:0; top:0; bottom:0; width:min(360px,92vw); background:#fff; z-index:230;
          transform:translateX(-100%); transition:transform .22s ease; overflow:auto; padding:18px 14px 20px;
        }
        .mobile-menu.open { transform:translateX(0); }
        .mobile-menu-head { font:700 16px/1 Inter,system-ui,sans-serif; margin-bottom:14px; color:#111827; }
        .mobile-block { border-bottom:1px solid #eceff3; padding:10px 0 12px; }
        .mobile-block-title { font:700 14px/1.2 Inter,system-ui,sans-serif; margin-bottom:6px; color:#111827; }
        .mobile-block a { display:block; padding:6px 0; text-decoration:none; color:#374151; font:500 13px/1.3 Inter,system-ui,sans-serif; }
        @media (max-width: 991px) { .row-nav { display:none; } }
      </style>

      <header class="header" role="banner">
        <div class="wrap row-top">
          <button class="mobile-toggle" id="menuToggle" type="button" aria-label="Open menu">${icon('menu')}</button>
          <a class="logo" href="${SPA.home()}" aria-label="Home">${LOGO}</a>

          <form class="search" id="searchForm">
            <input type="search" id="searchInput" placeholder="Search country" />
            <button type="submit">Search</button>
          </form>

          <div class="tools">
            <a class="tool-link" href="#"><span class="tool-ico">${icon('orders')}</span><span class="tool-text">Orders</span></a>
            <a class="tool-link" href="${SPA.products()}"><span class="tool-ico">${icon('saved')}</span><span class="tool-text">Saved</span></a>
            <button class="tool-btn" type="button" id="cartBtn"><span class="tool-ico">${icon('cart')}<span class="cart-badge" ${cartStore.count === 0 ? 'hidden' : ''}>${cartStore.count}</span></span><span class="tool-text">My cart</span></button>
            <a class="tool-link" href="#"><span class="tool-ico">${icon('user')}</span><span class="tool-text">Sign in</span></a>
          </div>
        </div>

        <div class="wrap row-nav">
          <nav class="nav-main" aria-label="Primary">
            <button class="allcat-trigger" type="button" id="allCatBtn">${icon('menu')} All categories</button>
            ${TOP_NAV.map((n) => `<a href="${n.href}">${n.label}</a>`).join('')}
            <button class="more-btn" type="button">More ${CHEV}</button>
          </nav>
          <div class="region">DE Germany, € EUR ${CHEV}</div>
          ${megaPanel()}
        </div>
      </header>

      ${mobileMenuHtml()}
      <div class="overlay" id="overlay"></div>
    `;
  }

  _bind() {
    const sr = this.shadowRoot;
    const searchForm = sr.getElementById('searchForm');
    const searchInput = sr.getElementById('searchInput');
    const cartBtn = sr.getElementById('cartBtn');
    const allCatBtn = sr.getElementById('allCatBtn');
    const allcatPanel = sr.getElementById('allcatPanel');
    const menuToggle = sr.getElementById('menuToggle');
    const mobileMenu = sr.getElementById('mobileMenu');
    const overlay = sr.getElementById('overlay');

    const openDrawer = () => document.querySelector('cart-drawer')?.open();
    cartBtn?.addEventListener('click', openDrawer);

    searchForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = searchInput.value.trim();
      if (q) navigate('products', { search: q });
    });

    const closeDesktopMenu = () => {
      if (!allcatPanel) return;
      allcatPanel.hidden = true;
      allCatBtn?.setAttribute('aria-expanded', 'false');
    };

    allCatBtn?.addEventListener('click', () => {
      const open = allcatPanel.hidden;
      allcatPanel.hidden = !open;
      allCatBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    this.shadowRoot.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDesktopMenu();
        overlay.classList.remove('open');
        mobileMenu.classList.remove('open');
        this._mobileOpen = false;
      }
    });

    const closeMobile = () => {
      this._mobileOpen = false;
      overlay.classList.remove('open');
      mobileMenu.classList.remove('open');
    };

    menuToggle?.addEventListener('click', () => {
      this._mobileOpen = !this._mobileOpen;
      overlay.classList.toggle('open', this._mobileOpen);
      mobileMenu.classList.toggle('open', this._mobileOpen);
    });
    overlay?.addEventListener('click', closeMobile);

    document.addEventListener('click', (e) => {
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      if (!path.includes(this)) closeDesktopMenu();
    });
  }
}

customElements.define('app-header', AppHeader);
