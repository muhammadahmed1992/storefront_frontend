/**
 * <cart-drawer> Web Component
 * Slide-in cart panel from the right edge.
 *
 * Public API:
 *   drawer.open()
 *   drawer.close()
 *
 * Listens to: cart:updated (window event)
 */

import { cartStore } from './api.js';
import { SPA, Routes } from './nav-catalog.js';
import { navigate } from './spa-router.js';
import { formatCurrency } from '../utils/currency.js';

class CartDrawer extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this._render();
    window.addEventListener('cart:updated', () => this._refreshItems());
  }

  open() {
    this.shadowRoot.querySelector('.drawer')?.classList.add('is-open');
    this.shadowRoot.querySelector('.overlay')?.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.shadowRoot.querySelector('.drawer')?.classList.remove('is-open');
    this.shadowRoot.querySelector('.overlay')?.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  _render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        * { box-sizing: border-box; margin: 0; padding: 0; }

        .overlay {
          position: fixed;
          inset: 0;
          background: var(--color-overlay);
          backdrop-filter: blur(3px);
          z-index: var(--z-overlay);
          opacity: 0;
          pointer-events: none;
          transition: opacity var(--transition-base);
        }
        .overlay.is-open { opacity: 1; pointer-events: auto; }

        .drawer {
          position: fixed;
          top: 0; right: 0; bottom: 0;
          width: min(420px, 100vw);
          background: var(--color-neutral-0);
          z-index: var(--z-modal);
          display: flex;
          flex-direction: column;
          transform: translateX(100%);
          transition: transform 350ms var(--ease-standard);
          box-shadow: var(--shadow-drawer);
        }
        .drawer.is-open { transform: translateX(0); }

        /* Header */
        .drawer__head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid var(--color-border);
          flex-shrink: 0;
        }
        .drawer__title {
          font-family: var(--font-display);
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--color-brand-navy);
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .drawer__count {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 22px;
          height: 22px;
          background: var(--color-brand-navy);
          color: var(--color-neutral-0);
          font-size: 11px;
          font-weight: 700;
          border-radius: 999px;
          padding: 0 5px;
        }
        .close-btn {
          width: 36px; height: 36px;
          display: flex; align-items: center; justify-content: center;
          background: var(--color-brand-surface);
          border: none; border-radius: var(--radius-sm);
          cursor: pointer;
          transition: background var(--transition-fast);
          color: var(--color-text);
        }
        .close-btn:hover { background: var(--color-border); }
        .close-btn svg { width: 18px; height: 18px; }

        /* Items scroll area */
        .drawer__items {
          flex: 1;
          overflow-y: auto;
          padding: 1rem 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .drawer__items::-webkit-scrollbar { width: 4px; }
        .drawer__items::-webkit-scrollbar-thumb { background: var(--color-border); border-radius: 2px; }

        /* Empty state */
        .empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          color: var(--color-text-muted);
          text-align: center;
          padding: 3rem 2rem;
        }
        .empty__icon { font-size: 3.5rem; opacity: .4; }
        .empty__title { font-size: 1.125rem; font-weight: 600; color: var(--color-brand-navy); }
        .empty__text { font-size: 0.875rem; line-height: 1.5; }
        .empty__cta {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          margin-top: 0.5rem;
          padding: 0.75rem 1.5rem;
          background: var(--color-brand-navy);
          color: var(--color-neutral-0);
          border-radius: var(--radius-sm);
          text-decoration: none;
          font-size: 0.875rem;
          font-weight: 600;
          transition: background var(--transition-fast);
        }
        .empty__cta:hover { background: var(--color-brand-navy-light); }

        /* Cart item */
        .cart-item {
          display: flex;
          gap: 0.875rem;
          align-items: flex-start;
          padding: 0.875rem;
          background: var(--color-brand-off-white);
          border-radius: 10px;
          border: 1px solid var(--color-border-light);
        }
        .item-img {
          width: 72px;
          height: 72px;
          object-fit: contain;
          background: var(--color-neutral-0);
          border-radius: var(--radius-md);
          flex-shrink: 0;
          padding: 4px;
        }
        .item-img-placeholder {
          width: 72px;
          height: 72px;
          background: var(--color-border);
          border-radius: var(--radius-md);
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.75rem;
        }
        .item-body { flex: 1; min-width: 0; }
        .item-name {
          font-size: 0.8125rem;
          font-weight: 600;
          color: var(--color-text);
          line-height: 1.3;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          margin-bottom: 0.25rem;
        }
        .item-sku { font-size: 0.6875rem; color: var(--color-text-muted); margin-bottom: 0.5rem; }
        .item-controls {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
        }
        .qty-ctrl {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          background: var(--color-neutral-0);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: 0 0.25rem;
        }
        .qty-btn {
          width: 28px; height: 28px;
          display: flex; align-items: center; justify-content: center;
          background: none;
          border: none;
          cursor: pointer;
          font-size: 1rem;
          color: var(--color-brand-navy);
          font-weight: 700;
          transition: background 150ms;
          border-radius: 4px;
        }
        .qty-btn:hover { background: var(--color-brand-surface); }
        .qty-val { font-size: 0.875rem; font-weight: 600; min-width: 20px; text-align: center; }
        .item-price { font-size: 0.9375rem; font-weight: 700; color: var(--color-brand-navy); }
        .remove-btn {
          width: 28px; height: 28px;
          display: flex; align-items: center; justify-content: center;
          background: none;
          border: none;
          cursor: pointer;
          color: var(--color-text-muted);
          border-radius: 4px;
          transition: color 150ms, background 150ms;
        }
        .remove-btn:hover { color: var(--color-error-muted); background: color-mix(in srgb, var(--color-error-muted) 8%, transparent); }
        .remove-btn svg { width: 15px; height: 15px; }

        /* Footer */
        .drawer__foot {
          border-top: 1px solid var(--color-border);
          padding: 1.25rem 1.5rem;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .summary-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.875rem;
          color: var(--color-text-secondary);
        }
        .summary-row--total {
          font-size: 1.0625rem;
          font-weight: 700;
          color: var(--color-brand-navy);
          padding-top: 0.75rem;
          border-top: 1px solid var(--color-border);
        }
        .footer-btns {
          display: flex;
          gap: 0.625rem;
        }
        .checkout-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          padding: 0.875rem 0.75rem;
          background: var(--color-brand-navy);
          color: var(--color-neutral-0);
          border: none;
          border-radius: var(--radius-sm);
          font-family: inherit;
          font-size: 0.875rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          cursor: pointer;
          text-decoration: none;
          transition: background 150ms;
          white-space: nowrap;
        }
        .checkout-btn:hover { background: var(--color-brand-navy-light); }
        .viewcart-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0.875rem 0.75rem;
          background: transparent;
          color: var(--color-brand-navy);
          border: 1.5px solid var(--color-brand-navy);
          border-radius: var(--radius-sm);
          font-family: inherit;
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
          text-decoration: none;
          transition: all 150ms;
          white-space: nowrap;
        }
        .viewcart-btn:hover { background: var(--color-brand-navy); color: var(--color-neutral-0); }

        .promo-row {
          display: flex;
          gap: 0.5rem;
        }
        .promo-input {
          flex: 1;
          padding: 0.625rem 0.75rem;
          font-family: inherit;
          font-size: 0.875rem;
          border: 1.5px solid var(--color-border);
          border-radius: var(--radius-sm);
          outline: none;
          transition: border-color 150ms;
        }
        .promo-input:focus { border-color: var(--color-brand-navy); }
        .promo-apply {
          padding: 0.625rem 1rem;
          background: var(--color-brand-gold);
          color: var(--color-neutral-0);
          border: none;
          border-radius: var(--radius-sm);
          font-family: inherit;
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
          transition: background 150ms;
        }
        .promo-apply:hover { background: var(--color-brand-gold-light); }
      </style>

      <div class="overlay" id="overlay"></div>

      <aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-label="Shopping cart">
        <div class="drawer__head">
          <h2 class="drawer__title">
            Your Cart
            <span class="drawer__count" id="cartCount">${cartStore.count}</span>
          </h2>
          <button class="close-btn" id="closeBtn" aria-label="Close cart">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div class="drawer__items" id="itemsList">
          ${this._renderItems()}
        </div>

        ${!cartStore.isEmpty ? `
          <div class="drawer__foot">
            <div class="promo-row">
              <input class="promo-input" id="drawerPromoInput" type="text" placeholder="Promo code" aria-label="Promo code" value="${cartStore.promo?.code || ''}" />
              <button class="promo-apply" id="drawerPromoApply" type="button">Apply</button>
            </div>
            <div class="summary-row"><span>Subtotal</span><span>${formatCurrency(cartStore.subtotal)}</span></div>
            ${cartStore.discount > 0 ? `<div class="summary-row"><span>Promo</span><span>-${formatCurrency(cartStore.discount)}</span></div>` : ''}
            <div class="summary-row summary-row--total"><span>Total</span><span>${formatCurrency(cartStore.total)}</span></div>
            <div class="footer-btns">
              <a class="checkout-btn" href="${Routes.checkout()}" data-spa>
                Checkout
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </a>
              <button class="viewcart-btn" id="viewCartBtn" type="button">View Cart</button>
            </div>
          </div>
        ` : ''}
      </aside>
    `;

    this.shadowRoot.getElementById('overlay').addEventListener('click', () => this.close());
    this.shadowRoot.getElementById('closeBtn').addEventListener('click', () => this.close());
    this.shadowRoot.getElementById('viewCartBtn')?.addEventListener('click', () => {
      this.close();
      navigate('cart');
    });
    this.shadowRoot.getElementById('drawerPromoApply')?.addEventListener('click', async () => {
      const input = this.shadowRoot.getElementById('drawerPromoInput');
      const code = input?.value?.trim();
      try {
        if (!code) {
          cartStore.clearPromo();
        } else {
          await cartStore.applyPromo(code);
        }
        this._render();
      } catch (err) {
        cartStore.clearPromo();
        window.dispatchEvent(new CustomEvent('toast:show', {
          detail: { message: err.message || 'Invalid promo code', type: 'error' },
        }));
      }
    });
  }

  _renderItems() {
    if (cartStore.isEmpty) {
      return `
        <div class="empty">
          <div class="empty__icon">🛒</div>
          <div class="empty__title">Your cart is empty</div>
          <p class="empty__text">Looks like you haven't added anything yet.</p>
          <a class="empty__cta" href="${SPA.products()}">Start Shopping</a>
        </div>
      `;
    }

    return cartStore.items.map(item => `
      <div class="cart-item" data-id="${item.itemId}">
        ${item.image
          ? `<img class="item-img" src="${item.image}" alt="${item.name}" loading="lazy" />`
          : `<div class="item-img-placeholder">🛍️</div>`}
        <div class="item-body">
          <div class="item-name">${item.name}</div>
          ${item.sku ? `<div class="item-sku">SKU: ${item.sku}</div>` : ''}
          <div class="item-controls">
            <div class="qty-ctrl">
              <button class="qty-btn" data-action="dec" data-id="${item.itemId}" aria-label="Decrease quantity">−</button>
              <span class="qty-val">${item.quantity}</span>
              <button class="qty-btn" data-action="inc" data-id="${item.itemId}" aria-label="Increase quantity">+</button>
            </div>
            <span class="item-price">${formatCurrency(item.price * item.quantity, item.currency)}</span>
            <button class="remove-btn" data-action="remove" data-id="${item.itemId}" aria-label="Remove item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `).join('');
  }

  _refreshItems() {
    const list  = this.shadowRoot.getElementById('itemsList');
    const count = this.shadowRoot.getElementById('cartCount');
    if (list)  list.innerHTML = this._renderItems();
    if (count) count.textContent = cartStore.count;

    // Re-bind qty/remove events
    this.shadowRoot.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        const action = e.currentTarget.dataset.action;
        const item = cartStore.items.find(i => i.itemId === id);
        if (!item) return;
        if (action === 'inc') cartStore.updateQty(id, item.quantity + 1);
        if (action === 'dec') cartStore.updateQty(id, item.quantity - 1);
        if (action === 'remove') cartStore.remove(id);
        this._render();
      });
    });
  }
}

customElements.define('cart-drawer', CartDrawer);
