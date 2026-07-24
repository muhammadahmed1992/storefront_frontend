import { api } from '../components/api.js';
import { cartStore } from '../components/api.js';
import { getRenderGeneration, isActiveRender, normalizePathname } from '../components/spa-router.js';
import {
  Routes,
  goToProductListing,
  buildClearProductListingFiltersHref,
  createProductListingContextFromParams,
  buildProductListingHref,
  buildProductListingPageHref,
  buildListingBreadcrumbs,
  renderBreadcrumbsHtml,
  getCategorySlug,
  getBrandSlug,
  getSortComposite,
  LISTING_PRIMARY,
} from '../utils/routing/navigation.js';
import { productListFilter } from '../services/list-query.js';
import {
  DEFAULT_PAGE_SIZE,
  mapListProduct,
  resolveBySlug,
  slugify,
  paginationControls,
  bindPaginationControls,
  pricingHtml,
  mapVariantPricing,
} from '../utils/storefront-catalog.js';
import { hasFeature, FEATURES } from '../utils/features.js';
import {
  sortStorefrontCampaigns,
  findCampaignForCategory,
  findCampaignForBrand,
  campaignBannerHtml,
  productEffectiveDiscountBadgeHtml,
} from '../utils/campaign-storefront.js';
import { consumeCategoryBootstrap, consumeBrandBootstrap, consumeProductsBootstrap } from '../utils/storefront-bootstrap.js';
import {
  applyProductListingGridSkeleton,
  clearListingCsrPending,
  matchesBrandBootstrapContext,
  matchesCategoryBootstrapContext,
  matchesProductsBootstrapContext,
} from '../utils/storefront-listing-bootstrap.js';

function syncSsrListingFilterUi(outlet, ctx, { categorySlug, brandSlug, sort, minPrice, maxPrice }) {
  outlet.querySelectorAll('.filter-link').forEach((link) => {
    link.classList.remove('text-primary');
  });

  if (categorySlug) {
    outlet.querySelectorAll('#filtersPanel a.filter-link[href*="/categories/"], #filtersPanel a.filter-link[href*="category="]').forEach((link) => {
      const href = link.getAttribute('href') || '';
      if (
        href.includes(`/categories/${categorySlug}`)
        || href.includes(`category=${encodeURIComponent(categorySlug)}`)
        || href.includes(`category=${categorySlug}`)
      ) {
        link.classList.add('text-primary');
      }
    });
  }

  if (brandSlug) {
    outlet.querySelectorAll('#filtersPanel a.filter-link[href*="brand="]').forEach((link) => {
      const href = link.getAttribute('href') || '';
      if (href.includes(`brand=${encodeURIComponent(brandSlug)}`) || href.includes(`brand=${brandSlug}`)) {
        link.classList.add('text-primary');
      }
    });
  }

  const sortSelect = outlet.querySelector('.sort-select');
  if (sortSelect) sortSelect.value = sort || 'newest';

  const priceMin = outlet.querySelector('#priceMin');
  const priceMax = outlet.querySelector('#priceMax');
  if (priceMin) priceMin.value = minPrice || '';
  if (priceMax) priceMax.value = maxPrice || '';
}

async function mountFilteredListingOnSsrShell(outlet, ctx, renderGen, options = {}) {
  const categorySlug = getCategorySlug(ctx);
  const brandSlug = getBrandSlug(ctx);
  const search = ctx.filters.search || '';
  const minPrice = ctx.filters.minPrice || '';
  const maxPrice = ctx.filters.maxPrice || '';
  const { page, pageSize } = ctx;
  const sort = getSortComposite(ctx);
  const bootstrap = options.bootstrap || null;

  clearListingCsrPending();

  const grid = outlet.querySelector('#productGrid');
  const countEl = outlet.querySelector('#resultsCount');
  const paginationEl = outlet.querySelector('#pagination');
  if (!grid || !countEl) return;

  if (!grid.querySelector('.listing-grid-skeleton-card')) {
    applyProductListingGridSkeleton(outlet);
  } else if (countEl.textContent !== 'Loading…') {
    countEl.textContent = 'Loading…';
  }

  syncSsrListingFilterUi(outlet, ctx, { categorySlug, brandSlug, sort, minPrice, maxPrice });

  let allCategories = bootstrap?.categories || [];
  let allBrands = bootstrap?.brands || [];

  if (!allCategories.length || !allBrands.length) {
    const metaResults = await Promise.allSettled([
      allCategories.length ? Promise.resolve({ data: allCategories }) : api.categories.list({ pageSize: 100 }),
      allBrands.length ? Promise.resolve({ data: allBrands }) : api.brands.list({ pageSize: 100 }),
    ]);

    if (!isActiveRender(renderGen) || !outlet.isConnected) return;

    const [catRes, brandRes] = metaResults;
    if (catRes.status === 'fulfilled') allCategories = catRes.value.data || [];
    if (brandRes.status === 'fulfilled') allBrands = brandRes.value.data || [];
  }

  const categoryMeta = categorySlug ? resolveBySlug(allCategories, categorySlug) : null;
  const brandMeta = brandSlug ? resolveBySlug(allBrands, brandSlug) : null;
  const categoryId = categoryMeta?.id ?? null;
  const brandId = brandMeta?.id ?? null;

  const resolvedTitle = categoryMeta?.name
    || brandMeta?.name
    || bootstrap?.category?.name
    || bootstrap?.brand?.name
    || (categorySlug ? categorySlug.replace(/-/g, ' ') : '')
    || (brandSlug ? brandSlug.replace(/-/g, ' ') : '')
    || (search ? `Search: "${search}"` : 'All Products');

  document.title = `${resolvedTitle} — StoreFront`;
  const pageTitleEl = outlet.querySelector('#productsPageTitle');
  if (pageTitleEl) pageTitleEl.textContent = resolvedTitle;

  let activeCampaigns = bootstrap?.campaigns || [];
  if (!activeCampaigns.length && hasFeature(FEATURES.CAMPAIGNS)) {
    try {
      const campaignRes = await api.storefront.listCampaigns({ pageSize: 100 });
      activeCampaigns = sortStorefrontCampaigns(campaignRes.data || []);
    } catch (err) {
      console.warn('[products-view] campaigns load failed:', err);
    }
  } else {
    activeCampaigns = sortStorefrontCampaigns(activeCampaigns);
  }

  if (!isActiveRender(renderGen) || !outlet.isConnected) return;

  const listingCampaign = categoryId
    ? findCampaignForCategory(categoryId, activeCampaigns)
    : brandId
      ? findCampaignForBrand(brandId, activeCampaigns)
      : null;
  const bannerEl = outlet.querySelector('#campaignListingBanner');
  if (bannerEl) {
    bannerEl.innerHTML = listingCampaign
      ? campaignBannerHtml(listingCampaign, {
          detailHref: Routes.campaign(listingCampaign.slug),
        })
      : '';
  }

  let listError = null;
  let products = [];
  let pagination = null;

  try {
    const filter = productListFilter({
      categoryId: categoryId || undefined,
      brandId: brandId || undefined,
      minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined,
    });

    const query = {
      page,
      pageSize,
      sortBy: ctx.sortBy,
      sortDir: ctx.sortDir,
      search: search || undefined,
      filter: Object.keys(filter).length ? filter : undefined,
      purchasable: true,
    };

    const res = await api.products.list(query);
    if (!isActiveRender(renderGen) || !outlet.isConnected) return;

    products = (res.data || []).map(mapListProduct);
    pagination = res.pagination;
  } catch (err) {
    listError = err;
    console.error('[products-view] Error fetching products:', err);
  }

  if (!isActiveRender(renderGen) || !outlet.isConnected) return;

  if (listError) {
    grid.innerHTML = `<div class="col-12 py-10 text-center"><p class="text-secondary mb-3">Could not load products. Please try again.</p><button class="btn btn-primary" id="retryListBtn">Retry</button></div>`;
    countEl.textContent = '';
    outlet.querySelector('#retryListBtn')?.addEventListener('click', () => goToProductListing(ctx));
    return;
  }

  const total = pagination?.total ?? products.length;
  const from = total === 0 ? 0 : ((pagination?.page ?? page) - 1) * (pagination?.limit ?? DEFAULT_PAGE_SIZE) + 1;
  const to = Math.min(from + products.length - 1, total);

  countEl.textContent = total
    ? `Showing ${from}–${to} of ${total} products`
    : 'No products found';

  if (products.length === 0) {
    grid.innerHTML = `<div class="col-12 py-10 text-center text-secondary">No products found. <a href="${buildClearProductListingFiltersHref()}" data-spa class="text-primary">Clear filters</a></div>`;
  } else {
    grid.innerHTML = products
      .map((p) => productFigureHtml(p, activeCampaigns))
      .join('');
  }

  if (paginationEl) {
    if (pagination) {
      paginationEl.innerHTML = paginationControls(pagination, {
        buildHref: (p) => buildProductListingPageHref(ctx, p),
        limit: pageSize,
      });
      bindPaginationControls(outlet, (nextLimit) => {
        goToProductListing(ctx, { pageSize: nextLimit });
      });
    } else {
      paginationEl.innerHTML = '';
    }
  }

  wireProductListingListeners(outlet, ctx, products);
}

function wireProductListingListeners(outlet, ctx, products) {
  outlet.querySelector('.sort-select')?.addEventListener('change', (e) => {
    goToProductListing(ctx, { sort: e.target.value });
  });

  outlet.querySelector('.apply-price-btn')?.addEventListener('click', () => {
    const nextMin = outlet.querySelector('#priceMin')?.value.trim() ?? '';
    const nextMax = outlet.querySelector('#priceMax')?.value.trim() ?? '';
    goToProductListing(ctx, {
      minPrice: nextMin,
      maxPrice: nextMax,
    });
  });

  bindPaginationControls(outlet, (nextLimit) => {
    goToProductListing(ctx, { pageSize: nextLimit });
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

function productFigureHtml(p, campaigns) {
  const href = Routes.productFromCatalog(p);
  const img = p.image || '';
  const pricing = mapVariantPricing(p.variant, p);
  const purchasable = p.isPurchasable !== false;
  const badge = productEffectiveDiscountBadgeHtml(p, campaigns, pricing.finalPrice);

  return `
<div>
  <figure class="relative">
    <a href="${href}" class="d-block overflow-hidden rounded bg-neutral-200 h-80 max-sm:h-60" data-spa style="position:relative;">
      ${badge}
      <img src="${img || 'uikit-images/product-basic/1.png'}" class="w-full h-full" style="object-fit:contain;" alt="${p.name}" loading="lazy">
    </a>
    <figcaption class="py-3 d-grid gap-1">
      <p class="mb-1 overflow-hidden" style="height:40px;">
        <a href="${href}" class="text-initial hover:text-primary text-decoration-none" style="font-size:13px;" data-spa>${p.name}</a>
      </p>
      ${p.brandName ? `<span class="text-secondary" style="font-size:12px;">${p.brandName}</span>` : ''}
      <p class="mb-2">${pricingHtml(pricing, p.currency)}</p>
      ${!purchasable ? '<span class="text-secondary" style="font-size:12px;">Currently unavailable</span>' : ''}
      <button class="btn btn-neutral lg:w-full add-to-cart-btn"
        data-id="${p.id}" data-item-id="${p.variant ? `${p.id}-v${p.variant.id}` : p.id}"
        data-name="${String(p.name).replace(/"/g, '&quot;')}"
        data-price="${pricing.finalPrice}" data-img="${img}" data-slug="${p.slug || ''}"
        ${!purchasable ? 'disabled style="opacity:.5"' : ''}>
        Add to cart
      </button>
    </figcaption>
  </figure>
</div>`;
}

export async function mountProducts(outlet, params) {
  const renderGen = getRenderGeneration();
  const ctx = createProductListingContextFromParams(params);
  const categorySlug = getCategorySlug(ctx);
  const brandSlug = getBrandSlug(ctx);
  const search = ctx.filters.search || '';
  const minPrice = ctx.filters.minPrice || '';
  const maxPrice = ctx.filters.maxPrice || '';
  const { page, pageSize } = ctx;
  const sort = getSortComposite(ctx);

  const isProductsHubPath = normalizePathname(window.location.pathname) === '/products';
  const productsBootstrap = isProductsHubPath ? consumeProductsBootstrap() : null;
  const categoryBootstrap = categorySlug
    ? consumeCategoryBootstrap(categorySlug)
    : null;
  const brandBootstrap = brandSlug
    ? consumeBrandBootstrap(brandSlug)
    : null;
  const isSsrCategory = Boolean(
    categoryBootstrap
    && outlet.getAttribute('data-storefront-ssr') === 'category'
    && matchesCategoryBootstrapContext(ctx, categoryBootstrap),
  );
  const isSsrBrand = Boolean(
    brandBootstrap
    && outlet.getAttribute('data-storefront-ssr') === 'brand'
    && matchesBrandBootstrapContext(ctx, brandBootstrap),
  );
  const isSsrProducts = Boolean(
    productsBootstrap
    && outlet.getAttribute('data-storefront-ssr') === 'products'
    && matchesProductsBootstrapContext(ctx, productsBootstrap),
  );
  const isSsrCategoryShell = Boolean(
    categorySlug
    && outlet.getAttribute('data-storefront-ssr') === 'category'
    && outlet.getAttribute('data-category-slug') === categorySlug,
  );
  const isSsrBrandShell = Boolean(
    brandSlug
    && outlet.getAttribute('data-storefront-ssr') === 'brand'
    && outlet.getAttribute('data-brand-slug') === brandSlug,
  );
  const isSsrProductsShell = Boolean(
    isProductsHubPath
    && outlet.getAttribute('data-storefront-ssr') === 'products',
  );

  if (isSsrCategory) {
    const products = (categoryBootstrap.products || []).map(mapListProduct);
    const categoryMeta = categoryBootstrap.category || null;
    const resolvedTitle = categoryMeta?.name || categorySlug.replace(/-/g, ' ');
    document.title = `${resolvedTitle} — StoreFront`;
    wireProductListingListeners(outlet, ctx, products);
    return;
  }

  if (isSsrBrand) {
    const products = (brandBootstrap.products || []).map(mapListProduct);
    const brandMeta = brandBootstrap.brand || null;
    const resolvedTitle = brandMeta?.name || brandSlug.replace(/-/g, ' ');
    document.title = `${resolvedTitle} — StoreFront`;
    wireProductListingListeners(outlet, ctx, products);
    return;
  }

  if (isSsrProducts) {
    const products = (productsBootstrap.products || []).map(mapListProduct);
    document.title = 'All Products — StoreFront';
    wireProductListingListeners(outlet, ctx, products);
    return;
  }

  if (isSsrCategoryShell && !isSsrCategory) {
    return mountFilteredListingOnSsrShell(outlet, ctx, renderGen, {
      bootstrap: categoryBootstrap,
    });
  }

  if (isSsrBrandShell && !isSsrBrand) {
    return mountFilteredListingOnSsrShell(outlet, ctx, renderGen, {
      bootstrap: brandBootstrap,
    });
  }

  if (isSsrProductsShell && !isSsrProducts) {
    return mountFilteredListingOnSsrShell(outlet, ctx, renderGen, {
      bootstrap: productsBootstrap,
    });
  }

  let categoryMeta = null;
  let brandMeta = null;
  let allCategories = [];
  let allBrands = [];

  const pageTitle = (search ? `Search: "${search}"` : 'All Products');

  document.title = `${pageTitle} — StoreFront`;

  const breadcrumbs = buildListingBreadcrumbs(ctx, {});

  outlet.innerHTML = `
<section class="bg-neutral-100 py-3">
  <div class="container">
    <ul class="d-flex links-color-secondary text-secondary gap-1 flex-wrap mb-0">
      ${renderBreadcrumbsHtml(breadcrumbs)}
    </ul>
  </div>
</section>
<section class="pb-4">
  <div class="container">
    <header class="py-8">
      <h2 id="productsPageTitle">${pageTitle}</h2>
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
          <div class="text-secondary py-3">Loading filters…</div>
        </div>
      </aside>

      <main class="md:col-9">
        <div id="campaignListingBanner"></div>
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
  const filtersPanel = outlet.querySelector('#filtersPanel');
  const pageTitleEl = outlet.querySelector('#productsPageTitle');

  if (!grid || !countEl) return;

  const metaResults = await Promise.allSettled([
    api.categories.list({ pageSize: 100 }),
    api.brands.list({ pageSize: 100 }),
  ]);

  if (!isActiveRender(renderGen) || !outlet.isConnected) return;

  const [catRes, brandRes] = metaResults;
  if (catRes.status === 'fulfilled') allCategories = catRes.value.data || [];
  if (brandRes.status === 'fulfilled') allBrands = brandRes.value.data || [];
  if (catRes.status === 'rejected') console.error('[products-view] Failed to load categories:', catRes.reason);
  if (brandRes.status === 'rejected') console.error('[products-view] Failed to load brands:', brandRes.reason);

  if (categorySlug) {
    categoryMeta = resolveBySlug(allCategories, categorySlug);
  }
  if (brandSlug) {
    brandMeta = resolveBySlug(allBrands, brandSlug);
  }

  const resolvedTitle = categoryMeta?.name
    || brandMeta?.name
    || (categorySlug ? categorySlug.replace(/-/g, ' ') : '')
    || (brandSlug ? brandSlug.replace(/-/g, ' ') : '')
    || (search ? `Search: "${search}"` : 'All Products');

  document.title = `${resolvedTitle} — StoreFront`;
  if (pageTitleEl) pageTitleEl.textContent = resolvedTitle;

  const breadcrumbsWithMeta = buildListingBreadcrumbs(ctx, {
    categoryName: categoryMeta?.name,
    brandName: brandMeta?.name,
  });
  const breadcrumbList = outlet.querySelector('.bg-neutral-100 ul');
  if (breadcrumbList) {
    breadcrumbList.innerHTML = renderBreadcrumbsHtml(breadcrumbsWithMeta);
  }

  if (filtersPanel) {
    const linkedBrandIds = categoryMeta?.brandIds?.length
      ? new Set(categoryMeta.brandIds.map(Number))
      : null;
    const sidebarBrands = linkedBrandIds
      ? allBrands.filter((b) => linkedBrandIds.has(Number(b.id)))
      : allBrands;

    filtersPanel.innerHTML = `
          <details open class="mb-6">
            <summary class="font-semibold text-lg">Categories</summary>
            <div class="pt-3">
              <nav class="nav nav-compact nav-col">
                <a class="nav-link bg-neutral-100 filter-link ${!categorySlug ? 'text-primary' : ''}" href="${buildProductListingHref(ctx, { primary: LISTING_PRIMARY.PRODUCTS, category: '', brand: '' })}" data-spa>All products</a>
                <a class="nav-link bg-neutral-100 filter-link" href="${Routes.categoryIndex()}" data-spa>Browse categories</a>
                ${allCategories.slice(0, 20).map((c) => {
                  const slug = c.slug || slugify(c.name);
                  const active = categorySlug && slug === (categoryMeta?.slug || categorySlug);
                  return `<a class="nav-link bg-neutral-100 filter-link ${active ? 'text-primary' : ''}" href="${buildProductListingHref(ctx, { category: slug })}" data-spa>${c.name}</a>`;
                }).join('')}
              </nav>
            </div>
          </details>

          <details open class="mb-6">
            <summary class="font-semibold text-lg">Brands</summary>
            <div class="pt-3">
              <nav class="nav nav-compact nav-col">
                <a class="nav-link bg-neutral-100 filter-link" href="${Routes.brandIndex()}" data-spa>Browse brands</a>
                ${sidebarBrands.slice(0, 20).map((b) => {
                  const slug = b.slug || slugify(b.name);
                  const active = brandSlug && slug === (brandMeta?.slug || brandSlug);
                  return `<a class="nav-link bg-neutral-100 filter-link ${active ? 'text-primary' : ''}" href="${buildProductListingHref(ctx, { brand: slug })}" data-spa>${b.name}</a>`;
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
          </details>`;
  }

  const categoryId = categoryMeta?.id ?? null;
  const brandId = brandMeta?.id ?? null;

  let activeCampaigns = [];
  if (hasFeature(FEATURES.CAMPAIGNS)) {
    try {
      const campaignRes = await api.storefront.listCampaigns({ pageSize: 100 });
      activeCampaigns = sortStorefrontCampaigns(campaignRes.data || []);
    } catch (err) {
      console.warn('[products-view] campaigns load failed:', err);
    }
  }

  const listingCampaign = categoryId
    ? findCampaignForCategory(categoryId, activeCampaigns)
    : brandId
      ? findCampaignForBrand(brandId, activeCampaigns)
      : null;
  const bannerEl = outlet.querySelector('#campaignListingBanner');
  if (bannerEl) {
    bannerEl.innerHTML = listingCampaign
      ? campaignBannerHtml(listingCampaign, {
          detailHref: Routes.campaign(listingCampaign.slug),
        })
      : '';
  }

  if (!allCategories.length && !allBrands.length && catRes.status === 'rejected' && brandRes.status === 'rejected') {
    grid.innerHTML = `<div class="col-12 py-10 text-center"><p class="text-secondary mb-3">Could not load catalog filters.</p><button class="btn btn-primary" id="retryBtn">Retry</button></div>`;
    outlet.querySelector('#retryBtn')?.addEventListener('click', () => goToProductListing(ctx));
    return;
  }

  let listError = null;
  let products = [];
  let pagination = null;

  try {
    const filter = productListFilter({
      categoryId: categoryId || undefined,
      brandId: brandId || undefined,
      minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined,
    });

    const query = {
      page,
      pageSize,
      sortBy: ctx.sortBy,
      sortDir: ctx.sortDir,
      search: search || undefined,
      filter: Object.keys(filter).length ? filter : undefined,
      purchasable: true,
    };

    const res = await api.products.list(query);
    if (!isActiveRender(renderGen) || !outlet.isConnected) return;

    products = (res.data || []).map(mapListProduct);
    pagination = res.pagination;
  } catch (err) {
    listError = err;
    console.error('[products-view] Error fetching products:', err);
  }

  if (!isActiveRender(renderGen) || !outlet.isConnected) return;

  if (listError) {
    grid.innerHTML = `<div class="col-12 py-10 text-center"><p class="text-secondary mb-3">Could not load products. Please try again.</p><button class="btn btn-primary" id="retryListBtn">Retry</button></div>`;
    countEl.textContent = '';
    outlet.querySelector('#retryListBtn')?.addEventListener('click', () => goToProductListing(ctx));
    return;
  }

  try {
    const total = pagination?.total ?? products.length;
    const from = total === 0 ? 0 : ((pagination?.page ?? page) - 1) * (pagination?.limit ?? DEFAULT_PAGE_SIZE) + 1;
    const to = Math.min(from + products.length - 1, total);

    countEl.textContent = total
      ? `Showing ${from}–${to} of ${total} products`
      : 'No products found';

    if (products.length === 0) {
      grid.innerHTML = `<div class="col-12 py-10 text-center text-secondary">No products found. <a href="${buildClearProductListingFiltersHref()}" data-spa class="text-primary">Clear filters</a></div>`;
    } else {
      grid.innerHTML = products
        .map((p) => productFigureHtml(p, activeCampaigns))
        .join('');
    }

    if (paginationEl) {
      if (pagination) {
        paginationEl.innerHTML = paginationControls(pagination, {
          buildHref: (p) => buildProductListingPageHref(ctx, p),
          limit: pageSize,
        });
        bindPaginationControls(outlet, (nextLimit) => {
          goToProductListing(ctx, { pageSize: nextLimit });
        });
      } else {
        paginationEl.innerHTML = '';
      }
    }
  } catch (err) {
    console.error('[products-view] Error rendering products:', err);
    grid.innerHTML = `<div class="col-12 py-10 text-center"><p class="text-secondary mb-3">Could not display products. Please try again.</p><button class="btn btn-primary" id="retryRenderBtn">Retry</button></div>`;
    countEl.textContent = '';
    outlet.querySelector('#retryRenderBtn')?.addEventListener('click', () => goToProductListing(ctx));
    return;
  }

  wireProductListingListeners(outlet, ctx, products);
}
