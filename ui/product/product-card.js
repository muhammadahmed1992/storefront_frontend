import { Routes } from '../../utils/routing/navigation.js';
import { mapVariantPricing } from '../../utils/storefront-catalog.js';
import { escHtml } from '../html.js';
import { renderWishlistButton } from '../wishlist/wishlist-button.js';
import {
  DEFAULT_PRODUCT_IMAGE,
  renderProductImage,
  renderCampaignBadge,
  renderCampaignMembershipHint,
  renderPrice,
  renderHomePrice,
  renderStockBadge,
  renderProductMetaBrand,
  renderProductTitleLink,
  renderRelatedProductTitleLink,
  renderAddToCartButton,
  renderHomeAddToCartButton,
} from './product-primitives.js';

/** @typedef {'listing'|'home'|'campaign'|'related'} ProductCardVariant */

/**
 * Single product card renderer with variant configuration.
 * Output matches the previous per-view implementations exactly.
 */
export function renderProductCard(product, options = {}) {
  const {
    variant = 'listing',
    campaigns = [],
    membershipCampaign = null,
    esc = false,
  } = options;

  const href = Routes.productFromCatalog(product);

  if (variant === 'home') {
    return renderHomeProductCard(product, href);
  }

  if (variant === 'campaign') {
    return renderCampaignProductCard(product, href, { campaigns, membershipCampaign, esc });
  }

  if (variant === 'related') {
    return renderRelatedProductCard(product, href, { campaigns });
  }

  return renderListingProductCard(product, href, { campaigns });
}

function renderHomeProductCard(product, href) {
  const img = product.image || DEFAULT_PRODUCT_IMAGE;
  return `
<div>
  <a href="${escHtml(href)}" class="card hover:border-color-primary-300 overflow-hidden text-decoration-none d-block" data-spa>
    <div class="bg-neutral-200">
      <img src="${escHtml(img)}" class="w-100% h-55" alt="${escHtml(product.name)}" loading="lazy" style="object-fit:contain;">
    </div>
    <div class="p-4 d-grid gap-2">
      ${renderHomePrice(product)}
      <p class="text-secondary" style="font-size:13px;">${escHtml(product.name)}</p>
    </div>
  </a>
  ${renderHomeAddToCartButton(product)}
</div>`;
}

function renderListingProductCard(product, href, { campaigns }) {
  const img = product.image || '';
  const pricing = mapVariantPricing(product.variant, product);
  const purchasable = product.isPurchasable !== false;
  const badge = renderCampaignBadge(product, campaigns, pricing.finalPrice);
  const wishBtn = renderWishlistButton(product.id);

  return `
<div>
  <figure class="relative">
    <div class="product-card-image-wrap relative">
      ${renderProductImage(product, { href, src: img, badgeHtml: badge })}
      ${wishBtn}
    </div>
    <figcaption class="py-3 d-grid gap-1">
      ${renderProductTitleLink(product.name, href)}
      ${renderProductMetaBrand(product.brandName)}
      <p class="mb-2">${renderPrice(pricing, product.currency)}</p>
      ${renderStockBadge(purchasable)}
      ${renderAddToCartButton(product, {
    price: pricing.finalPrice,
    image: img,
    disabled: !purchasable,
    extraAttrs: { 'data-slug': product.slug || '' },
  })}
    </figcaption>
  </figure>
</div>`;
}

function renderCampaignProductCard(product, href, { campaigns, membershipCampaign, esc: useEsc }) {
  const img = product.image || DEFAULT_PRODUCT_IMAGE;
  const pricing = mapVariantPricing(product.variant, product);
  const badge = renderCampaignBadge(product, campaigns, pricing.finalPrice);
  const membership = membershipCampaign ? renderCampaignMembershipHint(membershipCampaign) : '';
  const wishBtn = renderWishlistButton(product.id);

  return `
<div>
  <figure class="relative">
    <div class="product-card-image-wrap relative">
      ${renderProductImage(product, { href, src: img, badgeHtml: badge })}
      ${wishBtn}
    </div>
    <figcaption class="py-3 d-grid gap-1">
      ${renderProductTitleLink(product.name, href, { esc: useEsc })}
      ${membership}
      <p class="mb-2">${renderPrice(pricing, product.currency)}</p>
      ${renderAddToCartButton(product, {
    price: pricing.finalPrice,
    image: img,
    disabled: product.isPurchasable === false,
  })}
    </figcaption>
  </figure>
</div>`;
}

function renderRelatedProductCard(product, href, { campaigns }) {
  const img = product.image || DEFAULT_PRODUCT_IMAGE;
  const pricing = mapVariantPricing(product.variant, product);
  const badge = renderCampaignBadge(product, campaigns, pricing.finalPrice);
  const wishBtn = renderWishlistButton(product.id);

  return `
<div>
  <figure class="relative">
    <div class="product-card-image-wrap relative">
      ${renderProductImage(product, { href, src: img, badgeHtml: badge })}
      ${wishBtn}
    </div>
    <figcaption class="py-3 d-grid gap-1">
      ${renderRelatedProductTitleLink(product.name, href)}
      <p class="mb-2">${renderPrice(pricing)}</p>
      ${renderAddToCartButton(product, {
    className: 'btn btn-neutral w-full add-related-btn',
    price: product.price,
    image: img,
    itemId: product.id,
    disabled: product.isPurchasable === false,
  })}
    </figcaption>
  </figure>
</div>`;
}

/** @deprecated Use renderProductCard(product, { variant: 'listing', campaigns }) */
export function renderListingProductFigure(product, campaigns) {
  return renderProductCard(product, { variant: 'listing', campaigns });
}

/** @deprecated Use renderProductCard(product, { variant: 'home' }) */
export function renderHomeFeaturedProductCard(product) {
  return renderProductCard(product, { variant: 'home' });
}

/** @deprecated Use renderProductCard(product, { variant: 'campaign', ... }) */
export function renderCampaignListingProductCard(product, ctx) {
  return renderProductCard(product, {
    variant: 'campaign',
    campaigns: ctx.campaigns,
    membershipCampaign: ctx.membershipCampaign,
    esc: true,
  });
}

/** @deprecated Use renderProductCard(product, { variant: 'related', campaigns }) */
export function renderRelatedProductCardLegacy(product, campaigns) {
  return renderProductCard(product, { variant: 'related', campaigns });
}
