import { escHtml } from '../html.js';
import { formatCurrency } from '../../utils/currency.js';
import { pricingHtml, pricingBadgeHtml } from '../../utils/storefront-catalog.js';
import {
  productEffectiveDiscountBadgeHtml,
  campaignMembershipHintHtml,
} from '../../utils/campaign-storefront.js';

export const DEFAULT_PRODUCT_IMAGE = 'uikit-images/product-basic/1.png';

export function renderProductImage(product, options = {}) {
  const {
    href,
    src = product.image || '',
    alt = product.name,
    fallback = DEFAULT_PRODUCT_IMAGE,
    imageClass = 'w-full h-full',
    wrapperClass = 'd-block overflow-hidden rounded bg-neutral-200 h-80 max-sm:h-60',
    badgeHtml = '',
    loading = 'lazy',
  } = options;

  const imgSrc = src || fallback;
  const inner = `
    ${badgeHtml}
    <img src="${escHtml(imgSrc)}" class="${escHtml(imageClass)}" style="object-fit:contain;" alt="${escHtml(alt)}" loading="${escHtml(loading)}">`;

  if (href) {
    return `<a href="${escHtml(href)}" class="${escHtml(wrapperClass)}" data-spa style="position:relative;">${inner}</a>`;
  }

  return `<div class="${escHtml(wrapperClass)}" style="position:relative;">${inner}</div>`;
}

/** Home featured card image block (inside .card). */
export function renderHomeProductImage(product, href) {
  const img = product.image || DEFAULT_PRODUCT_IMAGE;
  return `
  <a href="${escHtml(href)}" class="card hover:border-color-primary-300 overflow-hidden text-decoration-none d-block" data-spa>
    <div class="bg-neutral-200">
      <img src="${escHtml(img)}" class="w-100% h-55" alt="${escHtml(product.name)}" loading="lazy" style="object-fit:contain;">
    </div>`;
}

export function renderDiscountBadge(pricing) {
  return pricingBadgeHtml(pricing);
}

export function renderCampaignBadge(product, campaigns, unitPrice) {
  return productEffectiveDiscountBadgeHtml(product, campaigns, unitPrice);
}

export function renderCampaignMembershipHint(campaign) {
  return campaignMembershipHintHtml(campaign);
}

export function renderPrice(pricing, currency, options = {}) {
  return pricingHtml(pricing, currency, options);
}

export function renderHomePrice(product) {
  const price = Number(product.price ?? 0);
  const showMrp = product.showMrp === true;
  const discountEnabled = product.discountEnabled === true;
  const mrp = showMrp ? Number(product.mrp || 0) : 0;
  const hasDiscount = discountEnabled && showMrp && mrp > 0 && price > 0 && price < mrp;
  return `
      <div>
        ${hasDiscount ? `<del class="text-secondary mr-2">${formatCurrency(mrp)}</del>` : ''}
        <strong>${formatCurrency(price)}</strong>
      </div>`;
}

export function renderStockBadge(purchasable) {
  if (purchasable !== false) return '';
  return '<span class="text-secondary" style="font-size:12px;">Currently unavailable</span>';
}

export function renderProductMetaBrand(brandName) {
  if (!brandName) return '';
  return `<span class="text-secondary" style="font-size:12px;">${escHtml(brandName)}</span>`;
}

export function renderProductTitleLink(name, href, options = {}) {
  const { esc = false, titleClass = 'text-initial hover:text-primary text-decoration-none', fontSize = '13px', wrapperStyle = 'height:40px;' } = options;
  const label = esc ? escHtml(name) : name;
  return `
      <p class="mb-1 overflow-hidden" style="${wrapperStyle}">
        <a href="${escHtml(href)}" class="${escHtml(titleClass)}" style="font-size:${escHtml(fontSize)};" data-spa>${label}</a>
      </p>`;
}

/** Related products title link (slightly different markup). */
export function renderRelatedProductTitleLink(name, href) {
  return `
      <p class="mb-1" style="height:40px;overflow:hidden;font-size:13px;">
        <a href="${escHtml(href)}" class="text-initial hover:text-primary text-decoration-none" data-spa>${escHtml(name)}</a>
      </p>`;
}

export function renderAddToCartButton(product, options = {}) {
  const {
    className = 'btn btn-neutral lg:w-full add-to-cart-btn',
    price,
    image = product.image || '',
    itemId = product.variant ? `${product.id}-v${product.variant.id}` : product.id,
    disabled = product.isPurchasable === false,
    extraAttrs = {},
  } = options;

  const disabledAttr = disabled ? 'disabled style="opacity:.5"' : '';
  const attrs = {
    'data-id': product.id,
    'data-item-id': itemId,
    'data-name': String(product.name).replace(/"/g, '&quot;'),
    'data-price': price,
    'data-img': image,
    ...extraAttrs,
  };
  const attrStr = Object.entries(attrs)
    .map(([k, v]) => `${k}="${String(v).replace(/"/g, '&quot;')}"`)
    .join(' ');

  return `<button class="${escHtml(className)}" ${attrStr} ${disabledAttr}>Add to cart</button>`;
}

export function renderHomeAddToCartButton(product) {
  const price = Number(product.price ?? 0);
  const img = product.image || DEFAULT_PRODUCT_IMAGE;
  const disabled = product.isPurchasable === false;
  return `
  <button class="btn btn-neutral w-100% mt-1 add-to-cart-btn"
    data-id="${product.id}" data-name="${String(product.name).replace(/"/g, '&quot;')}"
    data-price="${price}" data-img="${escHtml(img)}"
    ${disabled ? 'disabled style="opacity:.5"' : ''}>
    Add to cart
  </button>`;
}

export function renderFilterChip(label, { buttonHtml = '' } = {}) {
  return `
<span class="spa-filter-tag">
  ${escHtml(label)}
  ${buttonHtml}
</span>`;
}

export function renderSearchEmpty(messageHtml) {
  return messageHtml;
}
