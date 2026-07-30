import { renderReviewStars } from './review-stars.js';

/**
 * @param {Array<{ rating: number, count: number, percentage?: number }>} distribution
 * @param {{ activeRating?: number|null }} [opts]
 */
export function renderRatingDistribution(distribution = [], opts = {}) {
  const rows = [5, 4, 3, 2, 1].map((rating) => {
    const entry = distribution.find((d) => Number(d.rating) === rating) || { count: 0, percentage: 0 };
    const count = Number(entry.count) || 0;
    const pct = Number(entry.percentage) || 0;
    const isActive = opts.activeRating != null && Number(opts.activeRating) === rating;

    return `
<button type="button" class="review-dist-row${isActive ? ' is-active' : ''}" data-rating-filter="${rating}" aria-pressed="${isActive}">
  <span class="review-dist-label">${renderReviewStars(rating, { size: 'sm', ariaLabel: `${rating} stars` })}</span>
  <span class="review-dist-bar"><span class="review-dist-fill" style="width:${pct}%;"></span></span>
  <span class="review-dist-count">${count}</span>
</button>`;
  });

  return `<div class="review-distribution">${rows.join('')}</div>`;
}
