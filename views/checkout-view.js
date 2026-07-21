import { cartStore, api } from '../components/api.js';
import { navigate, Routes } from '../utils/routing/navigation.js';
import { formatCurrency } from '../utils/currency.js';
import { renderCheckoutTotalsHtml, previewTotal } from '../utils/checkout-totals.js';

export async function mountCheckout(outlet) {
  document.title = 'Checkout — StoreFront';

  const items = cartStore.items;
  if (items.length === 0) {
    outlet.innerHTML = `
<div class="container py-10 text-center">
  <div style="font-size:4rem;margin-bottom:1rem;">🛒</div>
  <h3 class="mb-4">Nothing to checkout</h3>
  <p class="text-secondary mb-6">Your cart is empty. Add some products first.</p>
  <a href="${Routes.products()}" class="btn btn-primary btn-lg" data-spa>Shop Now</a>
</div>`;
    return;
  }

    try {
      await cartStore.refreshPricingPreview();
    } catch (err) {
      console.error('[checkout] pricing preview failed:', err);
    }

    const preview = cartStore.pricingPreview;
    const total = previewTotal(preview);

  outlet.innerHTML = `
<section class="overflow-hidden">
  <div class="container">
    <div class="row">
      <main class="md:col-7">
        <div class="py-10 md:mr-10">
          <form id="checkoutForm">
            <article class="mb-5">
              <h4 class="mb-5 text-xl">Contact information</h4>
              <fieldset class="row gap-3 mb-6">
                <div class="sm:col-6 mb-3">
                  <label class="form-label">Full name *</label>
                  <input type="text" class="form-control" name="fullName" placeholder="Your full name" required>
                </div>
                <div class="sm:col-6 mb-3">
                  <label class="form-label">Phone *</label>
                  <input type="tel" class="form-control" name="phone" placeholder="+92 300 0000000" required>
                </div>
                <div class="sm:col-6 mb-3">
                  <label class="form-label">Email <span class="text-muted">(optional)</span></label>
                  <input type="email" class="form-control" name="email" placeholder="your@email.com">
                </div>
              </fieldset>
              <hr>
            </article>

            <article class="mb-5">
              <h4 class="mb-5 text-xl">Shipping address</h4>
              <fieldset class="row gap-3 mb-4">
                <div class="lg:col-4 mb-3">
                  <label class="form-label">Country *</label>
                  <select class="form-select" name="country" required>
                    <option value="PK" selected>Pakistan</option>
                  </select>
                </div>
                <div class="lg:col-4 sm:col-6 mb-3">
                  <label class="form-label">City *</label>
                  <input type="text" class="form-control" name="city" placeholder="e.g. Karachi" required>
                </div>
                <div class="lg:col-4 sm:col-6 mb-3">
                  <label class="form-label">Postal code</label>
                  <input type="text" class="form-control" name="postalCode" placeholder="75000">
                </div>
                <div class="col-12 mb-3">
                  <label class="form-label">Address *</label>
                  <input type="text" class="form-control" name="address" placeholder="Street, area, district" required>
                </div>
                <div class="col-12 mb-3">
                  <label class="form-label">Additional notes</label>
                  <textarea class="form-control" name="notes" rows="3" placeholder="Delivery instructions…"></textarea>
                </div>
              </fieldset>
            </article>

            <article class="mb-5">
              <h4 class="mb-5 text-xl">Payment method</h4>
              <p class="text-secondary mb-3">Cash on delivery is available for this order.</p>
              <input type="hidden" name="payment" value="cod">
            </article>

            <div id="checkoutError" class="alert alert-danger mb-4" style="display:none;"></div>

            <hr class="my-6">
            <div class="d-flex justify-content-between">
              <a href="${Routes.cart()}" class="btn btn-default btn-lg" data-spa>← Back to Cart</a>
              <button type="submit" class="btn btn-primary btn-lg" id="placeOrderBtn">Place Order →</button>
            </div>
          </form>
        </div>
      </main>

      <aside class="md:col-5">
        <div class="p-5 md:p-10 bg-neutral-50 h-full border-left">
          <p class="font-medium mb-6">Order summary</p>
          ${items.map((item) => {
            const img = item.image || 'uikit-images/product-basic/1.png';
            return `
            <figure class="d-flex gap-2 mb-4">
              <div class="p-0 flex-none border bg-neutral-300 rounded overflow-hidden w-20 h-20">
                <img src="${img}" width="80" alt="${item.name}" style="object-fit:contain;height:100%;width:100%;">
              </div>
              <figcaption class="p-0 flex-grow">
                <p style="font-size:13px;">${item.name}</p>
                <p class="text-secondary" style="font-size:12px;">Qty: ${item.quantity}</p>
              </figcaption>
              <div class="text-right"><var>${formatCurrency(item.price * item.quantity, item.currency)}</var></div>
            </figure>`;
          }).join('')}
          <hr class="my-6">
          <ul class="text-secondary">
            ${renderCheckoutTotalsHtml(preview)}
          </ul>
          <hr>
          <dl class="d-flex justify-content-between">
            <dt>Total:</dt>
            <dd class="font-semibold text-xl">${formatCurrency(total)}</dd>
          </dl>
        </div>
      </aside>
    </div>
  </div>
</section>`;

  outlet.querySelector('#checkoutForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = outlet.querySelector('#placeOrderBtn');
    const errEl = outlet.querySelector('#checkoutError');
    btn.disabled = true;
    btn.textContent = 'Placing order…';
    errEl.style.display = 'none';

    const fd = new FormData(e.target);
    const city = fd.get('city');
    const country = fd.get('country');
    const addressLine = fd.get('address');

    const orderPayload = {
      customerName: fd.get('fullName'),
      phone: fd.get('phone'),
      email: fd.get('email') || undefined,
      address: addressLine,
      city,
      country,
      postalCode: fd.get('postalCode') || undefined,
      notes: fd.get('notes') || undefined,
      deliveryType: 'standard',
      paymentMethod: 'cod',
      promoCode: cartStore.promo?.code || undefined,
      items: items.map((i) => ({
        productId: i.id,
        variantId: i.variantId || undefined,
        quantity: i.quantity,
      })),
    };

    try {
      await cartStore.refreshPricingPreview();
      const latestPreview = cartStore.pricingPreview;
      const expectedTotal = previewTotal(latestPreview);

      const created = await api.orders.create({
        ...orderPayload,
        expectedTotal,
      });
      const confirmedTotal = Number(created.totalAmount ?? created.total_amount ?? expectedTotal);
      localStorage.setItem('StoreFront_last_order', JSON.stringify({
        orderId: created.orderNumber || created.order_number,
        id: created.id,
        customerName: orderPayload.customerName,
        totalAmount: confirmedTotal,
        currencyCode: created.currencyCode || created.currency_code,
        pricing: cartStore.pricingPreview,
        paymentMethod: 'cod',
        address: `${addressLine}, ${city}, ${country}`,
        createdAt: created.createdAt || created.created_at || new Date().toISOString(),
      }));
      cartStore.clear();
      navigate('confirmation');
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Place Order →';
      errEl.style.display = 'block';

      if (err.status === 409) {
        try {
          await cartStore.refreshPricingPreview();
        } catch {
          /* ignore preview refresh failure */
        }
        errEl.textContent = err.message || 'Order has changed, please review your cart and try again.';
        navigate('cart');
        return;
      }

      errEl.textContent = err.message || 'Could not place order. Please review your cart and try again.';
    }
  });
}
