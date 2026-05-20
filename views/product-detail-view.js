import { api } from '../components/api.js';
import { cartStore } from '../components/api.js';
import { navigate } from '../components/spa-router.js';

const MOCK_PRODUCTS = {
  'pharmaceris-h-shampoo': { id:1, name:'Pharmaceris H Strengthening Shampoo 250ml', price:18.99, image:'uikit-images/product-basic/1.png', brand:'Pharmaceris', category:'pharmaceris', rating:4.5, slug:'pharmaceris-h-shampoo', description:'Pharmacological shampoo with active ingredients that strengthen hair structure from the roots. Ideal for weakened, thinning and falling hair.', details:[['Volume','250 ml'],['Skin Type','All types'],['Brand','Pharmaceris H'],['Usage','Daily']] },
  'rivaj-foundation': { id:2, name:'Rivaj UK Makeup Foundation SPF30', price:12.50, image:'uikit-images/product-basic/2.png', brand:'Rivaj', category:'rivaj', rating:4.0, slug:'rivaj-foundation', description:'Lightweight full-coverage foundation with SPF 30 protection. Provides a natural, flawless finish all day long.', details:[['Coverage','Full'],['Finish','Matte'],['SPF','30'],['Brand','Rivaj UK']] },
};

const RELATED_MOCK = [
  { id:3, name:'Pharmaceris T Face Wash 190ml', price:15.99, image:'uikit-images/product-basic/3.png', rating:4.8, slug:'pharmaceris-t-face-wash' },
  { id:4, name:'Rivaj Eye Liner Black', price:5.99, image:'uikit-images/product-basic/4.png', rating:4.2, slug:'rivaj-eye-liner' },
  { id:5, name:'Premium Notebook A5', price:8.99, image:'uikit-images/product-basic/5.png', rating:4.6, slug:'notebook-a5' },
  { id:6, name:'Pharmaceris W Day Cream', price:22.00, image:'uikit-images/product-basic/6.png', rating:4.7, slug:'pharmaceris-w-cream' },
];

export async function mountProduct(outlet, params) {
  const id   = params.get('id');
  const slug = params.get('slug');

  outlet.innerHTML = `
<section class="bg-neutral-100 py-4">
  <div class="container">
    <ul class="d-flex links-color-secondary text-secondary gap-1">
      <li><a href="/" data-spa>Home</a></li>
      <li><span class="px-1">/</span><a href="/products" data-spa>Products</a></li>
      <li><span class="px-1">/</span><span id="breadProduct">Loading…</span></li>
    </ul>
  </div>
</section>
<section class="py-10">
  <div class="container">
    <div id="productContent" class="text-center py-10 text-secondary">Loading product…</div>
  </div>
</section>
`;

  let product = null;

  try {
    const res = id ? await api.products.get(id) : null;
    if (!res) throw new Error('not found');
    const d = res.data || res;
    const selectedVariant = Array.isArray(d.variants) && d.variants.length ? d.variants[0] : null;
    const price = Number(selectedVariant?.price ?? selectedVariant?.mrp ?? d.price ?? d.basePrice ?? 0);
    const showMrp = (d.showMrp ?? d.show_mrp) === true;
    const discountEnabled = (d.discountEnabled ?? d.discount_enabled) === true;
    const mrp = showMrp ? Number(selectedVariant?.mrp ?? selectedVariant?.price ?? d.mrp ?? 0) : 0;
    const displayTitle = selectedVariant?.displayName
      ?? selectedVariant?.display_name
      ?? d.name;
    product = {
      ...d,
      price,
      mrp,
      showMrp,
      discountEnabled,
      image: d.primaryImage || d.image || '',
      slug: d.slug || String(d.id),
      rating: d.rating || 4.5,
      description: d.description || '',
      details: [],
      displayTitle,
      selectedVariant,
    };
  } catch {
    const key = slug || id;
    product = MOCK_PRODUCTS[key] || Object.values(MOCK_PRODUCTS)[0];
  }

  const titleName = product.displayTitle || product.name;
  document.title = `${titleName} — StoreFront`;
  outlet.querySelector('#breadProduct').textContent = titleName.slice(0, 30) + (titleName.length > 30 ? '…' : '');

  const stars = '⭐'.repeat(Math.round(product.rating));
  const img   = product.image || 'uikit-images/product-basic/1.png';

  outlet.querySelector('#productContent').innerHTML = `
<div class="row">

  <!-- Gallery -->
  <aside class="lg:col-5 md:col-6">
    <figure class="gallery-wrap mb-5 lg:mb-0">
      <a href="${img}" class="d-block bg-neutral-200 rounded" style="height:450px;">
        <img src="${img}" alt="${product.displayTitle || product.name}" class="w-full h-full rounded" style="object-fit:contain;" id="mainImg">
      </a>
      <div class="my-3 gap-1 overflow-auto whitespace-nowrap scrollbar-thin text-center">
        ${[img,'uikit-images/product-basic/2.png','uikit-images/product-basic/3.png'].map((src,i) => `
        <a href="#" class="item-thumb hover:opacity-80 thumb-btn" data-src="${src}">
          <img class="rounded" height="70" src="${src}" alt="Thumb ${i+1}" style="object-fit:contain;">
        </a>`).join('')}
      </div>
    </figure>
  </aside>

  <!-- Product Info -->
  <main class="lg:col-4 md:col-6">
    <article>
      <h5 class="mt-2">${product.displayTitle || product.name}</h5>
      <div class="d-flex gap-2 my-3">
        <span class="text-orange">${stars} ${product.rating.toFixed(1)}</span>
        <b class="text-muted">•</b>
        <span class="text-secondary">💬 ${Math.floor(Math.random()*50+10)} reviews</span>
        <b class="text-muted">•</b>
        <span class="text-green">🛒 ${Math.floor(Math.random()*200+20)} orders</span>
      </div>
      <p class="text-green d-flex align-items-center">
        <svg class="mr-2" width="18" height="18" viewBox="0 0 20 21" fill="none">
          <path d="M18.3333 10.4999C18.3333 5.89754 14.6024 2.16658 10 2.16658C5.39763 2.16658 1.66667 5.89754 1.66667 10.4999C1.66667 15.1023 5.39763 18.8333 10 18.8333C14.6024 18.8333 18.3333 15.1023 18.3333 10.4999Z" stroke="#00A81C" stroke-width="1.5"/>
          <path d="M6.66667 10.9167L8.75 13L13.3333 8" stroke="#00A81C" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        In stock
      </p>

      ${product.description ? `<p class="my-4 text-secondary">${product.description}</p>` : ''}

      ${product.details?.length ? `
      <ul class="my-4 list-style-disc list-postion-inside d-flex flex-col gap-1">
        ${product.details.map(([k,v]) => `<li><strong>${k}:</strong> ${v}</li>`).join('')}
      </ul>` : ''}

      <div class="mb-5">
        <p class="form-label font-semibold mb-3">Quantity:</p>
        <div class="d-flex">
          <button class="btn btn-icon btn-default rounded-right-0" id="qtyMinus" style="margin-right:-1px;">−</button>
          <input class="form-control rounded-0 text-center flex-shrink" id="qtyInput" value="1" min="1" max="99" type="number" style="max-width:60px;position:relative;z-index:10;">
          <button class="btn btn-icon btn-default rounded-left-0" id="qtyPlus" style="margin-left:-1px;">+</button>
        </div>
      </div>
    </article>
  </main>

  <!-- Order card -->
  <aside class="lg:col-3 md:col-6">
    <div class="card p-4 border-primary border-width-2">
      <div class="mb-1">
        <strong class="text-xl">$${product.price.toFixed(2)}</strong>
        ${(product.discountEnabled && product.showMrp && product.mrp > product.price)
          ? `<del class="text-muted text-lg ml-2">$${product.mrp.toFixed(2)}</del>`
          : ''}
      </div>
      ${(product.discountEnabled && product.showMrp && product.mrp > product.price)
        ? `<p class="text-green text-sm mb-3">You save $${(product.mrp - product.price).toFixed(2)} (${Math.round(((product.mrp - product.price) / product.mrp) * 100)}% off)</p>`
        : ''}
      <p class="text-sm text-secondary mb-4">Price per piece, includes VAT</p>

      <div class="d-grid gap-2">
        <button class="btn btn-primary" id="addToCartBtn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21.0524 11.5L21.3307 9.83981C21.5126 8.75428 21.6036 8.21152 21.3123 7.85576C21.0209 7.5 20.4854 7.5 19.4144 7.5H4.58564C3.51461 7.5 2.9791 7.5 2.68773 7.85576C2.39637 8.21152 2.48735 8.75428 2.66933 9.83981L3.87289 17.0194C4.27181 19.3991 4.47127 20.5889 5.28565 21.2945C6.10003 22 7.27396 22 9.62182 22H12" stroke-linecap="round"/><path d="M14 18H22M18 22L18 14" stroke-linecap="round"/><path d="M17.5 7.5C17.5 4.46243 15.0376 2 12 2C8.96243 2 6.5 4.46243 6.5 7.5"/></svg>
          Add to cart
        </button>
        <button class="btn btn-primary-subtle" id="buyNowBtn">Buy now</button>
        <button class="btn btn-neutral">Add to wishlist</button>
      </div>
      <hr>
      <ul class="list-check">
        <li>✈️ Worldwide shipping</li>
        <li>🔒 Secure payment</li>
        <li>📝 Easy returns</li>
      </ul>
    </div>
  </aside>

</div>

<hr class="mt-8">

<!-- Details & Reviews -->
<div class="row pt-8">
  <div class="lg:col-8">
    <article class="article-wrap lg:mr-5">
      <h5 class="mb-2">Detailed information</h5>
      <p class="text-secondary">${product.description || 'High-quality product from a trusted brand. Suitable for daily use.'}</p>
      ${product.details?.length ? `
      <table class="table border-top mt-4">
        ${product.details.map(([k,v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}
      </table>` : ''}
    </article>
  </div>
  <aside class="lg:col-4">
    <h6 class="text-muted mb-4">Reviews</h6>
    ${[
      { name: 'Ahmed K.', text: 'Excellent product! Highly recommend.', rating: '⭐⭐⭐⭐⭐' },
      { name: 'Sara M.', text: 'Good quality, fast delivery.', rating: '⭐⭐⭐⭐' },
    ].map(r => `
    <blockquote class="d-flex mb-4 border p-4 rounded shadow-sm">
      <div class="flex-shrink-0 mr-4"><img src="uikit-images/avatar.png" class="avatar avatar-lg" alt="${r.name}"></div>
      <div>
        <h6>${r.name}</h6>
        <p class="text-muted mb-2">${r.rating} • <span class="text-green">Verified buyer</span></p>
        <p>${r.text}</p>
      </div>
    </blockquote>`).join('')}
    <a href="#" class="btn btn-neutral w-full">View all reviews</a>
  </aside>
</div>

<br>

<!-- Related Products -->
<div>
  <h5 class="mb-5 text-xl">You may also like</h5>
  <div class="row row-cols-2 lg:row-cols-4 gap-rows-8 max-sm:gap-1">
    ${RELATED_MOCK.map(p => {
      const href = `/product/${p.slug||p.id}`;
      const stars = '⭐'.repeat(Math.round(p.rating||4));
      return `
    <div>
      <figure class="relative">
        <a href="${href}" class="d-block overflow-hidden rounded bg-neutral-200 h-80 max-sm:h-60" data-spa>
          <img src="${p.image}" class="w-full h-full" style="object-fit:contain;" alt="${p.name}" loading="lazy">
        </a>
        <figcaption class="py-3 d-grid gap-1">
          <p class="mb-1" style="height:40px;overflow:hidden;font-size:13px;">
            <a href="${href}" class="text-initial hover:text-primary text-decoration-none" data-spa>${p.name}</a>
          </p>
          <span class="text-orange" style="font-size:12px;">${stars} ${p.rating.toFixed(1)}</span>
          <p class="mb-2"><strong class="text-lg text-primary">$${p.price.toFixed(2)}</strong></p>
          <button class="btn btn-neutral w-full add-related-btn" data-id="${p.id}" data-name="${p.name.replace(/"/g,'&quot;')}" data-price="${p.price}" data-img="${p.image}">Add to cart</button>
        </figcaption>
      </figure>
    </div>`;
    }).join('')}
  </div>
</div>
`;

  /* ── Qty controls ────────────────────────────────────────────── */
  const qtyInput = outlet.querySelector('#qtyInput');
  outlet.querySelector('#qtyMinus')?.addEventListener('click', () => {
    qtyInput.value = Math.max(1, (parseInt(qtyInput.value)||1) - 1);
  });
  outlet.querySelector('#qtyPlus')?.addEventListener('click', () => {
    qtyInput.value = Math.min(99, (parseInt(qtyInput.value)||1) + 1);
  });

  /* ── Thumbnail switching ─────────────────────────────────────── */
  outlet.querySelectorAll('.thumb-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      outlet.querySelector('#mainImg').src = btn.dataset.src;
    });
  });

  /* ── Add to cart ─────────────────────────────────────────────── */
  function doAddToCart() {
    const qty = parseInt(qtyInput?.value || '1') || 1;
    const lineName = product.displayTitle || product.name;
    cartStore.add(
      { id: product.id, name: lineName, price: product.price, mrp: product.mrp, primaryImageUrl: img, stockQuantity: 99 },
      qty,
      product.selectedVariant || null
    );
    window.dispatchEvent(new CustomEvent('toast:show', {
      detail: { message: `${lineName.slice(0, 30)} added to cart!`, type: 'success' }
    }));
  }

  outlet.querySelector('#addToCartBtn')?.addEventListener('click', doAddToCart);
  outlet.querySelector('#buyNowBtn')?.addEventListener('click', () => {
    doAddToCart();
    navigate('cart');
  });

  /* ── Related product add to cart ─────────────────────────────── */
  outlet.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-related-btn');
    if (!btn) return;
    const { id, name, price, img: rImg } = btn.dataset;
    cartStore.add({ id: parseInt(id)||0, name, basePrice: parseFloat(price)||0, primaryImage: rImg, stockQuantity: 99 });
    window.dispatchEvent(new CustomEvent('toast:show', {
      detail: { message: `${name.slice(0,30)} added to cart!`, type: 'success' }
    }));
  });
}
