import { cartStore } from '../components/api.js';
import { navigate, Routes } from '../utils/routing/navigation.js';
import { formatCurrency } from '../utils/currency.js';
import { renderCheckoutTotalsHtml, previewTotal } from '../utils/checkout-totals.js';
import { mapVariantPricing, pricingHtml } from '../utils/storefront-catalog.js';

export async function mountCart(outlet) {
  document.title = 'Your Cart — StoreFront';

  function renderPromoMessage() {
    const el = outlet.querySelector('#promoMessage');
    if (!el) return;
    const preview = cartStore.pricingPreview;
    if (preview?.discountSource === 'campaign' && preview.campaignDiscount > 0) {
      el.innerHTML = `<span class="text-green">Campaign <strong>${preview.appliedCampaignTitle || 'discount'}</strong> applied (${formatCurrency(preview.campaignDiscount)} off)</span>`;
    } else if (preview?.discountSource === 'promo' && preview.appliedPromoCode) {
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
        <div class="card p-10 text-center">
          <div style="font-size:4rem;margin-bottom:1rem;">🛒</div>
          <h4 class="mb-4">Your cart is empty</h4>
          <p class="text-secondary mb-6">Looks like you haven't added any products yet.</p>
          <a href="${Routes.products()}" class="btn btn-primary btn-lg" data-spa>Start Shopping</a>
        </div>` : `
        <div class="card shadow-sm mb-5 p-4">
          ${items.map((item) => {
            const img = item.image || 'uikit-images/product-basic/1.png';
            const itemTotal = item.price * item.quantity;
            const maxQty = Math.max(1, item.stockQuantity ?? 10);
            const linePricing = mapVariantPricing(
              { price: item.referencePrice ?? item.price, finalPrice: item.price, discountPercent: item.discountPercent },
              { showMrp: item.showMrp },
            );
            return `
          <article class="d-flex max-sm:flex-wrap gap-2 mb-5 pb-5 border-bottom">
            <div class="mr-2 flex-shrink-0 w-25 h-25 bg-neutral-200 rounded overflow-hidden">
              <img src="${img}" class="h-full rounded" style="width:100%;object-fit:contain;" alt="${item.name}">
            </div>
            <div class="flex flex-grow py-1">
              <h5 class="mb-1 font-medium text-lg">${item.name}</h5>
              <p class="text-secondary" style="font-size:13px;">Unit: ${pricingHtml(linePricing, item.currency || 'PKR')}</p>
            </div>
            <div class="py-1 max-sm:w-full max-sm:d-flex max-sm:align-items-center">
              <p class="sm:mb-4 sm:text-right max-sm:mr-10 max-sm:flex-grow">
                <strong>${formatCurrency(itemTotal, item.currency)}</strong>
              </p>
              <div class="d-flex gap-2">
                <select class="form-select qty-select" data-id="${item.itemId}">
                  ${Array.from({ length: Math.min(maxQty, 20) }, (_, i) => i + 1).map((n) =>
                    `<option value="${n}" ${n === item.quantity ? 'selected' : ''}>Qty: ${n}</option>`,
                  ).join('')}
                </select>
                <button class="btn btn-neutral btn-icon remove-btn" data-id="${item.itemId}" aria-label="Remove">×</button>
              </div>
            </div>
          </article>`;
          }).join('')}
          <p class="text-right"><button class="btn btn-neutral btn-sm" id="clearCartBtn">Remove all</button></p>
        </div>`}
      </main>

      <aside class="md:col-4">
        <div class="p-5 rounded bg-neutral-100">
          <form class="d-flex gap-1 mb-2" id="promoForm">
            <input type="text" class="form-control bg-white" placeholder="Enter promo code" id="promoInput" value="${cartStore.promo?.code || ''}">
            <button class="btn btn-default" type="submit">Apply</button>
          </form>
          <div id="promoMessage" class="mb-4" style="font-size:13px;"></div>
          <ul>
            ${renderCheckoutTotalsHtml(preview)}
          </ul>
          <hr>
          <dl class="d-flex justify-content-between">
            <dt>Total:</dt>
            <dd class="font-semibold text-lg">${formatCurrency(total)}</dd>
          </dl>
          <div class="mt-2">
            <button class="btn btn-lg btn-green w-full checkout-btn" ${items.length === 0 ? 'disabled' : ''}>Go to Checkout →</button>
          </div>
          <div class="mt-4 text-center">
            <a href="${Routes.products()}" class="text-primary text-decoration-none" style="font-size:13px;" data-spa>← Continue shopping</a>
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
