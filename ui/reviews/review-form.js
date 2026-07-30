import { esc } from '../../views/admin/utils/helpers.js';
import { renderReviewStarInput, wireReviewStarInput } from './review-stars.js';

const MAX_COMMENT = 200;

/**
 * @param {{ rating?: number, comment?: string, submitLabel?: string, formId?: string }} [opts]
 */
export function renderReviewForm(opts = {}) {
  const formId = opts.formId || 'reviewForm';
  const comment = esc(opts.comment || '');
  const len = (opts.comment || '').length;

  return `
<form id="${formId}" class="review-form" novalidate>
  <div class="form-group">
    <label class="review-form-label">Your rating <span class="text-danger">*</span></label>
    ${renderReviewStarInput({ value: opts.rating || 0, inputId: `${formId}Rating` })}
    <p class="review-form-error" data-error="rating" hidden>Please select a rating.</p>
  </div>
  <div class="form-group">
    <label class="review-form-label" for="${formId}Comment">Your review <span class="text-danger">*</span></label>
    <textarea id="${formId}Comment" name="comment" class="review-form-textarea" rows="4" maxlength="${MAX_COMMENT}" required placeholder="Share your experience with this product…">${comment}</textarea>
    <div class="review-form-counter"><span data-char-count>${len}</span> / ${MAX_COMMENT}</div>
    <p class="review-form-error" data-error="comment" hidden>Review must be between 1 and ${MAX_COMMENT} characters.</p>
  </div>
  <button type="submit" class="btn btn-primary">${esc(opts.submitLabel || 'Submit Review')}</button>
</form>`;
}

/**
 * @param {HTMLElement} container
 * @param {{ onSubmit: (data: { rating: number, comment: string }) => Promise<void>|void }} handlers
 */
export function wireReviewForm(container, handlers = {}) {
  const form = container.querySelector('.review-form');
  if (!form) return null;

  const textarea = form.querySelector('textarea[name="comment"]');
  const counter = form.querySelector('[data-char-count]');
  const ratingError = form.querySelector('[data-error="rating"]');
  const commentError = form.querySelector('[data-error="comment"]');
  const submitBtn = form.querySelector('[type="submit"]');

  const starControl = wireReviewStarInput(form);

  textarea?.addEventListener('input', () => {
    if (counter) counter.textContent = String(textarea.value.length);
    commentError.hidden = true;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    ratingError.hidden = true;
    commentError.hidden = true;

    const rating = starControl?.getRating() || 0;
    const comment = String(textarea?.value || '').trim();

    let valid = true;
    if (rating < 1 || rating > 5) {
      ratingError.hidden = false;
      valid = false;
    }
    if (!comment || comment.length > MAX_COMMENT) {
      commentError.hidden = false;
      valid = false;
    }
    if (!valid) return;

    const prevLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';

    try {
      await handlers.onSubmit?.({ rating, comment });
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = prevLabel;
    }
  });

  return { form, starControl };
}

export { MAX_COMMENT as REVIEW_COMMENT_MAX };
