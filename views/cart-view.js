import { cartStore } from '../components/api.js';
import { navigate } from '../components/spa-router.js';

export async function mountCart(outlet) {
  document.title = 'Your Cart — StoreFront';

  function render() {
    const items = cartStore.items;
    const count = cartStore.count;
    const total = cartStore.total;
    const shipping = total > 50 ? 0 : 9.00;
    const tax = +(total * 0.1).toFixed(2);
    const grandTotal = +(total + shipping + tax).toFixed(2);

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

      <!-- Cart items -->
      <main class="md:col-8">
        ${items.length === 0 ? `
        <div class="card p-10 text-center">
          <div style="font-size:4rem;margin-bottom:1rem;">🛒</div>
          <h4 class="mb-4">Your cart is empty</h4>
          <p class="text-secondary mb-6">Looks like you haven't added any products yet.</p>
          <a href="/products" class="btn btn-primary btn-lg" data-spa>Start Shopping</a>
        </div>` : `
        <div class="card shadow-sm mb-5 p-4">
          ${items.map(item => {
            const img = item.image || item.primaryImage || 'uikit-images/product-basic/1.png';
            const itemTotal = (item.price * item.quantity).toFixed(2);
            return `
          <article class="d-flex max-sm:flex-wrap gap-2 mb-5 pb-5 border-bottom">
            <div class="mr-2 flex-shrink-0 w-25 h-25 bg-neutral-200 rounded overflow-hidden">
              <img src="${img}" class="h-full rounded" style="width:100%;object-fit:contain;" alt="${item.name}">
            </div>
            <div class="flex flex-grow py-1">
              <h5 class="mb-1 font-medium text-lg">${item.name}</h5>
              <p class="text-secondary" style="font-size:13px;">
                ${item.packageSizeMl ? `Size: ${item.packageSizeMl}ml<br>` : ''}
                Unit price: $${(item.price||0).toFixed(2)}
              </p>
            </div>
            <div class="py-1 max-sm:w-full max-sm:d-flex max-sm:align-items-center">
              <p class="sm:mb-4 sm:text-right max-sm:mr-10 max-sm:flex-grow">
                <strong>$${itemTotal}</strong>
              </p>
              <div class="d-flex gap-2">
                <select class="form-select qty-select" data-id="${item.id}">
                  ${[1,2,3,4,5,6,7,8,9,10].map(n =>
                    `<option value="${n}" ${n===item.quantity?'selected':''}>Qty: ${n}</option>`
                  ).join('')}
                </select>
                <button class="btn btn-neutral btn-icon remove-btn" data-id="${item.id}" aria-label="Remove">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M19 5L5 19M5 5l14 14"/></svg>
                </button>
              </div>
            </div>
          </article>`;
          }).join('')}
          <p class="text-right">
            <button class="btn btn-neutral btn-sm" id="clearCartBtn">Remove all</button>
          </p>
        </div>`}
      </main>

      <!-- Summary -->
      <aside class="md:col-4">
        <div class="p-5 rounded bg-neutral-100">
          <form class="d-flex gap-1 mb-6" id="promoForm">
            <input type="text" class="form-control bg-white" placeholder="Enter promo code" id="promoInput">
            <button class="btn btn-default" type="submit">Apply</button>
          </form>
          <ul>
            <li class="d-flex justify-content-between mb-2"><label>${count} items:</label><var>$${total.toFixed(2)}</var></li>
            <li class="d-flex justify-content-between mb-2"><label>Shipping:</label><var>${shipping === 0 ? 'Free' : '$'+shipping.toFixed(2)}</var></li>
            <li class="d-flex justify-content-between mb-2"><label>Tax (10%):</label><var>$${tax.toFixed(2)}</var></li>
          </ul>
          <hr>
          <dl class="d-flex justify-content-between">
            <dt>Total:</dt>
            <dd class="font-semibold text-lg">$${grandTotal.toFixed(2)}</dd>
          </dl>
          <div class="mt-2">
            <button class="btn btn-lg btn-green w-full checkout-btn" ${items.length === 0 ? 'disabled' : ''}>
              Go to Checkout →
            </button>
          </div>
          <figure class="d-flex p-2 bg-neutral-200 border mt-5 rounded">
            <span class="bg-white rounded p-1 w-10 h-10 d-flex flex-center mr-2">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M19.5 17.5C19.5 18.8807 18.3807 20 17 20C15.6193 20 14.5 18.8807 14.5 17.5C14.5 16.1193 15.6193 15 17 15C18.3807 15 19.5 16.1193 19.5 17.5Z"/>
                <path d="M9.5 17.5C9.5 18.8807 8.38071 20 7 20C5.61929 20 4.5 18.8807 4.5 17.5C4.5 16.1193 5.61929 15 7 15C8.38071 15 9.5 16.1193 9.5 17.5Z"/>
                <path d="M14.5 17.5H9.49995M15 16V4H1.99996L1.99976 17.5H4.49996M15.5 6.5H18.9998L21.9998 11L22 17.5H19.4998"/>
              </svg>
            </span>
            <figcaption class="text-sm">
              Delivered within<br>5-7 business days
            </figcaption>
          </figure>

          <div class="mt-4 text-center">
            <a href="/products" class="text-primary text-decoration-none" style="font-size:13px;" data-spa>← Continue shopping</a>
          </div>
        </div>
      </aside>

    </div>
  </div>
</section>
`;

    /* Events */
    outlet.querySelectorAll('.qty-select').forEach(sel => {
      sel.addEventListener('change', () => {
        cartStore.updateQty(parseInt(sel.dataset.id), parseInt(sel.value));
        render();
      });
    });
    outlet.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        cartStore.remove(parseInt(btn.dataset.id));
        render();
      });
    });
    outlet.querySelector('#clearCartBtn')?.addEventListener('click', () => {
      if (confirm('Remove all items from cart?')) { cartStore.clear(); render(); }
    });
    outlet.querySelector('.checkout-btn')?.addEventListener('click', () => {
      navigate('checkout');
    });
    outlet.querySelector('#promoForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = outlet.querySelector('#promoInput')?.value.trim().toUpperCase();
      if (code === 'SAVE10') {
        alert('Promo code SAVE10 applied! 10% discount at checkout.');
      } else {
        alert('Invalid promo code.');
      }
    });
  }

  render();
}
