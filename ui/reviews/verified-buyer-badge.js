import { esc } from '../../views/admin/utils/helpers.js';

export function renderVerifiedBuyerBadge(verified = true) {
  if (!verified) return '';
  return `<span class="review-verified-badge" title="Verified buyer">Verified Buyer</span>`;
}

export function renderVerifiedBuyerBadgeAdmin(verified = true) {
  if (!verified) {
    return `<span class="badge badge-neutral">No</span>`;
  }
  return `<span class="badge badge-success">${esc('Verified')}</span>`;
}
