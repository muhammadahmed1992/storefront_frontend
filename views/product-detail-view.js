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
  slugify,
  mapVariantPricing,
  pricingHtml,
  pickDefaultVariant,
  isPurchasableVariant,
  variantStock,
  resolveCategorySlug,
} from '../utils/storefront-catalog.js';
import { updatePageSeo, productMetaDescription } from '../utils/page-seo.js';
import {
  resolveGalleryUrls,
  sortProductImages,
} from '../utils/product-gallery.js';
import { productListFilter } from '../services/list-query.js';
import { formatCurrency } from '../utils/currency.js';
import { hasFeature, FEATURES } from '../utils/features.js';
import {
  sortStorefrontCampaigns,
  findBestCheckoutCampaignForProduct,
  campaignEndsInDays,
} from '../utils/campaign-storefront.js';

import { consumeProductBootstrap } from '../utils/storefront-bootstrap.js';
import { mountProductReviewsSection } from '../ui/reviews/product-reviews-section.js';
import { renderWishlistButton } from '../ui/wishlist/wishlist-button.js';
import { useWishlistStore } from '../stores/wishlistStore.js';
import {
  renderProductDetailMarkup,
  renderRelatedProductsLoadingSection,
  renderRelatedProductsSection,
} from '../ui/product/product-detail-markup.js';
import {
  getProductRouteIdentity,
  matchesSsrProductIdentity,
  resolveHydrationSku,
} from '../utils/storefront-product-hydration.js';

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

function escAttr(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

function wireProductDetailInteractions(outlet, {
  product,
  categorySlug,
  slug,
  skuParam,
  related = [],
  activeCampaigns = [],
}) {
  const catSlug = resolveCategorySlug(product, categorySlug);
  let selectedVariant = pickVariant(product, skuParam);
  const productImages = sortProductImages(product.images || []);

  let galleryUrls = resolveGalleryUrls(product, selectedVariant);
  let mainImg = galleryUrls[0];

  function wireGalleryThumbs() {
    outlet.querySelectorAll('.pdp-thumb-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        outlet.querySelectorAll('.pdp-thumb-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const mainImgEl = outlet.querySelector('#mainImg');
        const zoomLink = outlet.querySelector('.pdp-gallery-main');
        if (mainImgEl) mainImgEl.src = btn.dataset.src;
        if (zoomLink) zoomLink.href = btn.dataset.src;
      });
    });
  }

  function updateGalleryUI(displayTitle) {
    galleryUrls = resolveGalleryUrls(product, selectedVariant);
    mainImg = galleryUrls[0];

    const mainImgEl = outlet.querySelector('#mainImg');
    const zoomLink = outlet.querySelector('.pdp-gallery-main');
    const figure = outlet.querySelector('.pdp-gallery-figure');
    let thumbsContainer = outlet.querySelector('.pdp-gallery-thumbs');

    if (mainImgEl && galleryUrls[0]) {
      mainImgEl.src = galleryUrls[0];
      mainImgEl.alt = displayTitle;
    }
    if (zoomLink && galleryUrls[0]) {
      zoomLink.href = galleryUrls[0];
    }

    if (galleryUrls.length > 1) {
      const thumbsHtml = galleryUrls.map((src, i) => `
        <button type="button" class="pdp-thumb-btn ${i === 0 ? 'is-active' : ''}" data-src="${escAttr(src)}" aria-label="View image ${i + 1}">
          <img src="${escAttr(src)}" alt="Thumbnail ${i + 1}" loading="lazy">
        </button>`).join('');

      if (thumbsContainer) {
        thumbsContainer.innerHTML = thumbsHtml;
      } else if (figure) {
        figure.insertAdjacentHTML('beforeend', `<div class="pdp-gallery-thumbs">${thumbsHtml}</div>`);
        thumbsContainer = outlet.querySelector('.pdp-gallery-thumbs');
      }
      wireGalleryThumbs();
    } else if (thumbsContainer) {
      thumbsContainer.remove();
    }
  }

  function updateVariantUI() {
    if (!selectedVariant) return;
    const pricing = mapVariantPricing(selectedVariant, product);
    const stock = variantStock(selectedVariant);
    const purchasable = product.isPurchasable !== false && isPurchasableVariant(selectedVariant);
    const nextTitle = selectedVariant?.displayName || product.name;

    updatePageSeo({
      title: `${nextTitle} — StoreFront`,
      description: productMetaDescription(product),
    });

    const priceEl = outlet.querySelector('#priceDisplay');
    const saveEl = outlet.querySelector('#saveDisplay');
    const stockEl = outlet.querySelector('#stockDisplay');
    const titleEl = outlet.querySelector('#productTitle');
    const addBtn = outlet.querySelector('#addToCartBtn');
    const buyBtn = outlet.querySelector('#buyNowBtn');
    const variantSelect = outlet.querySelector('#variantSelect');
    const breadProduct = outlet.querySelector('#breadProduct');

    if (titleEl) titleEl.textContent = nextTitle;
    if (breadProduct) breadProduct.textContent = nextTitle;
    if (priceEl) priceEl.innerHTML = pricingHtml(pricing, undefined, { size: 'lg' });
    if (saveEl) {
      saveEl.innerHTML = pricing.hasDiscount
        ? `Save ${formatCurrency(pricing.referencePrice - pricing.finalPrice)} <span class="pdp-savings-percent">(${Math.round(pricing.discountPercent)}% off)</span>`
        : '';
      saveEl.style.display = pricing.hasDiscount ? '' : 'none';
    }
    if (stockEl) {
      stockEl.className = purchasable ? 'pdp-stock pdp-stock--available' : 'pdp-stock pdp-stock--unavailable';
      stockEl.innerHTML = `${purchasable ? '✓ In stock' : (stock <= 0 ? '✕ Out of stock' : 'Currently unavailable')}${selectedVariant?.sku ? `<span class="pdp-sku">SKU: ${selectedVariant.sku}</span>` : ''}`;
    }
    if (addBtn) addBtn.disabled = !purchasable;
    if (buyBtn) buyBtn.disabled = !purchasable;
    if (variantSelect && selectedVariant?.id) {
      variantSelect.value = String(selectedVariant.id);
    }
    updateGalleryUI(nextTitle);
  }

  wireGalleryThumbs();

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

export async function mountProduct(outlet, params) {
  const renderGen = getRenderGeneration();
  const { slug, id, sku: skuParam } = getProductRouteIdentity(params);
  const categorySlug = params.get('category') || '';

  const productBootstrap = consumeProductBootstrap(slug || null);
  const isSsrProduct = Boolean(
    productBootstrap
    && matchesSsrProductIdentity(outlet, { slug, id }, productBootstrap),
  );

  if (isSsrProduct) {
    const product = productBootstrap.product;
    const related = (productBootstrap.relatedProducts || []).map(mapListProduct);
    const activeCampaigns = sortStorefrontCampaigns(productBootstrap.campaigns || []);
    const catSlug = productBootstrap.categorySlug || categorySlug;
    const productSlug = productBootstrap.productSlug || slug;
    const { sku: hydrationSku, shouldNormalizeUrl } = resolveHydrationSku(skuParam, productBootstrap);

    if (shouldNormalizeUrl) {
      const replaceParams = id
        ? { id, ...(hydrationSku ? { sku: hydrationSku } : {}) }
        : {
          category: catSlug,
          slug: productSlug,
          ...(hydrationSku ? { sku: hydrationSku } : {}),
        };
      silentReplace('product', replaceParams);
    }

    const selectedVariant = pickVariant(product, hydrationSku);
    const displayTitle = selectedVariant?.displayName || product.name;
    updatePageSeo({
      title: `${displayTitle} — StoreFront`,
      description: productMetaDescription(product),
    });
    wireProductDetailInteractions(outlet, {
      product,
      categorySlug: catSlug,
      slug: productSlug,
      skuParam: hydrationSku,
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
  const catSlug = resolveCategorySlug(product, categorySlug);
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

  const galleryUrls = resolveGalleryUrls(product, selectedVariant);

  const mainImg = galleryUrls[0];
  const initialPricing = mapVariantPricing(selectedVariant, product);
  const initialStock = variantStock(selectedVariant);
  const initialPurchasable = product.isPurchasable !== false && isPurchasableVariant(selectedVariant);

  updatePageSeo({
    title: `${displayTitle} — StoreFront`,
    description: productMetaDescription(product),
  });

  const productContent = outlet.querySelector('#productContent');
  if (!productContent) return;

  const markup = renderProductDetailMarkup({
    product: {
      ...product,
      categoryName: product.categoryName || product.category_name,
      brandName: product.brandName,
    },
    selectedVariant,
    displayTitle,
    galleryUrls,
    catHref,
    brandHref,
    initialPricing,
    initialStock,
    initialPurchasable,
    productCampaign,
    campaignEndsLabel,
    activeVariants: activeVariants(product),
    mapVariantPricingFn: (v, p) => mapVariantPricing(v, p),
    relatedSectionHtml: renderRelatedProductsLoadingSection(),
  });

  productContent.innerHTML = markup;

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
      const relatedSection = outlet.querySelector('#relatedSection');
      if (relatedSection) relatedSection.remove();
      return;
    }

    const relatedSection = outlet.querySelector('#relatedSection');
    if (relatedSection) {
      relatedSection.outerHTML = renderRelatedProductsSection(
        related.map((p) => relatedCardHtml(p, activeCampaigns)).join(''),
      );
    }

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
