import { api } from '../components/api.js';
import { cartStore } from '../components/api.js';
import { navigate } from '../components/spa-router.js';

const CATEGORY_ICONS = {
  pharmaceris: 'uikit-images/icons-product/painting.svg',
  rivaj:       'uikit-images/icons-product/tshirt.svg',
  stationery:  'uikit-images/icons-product/book.svg',
};

function productCardHtml(p) {
  const price = Number(p.price ?? p.basePrice ?? 0);
  const showMrp = p.showMrp === true;
  const discountEnabled = p.discountEnabled === true;
  const mrp = showMrp ? Number(p.mrp || p.compareAtPrice || 0) : 0;
  const hasDiscount = discountEnabled && showMrp && mrp > 0 && price > 0 && price < mrp;
  const img = p.image || p.primaryImage || '';
  const href = p.slug ? `/product/${p.slug}` : `/product/${p.id}`;
  const stars = '⭐'.repeat(Math.round(p.rating || 4));
  return `
<div>
  <a href="${href}" class="card hover:border-color-primary-300 overflow-hidden text-decoration-none d-block" data-spa>
    <div class="bg-neutral-200">
      <img src="${img}" class="w-100% h-55" alt="${p.name}" loading="lazy" style="object-fit:contain;">
    </div>
    <div class="p-4 d-grid gap-2">
      <div>
        ${hasDiscount ? `<del class="text-secondary mr-2">$${mrp.toFixed(2)}</del>` : ''}
        <strong>$${price.toFixed(2)}</strong>
      </div>
      <span class="text-orange-400">${stars} ${(p.rating||4.5).toFixed(1)}</span>
      <p class="text-secondary" style="font-size:13px;">${p.name}</p>
    </div>
  </a>
  <button class="btn btn-neutral w-100% mt-1 add-to-cart-btn" data-id="${p.id}" data-name="${p.name.replace(/"/g,'&quot;')}" data-price="${price}" data-img="${img}">
    <svg width="18" height="18" viewBox="0 0 21 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18.3769 9.58333L18.6089 8.19985C18.7605 7.29524 18.8363 6.84293 18.5935 6.54647C18.3507 6.25 17.9044 6.25 17.0119 6.25L4.65466 6.25C3.76214 6.25 3.31588 6.25 3.07307 6.54647C2.83026 6.84293 2.90609 7.29524 3.05773 8.19985L4.0607 14.1829C4.39314 16.1659 4.55935 17.1574 5.238 17.7454C5.91665 18.3333 6.89492 18.3333 8.85147 18.3333H10.8333" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M12.4999 14.9998L19.1666 14.9998M15.8333 18.3332L15.8333 11.6665" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M15.4166 6.24984C15.4166 3.71853 13.3646 1.6665 10.8333 1.6665C8.30197 1.6665 6.24994 3.71853 6.24994 6.24984" stroke="currentColor" stroke-width="1.5"/>
    </svg>
    Add to cart
  </button>
</div>`;
}

export async function mountHome(outlet) {
  document.title = 'StoreFront — Skincare & Beauty';

  outlet.innerHTML = `
<!-- HERO SECTION -->
<section class="mb-5 mt-5">
  <div class="container">
    <main class="card p-3">
      <div class="row gap-x-3">
        <aside class="lg:w-65">
          <nav class="nav nav-col max-lg:hidden">
            <a class="nav-link" href="/products?category=pharmaceris" data-spa>
              <img src="uikit-images/icons-product/painting.svg" width="20" height="20" alt="">
              Pharmaceris Skincare
            </a>
            <a class="nav-link" href="/products?category=rivaj" data-spa>
              <img src="uikit-images/icons-product/tshirt.svg" width="20" height="20" alt="">
              Rivaj Cosmetics
            </a>
            <a class="nav-link" href="/products?category=stationery" data-spa>
              <img src="uikit-images/icons-product/book.svg" width="20" height="20" alt="">
              Stationery
            </a>
            <a class="nav-link" href="/products?sort=newest" data-spa>
              <img src="uikit-images/icons-product/laptop.svg" width="20" height="20" alt="">
              New Arrivals
            </a>
            <a class="nav-link" href="/products?deals=1" data-spa>
              <img src="uikit-images/icons-product/ball.svg" width="20" height="20" alt="">
              Best Deals
            </a>
            <a class="nav-link" href="/products" data-spa>
              <img src="uikit-images/icons-product/more.svg" width="20" height="20" alt="">
              All Products
            </a>
          </nav>
        </aside>
        <div class="lg:col">
          <div class="row gap-3">
            <div class="md:col-9">
              <article class="bg-primary-200 relative rounded overflow-hidden">
                <div class="absolute top-10 left-10">
                  <h2 class="mb-5 max-sm:text-lg">
                    <span class="text-primary">Premium Beauty</span><br>
                    Pharmaceris &amp; Rivaj
                  </h2>
                  <a href="/products" class="btn btn-neutral btn-lg" data-spa>Shop now</a>
                </div>
                <img src="uikit-images/banners/main-phone.png" alt="Banner" class="lg:h-90 w-full rounded">
              </article>
            </div>
            <div class="md:col-3">
              <article class="rounded overflow-hidden bg-dark h-full bg-position-center bg-size-cover"
                style="background-image:url(uikit-images/banners/man.png);">
                <div class="bg-alpha-6 py-10 text-white text-center d-flex flex-col justify-content-between h-full">
                  <h5 class="text-xl mb-5">Get $10 off<br>for first order</h5>
                  <div><a href="/products" class="btn btn-outline border-white rounded-full" data-spa>Get offer</a></div>
                </div>
              </article>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</section>

<!-- DEALS SECTION -->
<section class="pb-5">
  <div class="container">
    <div class="card overflow-hidden">
      <div class="md:d-flex gap-x-0">
        <aside class="lg:w-70 flex-shrink-0 max-lg:border-bottom">
          <div class="p-6">
            <header class="mb-5">
              <h4>Deals &amp; offers</h4>
              <p class="text-secondary">Beauty &amp; Skincare</p>
            </header>
            <div class="timer mb-5">
              <div><span class="num" id="timerD">00</span><small>Days</small></div>
              <div><span class="num" id="timerH">00</span><small>Hours</small></div>
              <div><span class="num" id="timerM">00</span><small>Min</small></div>
              <div><span class="num" id="timerS">00</span><small>Sec</small></div>
            </div>
          </div>
        </aside>
        <div class="row gap-cols-0" id="dealsRow">
          <div class="col-12 p-6 text-secondary">Loading deals…</div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- CATEGORY SECTIONS -->
<section class="pb-5">
  <div class="container">
    <div class="card overflow-hidden">
      <div class="md:d-flex gap-0">
        <aside class="lg:w-70 flex-shrink-0 border-right bg-primary-100 bg-size-cover"
          style="background-image:url(uikit-images/banners/category-interior.jpg);">
          <header class="p-6">
            <h4 class="mb-4">Pharmaceris<br>Skincare</h4>
            <a href="/products?category=pharmaceris" class="btn btn-default" data-spa>
              Explore all
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M9 6C9 6 15 10.4189 15 12C15 13.5812 9 18 9 18" stroke="#14181F" stroke-width="1.5" stroke-linecap="round"/></svg>
            </a>
          </header>
        </aside>
        <ul class="row gap-0" id="pharmacerisGrid">
          <li class="col-12 p-4 text-secondary">Loading…</li>
        </ul>
      </div>
    </div>
  </div>
</section>

<section class="pb-5">
  <div class="container">
    <div class="card overflow-hidden">
      <div class="md:d-flex gap-0">
        <aside class="lg:w-70 flex-shrink-0 border-right bg-pink-100 bg-size-cover"
          style="background-image:url(uikit-images/banners/category-tech.jpg);">
          <header class="p-6">
            <h4 class="mb-4">Rivaj UK<br>Cosmetics</h4>
            <a href="/products?category=rivaj" class="btn btn-default" data-spa>
              Explore all
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M9 6C9 6 15 10.4189 15 12C15 13.5812 9 18 9 18" stroke="#14181F" stroke-width="1.5" stroke-linecap="round"/></svg>
            </a>
          </header>
        </aside>
        <ul class="row gap-0" id="rivajGrid">
          <li class="col-12 p-4 text-secondary">Loading…</li>
        </ul>
      </div>
    </div>
  </div>
</section>

<!-- RECOMMENDED PRODUCTS -->
<section class="py-2">
  <div class="container">
    <header class="mb-6"><h4>Recommended for you</h4></header>
    <div class="row row-cols-2 gap-4 md:row-cols-3 lg:row-cols-5" id="recommendedGrid">
      <div class="col-12 text-secondary p-4">Loading…</div>
    </div>
  </div>
</section>

<!-- INQUIRY BANNER -->
<section class="py-5">
  <div class="container">
    <article class="bg-primary-100 p-3 lg:p-6 rounded my-6 bg-size-cover"
      style="background-image:url(uikit-images/banners/office.png);">
      <div class="d-flex justify-content-between max-sm:flex-col gap-4">
        <div class="p-5 max-w-100">
          <h2 class="mb-4 lg:text-3xl">Need a bulk order?<br>Send us an inquiry</h2>
          <p class="mb-5 text-lg text-secondary">Get the best prices on Pharmaceris, Rivaj, and stationery products for wholesale orders.</p>
        </div>
        <article class="card lg:col-4 shadow">
          <form class="card-body" id="inquiryForm">
            <h5 class="mb-4">Send quote to suppliers</h5>
            <div class="mb-4">
              <input type="text" class="form-control" placeholder="What item do you need?" required>
            </div>
            <div class="mb-4">
              <textarea class="form-control min-h-20" placeholder="More details…" rows="3"></textarea>
            </div>
            <div class="mb-4 d-flex gap-2" style="max-width:250px;">
              <input type="number" class="form-control" placeholder="Qty" min="1">
              <select class="form-select">
                <option>Pcs</option><option>Kgs</option><option>Litres</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary">Send inquiry</button>
          </form>
        </article>
      </div>
    </article>
  </div>
</section>
`;

  /* ── Countdown timer ─────────────────────────────────────────── */
  const end = new Date();
  end.setDate(end.getDate() + 3);
  end.setHours(23, 59, 59, 0);
  function tick() {
    const diff = Math.max(0, end - Date.now());
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const pad = n => String(n).padStart(2, '0');
    outlet.querySelector('#timerD').textContent = pad(d);
    outlet.querySelector('#timerH').textContent = pad(h);
    outlet.querySelector('#timerM').textContent = pad(m);
    outlet.querySelector('#timerS').textContent = pad(s);
  }
  tick();
  const timerInterval = setInterval(tick, 1000);

  /* ── Fetch products ──────────────────────────────────────────── */
  let allProducts = [];
  try {
    const res = await api.products.list({ pageSize: 50 });
    allProducts = res?.data?.items || res?.items || res?.data || [];
    if (!Array.isArray(allProducts)) allProducts = [];
    if (allProducts.length === 0) throw new Error('empty');
    allProducts = allProducts.map(p => ({
      ...p,
      price: p.minPrice ?? p.minMrp ?? p.price ?? p.basePrice ?? 0,
      mrp: p.minMrp ?? p.mrp ?? null,
      showMrp: p.showMrp ?? p.show_mrp ?? false,
      discountEnabled: p.discountEnabled ?? p.discount_enabled ?? false,
      image: p.primaryImage || p.image || '',
      slug: p.slug || String(p.id),
      rating: p.rating || 4.5,
    }));
  } catch {
    allProducts = [];
  }

  /* ── Render deals row ─────────────────────────────────────────── */
  const dealsRow = outlet.querySelector('#dealsRow');
  const dealItems = allProducts.slice(0, 5);
  dealsRow.innerHTML = dealItems.map(p => {
    const discount = (p.discountEnabled && p.showMrp && p.mrp && p.price > 0 && p.price < p.mrp)
      ? Math.round(((p.mrp - p.price) / p.mrp) * 100)
      : 0;
    const img = p.image || '';
    const href = p.slug ? `/product/${p.slug}` : `/product/${p.id}`;
    return `
<div class="md:col sm:col-4 col-6 border-left">
  <figure class="p-2">
    <a href="${href}" class="d-block" data-spa><img class="rounded" src="${img}" alt="${p.name}" style="height:100px;width:100%;object-fit:contain;"></a>
    <div class="px-2 py-3 text-center">
      <p class="mb-2" style="font-size:12px;"><a href="${href}" class="text-secondary" data-spa>${p.name.slice(0,30)}…</a></p>
      ${discount > 0 ? `<span class="bg-red-100 text-red px-3 py-1 d-inline-block rounded-full">-${discount}%</span>` : `<span class="bg-neutral-100 text-secondary px-3 py-1 d-inline-block rounded-full">No discount</span>`}
    </div>
  </figure>
</div>`;
  }).join('');

  /* ── Category grids ──────────────────────────────────────────── */
  function renderCategoryGrid(containerId, categoryKey) {
    const grid = outlet.querySelector(`#${containerId}`);
    if (!grid) return;
    const items = allProducts.filter(p =>
      (p.category || '').toLowerCase().includes(categoryKey) ||
      (p.brand || '').toLowerCase().includes(categoryKey)
    ).slice(0, 8);
    grid.innerHTML = items.map((p) => {
      const href = p.slug ? `/product/${p.slug}` : `/product/${p.id}`;
      return `
<li class="col-6 lg:col-3 md:col-4 border-right border-bottom">
  <a href="${href}" class="text-decoration-none p-4 text-initial d-block" data-spa>
    <p class="hover:text-primary hover:text-underline">${p.name.slice(0,20)}…</p>
    <img class="w-20 h-20 float-right mb-2" src="${p.image || ''}" alt="${p.name}">
    <p class="text-secondary">From<br>$${(p.price || 0).toFixed(2)}</p>
  </a>
</li>`;
    }).join('');
  }

  renderCategoryGrid('pharmacerisGrid', 'pharmaceris');
  renderCategoryGrid('rivajGrid', 'rivaj');

  /* ── Recommended grid ────────────────────────────────────────── */
  const recGrid = outlet.querySelector('#recommendedGrid');
  recGrid.innerHTML = allProducts.slice(0, 10).map(productCardHtml).join('');

  /* ── Add to cart from home ───────────────────────────────────── */
  outlet.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-to-cart-btn');
    if (!btn) return;
    const { id, name, price, img } = btn.dataset;
    cartStore.add({ id: parseInt(id)||0, name, basePrice: parseFloat(price)||0, primaryImage: img, stockQuantity: 99 });
    window.dispatchEvent(new CustomEvent('toast:show', {
      detail: { message: `${name.slice(0,30)} added to cart!`, type: 'success' }
    }));
  });

  /* ── Inquiry form ────────────────────────────────────────────── */
  outlet.querySelector('#inquiryForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    alert('Thank you! Your inquiry has been sent.');
    e.target.reset();
  });

  /* ── Cleanup timer on view change ───────────────────────────── */
  document.addEventListener('spa:rendered', () => clearInterval(timerInterval), { once: true });
}
