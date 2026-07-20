import { formatCurrency } from './currency.js';

/** Sort: priority desc → start date desc → newest. */
export function sortStorefrontCampaigns(campaigns) {
  return [...(campaigns || [])].sort((a, b) => {
    const pa = Number(a.priority ?? 0);
    const pb = Number(b.priority ?? 0);
    if (pb !== pa) return pb - pa;
    const fa = new Date(a.validFrom).getTime();
    const fb = new Date(b.validFrom).getTime();
    if (fb !== fa) return fb - fa;
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });
}

export function campaignDiscountLabel(campaign) {
  if (!campaign) return '';
  if (campaign.discountType === 'percent') {
    return `Save up to ${Number(campaign.discountValue)}%`;
  }
  return `Save ${formatCurrency(Number(campaign.discountValue))}`;
}

export function campaignBadgeLabel(campaign) {
  if (!campaign) return '';
  if (campaign.discountType === 'percent') {
    return `${Number(campaign.discountValue)}% OFF`;
  }
  return 'SALE';
}

export function campaignEndsInDays(validUntil) {
  if (!validUntil) return null;
  const diff = new Date(validUntil).getTime() - Date.now();
  if (diff <= 0) return 0;
  return Math.ceil(diff / 86400000);
}

export function formatCampaignPeriod(validFrom, validUntil) {
  const fmt = (iso) =>
    new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  if (validFrom && validUntil) return `${fmt(validFrom)} – ${fmt(validUntil)}`;
  if (validUntil) return `Until ${fmt(validUntil)}`;
  return '';
}

export function productMatchesCampaign(product, campaign) {
  if (!product || !campaign) return false;
  const targetType = campaign.targetType;
  const categoryId = Number(product.categoryId ?? product.category_id ?? 0);
  const brandId = Number(product.brandId ?? product.brand_id ?? 0);
  const productId = Number(product.id ?? 0);
  const variantIds = new Set(
    (product.variants || []).map((v) => Number(v.id)).filter(Boolean),
  );

  if (targetType === 'store') return true;
  if (targetType === 'categories') {
    return (campaign.categoryIds || []).some((id) => Number(id) === categoryId);
  }
  if (targetType === 'brands') {
    return (campaign.brandIds || []).some((id) => Number(id) === brandId);
  }
  if (targetType === 'products') {
    return (campaign.productIds || []).some((id) => Number(id) === productId);
  }
  if (targetType === 'variants') {
    return (campaign.variantIds || []).some((id) => variantIds.has(Number(id)));
  }
  return false;
}

export function findCampaignForProduct(product, campaigns) {
  const matches = sortStorefrontCampaigns(campaigns).filter((c) =>
    productMatchesCampaign(product, c),
  );
  return matches[0] || null;
}

function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

/** Mirrors backend computeDiscountAmount for a single line subtotal. */
export function computeCampaignDiscountAmount(subtotal, campaign) {
  const amount = Number(subtotal ?? 0);
  if (!campaign || amount <= 0) {
    return { discountAmount: 0, totalAfterDiscount: roundMoney(amount) };
  }

  const minOrder = Number(campaign.minOrderAmount ?? campaign.min_order_amount ?? 0);
  if (amount < minOrder) {
    return { discountAmount: 0, totalAfterDiscount: roundMoney(amount) };
  }

  const discountType = campaign.discountType ?? campaign.discount_type ?? 'percent';
  const discountValue = Number(campaign.discountValue ?? campaign.discount_value ?? 0);
  let discountAmount =
    discountType === 'fixed_amount'
      ? discountValue
      : amount * (discountValue / 100);

  const maxDiscount = campaign.maxDiscountAmount ?? campaign.max_discount_amount;
  if (maxDiscount != null && Number(maxDiscount) > 0) {
    discountAmount = Math.min(discountAmount, Number(maxDiscount));
  }

  discountAmount = roundMoney(Math.min(discountAmount, amount));
  return {
    discountAmount,
    totalAfterDiscount: roundMoney(Math.max(0, amount - discountAmount)),
  };
}

/** Best eligible campaign for one product unit — same selection rule as checkout. */
export function findBestCheckoutCampaignForProduct(product, campaigns, unitPrice) {
  const price = Number(unitPrice ?? 0);
  if (!product || price <= 0) return null;

  let bestCampaign = null;
  let bestAmount = 0;

  for (const campaign of campaigns || []) {
    if (!productMatchesCampaign(product, campaign)) continue;
    const { discountAmount } = computeCampaignDiscountAmount(price, campaign);
    if (discountAmount > bestAmount) {
      bestAmount = discountAmount;
      bestCampaign = campaign;
    }
  }

  return bestCampaign;
}

/** Single storefront path for campaign discount badges on product cards. */
export function productEffectiveDiscountBadgeHtml(product, campaigns, unitPrice) {
  const campaign = findBestCheckoutCampaignForProduct(product, campaigns, unitPrice);
  if (!campaign) return '';
  return campaignBadgeHtml(campaign);
}

export function campaignMembershipHintHtml(campaign) {
  if (!campaign?.title) return '';
  const title = escHtml(campaign.title);
  return `<span class="text-secondary d-block" style="font-size:11px;margin-top:2px;">Included in ${title}</span>`;
}

export function findCampaignForCategory(categoryId, campaigns) {
  return (
    sortStorefrontCampaigns(campaigns).find(
      (c) =>
        c.targetType === 'categories' &&
        (c.categoryIds || []).some((id) => Number(id) === Number(categoryId)),
    ) || null
  );
}

export function findCampaignForBrand(brandId, campaigns) {
  return (
    sortStorefrontCampaigns(campaigns).find(
      (c) =>
        c.targetType === 'brands' &&
        (c.brandIds || []).some((id) => Number(id) === Number(brandId)),
    ) || null
  );
}

export function campaignBadgeHtml(campaign) {
  if (!campaign) return '';
  const label = escHtml(campaignBadgeLabel(campaign));
  return `<span class="campaign-product-badge" style="position:absolute;top:8px;left:8px;z-index:2;background:#dc2626;color:#fff;font-size:11px;font-weight:700;padding:3px 8px;border-radius:4px;line-height:1.2;">${label}</span>`;
}

export function campaignBannerHtml(campaign, { detailHref = '' } = {}) {
  if (!campaign) return '';
  const title = escHtml(campaign.title || '');
  const subtitle = escHtml(campaignDiscountLabel(campaign));
  const period = escHtml(formatCampaignPeriod(campaign.validFrom, campaign.validUntil));
  const desc = campaign.description
    ? `<p class="text-secondary mb-0" style="font-size:14px;">${escHtml(campaign.description)}</p>`
    : '';
  const cta = detailHref
    ? `<a href="${detailHref}" class="btn btn-neutral btn-sm mt-3" data-spa>Shop campaign</a>`
    : '';

  return `
<article class="card mb-6 overflow-hidden campaign-listing-banner">
  <div class="p-5 md:d-flex md:align-items-center md:justify-content-between gap-4">
    <div>
      <p class="text-primary mb-1" style="font-size:13px;font-weight:600;">${subtitle}</p>
      <h3 class="mb-2">${title}</h3>
      ${desc}
      ${period ? `<p class="text-secondary mb-0" style="font-size:12px;margin-top:8px;">${period}</p>` : ''}
      ${cta}
    </div>
  </div>
</article>`;
}

function escHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
