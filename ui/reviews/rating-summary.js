import { renderReviewStars } from './review-stars.js';

/**
 * @param {{ averageRating?: number, totalReviews?: number }} stats
 */
export function renderRatingSummary(stats = {}) {
  const average = Number(stats.averageRating ?? stats.average_rating ?? 0);
  const total = Number(stats.totalReviews ?? stats.total_reviews ?? 0);

  if (total === 0) {
    return `
<div class="review-rating-summary review-rating-summary--empty">
  <p class="review-rating-summary-empty">No reviews yet</p>
</div>`;
  }

  return `
<div class="review-rating-summary">
  <div class="review-rating-summary-score">${average.toFixed(1)}</div>
  <div class="review-rating-summary-meta">
    ${renderReviewStars(average, { size: 'lg' })}
    <p class="review-rating-summary-count">${total} review${total === 1 ? '' : 's'}</p>
  </div>
</div>`;
}
