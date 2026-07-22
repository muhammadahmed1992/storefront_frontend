import { api } from '../components/api.js';
import { cartStore } from '../components/api.js';
import { Routes } from '../utils/routing/navigation.js';
import { mapListProduct, slugify, pricingHtml, mapVariantPricing, previewUrl } from '../utils/storefront-catalog.js';
import { formatCurrency } from '../utils/currency.js';
import { hasFeature, FEATURES } from '../utils/features.js';
import { sortStorefrontCampaigns, campaignDiscountLabel } from '../utils/campaign-storefront.js';
import { consumeHomeBootstrap } from '../utils/storefront-bootstrap.js';

function productCardHtml(p) {
  const price = Number(p.price ?? 0);
  const showMrp = p.showMrp === true;
  const discountEnabled = p.discountEnabled === true;
  const mrp = showMrp ? Number(p.mrp || 0) : 0;
  const hasDiscount = discountEnabled && showMrp && mrp > 0 && price > 0 && price < mrp;
  const img = p.image || 'uikit-images/product-basic/1.png';
  const href = Routes.productFromCatalog(p);
  return `
<div>
  <a href="${href}" class="card hover:border-color-primary-300 overflow-hidden text-decoration-none d-block" data-spa>
    <div class="bg-neutral-200">
      <img src="${img}" class="w-100% h-55" alt="${p.name}" loading="lazy" style="object-fit:contain;">
    </div>
    <div class="p-4 d-grid gap-2">
      <div>
        ${hasDiscount ? `<del class="text-secondary mr-2">${formatCurrency(mrp)}</del>` : ''}
        <strong>${formatCurrency(price)}</strong>
      </div>
      <p class="text-secondary" style="font-size:13px;">${p.name}</p>
    </div>
  </a>
  <button class="btn btn-neutral w-100% mt-1 add-to-cart-btn"
    data-id="${p.id}" data-name="${String(p.name).replace(/"/g, '&quot;')}"
    data-price="${price}" data-img="${img}"
    ${p.isPurchasable === false ? 'disabled style="opacity:.5"' : ''}>
    Add to cart
  </button>
</div>`;
}

function startHomeTimer(outlet) {
  const end = new Date();
  end.setDate(end.getDate() + 3);
  end.setHours(23, 59, 59, 0);

  function tick() {
    const diff = Math.max(0, end - Date.now());
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const pad = (n) => String(n).padStart(2, '0');
    const timerD = outlet.querySelector('#timerD');
    const timerH = outlet.querySelector('#timerH');
    const timerM = outlet.querySelector('#timerM');
    const timerS = outlet.querySelector('#timerS');
    if (timerD) timerD.textContent = pad(d);
    if (timerH) timerH.textContent = pad(h);
    if (timerM) timerM.textContent = pad(m);
    if (timerS) timerS.textContent = pad(s);
  }

  tick();
  const timerInterval = setInterval(tick, 1000);
  document.addEventListener('spa:rendered', () => clearInterval(timerInterval), { once: true });
}

function wireHomeInteractions(outlet, allProducts) {
  outlet.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-to-cart-btn');
    if (!btn || btn.disabled) return;
    const { id, name, price, img } = btn.dataset;
    const product = allProducts.find((p) => String(p.id) === String(id));
    cartStore.add(
      {
        id: parseInt(id, 10) || 0,
        name,
        price: parseFloat(price) || 0,
        primaryImageUrl: img,
        stockQuantity: product?.variant?.stockQuantity ?? 99,
      },
      1,
      product?.variant || null,
    );
    window.dispatchEvent(new CustomEvent('toast:show', {
      detail: { message: `${name.slice(0, 30)} added to cart!`, type: 'success' },
    }));
  });

  outlet.querySelector('#inquiryForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    alert('Thank you! Your inquiry has been sent.');
    e.target.reset();
  });
}

export async function mountHome(outlet) {
  const bootstrap = consumeHomeBootstrap();
  const isSsrHome = bootstrap?.preRendered && outlet.getAttribute('data-storefront-ssr') === 'home';

  if (isSsrHome) {
    document.title = 'StoreFront — Skincare & Beauty';
    const allProducts = (bootstrap.featuredProducts || []).map(mapListProduct);
    startHomeTimer(outlet);
    wireHomeInteractions(outlet, allProducts);
    return;
  }

  document.title = 'StoreFront — Skincare & Beauty';

  outlet.innerHTML = `
<!-- HERO SECTION -->
<section class="mb-5 mt-5">
  <div class="container">
    <main class="card p-3">
      <div class="row gap-x-3">
        <aside class="lg:w-65">
          <nav class="nav nav-col max-lg:hidden" id="homeSideNav">
            <a class="nav-link" href="${Routes.categoryIndex()}" data-spa>Browse categories</a>
            <a class="nav-link" href="${Routes.brandIndex()}" data-spa>Browse brands</a>
            <a class="nav-link" href="${Routes.products({ sort: 'newest' })}" data-spa>New arrivals</a>
            <a class="nav-link" href="${Routes.products()}" data-spa>All products</a>
          </nav>
        </aside>
        <div class="lg:col">
          <div class="row gap-3">
            <div class="md:col-9">
              <article class="bg-primary-200 relative rounded overflow-hidden">
                <div class="absolute top-10 left-10">
                  <h2 class="mb-5 max-sm:text-lg">
                    <span class="text-primary">Premium Beauty</span><br>
                    Shop our catalog
                  </h2>
                  <a href="${Routes.products()}" class="btn btn-neutral btn-lg" data-spa>Shop now</a>
                </div>
                <img src="uikit-images/banners/main-phone.png" alt="Banner" class="lg:h-90 w-full rounded">
              </article>
            </div>
            <div class="md:col-3">
              <article class="rounded overflow-hidden bg-dark h-full bg-position-center bg-size-cover"
                style="background-image:url(uikit-images/banners/man.png);">
                <div class="bg-alpha-6 py-10 text-white text-center d-flex flex-col justify-content-between h-full">
                  <h5 class="text-xl mb-5">Get $10 off<br>for first order</h5>
                  <div><a href="${Routes.products()}" class="btn btn-outline border-white rounded-full" data-spa>Get offer</a></div>
                </div>
              </article>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</section>

<!-- CAMPAIGNS -->
<section class="pb-5" id="campaignsSection">
  <div class="container">
    <header class="mb-4 d-flex align-items-center">
      <h4 class="mb-0">Active campaigns</h4>
    </header>
    <div class="row row-cols-1 md:row-cols-2 lg:row-cols-3 gap-4" id="campaignsGrid">
      <div class="col-12 text-secondary">Loading campaigns…</div>
    </div>
  </div>
</section>

<!-- FEATURED PRODUCTS -->
<section class="pb-5">
  <div class="container">
    <div class="card overflow-hidden">
      <div class="md:d-flex gap-x-0">
        <aside class="lg:w-70 flex-shrink-0 max-lg:border-bottom">
          <div class="p-6">
            <header class="mb-5">
              <h4>Featured products</h4>
              <p class="text-secondary">Available now</p>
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
          <div class="col-12 p-6 text-secondary">Loading products…</div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- CATEGORY HIGHLIGHTS -->
<section class="pb-5" id="categoryHighlights">
  <div class="container">
    <header class="mb-4 d-flex align-items-center">
      <h4 class="mb-0">Shop by category</h4>
      <a href="${Routes.categoryIndex()}" class="ml-auto text-primary" data-spa>View all</a>
    </header>
    <div class="row row-cols-2 md:row-cols-4 gap-4" id="categoryGrid">
      <div class="col-12 text-secondary">Loading categories…</div>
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
          <p class="mb-5 text-lg text-secondary">Get the best prices on wholesale orders.</p>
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

  startHomeTimer(outlet);

  let allProducts = [];
  let categories = [];

  try {
    const requests = [
      api.products.list({ pageSize: 20, sortBy: 'created_at', sortDir: 'desc', purchasable: true }),
      api.categories.list({ pageSize: 8, sortBy: 'display_order', sortDir: 'asc' }),
    ];
    if (hasFeature(FEATURES.CAMPAIGNS)) {
      requests.push(api.storefront.listCampaigns({ pageSize: 6 }).catch(() => ({ data: [] })));
    }
    const results = await Promise.all(requests);
    allProducts = (results[0].data || []).map(mapListProduct);
    categories = results[1].data || [];
    if (hasFeature(FEATURES.CAMPAIGNS) && results[2]) {
      renderCampaigns(sortStorefrontCampaigns(results[2].data || []));
    } else {
      outlet.querySelector('#campaignsSection')?.remove();
    }
  } catch (err) {
    console.error('[home-view] load failed:', err);
  }

  function renderCampaigns(campaigns) {
    const grid = outlet.querySelector('#campaignsGrid');
    const section = outlet.querySelector('#campaignsSection');
    if (!grid) return;
    if (!campaigns.length) {
      section?.remove();
      return;
    }

    const header = section?.querySelector('header');
    if (header && campaigns.length >= 2) {
      header.innerHTML = `
      <h4 class="mb-0">Active campaigns</h4>
      <a href="${Routes.campaigns()}" class="ml-auto text-primary" data-spa>View all campaigns</a>`;
    }

    grid.innerHTML = campaigns.map((c) => {
      const href = Routes.campaign(c.slug || c.id);
      const img = previewUrl(c.imageUrl);
      return `
<div class="col">
  <article class="card h-full overflow-hidden">
    ${img ? `<a href="${href}" data-spa><img src="${img}" alt="" class="w-100%" style="height:140px;object-fit:cover;"></a>` : ''}
    <div class="p-4 d-grid gap-2">
      <p class="text-primary mb-0" style="font-size:13px;font-weight:600;">${campaignDiscountLabel(c)}</p>
      <h5 class="mb-1"><a href="${href}" class="text-initial text-decoration-none" data-spa>${c.title}</a></h5>
      ${c.description ? `<p class="text-secondary mb-0" style="font-size:13px;">${c.description}</p>` : ''}
      <a href="${href}" class="btn btn-neutral btn-sm mt-2" data-spa>Shop Now</a>
    </div>
  </article>
</div>`;
    }).join('');
  }

  const dealsRow = outlet.querySelector('#dealsRow');
  if (!allProducts.length) {
    dealsRow.innerHTML = `<div class="col-12 p-6 text-center text-secondary">No featured products available.</div>`;
  } else {
    dealsRow.innerHTML = allProducts.slice(0, 5).map((p) => {
      const showMrp = p.showMrp === true;
      const discountEnabled = p.discountEnabled === true;
      const mrp = showMrp ? Number(p.mrp || 0) : 0;
      const price = Number(p.price || 0);
      const discount = (discountEnabled && showMrp && mrp > price)
        ? Math.round(((mrp - price) / mrp) * 100)
        : 0;
      const img = p.image || 'uikit-images/product-basic/1.png';
      const href = Routes.productFromCatalog(p);
      return `
<div class="md:col sm:col-4 col-6 border-left">
  <figure class="p-2">
    <a href="${href}" class="d-block" data-spa><img class="rounded" src="${img}" alt="${p.name}" style="height:100px;width:100%;object-fit:contain;"></a>
    <div class="px-2 py-3 text-center">
      <p class="mb-2" style="font-size:12px;"><a href="${href}" class="text-secondary" data-spa>${p.name.slice(0, 30)}${p.name.length > 30 ? '…' : ''}</a></p>
      ${discount > 0 ? `<span class="bg-red-100 text-red px-3 py-1 d-inline-block rounded-full">-${discount}%</span>` : `<span class="text-primary">${formatCurrency(price)}</span>`}
    </div>
  </figure>
</div>`;
    }).join('');
  }

  const categoryGrid = outlet.querySelector('#categoryGrid');
  if (!categories.length) {
    categoryGrid.innerHTML = `<div class="col-12 text-secondary">No categories available.</div>`;
  } else {
    categoryGrid.innerHTML = categories.map((c) => {
      const slug = c.slug || slugify(c.name);
      return `
<div class="col">
  <a href="${Routes.categoryListing(slug)}" class="card p-4 text-decoration-none d-block text-center" data-spa>
    <strong>${c.name}</strong>
  </a>
</div>`;
    }).join('');
  }

  const recGrid = outlet.querySelector('#recommendedGrid');
  if (!allProducts.length) {
    recGrid.innerHTML = `<div class="col-12 text-secondary p-4">No products to recommend yet.</div>`;
  } else {
    recGrid.innerHTML = allProducts.slice(0, 10).map(productCardHtml).join('');
  }

  wireHomeInteractions(outlet, allProducts);
}
