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
          padding: var(--space-5) var(--space-6);
          border-bottom: 1px solid var(--color-border-light);
          flex-shrink: 0;
          background: var(--color-neutral-0);
        }
        .drawer__title {
          font-family: var(--font-heading);
          font-size: var(--text-xl);
          font-weight: var(--font-semibold);
          color: var(--color-brand-navy);
          display: flex;
          align-items: center;
          gap: var(--space-2);
          letter-spacing: -0.01em;
        }
        .drawer__count {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 24px;
          height: 24px;
          background: var(--color-primary);
          color: var(--color-neutral-0);
          font-size: 0.6875rem;
          font-weight: var(--font-bold);
          border-radius: var(--radius-full);
          padding: 0 var(--space-1);
        }
        .close-btn {
          width: 40px; height: 40px;
          display: flex; align-items: center; justify-content: center;
          background: var(--color-neutral-50);
          border: none; border-radius: var(--radius-md);
          cursor: pointer;
          transition: background var(--transition-fast), transform var(--transition-fast);
          color: var(--color-text);
        }
        .close-btn:hover { 
          background: var(--color-neutral-100);
          transform: translateY(-1px);
        }
        .close-btn svg { width: 20px; height: 20px; }

        /* Items scroll area */
        .drawer__items {
          flex: 1;
          overflow-y: auto;
          padding: var(--space-5) var(--space-6);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .drawer__items::-webkit-scrollbar { width: 6px; }
        .drawer__items::-webkit-scrollbar-thumb { 
          background: var(--color-neutral-300); 
          border-radius: var(--radius-full); 
        }
        .drawer__items::-webkit-scrollbar-thumb:hover { 
          background: var(--color-neutral-400); 
        }

        /* Empty state */
        .empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: var(--space-4);
          color: var(--color-text-muted);
          text-align: center;
          padding: var(--space-16) var(--space-8);
        }
        .empty__icon { font-size: 4rem; opacity: .35; }
        .empty__title { 
          font-size: var(--text-xl); 
          font-weight: var(--font-semibold); 
          color: var(--color-brand-navy);
          font-family: var(--font-heading);
        }
        .empty__text { 
          font-size: var(--text-sm); 
          line-height: 1.6; 
          max-width: 20ch;
        }
        .empty__cta {
          display: inline-flex;
          align-items: center;
          gap: var(--space-2);
          margin-top: var(--space-2);
          padding: var(--space-3) var(--space-6);
          background: var(--color-primary);
          color: var(--color-neutral-0);
          border-radius: var(--radius-md);
          text-decoration: none;
          font-size: var(--text-sm);
          font-weight: var(--font-semibold);
          transition: background var(--transition-fast), transform var(--transition-fast), box-shadow var(--transition-fast);
        }
        .empty__cta:hover { 
          background: var(--color-primary-hover);
          transform: translateY(-1px);
          box-shadow: var(--shadow-md);
        }

        /* Cart item */
        .cart-item {
          display: flex;
          gap: var(--space-3);
          align-items: flex-start;
          padding: var(--space-4);
          background: var(--color-neutral-0);
          border-radius: var(--radius-lg);
          border: 1px solid var(--color-border-light);
          transition: box-shadow var(--transition-fast), border-color var(--transition-fast);
        }
        .cart-item:hover {
          box-shadow: var(--shadow-sm);
          border-color: var(--color-neutral-300);
        }
        .item-img {
          width: 80px;
          height: 80px;
          object-fit: contain;
          background: var(--color-neutral-50);
          border-radius: var(--radius-md);
          flex-shrink: 0;
          padding: var(--space-2);
          border: 1px solid var(--color-border-light);
        }
        .item-img-placeholder {
          width: 80px;
          height: 80px;
          background: var(--color-neutral-100);
          border-radius: var(--radius-md);
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 2rem;
          border: 1px solid var(--color-border-light);
        }
        .item-body { flex: 1; min-width: 0; }
        .item-name {
          font-size: var(--text-sm);
          font-weight: var(--font-semibold);
          color: var(--color-text);
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          margin-bottom: var(--space-1);
        }
        .item-sku { 
          font-size: var(--text-xs); 
          color: var(--color-text-muted); 
          margin-bottom: var(--space-2); 
        }
        .item-controls {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--space-2);
        }
        .qty-ctrl {
          display: flex;
          align-items: center;
          gap: 0;
          background: var(--color-neutral-50);
          border: 1.5px solid var(--color-border);
          border-radius: var(--radius-md);
          overflow: hidden;
        }
        .qty-btn {
          width: 32px; height: 32px;
          display: flex; align-items: center; justify-content: center;
          background: transparent;
          border: none;
          cursor: pointer;
          font-size: var(--text-lg);
          color: var(--color-text);
          font-weight: var(--font-semibold);
          transition: background var(--transition-fast), color var(--transition-fast);
        }
        .qty-btn:hover { 
          background: var(--color-neutral-100); 
          color: var(--color-primary);
        }
        .qty-val { 
          font-size: var(--text-sm); 
          font-weight: var(--font-semibold); 
          min-width: 28px; 
          text-align: center;
          border-left: 1px solid var(--color-border);
          border-right: 1px solid var(--color-border);
        }
        .item-price { 
          font-size: var(--text-base); 
          font-weight: var(--font-bold); 
          color: var(--color-brand-navy); 
        }
        .remove-btn {
          width: 32px; height: 32px;
          display: flex; align-items: center; justify-content: center;
          background: transparent;
          border: none;
          cursor: pointer;
          color: var(--color-text-muted);
          border-radius: var(--radius-sm);
          transition: color var(--transition-fast), background var(--transition-fast);
        }
        .remove-btn:hover { 
          color: var(--color-error-muted); 
          background: color-mix(in srgb, var(--color-error) 10%, transparent); 
        }
        .remove-btn svg { width: 16px; height: 16px; }

        /* Footer */
        .drawer__foot {
          border-top: 1px solid var(--color-border-light);
          padding: var(--space-5) var(--space-6);
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
          background: var(--color-brand-off-white);
        }
        .summary-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: var(--text-sm);
          color: var(--color-text-secondary);
        }
        .summary-row--total {
          font-size: var(--text-xl);
          font-weight: var(--font-bold);
          color: var(--color-brand-navy);
          padding-top: var(--space-3);
          border-top: 1px solid var(--color-border);
        }
        .footer-btns {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .checkout-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-2);
          padding: var(--space-4) var(--space-5);
          background: var(--color-primary);
          color: var(--color-neutral-0);
          border: none;
          border-radius: var(--radius-md);
          font-family: inherit;
          font-size: var(--text-base);
          font-weight: var(--font-semibold);
          cursor: pointer;
          text-decoration: none;
          transition: background var(--transition-fast), transform var(--transition-fast), box-shadow var(--transition-fast);
          white-space: nowrap;
        }
        .checkout-btn:hover { 
          background: var(--color-primary-hover);
          transform: translateY(-1px);
          box-shadow: 0 4px 16px color-mix(in srgb, var(--color-primary) 28%, transparent);
        }
        .viewcart-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: var(--space-3) var(--space-5);
          background: transparent;
          color: var(--color-text);
          border: none;
          border-radius: var(--radius-md);
          font-family: inherit;
          font-size: var(--text-sm);
          font-weight: var(--font-medium);
          cursor: pointer;
          text-decoration: none;
          transition: background var(--transition-fast), color var(--transition-fast);
          white-space: nowrap;
        }
        .viewcart-btn:hover { 
          background: var(--color-neutral-100); 
          color: var(--color-primary);
        }

        .promo-row {
          display: flex;
          gap: var(--space-2);
        }
        .promo-input {
          flex: 1;
          padding: var(--space-2) var(--space-3);
          font-family: inherit;
          font-size: var(--text-sm);
          border: 1.5px solid var(--color-border);
          border-radius: var(--radius-md);
          outline: none;
          transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
          background: var(--color-neutral-0);
        }
        .promo-input:focus { 
          border-color: var(--color-primary); 
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 10%, transparent);
        }
        .promo-apply {
          padding: var(--space-2) var(--space-4);
          background: var(--color-brand-gold);
          color: var(--color-neutral-0);
          border: none;
          border-radius: var(--radius-md);
          font-family: inherit;
          font-size: var(--text-sm);
          font-weight: var(--font-semibold);
          cursor: pointer;
          white-space: nowrap;
          transition: background var(--transition-fast), transform var(--transition-fast);
        }
        .promo-apply:hover { 
          background: var(--color-brand-gold-light);
          transform: translateY(-1px);
        }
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
