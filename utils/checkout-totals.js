import { formatCurrency } from './currency.js';

/**
 * Render order summary totals from server preview response.
 * @param {Object|null} preview — CheckoutPricingResult from POST /api/orders/preview
 * @param {Object} [opts]
 * @param {boolean} [opts.showShipping=true]
 */
export function renderCheckoutTotalsHtml(preview, { showShipping = true } = {}) {
  if (!preview) {
    return `<li class="d-flex justify-content-between mb-2"><label>Subtotal:</label><var>—</var></li>`;
  }

  const lines = [
    `<li class="d-flex justify-content-between mb-2"><label>Subtotal:</label><var>${formatCurrency(preview.subtotal)}</var></li>`,
  ];

  if (Number(preview.campaignDiscount) > 0) {
    const label = preview.appliedCampaignTitle
      ? `Campaign (${preview.appliedCampaignTitle})`
      : 'Campaign discount';
    lines.push(
      `<li class="d-flex justify-content-between mb-2 text-green"><label>${label}:</label><var>-${formatCurrency(preview.campaignDiscount)}</var></li>`,
    );
  }

  if (Number(preview.promoDiscount) > 0) {
    const label = preview.appliedPromoCode
      ? `Promo (${preview.appliedPromoCode})`
      : 'Promo discount';
    lines.push(
      `<li class="d-flex justify-content-between mb-2 text-green"><label>${label}:</label><var>-${formatCurrency(preview.promoDiscount)}</var></li>`,
    );
  }

  if (showShipping) {
    lines.push(
      `<li class="d-flex justify-content-between mb-2"><label>Shipping:</label><var>${formatCurrency(preview.shipping ?? 0)}</var></li>`,
    );
  }

  return lines.join('');
}

export function previewTotal(preview) {
  if (!preview) return 0;
  return Number(preview.total ?? 0);
}
