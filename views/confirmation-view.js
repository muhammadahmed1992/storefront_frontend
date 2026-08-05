import { formatCurrency } from '../utils/currency.js';
import { renderCheckoutTotalsHtml, previewTotal } from '../utils/checkout-totals.js';
import { navigate, Routes } from '../utils/routing/navigation.js';
import { displayName, getAuthUser, isAuthenticated, setAuthRedirect } from '../utils/auth.js';
import { updatePageSeo, staticPageMetaDescription } from '../utils/page-seo.js';

export async function mountConfirmation(outlet) {
  updatePageSeo({
    title: 'Order Confirmed — StoreFront',
    description: staticPageMetaDescription('Order Confirmed'),
  });

  if (!isAuthenticated()) {
    setAuthRedirect(Routes.confirmation());
    navigate('login');
    return;
  }

  let order = null;
  try { order = JSON.parse(localStorage.getItem('StoreFront_last_order')); } catch {}

  if (!order?.orderId) {
    navigate('home');
    return;
  }

  const user = getAuthUser();
  const orderId = order.orderId;
  const name = order.customerName || displayName(user) || 'Customer';
  const preview = order?.pricing || null;
  const total = preview
    ? formatCurrency(previewTotal(preview), order?.currencyCode)
    : (order?.totalAmount ? formatCurrency(Number(order.totalAmount), order?.currencyCode) : '');

  outlet.innerHTML = `
<section class="py-10">
  <div class="container">
    <div class="card p-8 max-w-200" style="max-width:700px;margin:0 auto;text-align:center;">

      <div style="width:80px;height:80px;background:var(--green-100,#d1fae5);border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 1.5rem;">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M20 6L9 17l-5-5" stroke="#16a34a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>

      <h2 class="mb-3">Order placed successfully!</h2>
      <p class="text-secondary mb-6">
        Thank you, <strong>${name}</strong>! Your order has been received and is being processed.
      </p>

      <div class="bg-neutral-100 rounded p-5 mb-6" style="text-align:left;">
        <div class="d-flex justify-content-between mb-3">
          <span class="text-secondary">Order ID</span>
          <strong class="text-primary">${orderId}</strong>
        </div>
        ${preview ? `
        <ul class="text-secondary mb-3" style="list-style:none;padding:0;">
          ${renderCheckoutTotalsHtml(preview)}
        </ul>
        <hr>
        ` : ''}
        ${total ? `
        <div class="d-flex justify-content-between mb-3">
          <span class="text-secondary">Total paid</span>
          <strong>${total}</strong>
        </div>` : ''}
        ${order?.paymentMethod ? `
        <div class="d-flex justify-content-between mb-3">
          <span class="text-secondary">Payment</span>
          <span>${order.paymentMethod === 'cod' ? 'Cash on delivery' : order.paymentMethod}</span>
        </div>` : ''}
        ${order?.phone ? `
        <div class="d-flex justify-content-between mb-3">
          <span class="text-secondary">Delivery phone</span>
          <span>${order.phone}</span>
        </div>` : ''}
        ${order?.address ? `
        <div class="d-flex justify-content-between">
          <span class="text-secondary">Shipping to</span>
          <span style="text-align:right;max-width:60%;">${order.address}</span>
        </div>` : ''}
      </div>

      <div class="bg-primary-100 rounded p-4 mb-6 text-left">
        <p class="font-semibold mb-2">What's next?</p>
        <ul class="text-secondary" style="padding-left:1.25rem;">
          <li>You'll receive a confirmation SMS/WhatsApp shortly.</li>
          <li>Our team will process your order within 24 hours.</li>
          <li>Track your delivery using the order ID above.</li>
        </ul>
      </div>

      <div class="d-flex gap-3 justify-content-center flex-wrap">
        <a href="${Routes.products()}" class="btn btn-primary btn-lg" data-spa>Continue Shopping</a>
        <a href="${Routes.home()}" class="btn btn-default btn-lg" data-spa>Back to Home</a>
      </div>

    </div>
  </div>
</section>
`;
}
