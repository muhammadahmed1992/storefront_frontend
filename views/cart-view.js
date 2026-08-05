import { cartStore } from '../components/api.js';
import { navigate, Routes } from '../utils/routing/navigation.js';
import { formatCurrency } from '../utils/currency.js';
import { renderCheckoutTotalsHtml, previewTotal } from '../utils/checkout-totals.js';
import { mapVariantPricing, pricingHtml } from '../utils/storefront-catalog.js';
import { updatePageSeo, staticPageMetaDescription } from '../utils/page-seo.js';

export async function mountCart(outlet) {
  updatePageSeo({
    title: 'Your Cart — StoreFront',
    description: staticPageMetaDescription('Your Cart'),
  });

  function renderPromoMessage() {
    const el = outlet.querySelector('#promoMessage');
    if (!el) return;
    const preview = cartStore.pricingPreview;
    if (preview?.discountSource === 'promo' && preview.appliedPromoCode) {
      el.innerHTML = `<span class="text-green">Promo <strong>${preview.appliedPromoCode}</strong> applied (${formatCurrency(preview.promoDiscount)} off)</span>`;
    } else if (el.dataset.error) {
      el.innerHTML = `<span class="text-red">${el.dataset.error}</span>`;
    } else {
      el.innerHTML = '';
    }
  }

  async function render() {
    if (cartStore.items.length) {
      try {
        await cartStore.refreshPricingPreview();
      } catch (err) {
        console.error('[cart] pricing preview failed:', err);
      }
    }

    const items = cartStore.items;
    const count = cartStore.count;
    const preview = cartStore.pricingPreview;
    const total = previewTotal(preview);

    outlet.innerHTML = `
<section class="py-8">
  <div class="container">
    <header>
      <h2 class="text-3xl">Your cart</h2>
      <p class="text-secondary">${count} ${count === 1 ? 'product' : 'products'} in your cart</p>
    </header>
  </div>
</section>

<section class="pb-8">
  <div class="container">
    <div class="row gap-8">
      <main class="md:col-8">
        ${items.length === 0 ? `
        <div style="background: var(--color-neutral-0); border: 1px solid var(--color-border-light); border-radius: var(--radius-xl); padding: var(--space-16) var(--space-10); text-align: center; box-shadow: var(--shadow-sm);">
          <div style="font-size: 4rem; margin-bottom: var(--space-4); opacity: 0.35;">🛒</div>
          <h2 style="font-family: var(--font-heading); font-size: var(--text-2xl); font-weight: var(--font-semibold); color: var(--color-brand-navy); margin: 0 0 var(--space-3);">Your cart is empty</h2>
          <p style="font-size: var(--text-base); color: var(--color-text-secondary); margin: 0 0 var(--space-6); max-width: 32ch; margin-left: auto; margin-right: auto;">Looks like you haven't added any products yet.</p>
          <a href="${Routes.products()}" class="btn btn-primary" style="padding: var(--space-4) var(--space-8); font-size: var(--text-base); border-radius: var(--radius-md);" data-spa>Start Shopping</a>
        </div>` : `
        <div style="display: flex; flex-direction: column; gap: var(--space-4);">
          ${items.map((item) => {
            const img = item.image || 'uikit-images/product-basic/1.png';
            const itemTotal = item.price * item.quantity;
            const maxQty = Math.max(1, item.stockQuantity ?? 10);
            const linePricing = mapVariantPricing(
              { price: item.referencePrice ?? item.price, finalPrice: item.price, discountPercent: item.discountPercent },
              { showMrp: item.showMrp },
            );
            return `
          <article style="display: flex; gap: var(--space-4); align-items: start; padding: var(--space-5); background: var(--color-neutral-0); border: 1px solid var(--color-border-light); border-radius: var(--radius-lg); transition: box-shadow var(--transition-fast), border-color var(--transition-fast);" class="cart-page-item">
            <div style="flex-shrink: 0; width: 120px; height: 120px; background: var(--color-neutral-50); border-radius: var(--radius-md); overflow: hidden; border: 1px solid var(--color-border-light);">
              <img src="${img}" style="width: 100%; height: 100%; object-fit: contain; padding: var(--space-2);" alt="${item.name}">
            </div>
            <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--space-2);">
              <h3 style="font-size: var(--text-lg); font-weight: var(--font-semibold); color: var(--color-text); margin: 0; line-height: 1.3;">${item.name}</h3>
              <p style="font-size: var(--text-sm); color: var(--color-text-secondary); margin: 0;">Unit: ${pricingHtml(linePricing, item.currency)}</p>
              <div style="display: flex; align-items: center; gap: var(--space-3); margin-top: auto;">
                <select class="form-select qty-select" data-id="${item.itemId}" style="width: auto; min-height: 2.5rem; padding: var(--space-2) var(--space-3); font-size: var(--text-sm); border-radius: var(--radius-md);">
                  ${Array.from({ length: Math.min(maxQty, 20) }, (_, i) => i + 1).map((n) =>
                    `<option value="${n}" ${n === item.quantity ? 'selected' : ''}>Qty: ${n}</option>`,
                  ).join('')}
                </select>
                <button class="btn remove-btn" data-id="${item.itemId}" aria-label="Remove" style="display: inline-flex; align-items: center; gap: var(--space-1); padding: var(--space-2) var(--space-3); font-size: var(--text-sm); border: none; background: transparent; color: var(--color-text-muted); border-radius: var(--radius-md); cursor: pointer; transition: background var(--transition-fast), color var(--transition-fast);">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                  Remove
                </button>
              </div>
            </div>
            <div style="text-align: right; flex-shrink: 0;">
              <p style="font-size: var(--text-xl); font-weight: var(--font-bold); color: var(--color-brand-navy); margin: 0;">${formatCurrency(itemTotal, item.currency)}</p>
            </div>
          </article>`;
          }).join('')}
          <div style="text-align: right; padding-top: var(--space-2);"><button class="btn btn-neutral" id="clearCartBtn" style="font-size: var(--text-sm); padding: var(--space-2) var(--space-4); border-radius: var(--radius-md);">Clear Cart</button></div>
        </div>`}
      </main>

      <aside class="md:col-4" style="position: sticky; top: calc(var(--header-height) + var(--space-6)); align-self: start;">
        <div style="padding: var(--space-6); background: var(--color-neutral-0); border: 1px solid var(--color-border-light); border-radius: var(--radius-xl); box-shadow: var(--shadow-md);">
          <h3 style="font-family: var(--font-heading); font-size: var(--text-xl); font-weight: var(--font-semibold); color: var(--color-brand-navy); margin: 0 0 var(--space-5);">Order Summary</h3>
          
          <form style="display: flex; gap: var(--space-2); margin-bottom: var(--space-4);" id="promoForm">
            <input type="text" class="form-control" placeholder="Promo code" id="promoInput" value="${cartStore.promo?.code || ''}" style="flex: 1; padding: var(--space-2) var(--space-3); font-size: var(--text-sm); border-radius: var(--radius-md); border: 1.5px solid var(--color-border);">
            <button class="btn btn-default" type="submit" style="padding: var(--space-2) var(--space-4); font-size: var(--text-sm); border-radius: var(--radius-md);">Apply</button>
          </form>
          <div id="promoMessage" style="font-size: var(--text-xs); margin-bottom: var(--space-4); min-height: 1.25rem;"></div>
          
          <ul style="list-style: none; padding: 0; margin: 0 0 var(--space-4); display: flex; flex-direction: column; gap: var(--space-2);">
            ${renderCheckoutTotalsHtml(preview)}
          </ul>
          
          <hr style="border: none; border-top: 1px solid var(--color-border); margin: var(--space-4) 0;">
          
          <dl style="display: flex; justify-content: space-between; align-items: center; margin: 0 0 var(--space-5);">
            <dt style="font-size: var(--text-lg); font-weight: var(--font-semibold); color: var(--color-text);">Total</dt>
            <dd style="font-size: var(--text-2xl); font-weight: var(--font-bold); color: var(--color-brand-navy); margin: 0;">${formatCurrency(total)}</dd>
          </dl>
          
          <button class="btn btn-primary checkout-btn" ${items.length === 0 ? 'disabled' : ''} style="width: 100%; padding: var(--space-4); font-size: var(--text-base); font-weight: var(--font-semibold); border-radius: var(--radius-md); margin-bottom: var(--space-3);">Proceed to Checkout</button>
          
          <div style="text-align: center;">
            <a href="${Routes.products()}" class="text-primary text-decoration-none" style="font-size: var(--text-sm); font-weight: var(--font-medium);" data-spa>← Continue Shopping</a>
          </div>
        </div>
      </aside>
    </div>
  </div>
</section>`;

    renderPromoMessage();

    outlet.querySelectorAll('.qty-select').forEach((sel) => {
      sel.addEventListener('change', async () => {
        cartStore.updateQty(sel.dataset.id, parseInt(sel.value, 10));
        await render();
      });
    });
    outlet.querySelectorAll('.remove-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        cartStore.remove(btn.dataset.id);
        await render();
      });
    });
    outlet.querySelector('#clearCartBtn')?.addEventListener('click', async () => {
      if (confirm('Remove all items from cart?')) {
        cartStore.clear();
        await render();
      }
    });
    outlet.querySelector('.checkout-btn')?.addEventListener('click', () => navigate('checkout'));
    outlet.querySelector('#promoForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = outlet.querySelector('#promoInput')?.value.trim();
      const msg = outlet.querySelector('#promoMessage');
      if (!code) {
        cartStore.clearPromo();
        msg.dataset.error = '';
        await render();
        return;
      }
      try {
        await cartStore.applyPromo(code);
        msg.dataset.error = '';
        await render();
        window.dispatchEvent(new CustomEvent('toast:show', {
          detail: { message: 'Discount updated', type: 'success' },
        }));
      } catch (err) {
        cartStore.clearPromo();
        msg.dataset.error = err.message || 'Invalid promo code';
        await render();
        renderPromoMessage();
      }
    });
  }

  await render();
}
