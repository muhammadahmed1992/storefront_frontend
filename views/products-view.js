import { api } from '../components/api.js';
import { cartStore } from '../components/api.js';
import { silentReplace } from '../components/spa-router.js';

const SUB_CATS = {
  pharmaceris: ['Shampoo','Serum','Cream','Face Wash','Sunscreen','Eye Cream','Toner','Cleanser'],
  rivaj:       ['Foundation','Lipstick','Eye Liner','BB Cream','Blush','Compact Powder','Mascara','Concealer'],
  stationery:  ['Notebooks','Pens','Highlighters','Markers','File Folders','Sticky Notes','Scissors','Rulers'],
};

function productFigureHtml(p) {
  // /:category/:slug  →  e.g. /skincare/pharmaceris-h-shampoo
  const catSlug = (p.categorySlug || p.category || '').toLowerCase().trim().replace(/\s+/g, '-');
  const href = p.slug && catSlug
    ? `/${catSlug}/${p.slug}`
    : (p.slug ? `/product/${p.slug}` : `/product/${p.id}`);
  const img = p.image || '';
  const stars = '⭐'.repeat(Math.round(p.rating||4));
  const showMrp = p.showMrp === true;
  const discountEnabled = p.discountEnabled === true;
  const price = Number(p.price || 0);
  const mrp = showMrp ? Number(p.mrp || p.compareAtPrice || 0) : 0;
  const hasDiscount = discountEnabled && showMrp && mrp > 0 && price > 0 && price < mrp;
  return `
<div>
  <figure class="relative">
    <button class="absolute top-2 right-2 btn btn-icon btn-default wish-btn" data-id="${p.id}" aria-label="Add to wishlist">
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
    </button>
    <a href="${href}" class="d-block overflow-hidden rounded bg-neutral-200 h-80 max-sm:h-60" data-spa>
      <img src="${img}" class="w-full h-full" style="object-fit:contain;" alt="${p.name}" loading="lazy">
    </a>
    <figcaption class="py-3 d-grid gap-1">
      <p class="mb-1 overflow-hidden" style="height:40px;">
        <a href="${href}" class="text-initial hover:text-primary text-decoration-none" style="font-size:13px;" data-spa>${p.name}</a>
      </p>
      <div class="d-flex align-items-center gap-2 mb-1">
        <span class="text-orange">${stars} ${(p.rating||4.5).toFixed(1)}</span>
        <span class="text-secondary" style="font-size:12px;">(${Math.floor(Math.random()*50+5)} orders)</span>
      </div>
      <p class="mb-2">
        ${hasDiscount ? `<del class="text-secondary mr-2">$${mrp.toFixed(2)}</del>` : ''}
        <strong class="text-lg text-primary">$${price.toFixed(2)}</strong>
      </p>
      <button class="btn btn-neutral lg:w-full add-to-cart-btn"
        data-id="${p.id}" data-name="${p.name.replace(/"/g,'&quot;')}"
        data-price="${p.price}" data-img="${img}" data-slug="${p.slug||''}">
        <svg width="18" height="18" viewBox="0 0 21 20" fill="none"><path d="M18.3769 9.58333L18.6089 8.19985C18.7605 7.29524 18.8363 6.84293 18.5935 6.54647C18.3507 6.25 17.9044 6.25 17.0119 6.25L4.65466 6.25C3.76214 6.25 3.31588 6.25 3.07307 6.54647C2.83026 6.84293 2.90609 7.29524 3.05773 8.19985L4.0607 14.1829C4.39314 16.1659 4.55935 17.1574 5.238 17.7454C5.91665 18.3333 6.89492 18.3333 8.85147 18.3333H10.8333" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12.4999 14.9998L19.1666 14.9998M15.8333 18.3332L15.8333 11.6665" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M15.4166 6.24984C15.4166 3.71853 13.3646 1.6665 10.8333 1.6665C8.30197 1.6665 6.24994 3.71853 6.24994 6.24984" stroke="currentColor" stroke-width="1.5"/></svg>
        Add to cart
      </button>
    </figcaption>
  </figure>
</div>`;
}

export async function mountProducts(outlet, params) {
  document.title = 'Products — StoreFront';

  const search   = params.get('search') || '';
  const category = params.get('category') || params.get('categoryId') || '';
  const brandSlug = params.get('brand') || '';
  let page       = parseInt(params.get('page') || '1') || 1;
  const sort     = params.get('sort') || '';
  const deals    = params.get('deals') === '1';

  // Fetch brands and categories to resolve slugs to IDs
  let brandId = null;
  let categoryId = null;
  let allBrands = [];
  let allCategories = [];

  try {
    [allBrands, allCategories] = await Promise.all([
      api.brands.list().catch(() => []),
      api.categories.list().catch(() => [])
    ]);
    
    // Map brand slug to ID
    if (brandSlug) {
      const brandMatch = allBrands.find(b => 
        (b.slug || '').toLowerCase() === brandSlug.toLowerCase() ||
        (b.name || '').toLowerCase().replace(/\s+/g, '-') === brandSlug.toLowerCase()
      );
      if (brandMatch) {
        brandId = brandMatch.id;
        console.log('[products-view] Resolved brand:', brandSlug, '→', brandId);
      }
    }

    // Map category slug to ID
    if (category) {
      const categoryMatch = allCategories.find(c => 
        (c.slug || '').toLowerCase() === category.toLowerCase() ||
        (c.name || '').toLowerCase().replace(/\s+/g, '-') === category.toLowerCase()
      );
      if (categoryMatch) {
        categoryId = categoryMatch.id;
        console.log('[products-view] Resolved category:', category, '→', categoryId);
      }
    }
  } catch (err) {
    console.error('[products-view] Error fetching brands/categories:', err);
  }

  const pageTitle = category
    ? (category.charAt(0).toUpperCase() + category.slice(1).replace(/-/g,' '))
    : brandSlug ? (brandSlug.charAt(0).toUpperCase() + brandSlug.slice(1).replace(/-/g,' '))
    : search ? `Search: "${search}"` : 'All Products';

  const subCats = SUB_CATS[category?.toLowerCase()] || [];

  outlet.innerHTML = `
<section class="pb-4">
  <div class="container">
    <header class="py-8">
      <h2>${pageTitle}</h2>
    </header>
    ${subCats.length ? `
    <ul class="row gap-rows-4 lg:row-cols-8 md:row-cols-4 sm:row-cols-4 row-cols-3 mb-4">
      ${subCats.map(sc => `
      <li>
        <button class="d-block text-secondary text-center bg-transparent border-0 w-full sub-cat-btn" data-sub="${sc}">
          <div class="bg-primary-100 hover:bg-primary-200 d-inline-flex flex-center w-20 h-20 rounded-xl">
            <img src="uikit-images/product-tech/tech-catgory-1.png" width="60" height="60" alt="${sc}">
          </div>
          <p class="mt-1" style="font-size:12px;">${sc}</p>
        </button>
      </li>`).join('')}
    </ul>` : ''}
  </div>
</section>

<section class="py-10">
  <div class="container">
    <div class="row">

      <!-- Sidebar filters -->
      <aside class="md:col-3 mb-8">
        <button class="btn btn-default mb-3 w-100% md:hidden" onclick="this.nextElementSibling.classList.toggle('hidden')">
          Show/Hide filters
        </button>
        <div class="md:d-block pr-4" id="filtersPanel">

          <details open class="mb-6">
            <summary class="font-semibold text-lg">Categories</summary>
            <div class="pt-3">
              <nav class="nav nav-compact nav-col">
                <a class="nav-link bg-neutral-100 filter-link" href="/products" data-spa>All products</a>
                <a class="nav-link bg-neutral-100 filter-link" href="/brands/pharmaceris" data-spa>Pharmaceris</a>
                <a class="nav-link bg-neutral-100 filter-link" href="/brands/rivaj" data-spa>Rivaj</a>
                <a class="nav-link bg-neutral-100 filter-link" href="/brands/stationery" data-spa>Stationery</a>
              </nav>
            </div>
          </details>

          <details open class="mb-6">
            <summary class="font-semibold text-lg">Brands</summary>
            <div class="pt-3" id="brandsFilterList">
              ${allBrands.slice(0, 10).map(b => `
              <label class="form-check mb-2">
                <input class="form-check-input brand-check" type="checkbox" value="${b.id}" data-slug="${b.slug || ''}" ${brandId===b.id?'checked':''}>
                <span class="form-check-label">${b.name}</span>
              </label>`).join('')}
            </div>
          </details>

          <details open class="mb-6">
            <summary class="font-semibold text-lg">Price range</summary>
            <div class="pt-3">
              <input type="range" class="w-100%" id="priceRange" min="0" max="100" value="100">
              <div class="d-flex gap-4 justify-content-between my-3">
                <div><label class="text-secondary">Min</label><input class="form-control" id="priceMin" placeholder="$0" type="number"></div>
                <div><label class="text-secondary">Max</label><input class="form-control" id="priceMax" placeholder="$100" type="number"></div>
              </div>
              <button class="btn btn-primary-subtle w-100% apply-price-btn">Apply</button>
            </div>
          </details>

          <details open class="mb-6">
            <summary class="font-semibold text-lg">Sort by</summary>
            <div class="pt-3">
              <select class="form-select sort-select">
                <option value="" ${!sort?'selected':''}>Best match</option>
                <option value="newest" ${sort==='newest'?'selected':''}>Newest first</option>
                <option value="price_asc" ${sort==='price_asc'?'selected':''}>Price: Low to High</option>
                <option value="price_desc" ${sort==='price_desc'?'selected':''}>Price: High to Low</option>
                <option value="rating" ${sort==='rating'?'selected':''}>Top rated</option>
              </select>
            </div>
          </details>

        </div>
      </aside>

      <!-- Products grid -->
      <main class="md:col-9">
        <header class="d-flex align-items-center border-bottom mb-4 pb-4">
          <div id="resultsCount" class="text-secondary" style="font-size:14px;">Loading…</div>
          <div class="ml-auto">
            <nav class="tabs-boxed">
              <label title="Grid" tabindex="0" class="tab-link active" id="gridViewBtn">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
              </label>
              <label title="List" tabindex="0" class="tab-link" id="listViewBtn">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
              </label>
            </nav>
          </div>
        </header>

        <div class="row row-cols-2 lg:row-cols-3 gap-rows-8 max-sm:gap-1" id="productGrid">
          <div class="col-12 py-10 text-center text-secondary">Loading products…</div>
        </div>

        <hr>
        <div class="d-flex my-4" id="pagination"></div>
      </main>

    </div>
  </div>
</section>
`;

  /* ── Fetch products ──────────────────────────────────────────── */
  let allProducts = [];
  try {
    console.log('[products-view] Fetching products with filters:', { pageSize: 100, search, categoryId: category, brand });
    const res = await api.products.list({ pageSize: 100, search, categoryId: category });
    console.log('[products-view] API response:', res);
    console.log('[products-view] Response type:', typeof res, 'isArray:', Array.isArray(res));
    
    // Try multiple extraction paths for API response structure
    allProducts = res?.data?.items || res?.items || res?.data || res || [];
    console.log('[products-view] Extracted products:', allProducts?.length, 'items');
    
    if (!Array.isArray(allProducts) || allProducts.length === 0) {
      console.warn('[products-view] No products found or invalid format');
      throw new Error('empty');
    }
    
    allProducts = allProducts.map(p => ({
      ...p,
      price: p.minPrice ?? p.minMrp ?? p.basePrice ?? p.price ?? 0,
      mrp: p.minMrp ?? p.mrp ?? null,
      showMrp: p.showMrp ?? p.show_mrp ?? false,
      discountEnabled: p.discountEnabled ?? p.discount_enabled ?? false,
      image: p.primaryImage || p.image || '', slug: p.slug || String(p.id), rating: p.rating || 4.5,
    }));
    console.log('[products-view] Mapped products:', allProducts.length, 'items');
  } catch (err) {
    console.error('[products-view] Error fetching products:', err);
    allProducts = [];
  }

  /* ── Filter logic ────────────────────────────────────────────── */
  let filtered = [...allProducts];
  let currentMinPrice = 0, currentMaxPrice = 9999;

  function applyFilters() {
    const checkedBrands = [...outlet.querySelectorAll('.brand-check:checked')].map(el => el.value);
    const currentSort = outlet.querySelector('.sort-select')?.value || '';

    filtered = allProducts.filter(p => {
      if (category && !(p.category||'').toLowerCase().includes(category) && !(p.brand||'').toLowerCase().includes(category)) return false;
      if (checkedBrands.length && !checkedBrands.some(b => (p.brand||'').toLowerCase().includes(b))) return false;
      if (search && !(p.name||'').toLowerCase().includes(search.toLowerCase())) return false;
      if (deals && !p.isSale) return false;
      if (p.price < currentMinPrice || p.price > currentMaxPrice) return false;
      return true;
    });

    if (currentSort === 'price_asc') filtered.sort((a,b) => a.price - b.price);
    else if (currentSort === 'price_desc') filtered.sort((a,b) => b.price - a.price);
    else if (currentSort === 'rating') filtered.sort((a,b) => (b.rating||0) - (a.rating||0));
    else if (currentSort === 'newest') filtered.reverse();

    page = 1;
    renderPage();
  }

  const PAGE_SIZE = 12;

  function renderPage() {
    const grid = outlet.querySelector('#productGrid');
    const countEl = outlet.querySelector('#resultsCount');
    const paginationEl = outlet.querySelector('#pagination');
    if (!grid) return;

    const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    const slice = filtered.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE);

    countEl.textContent = `Showing ${slice.length} of ${filtered.length} products`;

    if (slice.length === 0) {
      grid.innerHTML = `<div class="col-12 py-10 text-center text-secondary">No products found. <a href="/products" data-spa class="text-primary">Clear filters</a></div>`;
    } else {
      grid.innerHTML = slice.map(productFigureHtml).join('');
    }

    if (totalPages > 1) {
      paginationEl.innerHTML = `
<div><a href="#" class="btn btn-default prev-btn" ${page<=1?'aria-disabled=true style=opacity:.4;pointer-events:none':''}>Prev</a></div>
<nav class="ml-auto d-flex gap-1">
  ${Array.from({length:totalPages},(_,i)=>`
  <a href="#" class="btn min-w-10 btn-default page-btn ${i+1===page?'bg-neutral-300':''}" data-page="${i+1}">${i+1}</a>`).join('')}
</nav>`;
    } else {
      paginationEl.innerHTML = '';
    }
  }

  applyFilters();

  /* ── Events ──────────────────────────────────────────────────── */
  outlet.querySelector('.sort-select')?.addEventListener('change', applyFilters);
  outlet.querySelectorAll('.brand-check').forEach(el => el.addEventListener('change', applyFilters));
  outlet.querySelector('.apply-price-btn')?.addEventListener('click', () => {
    currentMinPrice = parseFloat(outlet.querySelector('#priceMin').value) || 0;
    currentMaxPrice = parseFloat(outlet.querySelector('#priceMax').value) || 9999;
    applyFilters();
  });

  /* Add to cart */
  outlet.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-to-cart-btn');
    if (btn) {
      const { id, name, price, img } = btn.dataset;
      cartStore.add({ id: parseInt(id)||0, name, basePrice: parseFloat(price)||0, primaryImage: img, stockQuantity: 99 });
      window.dispatchEvent(new CustomEvent('toast:show', {
        detail: { message: `${name.slice(0,30)} added to cart!`, type: 'success' }
      }));
      return;
    }
    const pageBtn = e.target.closest('.page-btn');
    if (pageBtn) {
      e.preventDefault();
      page = parseInt(pageBtn.dataset.page) || 1;
      renderPage();
      outlet.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    const prevBtn = e.target.closest('.prev-btn');
    if (prevBtn) { e.preventDefault(); if (page>1) { page--; renderPage(); } }
  });

  /* View toggle */
  outlet.querySelector('#gridViewBtn')?.addEventListener('click', () => {
    outlet.querySelector('#productGrid').className = 'row row-cols-2 lg:row-cols-3 gap-rows-8 max-sm:gap-1';
    outlet.querySelector('#gridViewBtn').classList.add('active');
    outlet.querySelector('#listViewBtn').classList.remove('active');
  });
  outlet.querySelector('#listViewBtn')?.addEventListener('click', () => {
    outlet.querySelector('#productGrid').className = 'row row-cols-1 gap-rows-4';
    outlet.querySelector('#listViewBtn').classList.add('active');
    outlet.querySelector('#gridViewBtn').classList.remove('active');
  });
}
