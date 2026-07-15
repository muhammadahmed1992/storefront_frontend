import { api } from '../components/api.js';
import { cartStore } from '../components/api.js';
import { navigate } from '../components/spa-router.js';
import {
  DEFAULT_PAGE_SIZE,
  mapListProduct,
  mapSortToApi,
  productHref,
  resolveBySlug,
  slugify,
  previewUrl,
  buildPageUrl,
  paginationHtml,
} from '../utils/storefront-catalog.js';

function productFigureHtml(p) {
  const href = productHref(p);
  const img = p.image || '';
  const showMrp = p.showMrp === true;
  const discountEnabled = p.discountEnabled === true;
  const price = Number(p.price || 0);
  const mrp = showMrp ? Number(p.mrp || 0) : 0;
  const hasDiscount = discountEnabled && showMrp && mrp > 0 && price > 0 && price < mrp;
  const purchasable = p.isPurchasable !== false;

  return `
<div>
  <figure class="relative">
    <button class="absolute top-2 right-2 btn btn-icon btn-default wish-btn" data-id="${p.id}" aria-label="Add to wishlist">
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
    </button>
    <a href="${href}" class="d-block overflow-hidden rounded bg-neutral-200 h-80 max-sm:h-60" data-spa>
      <img src="${img || 'uikit-images/product-basic/1.png'}" class="w-full h-full" style="object-fit:contain;" alt="${p.name}" loading="lazy">
    </a>
    <figcaption class="py-3 d-grid gap-1">
      <p class="mb-1 overflow-hidden" style="height:40px;">
        <a href="${href}" class="text-initial hover:text-primary text-decoration-none" style="font-size:13px;" data-spa>${p.name}</a>
      </p>
      ${p.brandName ? `<span class="text-secondary" style="font-size:12px;">${p.brandName}</span>` : ''}
      <p class="mb-2">
        ${hasDiscount ? `<del class="text-secondary mr-2">$${mrp.toFixed(2)}</del>` : ''}
        <strong class="text-lg text-primary">$${price.toFixed(2)}</strong>
      </p>
      ${!purchasable ? '<span class="text-secondary" style="font-size:12px;">Currently unavailable</span>' : ''}
      <button class="btn btn-neutral lg:w-full add-to-cart-btn"
        data-id="${p.id}" data-name="${String(p.name).replace(/"/g, '&quot;')}"
        data-price="${price}" data-img="${img}" data-slug="${p.slug || ''}"
        ${!purchasable ? 'disabled style="opacity:.5"' : ''}>
        <svg width="18" height="18" viewBox="0 0 21 20" fill="none"><path d="M18.3769 9.58333L18.6089 8.19985C18.7605 7.29524 18.8363 6.84293 18.5935 6.54647C18.3507 6.25 17.9044 6.25 17.0119 6.25L4.65466 6.25C3.76214 6.25 3.31588 6.25 3.07307 6.54647C2.83026 6.84293 2.90609 7.29524 3.05773 8.19985L4.0607 14.1829C4.39314 16.1659 4.55935 17.1574 5.238 17.7454C5.91665 18.3333 6.89492 18.3333 8.85147 18.3333H10.8333" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12.4999 14.9998L19.1666 14.9998M15.8333 18.3332L15.8333 11.6665" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M15.4166 6.24984C15.4166 3.71853 13.3646 1.6665 10.8333 1.6665C8.30197 1.6665 6.24994 3.71853 6.24994 6.24984" stroke="currentColor" stroke-width="1.5"/></svg>
        Add to cart
      </button>
    </figcaption>
  </figure>
</div>`;
}

function listingNavigate(ctx, updates = {}) {
  const next = {
    search: ctx.search || undefined,
    sort: ctx.sort !== 'newest' ? ctx.sort : undefined,
    page: ctx.page > 1 ? ctx.page : undefined,
    minPrice: ctx.minPrice || undefined,
    maxPrice: ctx.maxPrice || undefined,
    brand: ctx.brandSlug || undefined,
    ...updates,
  };
  if (next.page === 1) delete next.page;
  if (next.sort === 'newest' || !next.sort) delete next.sort;

  if (ctx.brandSlug && !ctx.categorySlug) {
    navigate('brands', { brand: ctx.brandSlug, ...next });
  } else if (ctx.categorySlug) {
    navigate('category', { category: ctx.categorySlug, ...next });
  } else {
    navigate('products', next);
  }
}

export async function mountProducts(outlet, params) {
  const search = params.get('search') || '';
  const categorySlug = params.get('category') || '';
  const brandSlug = params.get('brand') || '';
  const page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1);
  const sort = params.get('sort') || 'newest';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';

  const ctx = { search, categorySlug, brandSlug, page, sort, minPrice, maxPrice };

  let categoryMeta = null;
  let brandMeta = null;
  let allCategories = [];
  let allBrands = [];
  let metaError = null;

  try {
    const [catRes, brandRes] = await Promise.all([
      api.categories.list({ limit: 100 }),
      api.brands.list({ limit: 100 }),
    ]);
    allCategories = catRes.data || [];
    allBrands = brandRes.data || [];

    if (categorySlug) {
      categoryMeta = resolveBySlug(allCategories, categorySlug);
    }
    if (brandSlug) {
      brandMeta = resolveBySlug(allBrands, brandSlug);
    }
  } catch (err) {
    metaError = err;
    console.error('[products-view] Failed to load filter metadata:', err);
  }

  const categoryId = categoryMeta?.id ?? null;
  const brandId = brandMeta?.id ?? null;

  const pageTitle = categoryMeta?.name
    || brandMeta?.name
    || (search ? `Search: "${search}"` : 'All Products');

  document.title = `${pageTitle} — StoreFront`;

  outlet.innerHTML = `
<section class="pb-4">
  <div class="container">
    <header class="py-8">
      <h2>${pageTitle}</h2>
      ${categoryMeta?.description ? `<p class="text-secondary mt-2">${categoryMeta.description}</p>` : ''}
      ${brandMeta?.description ? `<p class="text-secondary mt-2">${brandMeta.description}</p>` : ''}
    </header>
  </div>
</section>

<section class="py-10">
  <div class="container">
    <div class="row">

      <aside class="md:col-3 mb-8">
        <button class="btn btn-default mb-3 w-100% md:hidden" onclick="this.nextElementSibling.classList.toggle('hidden')">
          Show/Hide filters
        </button>
        <div class="md:d-block pr-4" id="filtersPanel">

          <details open class="mb-6">
            <summary class="font-semibold text-lg">Categories</summary>
            <div class="pt-3">
              <nav class="nav nav-compact nav-col">
                <a class="nav-link bg-neutral-100 filter-link ${!categorySlug ? 'text-primary' : ''}" href="/products" data-spa>All products</a>
                <a class="nav-link bg-neutral-100 filter-link" href="/categories" data-spa>Browse categories</a>
                ${allCategories.slice(0, 20).map((c) => {
                  const slug = c.slug || slugify(c.name);
                  const active = categorySlug && slug === (categoryMeta?.slug || categorySlug);
                  return `<a class="nav-link bg-neutral-100 filter-link ${active ? 'text-primary' : ''}" href="/${encodeURIComponent(slug)}" data-spa>${c.name}</a>`;
                }).join('')}
              </nav>
            </div>
          </details>

          <details open class="mb-6">
            <summary class="font-semibold text-lg">Brands</summary>
            <div class="pt-3">
              <nav class="nav nav-compact nav-col">
                <a class="nav-link bg-neutral-100 filter-link" href="/brands" data-spa>Browse brands</a>
                ${allBrands.slice(0, 20).map((b) => {
                  const slug = b.slug || slugify(b.name);
                  const active = brandSlug && slug === (brandMeta?.slug || brandSlug);
                  return `<a class="nav-link bg-neutral-100 filter-link ${active ? 'text-primary' : ''}" href="/brands/${encodeURIComponent(slug)}" data-spa>${b.name}</a>`;
                }).join('')}
              </nav>
            </div>
          </details>

          <details open class="mb-6">
            <summary class="font-semibold text-lg">Price range</summary>
            <div class="pt-3">
              <div class="d-flex gap-4 justify-content-between my-3">
                <div><label class="text-secondary">Min</label><input class="form-control" id="priceMin" placeholder="Min" type="number" value="${minPrice}"></div>
                <div><label class="text-secondary">Max</label><input class="form-control" id="priceMax" placeholder="Max" type="number" value="${maxPrice}"></div>
              </div>
              <button class="btn btn-primary-subtle w-100% apply-price-btn">Apply</button>
            </div>
          </details>

          <details open class="mb-6">
            <summary class="font-semibold text-lg">Sort by</summary>
            <div class="pt-3">
              <select class="form-select sort-select">
                <option value="newest" ${sort === 'newest' || !sort ? 'selected' : ''}>Newest first</option>
                <option value="price_asc" ${sort === 'price_asc' ? 'selected' : ''}>Price: Low to High</option>
                <option value="price_desc" ${sort === 'price_desc' ? 'selected' : ''}>Price: High to Low</option>
                <option value="name_asc" ${sort === 'name_asc' ? 'selected' : ''}>Name: A–Z</option>
              </select>
            </div>
          </details>

        </div>
      </aside>

      <main class="md:col-9">
        <header class="d-flex align-items-center border-bottom mb-4 pb-4">
          <div id="resultsCount" class="text-secondary" style="font-size:14px;">Loading…</div>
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

  const grid = outlet.querySelector('#productGrid');
  const countEl = outlet.querySelector('#resultsCount');
  const paginationEl = outlet.querySelector('#pagination');

  if (metaError && !allCategories.length && !allBrands.length) {
    grid.innerHTML = `<div class="col-12 py-10 text-center"><p class="text-secondary mb-3">Could not load catalog filters.</p><button class="btn btn-primary" id="retryBtn">Retry</button></div>`;
    outlet.querySelector('#retryBtn')?.addEventListener('click', () => navigate('products', Object.fromEntries(params.entries())));
    return;
  }

  const sortApi = mapSortToApi(sort);
  let listError = null;
  let products = [];
  let pagination = null;

  try {
    const query = {
      page,
      limit: DEFAULT_PAGE_SIZE,
      search: search || undefined,
      categoryId: categoryId || undefined,
      brandId: brandId || undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      sort: sortApi.sort,
      order: sortApi.order,
      purchasable: true,
    };

    const res = await api.products.list(query);
    products = (res.data || []).map(mapListProduct);
    pagination = res.pagination;
  } catch (err) {
    listError = err;
    console.error('[products-view] Error fetching products:', err);
  }

  if (listError) {
    grid.innerHTML = `<div class="col-12 py-10 text-center"><p class="text-secondary mb-3">Could not load products. Please try again.</p><button class="btn btn-primary" id="retryListBtn">Retry</button></div>`;
    countEl.textContent = '';
    outlet.querySelector('#retryListBtn')?.addEventListener('click', () => listingNavigate(ctx));
    return;
  }

  const total = pagination?.total ?? products.length;
  const from = total === 0 ? 0 : ((pagination?.page ?? page) - 1) * (pagination?.limit ?? DEFAULT_PAGE_SIZE) + 1;
  const to = Math.min(from + products.length - 1, total);

  countEl.textContent = total
    ? `Showing ${from}–${to} of ${total} products`
    : 'No products found';

  if (products.length === 0) {
    grid.innerHTML = `<div class="col-12 py-10 text-center text-secondary">No products found. <a href="/products" data-spa class="text-primary">Clear filters</a></div>`;
  } else {
    grid.innerHTML = products.map(productFigureHtml).join('');
  }

  if (pagination && pagination.totalPages > 1) {
    paginationEl.innerHTML = paginationHtml(pagination, (p) => {
      const q = {
        search: search || undefined,
        sort: sort !== 'newest' ? sort : undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        page: p,
      };
      if (brandSlug && !categorySlug) return buildPageUrl(`/brands/${encodeURIComponent(brandSlug)}`, q);
      if (categorySlug) return buildPageUrl(`/${encodeURIComponent(categorySlug)}`, q);
      return buildPageUrl('/products', q);
    });
  } else {
    paginationEl.innerHTML = '';
  }

  outlet.querySelector('.sort-select')?.addEventListener('change', (e) => {
    listingNavigate(ctx, { sort: e.target.value, page: 1 });
  });

  outlet.querySelector('.apply-price-btn')?.addEventListener('click', () => {
    const nextMin = outlet.querySelector('#priceMin')?.value.trim();
    const nextMax = outlet.querySelector('#priceMax')?.value.trim();
    listingNavigate(ctx, {
      minPrice: nextMin || undefined,
      maxPrice: nextMax || undefined,
      page: 1,
    });
  });

  outlet.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-to-cart-btn');
    if (btn) {
      if (btn.disabled) return;
      const { id, name, price, img } = btn.dataset;
      const product = products.find((p) => String(p.id) === String(id));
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
    }
  });
}
