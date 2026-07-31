import { renderReviewCard } from './review-card.js';

/**
 * @param {Array} reviews
 * @param {{ emptyMessage?: string, showStatus?: boolean, currentUserId?: number|null, getStatusBadge?: (review) => string }} [opts]
 */
export function renderReviewList(reviews = [], opts = {}) {
  if (!reviews.length) {
    return `
<div class="review-list review-list--empty">
  <p class="review-list-empty">${opts.emptyMessage || 'No reviews yet. Be the first to share your experience.'}</p>
</div>`;
  }

  const items = reviews.map((review) => renderReviewCard(review, {
    showStatus: opts.showStatus,
    currentUserId: opts.currentUserId,
    statusBadgeHtml: opts.getStatusBadge?.(review),
  })).join('');

  return `<div class="review-list">${items}</div>`;
}
