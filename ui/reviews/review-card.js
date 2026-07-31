import { esc } from '../../views/admin/utils/helpers.js';
import { formatReviewDate, reviewAuthorLabel } from '../../utils/review-helpers.js';
import { renderReviewStars } from './review-stars.js';
import { renderVerifiedBuyerBadge } from './verified-buyer-badge.js';

/**
 * @param {Object} review
 * @param {{ showStatus?: boolean, currentUserId?: number|null }} [opts]
 */
export function renderReviewCard(review, opts = {}) {
  const rating = Number(review.rating) || 0;
  const name = reviewAuthorLabel(review, opts.currentUserId);
  const verified = review.verifiedPurchase ?? review.verified_purchase;
  const date = formatReviewDate(review.createdAt || review.created_at);
  const comment = esc(review.comment || '');

  return `
<article class="review-card">
  <header class="review-card-head">
    <div class="review-card-meta">
      ${renderReviewStars(rating, { size: 'sm' })}
      <span class="review-card-author">${esc(name)}</span>
      ${renderVerifiedBuyerBadge(verified)}
    </div>
    <time class="review-card-date" datetime="${esc(review.createdAt || review.created_at || '')}">${esc(date)}</time>
  </header>
  <p class="review-card-comment">${comment}</p>
  ${opts.showStatus && review.status ? `<footer class="review-card-foot">${opts.statusBadgeHtml || ''}</footer>` : ''}
</article>`;
}
