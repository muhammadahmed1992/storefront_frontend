import { api } from '../components/api.js';
import { cartStore } from '../components/api.js';
import { navigate, silentReplace, Routes, buildProductListingHref, buildListingBreadcrumbs, renderBreadcrumbsHtml, createListingContextFromProduct, createEmptyListingContext } from '../utils/routing/navigation.js';
import { getRenderGeneration, isActiveRender } from '../components/spa-router.js';
import {
  mapListProduct,
  previewUrl,
  slugify,
  mapVariantPricing,
  pricingHtml,
  pickDefaultVariant,
  isPurchasableVariant,
  variantStock,
} from '../utils/storefront-catalog.js';
import { productListFilter } from '../services/list-query.js';
import { formatCurrency } from '../utils/currency.js';
import { hasFeature, FEATURES } from '../utils/features.js';
import {
  sortStorefrontCampaigns,
  findBestCheckoutCampaignForProduct,
  productEffectiveDiscountBadgeHtml,
  campaignEndsInDays,
} from '../utils/campaign-storefront.js';

import { consumeProductBootstrap } from '../utils/storefront-bootstrap.js';
import { mountProductReviewsSection } from '../ui/reviews/product-reviews-section.js';

function matchesProductBootstrapContext(bootstrap, { slug, skuParam }) {
  const listing = bootstrap?.listingContext;
  if (!listing || listing.primary !== 'product') return false;
  if (listing.productSlug !== slug) return false;
  if (skuParam) return false;
  return true;
}

function wireRelatedProductListeners(outlet, related, activeCampaigns) {
  const relatedGrid = outlet.querySelector('#relatedGrid');
  if (!relatedGrid || !related.length) return;

  relatedGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-related-btn');
    if (!btn || btn.disabled) return;
    const { id, name, price, img } = btn.dataset;
    const item = related.find((p) => String(p.id) === String(id));
    cartStore.add(
      {
        id: parseInt(id, 10) || 0,
        name,
        price: parseFloat(price) || 0,
        primaryImageUrl: img,
        stockQuantity: item?.variant?.stockQuantity ?? 99,
      },
      1,
      item?.variant || null,
    );
    window.dispatchEvent(new CustomEvent('toast:show', {
      detail: { message: `${name.slice(0, 30)} added to cart!`, type: 'success' },
    }));
  });
}

function wireProductDetailInteractions(outlet, {
  product,
  categorySlug,
  slug,
  skuParam,
  related = [],
  activeCampaigns = [],
}) {
  const catSlug = categorySlug || slugify(product.categoryName || product.category_name || '');
  let selectedVariant = pickVariant(product, skuParam);
  const productImages = (product.images || []).slice().sort((a, b) => {
    if (a.isPrimary && !b.isPrimary) return -1;
    if (!a.isPrimary && b.isPrimary) return 1;
    return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
  });

  function resolveGalleryUrls() {
    const urls = productImages.length
      ? productImages.map((img) => previewUrl(img.imageUrl || img.image_url))
      : [previewUrl(product.primaryImageUrl || product.primary_image_url) || 'uikit-images/product-basic/1.png'];
    return urls.filter(Boolean);
  }

  let galleryUrls = resolveGalleryUrls();
  const mainImg = galleryUrls[0];

  function updateVariantUI() {
    if (!selectedVariant) return;
    const pricing = mapVariantPricing(selectedVariant, product);
    const stock = variantStock(selectedVariant);
    const purchasable = product.isPurchasable !== false && isPurchasableVariant(selectedVariant);
    const nextTitle = selectedVariant?.displayName || product.name;

    document.title = `${nextTitle} — StoreFront`;

    const priceEl = outlet.querySelector('#priceDisplay');
    const saveEl = outlet.querySelector('#saveDisplay');
    const stockEl = outlet.querySelector('#stockDisplay');
    const titleEl = outlet.querySelector('#productTitle');
    const addBtn = outlet.querySelector('#addToCartBtn');
    const buyBtn = outlet.querySelector('#buyNowBtn');
    const mainImgEl = outlet.querySelector('#mainImg');
    const variantSelect = outlet.querySelector('#variantSelect');
    const breadProduct = outlet.querySelector('#breadProduct');

    if (titleEl) titleEl.textContent = nextTitle;
    if (breadProduct) breadProduct.textContent = nextTitle;
    if (priceEl) priceEl.innerHTML = pricingHtml(pricing, undefined, { size: 'lg' });
    if (saveEl) {
      saveEl.textContent = pricing.hasDiscount
        ? `You save ${formatCurrency(pricing.referencePrice - pricing.finalPrice)} (${Math.round(pricing.discountPercent)}% off)`
        : '';
      saveEl.style.display = pricing.hasDiscount ? '' : 'none';
    }
    if (stockEl) {
      stockEl.className = purchasable ? 'text-green d-flex align-items-center mb-3' : 'text-secondary d-flex align-items-center mb-3';
      stockEl.innerHTML = `${purchasable ? 'In stock' : (stock <= 0 ? 'Out of stock' : 'Currently unavailable')}${selectedVariant?.sku ? `<span class="text-muted ml-2">• SKU: ${selectedVariant.sku}</span>` : ''}`;
    }
    if (addBtn) addBtn.disabled = !purchasable;
    if (buyBtn) buyBtn.disabled = !purchasable;
    if (variantSelect && selectedVariant?.id) {
      variantSelect.value = String(selectedVariant.id);
    }
    if (mainImgEl && galleryUrls[0]) {
      mainImgEl.src = galleryUrls[0];
      mainImgEl.alt = nextTitle;
    }
  }

  outlet.querySelectorAll('.thumb-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const mainImgEl = outlet.querySelector('#mainImg');
      if (mainImgEl) mainImgEl.src = btn.dataset.src;
    });
  });

  const qtyInput = outlet.querySelector('#qtyInput');
  outlet.querySelector('#qtyMinus')?.addEventListener('click', () => {
    qtyInput.value = Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1);
  });
  outlet.querySelector('#qtyPlus')?.addEventListener('click', () => {
    qtyInput.value = Math.min(99, (parseInt(qtyInput.value, 10) || 1) + 1);
  });

  outlet.querySelector('#variantSelect')?.addEventListener('change', (e) => {
    const vid = parseInt(e.target.value, 10);
    selectedVariant = product.variants.find((v) => v.id === vid) || selectedVariant;
    if (selectedVariant?.sku && catSlug && slug) {
      silentReplace('product', { category: catSlug, slug, sku: selectedVariant.sku });
    }
    updateVariantUI();
  });

  function doAddToCart() {
    if (!selectedVariant) return;
    const stock = variantStock(selectedVariant);
    const purchasable = product.isPurchasable !== false && isPurchasableVariant(selectedVariant);
    if (!purchasable) return;
    const qty = parseInt(qtyInput?.value || '1', 10) || 1;
    const lineName = selectedVariant.displayName || product.name;
    const pricing = mapVariantPricing(selectedVariant, product);
    cartStore.add(
      {
        id: product.id,
        name: lineName,
        price: pricing.finalPrice,
        finalPrice: pricing.finalPrice,
        referencePrice: pricing.referencePrice,
        primaryImageUrl: mainImg,
        stockQuantity: stock,
        showMrp: product.showMrp ?? product.show_mrp,
      },
      qty,
      selectedVariant,
    );
    window.dispatchEvent(new CustomEvent('toast:show', {
      detail: { message: `${lineName.slice(0, 30)} added to cart!`, type: 'success' },
    }));
  }

  outlet.querySelector('#addToCartBtn')?.addEventListener('click', doAddToCart);
  outlet.querySelector('#buyNowBtn')?.addEventListener('click', () => {
    doAddToCart();
    navigate('cart');
  });

  wireRelatedProductListeners(outlet, related, activeCampaigns);
}

function relatedCardHtml(p, campaigns) {
  const href = Routes.productFromCatalog(p);
  const img = p.image || 'uikit-images/product-basic/1.png';
  const pricing = mapVariantPricing(p.variant, p);
  const badge = productEffectiveDiscountBadgeHtml(p, campaigns, pricing.finalPrice);
  return `
<div>
  <figure class="relative">
    <a href="${href}" class="d-block overflow-hidden rounded bg-neutral-200 h-80 max-sm:h-60" data-spa style="position:relative;">
      ${badge}
      <img src="${img}" class="w-full h-full" style="object-fit:contain;" alt="${p.name}" loading="lazy">
    </a>
    <figcaption class="py-3 d-grid gap-1">
      <p class="mb-1" style="height:40px;overflow:hidden;font-size:13px;">
        <a href="${href}" class="text-initial hover:text-primary text-decoration-none" data-spa>${p.name}</a>
      </p>
      <p class="mb-2">${pricingHtml(pricing)}</p>
      <button class="btn btn-neutral w-full add-related-btn"
        data-id="${p.id}" data-name="${String(p.name).replace(/"/g, '&quot;')}"
        data-price="${p.price}" data-img="${img}"
        ${p.isPurchasable === false ? 'disabled style="opacity:.5"' : ''}>Add to cart</button>
    </figcaption>
  </figure>
</div>`;
}

async function resolveProduct(params) {
  const id = params.get('id');
  const slug = params.get('slug');

  if (id && /^\d+$/.test(id)) {
    return api.products.get(id);
  }

  if (slug) {
    const res = await api.products.list({ search: slug, pageSize: 50, purchasable: true });
    const items = res.data || [];
    const match = items.find((p) => String(p.slug || '').toLowerCase() === slug.toLowerCase())
      || items.find((p) => slugify(p.name) === slug.toLowerCase());
    if (match) {
      return api.products.get(match.id);
    }
  }

  throw new Error('Product not found');
}

function activeVariants(product) {
  return (product.variants || []).filter((v) => v.isActive !== false);
}

function pickVariant(product, skuParam) {
  const variants = activeVariants(product);
  if (!variants.length) return null;
  if (skuParam) {
    const bySku = variants.find((v) => String(v.sku || '').toLowerCase() === skuParam.toLowerCase());
    if (bySku) return bySku;
  }
  return pickDefaultVariant(variants);
}

function variantLabel(v) {
  const attrs = v.attributes || v.attrs || [];
  if (attrs.length) {
    return attrs.map((a) => a.attributeValue || a.value).filter(Boolean).join(' / ');
  }
  return v.sku || `Variant ${v.id}`;
}

export async function mountProduct(outlet, params) {
  const renderGen = getRenderGeneration();
  const categorySlug = params.get('category') || '';
  const slug = params.get('slug') || '';
  const skuParam = params.get('sku') || '';

  const productBootstrap = consumeProductBootstrap(slug);
  const isSsrProduct = Boolean(
    productBootstrap
    && outlet.getAttribute('data-storefront-ssr') === 'product'
    && outlet.getAttribute('data-product-slug') === slug
    && matchesProductBootstrapContext(productBootstrap, { slug, skuParam }),
  );

  if (isSsrProduct) {
    const product = productBootstrap.product;
    const related = (productBootstrap.relatedProducts || []).map(mapListProduct);
    const activeCampaigns = sortStorefrontCampaigns(productBootstrap.campaigns || []);
    const catSlug = productBootstrap.categorySlug || categorySlug;
    const displayTitle = pickVariant(product, '')?.displayName || product.name;
    document.title = `${displayTitle} — StoreFront`;
    wireProductDetailInteractions(outlet, {
      product,
      categorySlug: catSlug,
      slug,
      skuParam: '',
      related,
      activeCampaigns,
    });
    void mountProductReviewsSection(outlet, product.id);
    return;
  }

  outlet.innerHTML = `
<section class="bg-neutral-100 py-4">
  <div class="container">
    <ul class="d-flex links-color-secondary text-secondary gap-1 flex-wrap mb-0" id="breadcrumbList">
      <li><a href="${Routes.home()}" data-spa>Home</a></li>
      <li><span class="px-1">/</span><a href="${Routes.products()}" data-spa>Products</a></li>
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

  let product;
  try {
    product = await resolveProduct(params);
  } catch (err) {
    if (!isActiveRender(renderGen) || !outlet.isConnected) return;
    console.error('[product-detail] load failed:', err);
    outlet.querySelector('#productContent').innerHTML = `
<div class="py-10 text-center">
  <h5 class="mb-3">Product not found</h5>
  <p class="text-secondary mb-4">This product may be unavailable or the link is incorrect.</p>
  <a href="${Routes.products()}" class="btn btn-primary" data-spa>Browse products</a>
</div>`;
    outlet.querySelector('#breadProduct').textContent = 'Not found';
    return;
  }

  if (!isActiveRender(renderGen) || !outlet.isConnected) return;

  try {
    await renderProductDetail(outlet, {
      product,
      categorySlug,
      slug,
      skuParam,
      renderGen,
    });
  } catch (err) {
    if (!isActiveRender(renderGen) || !outlet.isConnected) return;
    console.error('[product-detail] render failed:', err);
    outlet.querySelector('#productContent').innerHTML = `
<div class="py-10 text-center">
  <h5 class="mb-3">Could not display product</h5>
  <p class="text-secondary mb-4">The product loaded but the page failed to render. Please try again.</p>
  <button class="btn btn-primary" id="productRenderRetryBtn">Retry</button>
</div>`;
    outlet.querySelector('#productRenderRetryBtn')?.addEventListener('click', () => navigate('product', {
      category: categorySlug,
      slug,
      sku: skuParam,
    }));
  }
}

async function renderProductDetail(outlet, { product, categorySlug, slug, skuParam, renderGen }) {
  const catSlug = categorySlug || slugify(product.categoryName || product.category_name || '');
  const brandSlug = product.brandSlug || product.brand_slug || slugify(product.brandName || '');

  let activeCampaigns = [];
  let productCampaign = null;
  if (hasFeature(FEATURES.CAMPAIGNS)) {
    try {
      const cRes = await api.storefront.listCampaigns({ pageSize: 100 });
      activeCampaigns = sortStorefrontCampaigns(cRes.data || []);
      const defaultPricing = mapVariantPricing(pickDefaultVariant(product.variants), product);
      productCampaign = findBestCheckoutCampaignForProduct(
        product,
        activeCampaigns,
        defaultPricing.finalPrice,
      );
    } catch (err) {
      console.warn('[product-detail] campaigns load failed:', err);
    }
  }

  const campaignEndsLabel = productCampaign
    ? (() => {
        const days = campaignEndsInDays(productCampaign.validUntil);
        if (days == null) return '';
        if (days === 0) return 'Ends today';
        if (days === 1) return 'Ends in 1 day';
        return `Ends in ${days} days`;
      })()
    : '';

  let selectedVariant = pickVariant(product, skuParam);
  let galleryUrls = [];
  const productImages = (product.images || []).slice().sort((a, b) => {
    if (a.isPrimary && !b.isPrimary) return -1;
    if (!a.isPrimary && b.isPrimary) return 1;
    return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
  });

  const displayTitle = selectedVariant?.displayName || product.name;
  const listingCtx = createListingContextFromProduct(product, catSlug);

  const breadcrumbs = buildListingBreadcrumbs(listingCtx, {
    categoryName: product.categoryName || product.category_name,
    brandName: product.brandName,
    productName: displayTitle,
  });

  const breadcrumbList = outlet.querySelector('#breadcrumbList');
  if (breadcrumbList) {
    breadcrumbList.innerHTML = renderBreadcrumbsHtml(breadcrumbs);
  }
  const breadProduct = outlet.querySelector('#breadProduct');
  if (breadProduct) breadProduct.textContent = displayTitle;

  const catHref = catSlug
    ? buildProductListingHref(createEmptyListingContext(), { category: catSlug })
    : Routes.products();
  const brandHref = brandSlug
    ? buildProductListingHref(createEmptyListingContext(), { brand: brandSlug })
    : null;

  function resolveGalleryUrls() {
    const urls = productImages.length
      ? productImages.map((img) => previewUrl(img.imageUrl || img.image_url))
      : [previewUrl(product.primaryImageUrl || product.primary_image_url) || 'uikit-images/product-basic/1.png'];
    return urls.filter(Boolean);
  }

  galleryUrls = resolveGalleryUrls();

  const mainImg = galleryUrls[0];
  const initialPricing = mapVariantPricing(selectedVariant, product);
  const initialStock = variantStock(selectedVariant);
  const initialPurchasable = product.isPurchasable !== false && isPurchasableVariant(selectedVariant);

  document.title = `${displayTitle} — StoreFront`;

  const productContent = outlet.querySelector('#productContent');
  if (!productContent) return;

  productContent.innerHTML = `
<div class="row">

  <aside class="lg:col-5 md:col-6">
    <figure class="gallery-wrap mb-5 lg:mb-0">
      <a href="${mainImg}" class="d-block bg-neutral-200 rounded" style="height:450px;">
        <img src="${mainImg}" alt="${displayTitle}" class="w-full h-full rounded" style="object-fit:contain;" id="mainImg">
      </a>
      ${galleryUrls.length > 1 ? `
      <div class="my-3 gap-1 overflow-auto whitespace-nowrap scrollbar-thin text-center">
        ${galleryUrls.map((src, i) => `
        <a href="#" class="item-thumb hover:opacity-80 thumb-btn" data-src="${src}">
          <img class="rounded" height="70" src="${src}" alt="Thumb ${i + 1}" style="object-fit:contain;">
        </a>`).join('')}
      </div>` : ''}
    </figure>
  </aside>

  <main class="lg:col-4 md:col-6">
    <article>
      <h5 class="mt-2" id="productTitle">${displayTitle}</h5>
      ${product.brandName && brandHref ? `<p class="text-secondary mb-2"><a href="${brandHref}" data-spa>${product.brandName}</a></p>` : ''}
      ${product.categoryName ? `<p class="text-secondary mb-2"><a href="${catHref}" data-spa>${product.categoryName}</a></p>` : ''}

      <p id="stockDisplay" class="${initialPurchasable ? 'text-green' : 'text-secondary'} d-flex align-items-center mb-3">
        ${initialPurchasable ? 'In stock' : (initialStock <= 0 ? 'Out of stock' : 'Currently unavailable')}
        ${selectedVariant?.sku ? `<span class="text-muted ml-2">• SKU: ${selectedVariant.sku}</span>` : ''}
      </p>

      ${product.description ? `<p class="my-4 text-secondary">${product.description}</p>` : ''}

      ${activeVariants(product).length > 1 ? `
      <div class="mb-4">
        <p class="form-label font-semibold mb-2">Variant <span class="text-danger">*</span></p>
        <select class="form-select" id="variantSelect" required>
          ${activeVariants(product).map((v) => `<option value="${v.id}" ${v.id === selectedVariant?.id ? 'selected' : ''}>${variantLabel(v)} — ${formatCurrency(Number(mapVariantPricing(v, product).finalPrice))}</option>`).join('')}
        </select>
      </div>` : ''}

      ${(product.attributes || []).length ? `
      <ul class="my-4 list-style-disc list-postion-inside d-flex flex-col gap-1">
        ${product.attributes.map((a) => `<li><strong>${a.attributeTypeName || a.name || 'Attribute'}:</strong> ${a.attributeValue || a.valueString || a.value || '—'}</li>`).join('')}
      </ul>` : ''}

      ${(product.ingredients || []).length ? `
      <div class="mb-4">
        <p class="form-label font-semibold mb-2">Ingredients</p>
        <ul class="list-style-disc list-postion-inside">
          ${product.ingredients.map((ing) => `<li>${ing.name}${ing.concentration ? ` (${ing.concentration})` : ''}</li>`).join('')}
        </ul>
      </div>` : ''}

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

  <aside class="lg:col-3 md:col-6">
    <div class="card p-4 border-primary border-width-2">
      <div class="mb-1" id="priceDisplay">${pricingHtml(initialPricing, undefined, { size: 'lg' })}</div>
      <p class="text-green text-sm mb-3" id="saveDisplay" ${initialPricing.hasDiscount ? '' : 'style="display:none"'}>${initialPricing.hasDiscount ? `You save ${formatCurrency(initialPricing.referencePrice - initialPricing.finalPrice)} (${Math.round(initialPricing.discountPercent)}% off)` : ''}</p>
      ${productCampaign ? `
      <div class="mb-3 p-3 rounded" style="background:#fef2f2;border:1px solid #fecaca;">
        <p class="mb-1" style="font-size:13px;font-weight:600;">Included in</p>
        <p class="mb-1"><a href="${Routes.campaign(productCampaign.slug)}" class="text-initial" data-spa>${productCampaign.title} Campaign</a></p>
        ${campaignEndsLabel ? `<p class="text-secondary mb-0" style="font-size:12px;">${campaignEndsLabel}</p>` : ''}
      </div>` : ''}
      <p class="text-sm text-secondary mb-4">Price per piece, includes VAT</p>

      <div class="d-grid gap-2">
        <button class="btn btn-primary" id="addToCartBtn" ${!initialPurchasable ? 'disabled' : ''}>Add to cart</button>
        <button class="btn btn-primary-subtle" id="buyNowBtn" ${!initialPurchasable ? 'disabled' : ''}>Buy now</button>
      </div>
    </div>
  </aside>

</div>

<hr class="mt-8">

<div class="row pt-8">
  <div class="lg:col-12">
    <article class="article-wrap">
      <h5 class="mb-2">Detailed information</h5>
      <p class="text-secondary">${product.description || 'No additional details available.'}</p>
      ${(product.attributes || []).length ? `
      <table class="table border-top mt-4">
        ${product.attributes.map((a) => `<tr><th>${a.attributeTypeName || a.name || 'Attribute'}</th><td>${a.attributeValue || a.valueString || a.value || '—'}</td></tr>`).join('')}
      </table>` : ''}
      ${(product.ingredients || []).length ? `
      <h6 class="mt-4 mb-2">Ingredients</h6>
      <table class="table border-top">
        ${product.ingredients.map((ing) => `<tr><th>${ing.name}</th><td>${ing.concentration || '—'}</td></tr>`).join('')}
      </table>` : ''}
    </article>
  </div>
</div>

<!-- Customer Reviews -->
<section class="pdp-section pdp-reviews-section" id="productReviewsSection"></section>

<!-- Related Products Section -->
<section class="pdp-section pdp-related-section" id="relatedSection">
  <div class="container">
    <div class="home-section-head">
      <div>
        <h2 class="home-section-title">You May Also Like</h2>
        <p class="home-section-subtitle">Curated recommendations based on this product</p>
      </div>
    </div>
    <div class="row row-cols-2 lg:row-cols-4 gap-rows-8" id="relatedGrid">
      <div class="col-12 text-secondary" style="padding: var(--space-10) 0; text-align: center;">Loading related products…</div>
    </div>
  </div>
</div>
`;

  wireProductDetailInteractions(outlet, {
    product,
    categorySlug: catSlug,
    slug,
    skuParam,
    related: [],
    activeCampaigns,
  });

  try {
    const relatedQuery = {
      pageSize: 8,
      purchasable: true,
      filter: productListFilter({
        categoryId: product.categoryId || product.category_id || undefined,
      }),
    };
    const relatedRes = await api.products.list(relatedQuery);
    if (!isActiveRender(renderGen) || !outlet.isConnected) return;

    let related = (relatedRes.data || [])
      .filter((p) => p.id !== product.id)
      .map(mapListProduct);

    if (related.length < 4 && product.brandId) {
      const brandRes = await api.products.list({
        pageSize: 8,
        purchasable: true,
        filter: productListFilter({
          brandId: product.brandId || product.brand_id,
        }),
      });
      const brandRelated = (brandRes.data || [])
        .filter((p) => p.id !== product.id && !related.some((r) => r.id === p.id))
        .map(mapListProduct);
      related = [...related, ...brandRelated].slice(0, 8);
    }

    const relatedGrid = outlet.querySelector('#relatedGrid');
    if (!relatedGrid) return;

    if (!related.length) {
      outlet.querySelector('#relatedSection').innerHTML = '';
      return;
    }

    relatedGrid.innerHTML = related
      .map((p) => relatedCardHtml(p, activeCampaigns))
      .join('');

    wireRelatedProductListeners(outlet, related, activeCampaigns);
  } catch (err) {
    console.error('[product-detail] related products failed:', err);
    const relatedGrid = outlet.querySelector('#relatedGrid');
    if (relatedGrid) {
      relatedGrid.innerHTML = '<div class="col-12 text-secondary">Could not load related products.</div>';
    }
  }

  void mountProductReviewsSection(outlet, product.id);
}
