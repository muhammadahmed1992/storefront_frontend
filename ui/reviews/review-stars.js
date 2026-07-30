/**
 * Star rating display / input
 */

const STAR_FILLED = '★';
const STAR_EMPTY = '☆';

/**
 * @param {number} rating — 0–5, supports halves for display
 * @param {{ size?: 'sm'|'md'|'lg', className?: string, ariaLabel?: string }} [opts]
 */
export function renderReviewStars(rating, opts = {}) {
  const value = Math.max(0, Math.min(5, Number(rating) || 0));
  const size = opts.size || 'md';
  const className = opts.className || '';
  const ariaLabel = opts.ariaLabel || `${value} out of 5 stars`;
  const stars = [];

  for (let i = 1; i <= 5; i += 1) {
    stars.push(i <= Math.round(value) ? STAR_FILLED : STAR_EMPTY);
  }

  return `<span class="review-stars review-stars--${size} ${className}" role="img" aria-label="${ariaLabel}">${stars.join('')}</span>`;
}

/**
 * Interactive star picker for forms
 * @param {{ name?: string, value?: number, inputId?: string }} [opts]
 */
export function renderReviewStarInput(opts = {}) {
  const name = opts.name || 'rating';
  const inputId = opts.inputId || 'reviewRatingInput';
  const value = Number(opts.value) || 0;

  return `
<div class="review-star-input" data-star-input>
  <input type="hidden" name="${name}" id="${inputId}" value="${value || ''}" required>
  <div class="review-star-input-btns" role="radiogroup" aria-label="Rating">
    ${[1, 2, 3, 4, 5].map((star) => `
      <button type="button" class="review-star-input-btn${value >= star ? ' is-active' : ''}" data-star="${star}" aria-label="${star} star${star > 1 ? 's' : ''}">${STAR_FILLED}</button>
    `).join('')}
  </div>
</div>`;
}

/** Wire interactive star input inside a container */
export function wireReviewStarInput(container, { onChange } = {}) {
  const root = container.querySelector('[data-star-input]');
  if (!root) return;

  const hidden = root.querySelector('input[type="hidden"]');
  const buttons = [...root.querySelectorAll('[data-star]')];

  function setRating(rating) {
    const val = Number(rating) || 0;
    hidden.value = val > 0 ? String(val) : '';
    buttons.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.star) <= val);
    });
    onChange?.(val);
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => setRating(btn.dataset.star));
  });

  return { setRating, getRating: () => Number(hidden.value) || 0 };
}
