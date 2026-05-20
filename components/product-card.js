/**
 * <product-card> Web Component
 *
 * Attributes:
 *   product-id, name, price, currency, image, sku,
 *   brand, category, line (H|T|W|R|S|A|F|DS),
 *   volume, stock, slug, is-new, is-sale, sale-price
 *
 * Also accepts a JSON `data` attribute with the full ProductListItemDto.
 *
 * Events dispatched on host element:
 *   cart:add     { detail: { product } }
 *   wish:toggle  { detail: { id } }
 */

import { cartStore, wishStore } from './api.js';
import { SPA } from './nav-catalog.js';

const LINE_COLORS = {
  H:  '#4a7c8e',
  T:  '#7e4a8e',
  W:  '#8e7a4a',
  R:  '#8e4a5c',
  S:  '#4a7e5c',
  A:  '#4a6a8e',
  F:  '#8e6a4a',
  DS: '#5c4a8e',
};

class ProductCard extends HTMLElement {
  static get observedAttributes() {
    return ['product-id', 'name', 'price', 'image', 'stock', 'line', 'is-new'];
  }

  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this._product = this._parseProduct();
    this._render();
    window.addEventListener('wish:updated', () => this._syncWish());
  }

  attributeChangedCallback() {
    if (this.shadowRoot) {
      this._product = this._parseProduct();
      this._render();
    }
  }

  _parseProduct() {
    const raw = this.getAttribute('data');
    if (raw) {
      try {
        const o = JSON.parse(raw);
        if (typeof o.rating !== 'number') o.rating = 4.5;
        if (typeof o.basePrice !== 'number' && typeof o.minPrice === 'number') o.basePrice = o.minPrice;
        if (typeof o.basePrice !== 'number' && typeof o.price === 'number') o.basePrice = o.price;
        return o;
      } catch {}
    }
    return {
      id:           parseInt(this.getAttribute('product-id') || '0'),
      name:         this.getAttribute('name') || '',
      basePrice:    parseFloat(this.getAttribute('price') || '0'),
      salePrice:    parseFloat(this.getAttribute('sale-price') || '0') || null,
      currency:     this.getAttribute('currency') || 'USD',
      primaryImage: this.getAttribute('image') || '',
      sku:          this.getAttribute('sku') || '',
      brand:        this.getAttribute('brand') || '',
      category:     this.getAttribute('category') || '',
      line:         (this.getAttribute('line') || '').toUpperCase(),
      packageSizeMl: parseInt(this.getAttribute('volume') || '0') || null,
      stockQuantity: parseInt(this.getAttribute('stock') || '0'),
      slug:         this.getAttribute('slug') || '',
      isNew:        this.hasAttribute('is-new'),
      isSale:       this.hasAttribute('is-sale'),
      rating:       4.5,
    };
  }

  _render() {
    const p = this._product;
    const isWished   = wishStore.has(p.id);
    const inStock    = p.stockQuantity > 0;
    const lineColor  = LINE_COLORS[p.line] || '#1a2a4a';
    const lineBadge  = p.line ? `<span class="badge" style="background:${lineColor}">Line ${p.line}</span>` : '';
    const newBadge   = p.isNew ? `<span class="badge badge--new">New</span>` : '';
    const saleBadge  = p.isSale ? `<span class="badge badge--sale">Sale</span>` : '';
    // /:categorySlug/:productSlug  (e.g. /skincare/pharmaceris-hyaluron-cream)
    // ?sku= is added by the product-detail page when a variant is selected, not on the card link
    const catSlug = (p.categorySlug || p.category || '').toLowerCase().trim().replace(/\s+/g, '-');
    const detail  = SPA.product(
      p.slug && catSlug
        ? { slug: p.slug, category: catSlug }
        : p.slug ? { slug: p.slug } : { id: p.id }
    );

    const formattedPrice = p.basePrice ? `${p.basePrice.toFixed(2)} ${p.currency}` : '';
    const formattedSale  = p.salePrice  ? `${p.salePrice.toFixed(2)} ${p.currency}` : '';
    const rating = typeof p.rating === 'number' ? p.rating : 4.5;

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        * { box-sizing: border-box; margin: 0; padding: 0; }

        .card {
          position: relative;
          display: flex;
          flex-direction: column;
          background: #fff;
          border: 1px solid #eeece7;
          border-radius: 12px;
          overflow: hidden;
          transition: box-shadow 250ms, transform 250ms;
          height: 100%;
        }
        .card:hover {
          box-shadow: 0 8px 24px rgba(0,0,0,.12);
          transform: translateY(-2px);
        }

        /* Image */
        .img-wrap {
          position: relative;
          aspect-ratio: 1;
          background: #f2f0eb;
          overflow: hidden;
        }
        .product-img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          padding: 1rem;
          transition: transform 400ms ease;
        }
        .img-placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 3.5rem;
          color: #c8c4bc;
        }
        .card:hover .product-img { transform: scale(1.05); }

        /* Badges */
        .badges {
          position: absolute;
          top: 0.75rem;
          left: 0.75rem;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .badge {
          display: inline-block;
          padding: 2px 7px;
          border-radius: 999px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.07em;
          text-transform: uppercase;
          color: #fff;
        }
        .badge--new  { background: #1a2a4a; }
        .badge--sale { background: #c0392b; }

        /* Wishlist */
        .wish-btn {
          position: absolute;
          top: 0.5rem;
          right: 0.5rem;
          width: 34px;
          height: 34px;
          background: rgba(255,255,255,.85);
          backdrop-filter: blur(4px);
          border: none;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 150ms, transform 150ms;
          flex-shrink: 0;
        }
        .wish-btn:hover { background: #fff; transform: scale(1.1); }
        .wish-btn svg { width: 16px; height: 16px; }
        .wish-btn.is-active svg { fill: #e74c3c; stroke: #e74c3c; }

        /* Body */
        .body {
          padding: 0.875rem;
          display: flex;
          flex-direction: column;
          gap: 0.375rem;
          flex: 1;
        }

        .brand-label {
          font-size: 0.6875rem;
          font-weight: 600;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #8a8a8a;
        }

        .product-name {
          font-size: 0.8125rem;
          font-weight: 500;
          line-height: 1.35;
          color: #1a1a1a;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .volume {
          font-size: 0.75rem;
          color: #8a8a8a;
        }

        .footer {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 0.5rem;
          margin-top: auto;
          padding-top: 0.625rem;
          border-top: 1px solid #eeece7;
        }

        .price-block { display: flex; flex-direction: column; gap: 2px; }
        .price {
          font-size: 1rem;
          font-weight: 700;
          color: #1a2a4a;
          line-height: 1;
        }
        .price--original {
          font-size: 0.75rem;
          color: #8a8a8a;
          text-decoration: line-through;
        }
        .price--sale { color: #c0392b; }
        .price-unit {
          font-size: 0.6875rem;
          color: #8a8a8a;
        }

        .out-of-stock {
          font-size: 0.75rem;
          color: #8a8a8a;
          font-style: italic;
        }

        /* Add to cart button */
        .add-btn {
          flex-shrink: 0;
          width: 34px;
          height: 34px;
          background: #1a2a4a;
          color: #fff;
          border: none;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 150ms, transform 150ms;
        }
        .add-btn:hover { background: #2c3f6b; transform: scale(1.05); }
        .add-btn:disabled { background: #e0ddd5; cursor: not-allowed; }
        .add-btn svg { width: 17px; height: 17px; }
        .add-btn.loading { pointer-events: none; opacity: .6; }

        /* Link overlay */
        .card-link {
          position: absolute;
          inset: 0;
          z-index: 0;
        }
        .wish-btn, .add-btn { position: relative; z-index: 1; }

        .rating-row {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 2px;
          font-size: 0.75rem;
          color: #868e96;
        }
        .rating-row .stars {
          color: #fab005;
          letter-spacing: 1px;
          font-size: 0.7rem;
          line-height: 1;
        }
        .rating-row .rating-num { font-weight: 600; color: #495057; }
      </style>

      <article class="card" aria-label="${p.name}">
        <a class="card-link" href="${detail}" aria-label="View ${p.name}" tabindex="-1"></a>

        <div class="img-wrap">
          ${p.primaryImage
            ? `<img class="product-img" src="${p.primaryImage}" alt="${p.name}" loading="lazy" />`
            : `<div class="img-placeholder">${this._getEmoji(p.brand, p.line)}</div>`
          }

          <div class="badges">
            ${lineBadge}
            ${newBadge}
            ${saleBadge}
          </div>

          <button class="wish-btn ${isWished ? 'is-active' : ''}" id="wishBtn" aria-label="${isWished ? 'Remove from wishlist' : 'Add to wishlist'}">
            <svg viewBox="0 0 24 24" fill="${isWished ? '#e74c3c' : 'none'}" stroke="${isWished ? '#e74c3c' : 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
        </div>

        <div class="body">
          ${p.brand ? `<div class="brand-label">${p.brand}</div>` : ''}
          <div class="rating-row" aria-label="Rating ${rating} out of 5">
            <span class="stars" aria-hidden="true">★★★★★</span>
            <span class="rating-num">${rating.toFixed(1)}</span>
          </div>
          <a href="${detail}" class="product-name" style="position:relative;z-index:1;text-decoration:none;color:inherit;">${p.name}</a>
          ${p.packageSizeMl ? `<div class="volume">${p.packageSizeMl} ml</div>` : ''}

          <div class="footer">
            <div class="price-block">
              ${p.isSale && p.salePrice
                ? `<span class="price--original">${formattedPrice}</span>
                   <span class="price price--sale">${formattedSale}</span>`
                : `<span class="price">${formattedPrice || '—'}</span>`
              }
              ${p.packageSizeMl ? `<span class="price-unit">per piece</span>` : ''}
            </div>

            ${inStock
              ? `<button class="add-btn" id="addBtn" aria-label="Add to cart">
                   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                     <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                     <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                   </svg>
                 </button>`
              : `<span class="out-of-stock">Out of stock</span>`
            }
          </div>
        </div>
      </article>
    `;

    this.shadowRoot.getElementById('wishBtn')?.addEventListener('click', (e) => {
      e.preventDefault();
      wishStore.toggle(p.id);
      this._syncWish();
      this.dispatchEvent(new CustomEvent('wish:toggle', { bubbles: true, composed: true, detail: { id: p.id } }));
    });

    this.shadowRoot.getElementById('addBtn')?.addEventListener('click', async (e) => {
      e.preventDefault();
      const btn = this.shadowRoot.getElementById('addBtn');
      btn.classList.add('loading');
      cartStore.add(p);
      this.dispatchEvent(new CustomEvent('cart:add', { bubbles: true, composed: true, detail: { product: p } }));
      window.dispatchEvent(new CustomEvent('toast:show', {
        detail: { message: `${p.name.slice(0, 30)}… added to cart`, type: 'success' }
      }));
      await new Promise(r => setTimeout(r, 600));
      btn.classList.remove('loading');
    });
  }

  _syncWish() {
    const p = this._product;
    const isWished = wishStore.has(p.id);
    const btn = this.shadowRoot?.getElementById('wishBtn');
    if (!btn) return;
    btn.classList.toggle('is-active', isWished);
    btn.setAttribute('aria-label', isWished ? 'Remove from wishlist' : 'Add to wishlist');
    const svg = btn.querySelector('svg');
    if (svg) {
      svg.setAttribute('fill', isWished ? '#e74c3c' : 'none');
      svg.setAttribute('stroke', isWished ? '#e74c3c' : 'currentColor');
    }
  }

  _getEmoji(brand = '', line = '') {
    const b = brand.toLowerCase();
    if (b.includes('pharmaceris')) return line === 'H' ? '🧴' : line === 'T' ? '🧪' : '💊';
    if (b.includes('rivaj')) return '💄';
    if (b.includes('station')) return '✏️';
    return '🛍️';
  }
}

customElements.define('product-card', ProductCard);
