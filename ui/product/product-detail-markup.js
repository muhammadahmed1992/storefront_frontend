/**
 * Unified product detail page markup — shared DOM contract for SSR and CSR.
 * Backend product-page.template.ts mirrors this structure exactly.
 */
import { escHtml } from '../html.js';
import { formatCurrency } from '../../utils/currency.js';
import { pricingHtml } from '../../utils/storefront-catalog.js';
import { Routes } from '../../utils/routing/navigation.js';

export function buildProductHighlights(product) {
  const highlights = [];

  const suitableAttr = (product.attributes || []).find((a) => {
    const name = (a.attributeTypeName || a.name || '').toLowerCase();
    return name.includes('skin') || name.includes('suitable') || name.includes('type');
  });
  if (suitableAttr) {
    highlights.push(`Suitable for ${suitableAttr.attributeValue || suitableAttr.value}`);
  }

  if ((product.ingredients || []).length) {
    const topIngredients = product.ingredients.slice(0, 3).map((i) => i.name).join(', ');
    highlights.push(`Key ingredients: ${topIngredients}`);
  }

  const volumeAttr = (product.attributes || []).find((a) => {
    const name = (a.attributeTypeName || a.name || '').toLowerCase();
    return name.includes('volume') || name.includes('size') || name.includes('ml') || name.includes('capacity');
  });
  if (volumeAttr) {
    highlights.push(volumeAttr.attributeValue || volumeAttr.value);
  }

  if (product.categoryName && !highlights.length) {
    highlights.push(`${product.categoryName} product`);
  }

  return highlights;
}

export function variantLabel(v) {
  const attrs = v.attributes || v.attrs || [];
  if (attrs.length) {
    return attrs.map((a) => a.attributeValue || a.value).filter(Boolean).join(' / ');
  }
  return v.sku || `Variant ${v.id}`;
}

/**
 * Inner markup placed inside #productContent plus PDP sections below the main grid.
 */
export function renderProductDetailMarkup({
  product,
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
  activeVariants,
  mapVariantPricingFn,
  relatedSectionHtml = '',
  esc = escHtml,
}) {
  const mainImg = galleryUrls[0] || '';
  const mapPricing = mapVariantPricingFn;
  const specAttributes = (product.attributes || []).filter((attribute) => {
    const name = String(attribute.attributeTypeName || attribute.name || '').toLowerCase();
    return name !== 'ingredients';
  });

  return `
<div class="pdp-layout">

  <div class="pdp-gallery">
    <figure class="pdp-gallery-figure">
      <a href="${esc(mainImg)}" class="pdp-gallery-main" data-zoom>
        <img src="${esc(mainImg)}" alt="${esc(displayTitle)}" class="pdp-gallery-image" id="mainImg" loading="eager">
      </a>
      ${galleryUrls.length > 1 ? `
      <div class="pdp-gallery-thumbs">
        ${galleryUrls.map((src, i) => `
        <button type="button" class="pdp-thumb-btn ${i === 0 ? 'is-active' : ''}" data-src="${esc(src)}" aria-label="View image ${i + 1}">
          <img src="${esc(src)}" alt="Thumbnail ${i + 1}" loading="lazy">
        </button>`).join('')}
      </div>` : ''}
    </figure>
  </div>

  <div class="pdp-info">
    <article class="pdp-info-inner">
      ${product.brandName && brandHref ? `
      <p class="pdp-brand">
        <a href="${esc(brandHref)}" data-spa>${esc(product.brandName)}</a>
      </p>` : ''}

      <h1 class="pdp-title" id="productTitle">${esc(displayTitle)}</h1>

      ${product.categoryName ? `
      <p class="pdp-category">
        <a href="${esc(catHref)}" data-spa>${esc(product.categoryName)}</a>
      </p>` : ''}

      <p id="stockDisplay" class="pdp-stock ${initialPurchasable ? 'pdp-stock--available' : 'pdp-stock--unavailable'}">
        ${initialPurchasable ? '✓ In stock' : (initialStock <= 0 ? '✕ Out of stock' : 'Currently unavailable')}
        ${selectedVariant?.sku ? `<span class="pdp-sku">SKU: ${esc(selectedVariant.sku)}</span>` : ''}
      </p>

      ${(() => {
        const highlights = buildProductHighlights(product);
        return highlights.length ? `
      <div class="pdp-highlights">
        ${highlights.map((h) => `
        <div class="pdp-highlight-item">
          <svg class="pdp-highlight-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M13.3337 4L6.00033 11.3333L2.66699 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span>${esc(h)}</span>
        </div>`).join('')}
      </div>` : '';
      })()}

      ${product.description ? `
      <div class="pdp-description-preview">
        ${esc(product.description.slice(0, 320))}${product.description.length > 320 ? '...' : ''}
      </div>` : ''}

      ${activeVariants.length > 1 ? `
      <div class="pdp-field">
        <label class="pdp-field-label" for="variantSelect">
          Variant <span class="text-danger">*</span>
        </label>
        <select class="pdp-select" id="variantSelect" required>
          ${activeVariants.map((v) => `<option value="${v.id}" ${v.id === selectedVariant?.id ? 'selected' : ''}>${esc(variantLabel(v))} — ${formatCurrency(Number(mapPricing(v, product).finalPrice))}</option>`).join('')}
        </select>
      </div>` : ''}

    </article>
  </div>

  <aside class="pdp-purchase">
    <div class="pdp-purchase-card">
      <div class="pdp-price-block">
        <div class="pdp-price" id="priceDisplay">${pricingHtml(initialPricing, undefined, { size: 'lg' })}</div>
        ${initialPricing.hasDiscount ? `
        <p class="pdp-savings" id="saveDisplay">
          Save ${formatCurrency(initialPricing.referencePrice - initialPricing.finalPrice)}
          <span class="pdp-savings-percent">(${Math.round(initialPricing.discountPercent)}% off)</span>
        </p>` : '<p class="pdp-savings" id="saveDisplay" style="display:none;"></p>'}
      </div>

      ${productCampaign ? `
      <div class="pdp-campaign">
        <div class="pdp-campaign-content">
          <a href="${Routes.campaign(productCampaign.slug)}" class="pdp-campaign-title" data-spa>✦ ${esc(productCampaign.title)}</a>
          ${campaignEndsLabel ? `<span class="pdp-campaign-expiry">${esc(campaignEndsLabel)}</span>` : ''}
        </div>
      </div>` : ''}

      <div class="pdp-field">
        <label class="pdp-field-label">Quantity</label>
        <div class="pdp-qty-control">
          <button type="button" class="pdp-qty-btn" id="qtyMinus" aria-label="Decrease quantity">−</button>
          <input type="number" class="pdp-qty-input" id="qtyInput" value="1" min="1" max="99" aria-label="Quantity">
          <button type="button" class="pdp-qty-btn" id="qtyPlus" aria-label="Increase quantity">+</button>
        </div>
      </div>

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

<section class="pdp-section pdp-description-section">
  <div class="container">
    <div class="pdp-content-width">
      <h2 class="pdp-section-title">Product Story</h2>
      <div class="pdp-description-content">
        ${esc(product.description || 'No additional details available for this product.')}
      </div>
    </div>
  </div>
</section>

${specAttributes.length || (product.ingredients || []).length || selectedVariant?.sku ? `
<section class="pdp-section pdp-specifications-section">
  <div class="container">
    <div class="pdp-content-width">
      <h2 class="pdp-section-title">Specifications</h2>
      <dl class="pdp-spec-grid">
        ${product.brandName ? `
        <dt>Brand</dt>
        <dd>${brandHref ? `<a href="${esc(brandHref)}" data-spa>${esc(product.brandName)}</a>` : esc(product.brandName)}</dd>` : ''}
        ${product.categoryName ? `
        <dt>Category</dt>
        <dd>${esc(product.categoryName)}</dd>` : ''}
        ${selectedVariant?.sku ? `
        <dt>SKU</dt>
        <dd>${esc(selectedVariant.sku)}</dd>` : ''}
        ${specAttributes.map((a) => `
        <dt>${esc(a.attributeTypeName || a.name || 'Attribute')}</dt>
        <dd>${esc(a.attributeValue || a.valueString || a.value || '—')}</dd>`).join('')}
        ${(product.ingredients || []).length ? `
        <dt>Ingredients</dt>
        <dd>${product.ingredients.map((ing) => `${esc(ing.name)}${ing.concentration ? ` (${esc(ing.concentration)})` : ''}`).join(', ')}</dd>` : ''}
      </dl>
    </div>
  </div>
</section>` : ''}

<section class="pdp-section pdp-reviews-section" id="productReviewsSection"></section>

${relatedSectionHtml}
`;
}

/** Full SSR/CSR outlet content below the global header. */
export function renderProductDetailOutlet({
  breadcrumbItemsHtml,
  productMarkup,
}) {
  return `
<section class="bg-neutral-100" style="padding: var(--space-6) 0;">
  <div class="container">
    <ul class="d-flex links-color-secondary text-secondary gap-1 flex-wrap mb-0" id="breadcrumbList">
      ${breadcrumbItemsHtml}
    </ul>
  </div>
</section>
<section style="padding: var(--space-10) 0;">
  <div class="container">
    <div id="productContent">
${productMarkup}
    </div>
  </div>
</section>`;
}

export function renderRelatedProductsSection(relatedCardsHtml) {
  if (!relatedCardsHtml) return '';
  return `
<section class="pdp-section pdp-related-section" id="relatedSection">
  <div class="container">
    <div class="home-section-head">
      <div>
        <h2 class="home-section-title">You May Also Like</h2>
        <p class="home-section-subtitle">Curated recommendations based on this product</p>
      </div>
    </div>
    <div class="row row-cols-2 lg:row-cols-4 gap-rows-8" id="relatedGrid">
      ${relatedCardsHtml}
    </div>
  </div>
</section>`;
}

export function renderRelatedProductsLoadingSection() {
  return renderRelatedProductsSection(
    '<div class="col-12 text-secondary" style="padding: var(--space-10) 0; text-align: center;">Loading related products…</div>',
  );
}
