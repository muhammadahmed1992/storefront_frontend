import { api } from '../components/api.js';
import { cartStore } from '../components/api.js';
import { renderProductCard } from '../ui/product/product-card.js';
import { renderBreadcrumbsHtml } from '../ui/breadcrumb.js';
import {
  navigate,
  silentReplace,
  Routes,
  buildProductListingHref,
  buildListingBreadcrumbs,
  createListingContextFromProduct,
  createEmptyListingContext,
} from '../utils/routing/navigation.js';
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
import { renderWishlistButton } from '../ui/wishlist/wishlist-button.js';
import { useWishlistStore } from '../stores/wishlistStore.js';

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

  outlet.querySelectorAll('.pdp-thumb-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      outlet.querySelectorAll('.pdp-thumb-btn').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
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

  const wishSlot = outlet.querySelector('#pdpWishlistSlot');
  if (wishSlot && product?.id) {
    wishSlot.innerHTML = renderWishlistButton(product.id, {
      active: useWishlistStore.getState().isWishlisted(product.id),
      className: 'wishlist-btn wishlist-btn--pdp btn btn-neutral w-100%',
      size: 'lg',
    });
  }

  wireRelatedProductListeners(outlet, related, activeCampaigns);
}

function relatedCardHtml(p, campaigns) {
  return renderProductCard(p, { variant: 'related', campaigns });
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
<section class="bg-neutral-100" style="padding: var(--space-6) 0;">
  <div class="container">
    <ul class="d-flex links-color-secondary text-secondary gap-1 flex-wrap mb-0" id="breadcrumbList">
      <li><a href="${Routes.home()}" data-spa>Home</a></li>
      <li><span class="px-1">/</span><a href="${Routes.products()}" data-spa>Products</a></li>
      <li><span class="px-1">/</span><span id="breadProduct">Loading…</span></li>
    </ul>
  </div>
</section>
<section style="padding: var(--space-10) 0;">
  <div class="container">
    <div id="productContent" class="text-center" style="padding: var(--space-10) 0; color: var(--color-text-secondary);">Loading product…</div>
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

  // Extract key highlights from existing data
  const highlights = [];
  
  // Suitable for / Skin type
  const suitableAttr = (product.attributes || []).find(a => {
    const name = (a.attributeTypeName || a.name || '').toLowerCase();
    return name.includes('skin') || name.includes('suitable') || name.includes('type');
  });
  if (suitableAttr) {
    highlights.push(`Suitable for ${suitableAttr.attributeValue || suitableAttr.value}`);
  }
  
  // Key ingredients (first 3)
  if ((product.ingredients || []).length) {
    const topIngredients = product.ingredients.slice(0, 3).map(i => i.name).join(', ');
    highlights.push(`Key ingredients: ${topIngredients}`);
  }
  
  // Volume / Size
  const volumeAttr = (product.attributes || []).find(a => {
    const name = (a.attributeTypeName || a.name || '').toLowerCase();
    return name.includes('volume') || name.includes('size') || name.includes('ml') || name.includes('capacity');
  });
  if (volumeAttr) {
    highlights.push(volumeAttr.attributeValue || volumeAttr.value);
  }
  
  // Category type
  if (product.categoryName && !highlights.length) {
    highlights.push(`${product.categoryName} product`);
  }

  productContent.innerHTML = `
<div class="pdp-layout">

  <!-- Gallery Column (42%) -->
  <div class="pdp-gallery">
    <figure class="pdp-gallery-figure">
      <a href="${mainImg}" class="pdp-gallery-main" data-zoom>
        <img src="${mainImg}" alt="${displayTitle}" class="pdp-gallery-image" id="mainImg" loading="eager">
      </a>
      ${galleryUrls.length > 1 ? `
      <div class="pdp-gallery-thumbs">
        ${galleryUrls.map((src, i) => `
        <button type="button" class="pdp-thumb-btn ${i === 0 ? 'is-active' : ''}" data-src="${src}" aria-label="View image ${i + 1}">
          <img src="${src}" alt="Thumbnail ${i + 1}" loading="lazy">
        </button>`).join('')}
      </div>` : ''}
    </figure>
  </div>

  <!-- Information Column (33%) -->
  <div class="pdp-info">
    <article class="pdp-info-inner">
      
      <!-- Brand -->
      ${product.brandName && brandHref ? `
      <p class="pdp-brand">
        <a href="${brandHref}" data-spa>${product.brandName}</a>
      </p>` : ''}

      <!-- Title -->
      <h1 class="pdp-title" id="productTitle">${displayTitle}</h1>

      <!-- Category -->
      ${product.categoryName ? `
      <p class="pdp-category">
        <a href="${catHref}" data-spa>${product.categoryName}</a>
      </p>` : ''}

      <!-- Stock Status -->
      <p id="stockDisplay" class="pdp-stock ${initialPurchasable ? 'pdp-stock--available' : 'pdp-stock--unavailable'}">
        ${initialPurchasable ? '✓ In stock' : (initialStock <= 0 ? '✕ Out of stock' : 'Currently unavailable')}
        ${selectedVariant?.sku ? `<span class="pdp-sku">SKU: ${selectedVariant.sku}</span>` : ''}
      </p>

      <!-- Highlights -->
      ${highlights.length ? `
      <div class="pdp-highlights">
        ${highlights.map(h => `
        <div class="pdp-highlight-item">
          <svg class="pdp-highlight-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M13.3337 4L6.00033 11.3333L2.66699 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span>${h}</span>
        </div>`).join('')}
      </div>` : ''}

      <!-- Description Preview (5-6 lines) -->
      ${product.description ? `
      <div class="pdp-description-preview">
        ${product.description.slice(0, 320)}${product.description.length > 320 ? '...' : ''}
      </div>` : ''}

      <!-- Variant Selector -->
      ${activeVariants(product).length > 1 ? `
      <div class="pdp-field">
        <label class="pdp-field-label" for="variantSelect">
          Variant <span class="text-danger">*</span>
        </label>
        <select class="pdp-select" id="variantSelect" required>
          ${activeVariants(product).map((v) => `<option value="${v.id}" ${v.id === selectedVariant?.id ? 'selected' : ''}>${variantLabel(v)} — ${formatCurrency(Number(mapVariantPricing(v, product).finalPrice))}</option>`).join('')}
        </select>
      </div>` : ''}

    </article>
  </div>

  <!-- Purchase Card (25%, sticky) -->
  <aside class="pdp-purchase">
    <div class="pdp-purchase-card">
      
      <!-- Price -->
      <div class="pdp-price-block">
        <div class="pdp-price" id="priceDisplay">${pricingHtml(initialPricing, undefined, { size: 'lg' })}</div>
        ${initialPricing.hasDiscount ? `
        <p class="pdp-savings" id="saveDisplay">
          Save ${formatCurrency(initialPricing.referencePrice - initialPricing.finalPrice)} 
          <span class="pdp-savings-percent">(${Math.round(initialPricing.discountPercent)}% off)</span>
        </p>` : '<p class="pdp-savings" id="saveDisplay" style="display:none;"></p>'}
      </div>

      <!-- Campaign -->
      ${productCampaign ? `
      <div class="pdp-campaign">
        <div class="pdp-campaign-content">
          <a href="${Routes.campaign(productCampaign.slug)}" class="pdp-campaign-title" data-spa>✦ ${productCampaign.title}</a>
          ${campaignEndsLabel ? `<span class="pdp-campaign-expiry">${campaignEndsLabel}</span>` : ''}
        </div>
      </div>` : ''}

      <!-- Quantity -->
      <div class="pdp-field">
        <label class="pdp-field-label">Quantity</label>
        <div class="pdp-qty-control">
          <button type="button" class="pdp-qty-btn" id="qtyMinus" aria-label="Decrease quantity">−</button>
          <input type="number" class="pdp-qty-input" id="qtyInput" value="1" min="1" max="99" aria-label="Quantity">
          <button type="button" class="pdp-qty-btn" id="qtyPlus" aria-label="Increase quantity">+</button>
        </div>
      </div>

      <!-- Actions -->
      <div class="pdp-actions">
        <button type="button" class="btn btn-primary pdp-btn-primary" id="addToCartBtn" ${!initialPurchasable ? 'disabled' : ''}>
          Add to Cart
        </button>
        <button type="button" class="btn btn-primary-subtle pdp-btn-secondary" id="buyNowBtn" ${!initialPurchasable ? 'disabled' : ''}>
          Buy Now
        </button>
        <div id="pdpWishlistSlot" class="pdp-wishlist-slot"></div>
      </div>

    </div>
  </aside>

</div>

<!-- Description Section (below fold) -->
<section class="pdp-section pdp-description-section">
  <div class="container">
    <div class="pdp-content-width">
      <h2 class="pdp-section-title">Product Story</h2>
      <div class="pdp-description-content">
        ${product.description || 'No additional details available for this product.'}
      </div>
    </div>
  </div>
</section>

<!-- Specifications Section -->
${(product.attributes || []).length || (product.ingredients || []).length || selectedVariant?.sku ? `
<section class="pdp-section pdp-specifications-section">
  <div class="container">
    <div class="pdp-content-width">
      <h2 class="pdp-section-title">Specifications</h2>
      <dl class="pdp-spec-grid">
        ${product.brandName ? `
        <dt>Brand</dt>
        <dd>${brandHref ? `<a href="${brandHref}" data-spa>${product.brandName}</a>` : product.brandName}</dd>` : ''}
        ${product.categoryName ? `
        <dt>Category</dt>
        <dd>${product.categoryName}</dd>` : ''}
        ${selectedVariant?.sku ? `
        <dt>SKU</dt>
        <dd>${selectedVariant.sku}</dd>` : ''}
        ${(product.attributes || []).map(a => `
        <dt>${a.attributeTypeName || a.name || 'Attribute'}</dt>
        <dd>${a.attributeValue || a.valueString || a.value || '—'}</dd>`).join('')}
        ${(product.ingredients || []).length ? `
        <dt>Ingredients</dt>
        <dd>${product.ingredients.map(ing => `${ing.name}${ing.concentration ? ` (${ing.concentration})` : ''}`).join(', ')}</dd>` : ''}
      </dl>
    </div>
  </div>
</section>` : ''}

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
</section>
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
