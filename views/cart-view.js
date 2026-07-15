import { cartStore } from '../components/api.js';
import { navigate } from '../components/spa-router.js';
import { formatCurrency } from '../utils/currency.js';

export async function mountCart(outlet) {
  document.title = 'Your Cart — StoreFront';

  function renderPromoMessage() {
    const el = outlet.querySelector('#promoMessage');
    if (!el) return;
    if (cartStore.promo?.code) {
      el.innerHTML = `<span class="text-green">Promo <strong>${cartStore.promo.code}</strong> applied (${formatCurrency(cartStore.discount)} off)</span>`;
    } else if (el.dataset.error) {
      el.innerHTML = `<span class="text-red">${el.dataset.error}</span>`;
    } else {
      el.innerHTML = '';
    }
  }

  function render() {
    const items = cartStore.items;
    const count = cartStore.count;
    const subtotal = cartStore.subtotal;
    const discount = cartStore.discount;
    const total = cartStore.total;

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
          <a href="/products" class="btn btn-primary btn-lg" data-spa>Start Shopping</a>
        </div>` : `
        <div class="card shadow-sm mb-5 p-4">
          ${items.map((item) => {
            const img = item.image || 'uikit-images/product-basic/1.png';
            const itemTotal = item.price * item.quantity;
            const maxQty = Math.max(1, item.stockQuantity ?? 10);
            return `
          <article class="d-flex max-sm:flex-wrap gap-2 mb-5 pb-5 border-bottom">
            <div class="mr-2 flex-shrink-0 w-25 h-25 bg-neutral-200 rounded overflow-hidden">
              <img src="${img}" class="h-full rounded" style="width:100%;object-fit:contain;" alt="${item.name}">
            </div>
            <div class="flex flex-grow py-1">
              <h5 class="mb-1 font-medium text-lg">${item.name}</h5>
              <p class="text-secondary" style="font-size:13px;">Unit price: ${formatCurrency(item.price, item.currency)}</p>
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
            <li class="d-flex justify-content-between mb-2"><label>${count} items:</label><var>${formatCurrency(subtotal)}</var></li>
            ${discount > 0 ? `<li class="d-flex justify-content-between mb-2 text-green"><label>Promo discount:</label><var>-${formatCurrency(discount)}</var></li>` : ''}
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
            <a href="/products" class="text-primary text-decoration-none" style="font-size:13px;" data-spa>← Continue shopping</a>
          </div>
        </div>
      </aside>
    </div>
  </div>
</section>`;

    renderPromoMessage();

    outlet.querySelectorAll('.qty-select').forEach((sel) => {
      sel.addEventListener('change', () => {
        cartStore.updateQty(sel.dataset.id, parseInt(sel.value, 10));
        render();
      });
    });
    outlet.querySelectorAll('.remove-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        cartStore.remove(btn.dataset.id);
        render();
      });
    });
    outlet.querySelector('#clearCartBtn')?.addEventListener('click', () => {
      if (confirm('Remove all items from cart?')) {
        cartStore.clear();
        render();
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
        render();
        return;
      }
      try {
        await cartStore.applyPromo(code);
        msg.dataset.error = '';
        render();
        window.dispatchEvent(new CustomEvent('toast:show', {
          detail: { message: `Promo ${cartStore.promo.code} applied`, type: 'success' },
        }));
      } catch (err) {
        cartStore.clearPromo();
        msg.dataset.error = err.message || 'Invalid promo code';
        renderPromoMessage();
      }
    });
  }

  render();
}
