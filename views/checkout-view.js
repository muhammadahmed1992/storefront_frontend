import { cartStore, api } from '../components/api.js';
import { navigate } from '../components/spa-router.js';

export async function mountCheckout(outlet) {
  document.title = 'Checkout — StoreFront';

  const items  = cartStore.items;
  const total  = cartStore.total;
  const shipping = total > 50 ? 0 : 9.00;
  const tax    = +(total * 0.1).toFixed(2);
  const grandTotal = +(total + shipping + tax).toFixed(2);

  if (items.length === 0) {
    outlet.innerHTML = `
<div class="container py-10 text-center">
  <div style="font-size:4rem;margin-bottom:1rem;">🛒</div>
  <h3 class="mb-4">Nothing to checkout</h3>
  <p class="text-secondary mb-6">Your cart is empty. Add some products first.</p>
  <a href="/products" class="btn btn-primary btn-lg" data-spa>Shop Now</a>
</div>`;
    return;
  }

  outlet.innerHTML = `
<section class="overflow-hidden">
  <div class="container">
    <div class="row">

      <!-- Checkout form -->
      <main class="md:col-7">
        <div class="py-10 md:mr-10">

          <form id="checkoutForm">

            <!-- Contact info -->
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
                <div class="sm:col-6 mb-3">
                  <label class="form-label">WhatsApp <span class="text-muted">(optional)</span></label>
                  <input type="tel" class="form-control" name="whatsapp" placeholder="+92 300 0000000">
                </div>
                <div class="col-12">
                  <label class="form-check">
                    <input class="form-check-input" type="checkbox" name="newsletter" checked>
                    <span>Send me weekly offers and updates</span>
                  </label>
                </div>
              </fieldset>
              <hr>
            </article>

            <!-- Shipping address -->
            <article class="mb-5">
              <h4 class="mb-5 text-xl">Shipping address</h4>
              <fieldset class="row gap-3 mb-4">
                <div class="lg:col-4 mb-3">
                  <label class="form-label">Country *</label>
                  <select class="form-select" name="country" required>
                    <option value="">Select country</option>
                    <option value="PK" selected>Pakistan</option>
                    <option value="US">United States</option>
                    <option value="GB">United Kingdom</option>
                    <option value="AE">UAE</option>
                    <option value="SA">Saudi Arabia</option>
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
                <div class="lg:col-8 mb-3">
                  <label class="form-label">Address *</label>
                  <input type="text" class="form-control" name="address" placeholder="Street, area, district" required>
                </div>
                <div class="lg:col-4 mb-3">
                  <label class="form-label">Apartment / Floor</label>
                  <input type="text" class="form-control" name="apartment" placeholder="e.g. Flat 3B">
                </div>
                <div class="col-12 mb-3">
                  <label class="form-label">Additional notes</label>
                  <textarea class="form-control" name="notes" rows="3" placeholder="Delivery instructions, landmarks…"></textarea>
                </div>
              </fieldset>

              <!-- Delivery options -->
              <p class="mb-3 font-semibold">Choose delivery option</p>
              <fieldset class="d-flex max-sm:flex-col flex-row gap-2">
                <label class="card-check d-flex p-3 rounded">
                  <input class="form-check-input" name="delivery" type="radio" value="standard" checked>
                  <div class="ml-1">
                    <span>Standard</span>
                    <p class="d-block mb-0 text-secondary">5-7 business days</p>
                  </div>
                </label>
                <label class="card-check d-flex p-3 rounded">
                  <input class="form-check-input" name="delivery" type="radio" value="express">
                  <div class="ml-1">
                    <span>Express (+$5.00)</span>
                    <p class="d-block mb-0 text-secondary">1-2 business days</p>
                  </div>
                </label>
                <label class="card-check d-flex p-3 rounded">
                  <input class="form-check-input" name="delivery" type="radio" value="pickup">
                  <div class="ml-1">
                    <span>Self pick-up</span>
                    <p class="d-block mb-0 text-secondary">From our store</p>
                  </div>
                </label>
              </fieldset>
            </article>

            <!-- Payment method -->
            <article class="mb-5">
              <h4 class="mb-5 text-xl">Payment method</h4>
              <fieldset class="d-flex max-sm:flex-col flex-row gap-2 mb-4">
                <label class="card-check d-flex p-3 rounded">
                  <input class="form-check-input" name="payment" type="radio" value="cod" checked>
                  <div class="ml-1">
                    <span>Cash on delivery</span>
                    <p class="d-block mb-0 text-secondary">Pay when you receive</p>
                  </div>
                </label>
                <label class="card-check d-flex p-3 rounded">
                  <input class="form-check-input" name="payment" type="radio" value="bank">
                  <div class="ml-1">
                    <span>Bank transfer</span>
                    <p class="d-block mb-0 text-secondary">Details sent by email</p>
                  </div>
                </label>
                <label class="card-check d-flex p-3 rounded">
                  <input class="form-check-input" name="payment" type="radio" value="easypaisa">
                  <div class="ml-1">
                    <span>EasyPaisa / JazzCash</span>
                    <p class="d-block mb-0 text-secondary">Mobile wallet</p>
                  </div>
                </label>
              </fieldset>
            </article>

            <hr class="my-6">
            <div class="d-flex justify-content-between">
              <a href="/cart" class="btn btn-default btn-lg" data-spa>
                ← Back to Cart
              </a>
              <button type="submit" class="btn btn-primary btn-lg" id="placeOrderBtn">
                Place Order →
              </button>
            </div>

          </form>

        </div>
      </main>

      <!-- Order summary sidebar -->
      <aside class="md:col-5">
        <div class="p-5 md:p-10 bg-neutral-50 h-full border-left">
          <p class="font-medium mb-6">Order summary</p>
          <article>
            ${items.map(item => {
              const img = item.image || item.primaryImage || 'uikit-images/product-basic/1.png';
              return `
            <figure class="d-flex gap-2 mb-4">
              <div class="p-0 flex-none border bg-neutral-300 rounded overflow-hidden w-20 h-20">
                <img src="${img}" width="80" alt="${item.name}" style="object-fit:contain;height:100%;width:100%;">
              </div>
              <figcaption class="p-0 flex-grow">
                <p style="font-size:13px;">${item.name}</p>
                <p class="text-secondary" style="font-size:12px;">Qty: ${item.quantity}</p>
              </figcaption>
              <div class="text-right">
                <var class="text-secondary">$${(item.price * item.quantity).toFixed(2)}</var>
              </div>
            </figure>`;
            }).join('')}
          </article>
          <hr class="my-6">
          <ul class="text-secondary">
            <li class="d-flex justify-content-between mb-2"><label>Subtotal:</label><var>$${total.toFixed(2)}</var></li>
            <li class="d-flex justify-content-between mb-2"><label>Shipping:</label><var>${shipping === 0 ? 'Free ✅' : '$'+shipping.toFixed(2)}</var></li>
            <li class="d-flex justify-content-between mb-2"><label>Tax (10%):</label><var>$${tax.toFixed(2)}</var></li>
          </ul>
          <hr>
          <dl class="d-flex justify-content-between">
            <dt>Total:</dt>
            <dd class="font-semibold text-xl">$${grandTotal.toFixed(2)}</dd>
          </dl>
        </div>
      </aside>

    </div>
  </div>
</section>
`;

  /* ── Form submit ─────────────────────────────────────────────── */
  outlet.querySelector('#checkoutForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = outlet.querySelector('#placeOrderBtn');
    btn.disabled = true;
    btn.textContent = 'Placing order…';

    const fd = new FormData(e.target);
    const delivery = fd.get('delivery');
    const extraShipping = delivery === 'express' ? 5 : 0;

    const orderPayload = {
      customerName:  fd.get('fullName'),
      phone:         fd.get('phone'),
      email:         fd.get('email') || undefined,
      address:       `${fd.get('address')}, ${fd.get('city')}, ${fd.get('country')}`,
      postalCode:    fd.get('postalCode') || undefined,
      notes:         fd.get('notes') || undefined,
      deliveryType:  delivery,
      paymentMethod: fd.get('payment'),
      totalAmount:   grandTotal + extraShipping,
      items: items.map(i => ({ productId: i.id, quantity: i.quantity, unitPrice: i.price })),
    };

    try {
      await api.orders.create(orderPayload);
    } catch {
      /* no backend — store order locally */
    }

    const orderId = 'ORD-' + Date.now().toString(36).toUpperCase();
    localStorage.setItem('StoreFront_last_order', JSON.stringify({
      orderId, ...orderPayload, createdAt: new Date().toISOString()
    }));
    cartStore.clear();
    navigate('confirmation');
  });
}
