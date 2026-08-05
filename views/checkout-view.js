import { cartStore, api } from '../components/api.js';
import { navigate, Routes } from '../utils/routing/navigation.js';
import { formatCurrency } from '../utils/currency.js';
import { renderCheckoutTotalsHtml, previewTotal } from '../utils/checkout-totals.js';
import { getAuthUser, displayName, isAuthenticated, setAuthRedirect } from '../utils/auth.js';
import { updatePageSeo, staticPageMetaDescription } from '../utils/page-seo.js';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function mountCheckout(outlet) {
  updatePageSeo({
    title: 'Checkout — StoreFront',
    description: staticPageMetaDescription('Checkout'),
  });

  const user = getAuthUser();
  if (!isAuthenticated()) {
    setAuthRedirect(Routes.checkout());
    navigate('login');
    return;
  }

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
  const accountName = displayName(user);
  const accountEmail = user.email || '—';
  const defaultPhone = user.phone || '';

  outlet.innerHTML = `
<section class="overflow-hidden">
  <div class="container">
    <div class="row">
      <main class="md:col-7">
        <div class="py-10 md:mr-10">
          <form id="checkoutForm" style="display: flex; flex-direction: column; gap: var(--space-6);">
            <article style="background: var(--color-neutral-0); border: 1px solid var(--color-border-light); border-radius: var(--radius-lg); padding: var(--space-6); box-shadow: var(--shadow-sm);">
              <h2 style="font-family: var(--font-heading); font-size: var(--text-xl); font-weight: var(--font-semibold); color: var(--color-brand-navy); margin: 0 0 var(--space-5);">Your Account</h2>
              <dl style="display: grid; grid-template-columns: auto 1fr; gap: 8px 16px; margin: 0; font-size: var(--text-sm);">
                <dt style="color: var(--color-text-secondary);">Name</dt>
                <dd style="margin: 0; font-weight: var(--font-medium);">${esc(accountName)}</dd>
                <dt style="color: var(--color-text-secondary);">Email</dt>
                <dd style="margin: 0;">${esc(accountEmail)}</dd>
              </dl>
            </article>

            <article style="background: var(--color-neutral-0); border: 1px solid var(--color-border-light); border-radius: var(--radius-lg); padding: var(--space-6); box-shadow: var(--shadow-sm);">
              <h2 style="font-family: var(--font-heading); font-size: var(--text-xl); font-weight: var(--font-semibold); color: var(--color-brand-navy); margin: 0 0 var(--space-5);">Shipping Address</h2>
              <fieldset class="row gap-3" style="border: none; padding: 0; margin: 0;">
                <div class="lg:col-4" style="margin-bottom: var(--space-4);">
                  <label class="form-label" style="display: block; font-size: var(--text-sm); font-weight: var(--font-medium); color: var(--color-text); margin-bottom: var(--space-2);">Country *</label>
                  <select class="form-select" name="country" required style="width: 100%; padding: var(--space-3); font-size: var(--text-base); border: 1.5px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-neutral-0);">
                    <option value="PK" selected>Pakistan</option>
                  </select>
                </div>
                <div class="lg:col-4 sm:col-6" style="margin-bottom: var(--space-4);">
                  <label class="form-label" style="display: block; font-size: var(--text-sm); font-weight: var(--font-medium); color: var(--color-text); margin-bottom: var(--space-2);">City *</label>
                  <input type="text" class="form-control" name="city" placeholder="e.g. Karachi" required style="width: 100%; padding: var(--space-3); font-size: var(--text-base); border: 1.5px solid var(--color-border); border-radius: var(--radius-md);">
                </div>
                <div class="lg:col-4 sm:col-6" style="margin-bottom: var(--space-4);">
                  <label class="form-label" style="display: block; font-size: var(--text-sm); font-weight: var(--font-medium); color: var(--color-text); margin-bottom: var(--space-2);">Postal Code</label>
                  <input type="text" class="form-control" name="postalCode" placeholder="75000" style="width: 100%; padding: var(--space-3); font-size: var(--text-base); border: 1.5px solid var(--color-border); border-radius: var(--radius-md);">
                </div>
                <div class="col-12" style="margin-bottom: var(--space-4);">
                  <label class="form-label" style="display: block; font-size: var(--text-sm); font-weight: var(--font-medium); color: var(--color-text); margin-bottom: var(--space-2);">Address *</label>
                  <input type="text" class="form-control" name="address" placeholder="Street, area, district" required style="width: 100%; padding: var(--space-3); font-size: var(--text-base); border: 1.5px solid var(--color-border); border-radius: var(--radius-md);">
                </div>
                <div class="col-12" style="margin-bottom: var(--space-4);">
                  <label class="form-label" style="display: block; font-size: var(--text-sm); font-weight: var(--font-medium); color: var(--color-text); margin-bottom: var(--space-2);">Phone *</label>
                  <input type="tel" class="form-control" name="phone" placeholder="+92 300 0000000" value="${esc(defaultPhone)}" required style="width: 100%; padding: var(--space-3); font-size: var(--text-base); border: 1.5px solid var(--color-border); border-radius: var(--radius-md);">
                  <p style="margin: var(--space-2) 0 0; font-size: var(--text-xs); color: var(--color-text-muted);">Delivery contact number for this order.</p>
                </div>
                <div class="col-12" style="margin-bottom: 0;">
                  <label class="form-label" style="display: block; font-size: var(--text-sm); font-weight: var(--font-medium); color: var(--color-text); margin-bottom: var(--space-2);">Additional Notes</label>
                  <textarea class="form-control" name="notes" rows="3" placeholder="Delivery instructions…" style="width: 100%; padding: var(--space-3); font-size: var(--text-base); border: 1.5px solid var(--color-border); border-radius: var(--radius-md); resize: vertical; font-family: inherit;"></textarea>
                </div>
              </fieldset>
            </article>

            <article style="background: var(--color-neutral-0); border: 1px solid var(--color-border-light); border-radius: var(--radius-lg); padding: var(--space-6); box-shadow: var(--shadow-sm);">
              <h2 style="font-family: var(--font-heading); font-size: var(--text-xl); font-weight: var(--font-semibold); color: var(--color-brand-navy); margin: 0 0 var(--space-3);">Payment Method</h2>
              <p style="font-size: var(--text-base); color: var(--color-text-secondary); margin: 0;">Cash on delivery is available for this order.</p>
              <input type="hidden" name="payment" value="cod">
            </article>

            <div id="checkoutError" class="alert alert-danger" style="display: none; padding: var(--space-4); background: color-mix(in srgb, var(--color-error) 10%, transparent); border: 1px solid var(--color-error); border-radius: var(--radius-md); color: var(--color-error-dark);"></div>

            <div style="display: flex; justify-content: space-between; align-items: center; gap: var(--space-3); flex-wrap: wrap;">
              <a href="${Routes.cart()}" class="btn btn-default" data-spa style="padding: var(--space-4) var(--space-6); font-size: var(--text-base); border-radius: var(--radius-md);">← Back to Cart</a>
              <button type="submit" class="btn btn-primary" id="placeOrderBtn" style="padding: var(--space-4) var(--space-8); font-size: var(--text-base); font-weight: var(--font-semibold); border-radius: var(--radius-md);">Place Order</button>
            </div>
          </form>
      </main>

      <aside class="md:col-5" style="position: sticky; top: calc(var(--header-height) + var(--space-6)); align-self: start;">
        <div style="padding: var(--space-6); background: var(--color-neutral-0); border: 1px solid var(--color-border-light); border-radius: var(--radius-xl); box-shadow: var(--shadow-md);">
          <h3 style="font-family: var(--font-heading); font-size: var(--text-xl); font-weight: var(--font-semibold); color: var(--color-brand-navy); margin: 0 0 var(--space-6);">Order Summary</h3>
          
          <div style="display: flex; flex-direction: column; gap: var(--space-4); margin-bottom: var(--space-6);">
          ${items.map((item) => {
            const img = item.image || 'uikit-images/product-basic/1.png';
            return `
            <figure style="display: flex; gap: var(--space-3); align-items: start; margin: 0;">
              <div style="flex-shrink: 0; width: 64px; height: 64px; background: var(--color-neutral-50); border: 1px solid var(--color-border-light); border-radius: var(--radius-md); overflow: hidden;">
                <img src="${img}" width="64" alt="${esc(item.name)}" style="object-fit: contain; height: 100%; width: 100%; padding: var(--space-1);">
              </div>
              <figcaption style="flex: 1; min-width: 0;">
                <p style="font-size: var(--text-sm); font-weight: var(--font-medium); color: var(--color-text); margin: 0 0 var(--space-1); line-height: 1.3;">${esc(item.name)}</p>
                <p style="font-size: var(--text-xs); color: var(--color-text-secondary); margin: 0;">Qty: ${item.quantity}</p>
              </figcaption>
              <div style="text-align: right; flex-shrink: 0;"><var style="font-size: var(--text-base); font-weight: var(--font-semibold); color: var(--color-brand-navy); font-style: normal;">${formatCurrency(item.price * item.quantity, item.currency)}</var></div>
            </figure>`;
          }).join('')}
          </div>
          
          <hr style="border: none; border-top: 1px solid var(--color-border); margin: 0 0 var(--space-4);">
          
          <ul style="list-style: none; padding: 0; margin: 0 0 var(--space-4); display: flex; flex-direction: column; gap: var(--space-2); color: var(--color-text-secondary);">
            ${renderCheckoutTotalsHtml(preview)}
          </ul>
          
          <hr style="border: none; border-top: 1px solid var(--color-border); margin: 0 0 var(--space-4);">
          
          <dl style="display: flex; justify-content: space-between; align-items: center; margin: 0;">
            <dt style="font-size: var(--text-lg); font-weight: var(--font-semibold); color: var(--color-text);">Total</dt>
            <dd style="font-size: var(--text-2xl); font-weight: var(--font-bold); color: var(--color-brand-navy); margin: 0;">${formatCurrency(total)}</dd>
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
    const phone = String(fd.get('phone') || '').trim();

    const orderPayload = {
      phone,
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
        customerName: created.customerName || created.customer_name || accountName,
        totalAmount: confirmedTotal,
        currencyCode: created.currencyCode || created.currency_code,
        pricing: cartStore.pricingPreview,
        paymentMethod: 'cod',
        address: `${addressLine}, ${city}, ${country}`,
        phone,
        createdAt: created.createdAt || created.created_at || new Date().toISOString(),
      }));
      cartStore.clear();
      navigate('confirmation');
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Place Order';
      errEl.style.display = 'block';

      if (err.status === 401) {
        setAuthRedirect(Routes.checkout());
        navigate('login');
        return;
      }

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
