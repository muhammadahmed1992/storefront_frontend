/**
 * <product-filters> Web Component
 *
 * Renders a collapsible filter sidebar + mobile bottom-sheet.
 *
 * Attributes:
 *   active-category  – currently selected categoryId (string)
 *   active-brand     – brand name
 *   min-price / max-price
 *   search           – search query
 *
 * Events dispatched:
 *   filters:change  { detail: { search, categoryId, brandId, minPrice, maxPrice } }
 */

const CATEGORIES = [
  { id: '', name: 'All Products', icon: '🛍️' },
  {
    id: 'pharmaceris-h-hair-and-scalp-care',
    name: 'Pharmaceris H',
    icon: '🧴',
    sub: 'Hair & scalp',
  },
  {
    id: 'pharmaceris-t-acne-prone-skin',
    name: 'Pharmaceris T',
    icon: '🧪',
    sub: 'Acne prone skin',
  },
  {
    id: 'pharmaceris-w-skin-with-discolouration',
    name: 'Pharmaceris W',
    icon: '✨',
    sub: 'Skin discolouration',
  },
  { id: 'stationery', name: 'Stationery', icon: '✏️', sub: 'Office & school' },
];

const BRANDS = [
  { id: '', name: 'All brands' },
  { id: 'pharmaceris', name: 'Pharmaceris' },
  { id: 'rivaj', name: 'Rivaj' },
  { id: 'stationery', name: 'Stationery' },
];

const SORT_OPTIONS = [
  { value: '',         label: 'Relevance' },
  { value: 'newest',   label: 'Newest First' },
  { value: 'price_asc',  label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name_asc',   label: 'Name: A–Z' },
];

class ProductFilters extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._state = {
      search:     '',
      categoryId: '',
      brandId:    '',
      minPrice:   '',
      maxPrice:   '',
      sort:       '',
    };
    this._mobileOpen = false;
  }

  connectedCallback() {
    window.addEventListener('shop:clear-filters', () => {
      this.removeAttribute('active-category');
      this.removeAttribute('active-brand');
      this._reset();
    });

    // Read from URL
    const p = new URLSearchParams(window.location.search);
    this._state.search     = p.get('search')     || '';
    this._state.categoryId = p.get('categoryId') || p.get('category') || '';
    this._state.brandId    = p.get('brandId')    || p.get('brand')    || '';
    this._state.minPrice   = p.get('minPrice')   || '';
    this._state.maxPrice   = p.get('maxPrice')   || '';
    this._state.sort       = p.get('sort')       || '';

    this._render();

    // Also read active-* attributes
    if (this.hasAttribute('active-category')) {
      this._state.categoryId = this.getAttribute('active-category');
    }
  }

  static get observedAttributes() {
    return ['active-category', 'active-brand'];
  }
  attributeChangedCallback(name, _, val) {
    if (name === 'active-category') this._state.categoryId = val || '';
    if (name === 'active-brand')    this._state.brandId    = val || '';
    if (this.shadowRoot?.innerHTML) this._render();
  }

  _emit() {
    this.dispatchEvent(new CustomEvent('filters:change', {
      bubbles: true, composed: true,
      detail: { ...this._state },
    }));
  }

  _render() {
    const s = this._state;

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        * { box-sizing: border-box; margin: 0; padding: 0; }

        /* Mobile toggle button */
        .filter-toggle {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.625rem 1rem;
          background: #fff;
          border: 1.5px solid #e0ddd5;
          border-radius: 6px;
          font-family: inherit;
          font-size: 0.875rem;
          font-weight: 600;
          color: #1a2a4a;
          cursor: pointer;
          transition: all 150ms;
          white-space: nowrap;
        }
        .filter-toggle:hover { border-color: #1a2a4a; }
        @media (min-width: 1024px) { .filter-toggle { display: none; } }

        /* Sidebar (desktop) */
        .sidebar {
          display: none;
          flex-direction: column;
          gap: 0;
          background: #fff;
          border: 1px solid #e0ddd5;
          border-radius: 12px;
          overflow: hidden;
        }
        @media (min-width: 1024px) { .sidebar { display: flex; } }

        /* Mobile bottom sheet */
        .sheet-overlay {
          position: fixed; inset: 0;
          background: rgba(0,0,0,.5);
          z-index: 300;
          opacity: 0;
          pointer-events: none;
          transition: opacity 250ms;
        }
        .sheet-overlay.is-open { opacity: 1; pointer-events: auto; }

        .sheet {
          position: fixed;
          bottom: 0; left: 0; right: 0;
          max-height: 88vh;
          background: #fff;
          border-radius: 16px 16px 0 0;
          z-index: 400;
          transform: translateY(100%);
          transition: transform 350ms cubic-bezier(.4,0,.2,1);
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .sheet.is-open { transform: translateY(0); }
        .sheet-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1rem 1.25rem;
          border-bottom: 1px solid #e0ddd5;
          flex-shrink: 0;
        }
        .sheet-title { font-size: 1.0625rem; font-weight: 700; color: #1a2a4a; }
        .sheet-close {
          width: 32px; height: 32px;
          display: flex; align-items: center; justify-content: center;
          background: #f2f0eb; border: none; border-radius: 6px;
          cursor: pointer; font-size: 1rem; color: #1a1a1a;
        }
        .sheet-body { overflow-y: auto; flex: 1; padding: 1rem 1.25rem; }
        .sheet-foot {
          padding: 1rem 1.25rem;
          border-top: 1px solid #e0ddd5;
          display: flex; gap: 0.75rem;
          flex-shrink: 0;
        }
        .apply-btn {
          flex: 1; padding: 0.75rem;
          background: #1a2a4a; color: #fff;
          border: none; border-radius: 6px;
          font-family: inherit; font-size: 0.9375rem; font-weight: 700;
          cursor: pointer; transition: background 150ms;
        }
        .apply-btn:hover { background: #2c3f6b; }
        .reset-btn {
          padding: 0.75rem 1.25rem;
          background: transparent;
          color: #1a2a4a;
          border: 1.5px solid #1a2a4a;
          border-radius: 6px;
          font-family: inherit; font-size: 0.875rem; font-weight: 600;
          cursor: pointer; transition: all 150ms;
        }
        .reset-btn:hover { background: #1a2a4a; color: #fff; }

        /* Sort bar (visible on mobile next to filter toggle) */
        .sort-bar {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .sort-select {
          padding: 0.625rem 2rem 0.625rem 0.75rem;
          font-family: inherit;
          font-size: 0.875rem;
          border: 1.5px solid #e0ddd5;
          border-radius: 6px;
          background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%235a5a5a' stroke-width='2.5'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 0.6rem center;
          color: #1a1a1a;
          appearance: none;
          cursor: pointer;
          transition: border-color 150ms;
        }
        .sort-select:focus { outline: none; border-color: #1a2a4a; }

        /* Filter section */
        .filter-section {
          border-bottom: 1px solid #e0ddd5;
        }
        .filter-section:last-child { border-bottom: none; }
        .filter-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.875rem 1rem;
          cursor: pointer;
          user-select: none;
        }
        .filter-header:hover { background: #f8f7f4; }
        .filter-label { font-size: 0.875rem; font-weight: 700; color: #1a2a4a; }
        .chevron {
          font-size: 0.75rem;
          color: #8a8a8a;
          transition: transform 200ms;
        }
        .filter-section.is-open .chevron { transform: rotate(180deg); }
        .filter-body { padding: 0 1rem 1rem; display: none; }
        .filter-section.is-open .filter-body { display: block; }

        /* Search input */
        .search-input {
          width: 100%;
          padding: 0.625rem 0.75rem 0.625rem 2.25rem;
          font-family: inherit;
          font-size: 0.875rem;
          border: 1.5px solid #e0ddd5;
          border-radius: 6px;
          outline: none;
          transition: border-color 150ms;
          background: #f8f7f4 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%238a8a8a' stroke-width='2'%3E%3Ccircle cx='11' cy='11' r='8'/%3E%3Cpath d='m21 21-4.35-4.35'/%3E%3C/svg%3E") no-repeat 0.6rem center;
        }
        .search-input:focus { border-color: #1a2a4a; background-color: #fff; }

        /* Category list */
        .cat-list { display: flex; flex-direction: column; gap: 2px; }
        .cat-btn {
          display: flex;
          align-items: center;
          gap: 0.625rem;
          width: 100%;
          padding: 0.5rem 0.625rem;
          border: none;
          background: transparent;
          border-radius: 6px;
          font-family: inherit;
          font-size: 0.875rem;
          color: #1a1a1a;
          cursor: pointer;
          text-align: left;
          transition: background 150ms;
        }
        .cat-btn:hover { background: #f2f0eb; }
        .cat-btn.is-active { background: #1a2a4a; color: #fff; }
        .cat-icon { font-size: 1rem; flex-shrink: 0; }
        .cat-info { display: flex; flex-direction: column; line-height: 1.3; }
        .cat-sub { font-size: 0.6875rem; opacity: .65; }
        .cat-count {
          margin-left: auto;
          font-size: 0.6875rem;
          background: rgba(0,0,0,.08);
          border-radius: 999px;
          padding: 1px 6px;
        }
        .cat-btn.is-active .cat-count { background: rgba(255,255,255,.2); }

        /* Brand pills */
        .brand-list { display: flex; flex-wrap: wrap; gap: 0.5rem; }
        .brand-pill {
          padding: 0.375rem 0.75rem;
          border: 1.5px solid #e0ddd5;
          border-radius: 999px;
          font-family: inherit;
          font-size: 0.8125rem;
          font-weight: 500;
          color: #5a5a5a;
          background: #fff;
          cursor: pointer;
          transition: all 150ms;
          white-space: nowrap;
        }
        .brand-pill:hover { border-color: #1a2a4a; color: #1a2a4a; }
        .brand-pill.is-active { background: #1a2a4a; border-color: #1a2a4a; color: #fff; }

        /* Price range */
        .price-inputs {
          display: flex;
          gap: 0.5rem;
          align-items: center;
          margin-bottom: 0.75rem;
        }
        .price-input {
          flex: 1;
          padding: 0.5rem 0.5rem;
          font-family: inherit;
          font-size: 0.875rem;
          border: 1.5px solid #e0ddd5;
          border-radius: 6px;
          outline: none;
          text-align: center;
          transition: border-color 150ms;
        }
        .price-input:focus { border-color: #1a2a4a; }
        .price-sep { color: #8a8a8a; font-size: 0.875rem; }

        /* Clear button */
        .clear-filters {
          width: 100%;
          padding: 0.625rem;
          background: transparent;
          border: none;
          font-family: inherit;
          font-size: 0.8125rem;
          color: #8a8a8a;
          cursor: pointer;
          text-decoration: underline;
          transition: color 150ms;
          margin-top: 0.5rem;
        }
        .clear-filters:hover { color: #c0392b; }
      </style>

      <!-- Mobile top-bar: filter toggle + sort -->
      <div class="sort-bar" style="display:flex;gap:0.5rem;margin-bottom:0.75rem;" id="mobileBar">
        <button class="filter-toggle" id="filterToggle">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="11" y1="18" x2="13" y2="18"/>
          </svg>
          Filters
        </button>
        <select class="sort-select" id="sortSelect" aria-label="Sort by">
          ${SORT_OPTIONS.map(o => `<option value="${o.value}" ${s.sort === o.value ? 'selected' : ''}>${o.label}</option>`).join('')}
        </select>
      </div>

      <!-- Desktop sidebar -->
      <aside class="sidebar" aria-label="Product filters">
        ${this._renderFilterSections()}
        <button class="clear-filters" id="clearFilters">Clear all filters</button>
      </aside>

      <!-- Mobile bottom sheet -->
      <div class="sheet-overlay" id="sheetOverlay"></div>
      <div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-label="Filter products">
        <div class="sheet-head">
          <span class="sheet-title">Filter Products</span>
          <button class="sheet-close" id="sheetClose" aria-label="Close filters">✕</button>
        </div>
        <div class="sheet-body">
          ${this._renderFilterSections()}
        </div>
        <div class="sheet-foot">
          <button class="reset-btn" id="resetFilters">Reset</button>
          <button class="apply-btn" id="applyFilters">Apply Filters</button>
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _renderFilterSections() {
    const s = this._state;
    return `
      <!-- Search -->
      <div class="filter-section is-open">
        <div class="filter-header" tabindex="0" role="button">
          <span class="filter-label">Search</span>
          <span class="chevron">▾</span>
        </div>
        <div class="filter-body">
          <input class="search-input" id="searchInput" type="search" placeholder="Product name, ingredient…"
                 value="${s.search}" autocomplete="off" />
        </div>
      </div>

      <!-- Categories -->
      <div class="filter-section is-open">
        <div class="filter-header" tabindex="0" role="button">
          <span class="filter-label">Category</span>
          <span class="chevron">▾</span>
        </div>
        <div class="filter-body">
          <div class="cat-list">
            ${CATEGORIES.map(c => `
              <button class="cat-btn ${s.categoryId === c.id ? 'is-active' : ''}"
                      data-cat="${c.id}">
                <span class="cat-icon">${c.icon}</span>
                <span class="cat-info">
                  <span>${c.name}</span>
                  ${c.sub ? `<span class="cat-sub">${c.sub}</span>` : ''}
                </span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Brands -->
      <div class="filter-section is-open">
        <div class="filter-header" tabindex="0" role="button">
          <span class="filter-label">Brand</span>
          <span class="chevron">▾</span>
        </div>
        <div class="filter-body">
          <div class="brand-list">
            ${BRANDS.map(b => `
              <button class="brand-pill ${s.brandId === b.id ? 'is-active' : ''}"
                      data-brand="${b.id}">${b.name}</button>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Price -->
      <div class="filter-section is-open">
        <div class="filter-header" tabindex="0" role="button">
          <span class="filter-label">Price Range</span>
          <span class="chevron">▾</span>
        </div>
        <div class="filter-body">
          <div class="price-inputs">
            <input class="price-input" id="minPrice" type="number" placeholder="Min" min="0"
                   value="${s.minPrice}" aria-label="Minimum price" />
            <span class="price-sep">–</span>
            <input class="price-input" id="maxPrice" type="number" placeholder="Max" min="0"
                   value="${s.maxPrice}" aria-label="Maximum price" />
          </div>
        </div>
      </div>
    `;
  }

  _bindEvents() {
    const sr = this.shadowRoot;

    // Toggle filter sections
    sr.querySelectorAll('.filter-header').forEach(h => {
      h.addEventListener('click', () => h.closest('.filter-section').classList.toggle('is-open'));
    });

    // Sort change
    sr.querySelectorAll('#sortSelect').forEach(sel => {
      sel.addEventListener('change', (e) => {
        this._state.sort = e.target.value;
        this._emit();
      });
    });

    // Search
    let searchTimer;
    sr.querySelectorAll('#searchInput').forEach(inp => {
      inp.addEventListener('input', (e) => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          this._state.search = e.target.value.trim();
          this._emit();
        }, 400);
      });
    });

    // Category buttons
    sr.querySelectorAll('[data-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        this._state.categoryId = btn.dataset.cat;
        sr.querySelectorAll('[data-cat]').forEach(b => b.classList.toggle('is-active', b.dataset.cat === this._state.categoryId));
        this._emit();
      });
    });

    // Brand pills
    sr.querySelectorAll('[data-brand]').forEach(btn => {
      btn.addEventListener('click', () => {
        this._state.brandId = btn.dataset.brand;
        sr.querySelectorAll('[data-brand]').forEach(b => b.classList.toggle('is-active', b.dataset.brand === this._state.brandId));
        this._emit();
      });
    });

    // Price
    const applyPrice = () => {
      this._state.minPrice = sr.getElementById('minPrice')?.value || '';
      this._state.maxPrice = sr.getElementById('maxPrice')?.value || '';
      this._emit();
    };
    sr.querySelectorAll('#minPrice, #maxPrice').forEach(inp => {
      inp.addEventListener('change', applyPrice);
    });

    // Mobile: open sheet
    sr.getElementById('filterToggle')?.addEventListener('click', () => {
      sr.getElementById('sheet')?.classList.add('is-open');
      sr.getElementById('sheetOverlay')?.classList.add('is-open');
    });
    const closeSheet = () => {
      sr.getElementById('sheet')?.classList.remove('is-open');
      sr.getElementById('sheetOverlay')?.classList.remove('is-open');
    };
    sr.getElementById('sheetClose')?.addEventListener('click', closeSheet);
    sr.getElementById('sheetOverlay')?.addEventListener('click', closeSheet);
    sr.getElementById('applyFilters')?.addEventListener('click', () => { this._emit(); closeSheet(); });
    sr.getElementById('resetFilters')?.addEventListener('click', () => { this._reset(); closeSheet(); });

    // Clear all
    sr.getElementById('clearFilters')?.addEventListener('click', () => this._reset());
  }

  _reset() {
    this._state = { search: '', categoryId: '', brandId: '', minPrice: '', maxPrice: '', sort: '' };
    this._render();
    this._emit();
  }
}

customElements.define('product-filters', ProductFilters);
