/**
 * Product Detail Page — Reviews section
 */
import ReviewsService from '../../services/reviews.service.js';
import { getAuthToken, getAuthUser } from '../../utils/auth.js';
import { Routes } from '../../utils/routing/routes.js';
import { esc } from '../../views/admin/utils/helpers.js';
import { formatReviewDate } from '../../utils/review-helpers.js';
import { renderRatingSummary } from './rating-summary.js';
import { renderRatingDistribution } from './rating-distribution.js';
import { renderReviewList } from './review-list.js';
import { renderReviewForm, wireReviewForm } from './review-form.js';
import { renderReviewStars } from './review-stars.js';
import { renderReviewStatusBadge } from './review-status-badge.js';
import { renderVerifiedBuyerBadge } from './verified-buyer-badge.js';

function ensureReviewsSection(outlet) {
  let section = outlet.querySelector('#productReviewsSection');
  if (section) return section;

  section = document.createElement('section');
  section.id = 'productReviewsSection';
  section.className = 'pdp-section pdp-reviews-section';

  const related = outlet.querySelector('#relatedSection');
  if (related?.parentNode) {
    related.parentNode.insertBefore(section, related);
  } else {
    outlet.appendChild(section);
  }
  return section;
}

function renderPagination(pagination, onPage) {
  if (!pagination || pagination.totalPages <= 1) return '';
  const { page, totalPages } = pagination;
  const pages = [];
  const windowSize = 5;
  let start = Math.max(1, page - Math.floor(windowSize / 2));
  let end = Math.min(totalPages, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);
  for (let i = start; i <= end; i += 1) pages.push(i);

  return `
<div class="review-pagination">
  <button type="button" class="btn btn-default btn-sm" data-review-page="${Math.max(1, page - 1)}" ${page <= 1 ? 'disabled' : ''}>Prev</button>
  <div class="review-pagination-pages">
    ${pages.map((n) => `<button type="button" class="btn btn-default btn-sm${n === page ? ' is-active' : ''}" data-review-page="${n}">${n}</button>`).join('')}
  </div>
  <span class="review-pagination-meta">Page ${page} of ${totalPages}</span>
</div>`;
}

function renderUserReviewPanel(review, { onEdit, onDelete, pendingMessage }) {
  return `
<div class="review-user-panel">
  <h3 class="review-user-panel-title">Your Review</h3>
  ${pendingMessage ? `<p class="review-user-pending-note">${esc(pendingMessage)}</p>` : ''}
  <div class="review-user-panel-body">
    <div class="review-user-panel-meta">
      ${renderReviewStars(review.rating, { size: 'sm' })}
      ${renderVerifiedBuyerBadge(review.verifiedPurchase ?? review.verified_purchase)}
      <time class="review-card-date">${esc(formatReviewDate(review.updatedAt || review.updated_at || review.createdAt || review.created_at))}</time>
    </div>
    <p class="review-user-panel-comment">${esc(review.comment || '')}</p>
    <div class="review-user-panel-actions">
      <button type="button" class="btn btn-default btn-sm" data-review-edit>Edit</button>
      <button type="button" class="btn btn-danger-subtle btn-sm" data-review-delete>Delete</button>
    </div>
  </div>
</div>`;
}

function renderLoginPrompt() {
  const redirect = `${window.location.pathname}${window.location.search}`;
  return `
<div class="review-auth-prompt">
  <p>Please login to write a review.</p>
  <a href="${Routes.login()}" class="btn btn-primary" data-spa data-login-redirect="${esc(redirect)}">Sign in</a>
</div>`;
}

function renderIneligiblePrompt() {
  return `
<div class="review-auth-prompt review-auth-prompt--muted">
  <p>Only verified buyers can review this product.</p>
</div>`;
}

function renderEditModal(review) {
  return `
<div class="review-modal-overlay" id="reviewEditModal">
  <div class="review-modal" role="dialog" aria-labelledby="reviewEditTitle">
    <div class="review-modal-head">
      <h3 id="reviewEditTitle">Edit Your Review</h3>
      <button type="button" class="review-modal-close" data-close-review-modal aria-label="Close">&times;</button>
    </div>
    <div class="review-modal-body">
      <p class="review-edit-note">Your updated review is awaiting moderation.</p>
      ${renderReviewForm({
        formId: 'editReviewForm',
        rating: review.rating,
        comment: review.comment,
        submitLabel: 'Save Changes',
      })}
    </div>
  </div>
</div>`;
}

/**
 * Mount reviews on product detail page
 * @param {HTMLElement} outlet — SPA outlet or product root
 * @param {number} productId
 */
export async function mountProductReviewsSection(outlet, productId) {
  const section = ensureReviewsSection(outlet);
  const productIdNum = Number(productId);
  if (!productIdNum) return;

  let state = {
    page: 1,
    limit: 10,
    ratingFilter: null,
    stats: null,
    reviews: [],
    pagination: null,
    userContext: null,
    loading: true,
  };

  let abortToken = 0;

  async function loadAll() {
    const token = ++abortToken;
    state.loading = true;
    draw();

    const params = {
      page: state.page,
      limit: state.limit,
      sortBy: 'newest',
    };
    if (state.ratingFilter) params.rating = state.ratingFilter;

    const tasks = [
      ReviewsService.stats(productIdNum),
      ReviewsService.listByProduct(productIdNum, params),
    ];

    const user = getAuthUser();
    if (user && getAuthToken()) {
      tasks.push(
        ReviewsService.getUserContext(productIdNum).catch(() => ({ review: null, canReview: false })),
      );
    }

    try {
      const results = await Promise.all(tasks);
      if (token !== abortToken) return;

      state.stats = results[0];
      state.reviews = results[1]?.data || [];
      state.pagination = results[1]?.pagination || null;
      state.userContext = user ? (results[2] || { review: null, canReview: false }) : null;
    } catch (err) {
      if (token !== abortToken) return;
      console.error('[reviews] load failed:', err);
      state.error = err?.message || 'Could not load reviews';
    } finally {
      if (token === abortToken) {
        state.loading = false;
        draw();
        wire();
      }
    }
  }

  function drawWriteSection() {
    const user = getAuthUser();
    if (!user || !getAuthToken()) {
      return renderLoginPrompt();
    }

    const ctx = state.userContext;
    if (ctx?.review) {
      const pendingNote = ctx.review.status === 'pending'
        ? 'Your review is awaiting moderation.'
        : '';
      return renderUserReviewPanel(ctx.review, { pendingMessage: pendingNote });
    }

    if (ctx && !ctx.canReview) {
      return renderIneligiblePrompt();
    }

    if (ctx?.canReview) {
      return `
<div class="review-write-block">
  <h3 class="review-section-subtitle">Write a Review</h3>
  ${renderReviewForm({ formId: 'createReviewForm' })}
</div>`;
    }

    return `<div class="review-skeleton review-skeleton--sm"></div>`;
  }

  function draw() {
    const distribution = state.stats?.ratingDistribution || [];
    const filteredMessage = state.ratingFilter
      ? `Showing ${state.ratingFilter}-star reviews`
      : '';

    section.innerHTML = `
<div class="container">
  <div class="pdp-content-width">
    <h2 class="pdp-section-title">Customer Reviews</h2>

    ${state.loading ? `
    <div class="review-loading">
      <div class="review-skeleton"></div>
      <div class="review-skeleton review-skeleton--sm"></div>
    </div>` : state.error ? `
    <div class="review-error">
      <p>${esc(state.error)}</p>
      <button type="button" class="btn btn-default btn-sm" data-review-retry>Try again</button>
    </div>` : `
    <div class="review-layout">
      <aside class="review-sidebar">
        ${renderRatingSummary(state.stats || {})}
        ${renderRatingDistribution(distribution, { activeRating: state.ratingFilter })}
        ${state.ratingFilter ? `<button type="button" class="btn btn-neutral btn-sm review-clear-filter" data-clear-rating-filter>Clear filter</button>` : ''}
      </aside>

      <div class="review-main">
        ${drawWriteSection()}

        <div class="review-list-block">
          <div class="review-list-head">
            <h3 class="review-section-subtitle">Reviews</h3>
            ${filteredMessage ? `<span class="review-filter-label">${esc(filteredMessage)}</span>` : ''}
          </div>
          ${renderReviewList(state.reviews, {
            currentUserId: getAuthUser()?.id ?? null,
            emptyMessage: state.ratingFilter
              ? 'No reviews match this rating filter.'
              : 'No reviews yet. Be the first to share your experience.',
          })}
          ${renderPagination(state.pagination)}
        </div>
      </div>
    </div>`}
  </div>
</div>
${state.userContext?.review ? renderEditModal(state.userContext.review) : ''}`;
  }

  function wire() {
    section.querySelector('[data-login-redirect]')?.addEventListener('click', (e) => {
      const href = e.currentTarget.getAttribute('data-login-redirect');
      if (href) sessionStorage.setItem('auth:redirect', href);
    });

    section.querySelector('[data-review-retry]')?.addEventListener('click', () => loadAll());

    section.querySelectorAll('[data-rating-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rating = Number(btn.dataset.ratingFilter);
        state.ratingFilter = state.ratingFilter === rating ? null : rating;
        state.page = 1;
        loadAll();
      });
    });

    section.querySelector('[data-clear-rating-filter]')?.addEventListener('click', () => {
      state.ratingFilter = null;
      state.page = 1;
      loadAll();
    });

    section.querySelectorAll('[data-review-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        state.page = Number(btn.dataset.reviewPage) || 1;
        loadAll();
      });
    });

    const createFormRoot = section.querySelector('#createReviewForm')?.closest('.review-write-block');
    if (createFormRoot) {
      wireReviewForm(createFormRoot, {
        onSubmit: async ({ rating, comment }) => {
          try {
            await ReviewsService.create({ productId: productIdNum, rating, comment });
            window.dispatchEvent(new CustomEvent('toast:show', {
              detail: { message: 'Review submitted! It will appear after moderation.', type: 'success' },
            }));
            state.page = 1;
            await loadAll();
          } catch (err) {
            window.dispatchEvent(new CustomEvent('toast:show', {
              detail: { message: err?.message || 'Failed to submit review', type: 'error' },
            }));
            throw err;
          }
        },
      });
    }

    section.querySelector('[data-review-edit]')?.addEventListener('click', () => {
      section.querySelector('#reviewEditModal')?.classList.add('is-open');
    });

    section.querySelector('[data-review-delete]')?.addEventListener('click', async () => {
      const review = state.userContext?.review;
      if (!review?.id) return;
      if (!confirm('Delete your review? This cannot be undone.')) return;
      try {
        await ReviewsService.delete(review.id);
        window.dispatchEvent(new CustomEvent('toast:show', {
          detail: { message: 'Review deleted.', type: 'success' },
        }));
        await loadAll();
      } catch (err) {
        window.dispatchEvent(new CustomEvent('toast:show', {
          detail: { message: err?.message || 'Failed to delete review', type: 'error' },
        }));
      }
    });

    section.querySelectorAll('[data-close-review-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        section.querySelector('#reviewEditModal')?.classList.remove('is-open');
      });
    });

    section.querySelector('#reviewEditModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'reviewEditModal') {
        e.currentTarget.classList.remove('is-open');
      }
    });

    const editFormRoot = section.querySelector('#editReviewForm')?.closest('.review-modal-body');
    if (editFormRoot && state.userContext?.review) {
      wireReviewForm(editFormRoot, {
        onSubmit: async ({ rating, comment }) => {
          const reviewId = state.userContext.review.id;
          try {
            await ReviewsService.update(reviewId, { rating, comment });
            window.dispatchEvent(new CustomEvent('toast:show', {
              detail: { message: 'Review updated and sent for moderation.', type: 'success' },
            }));
            section.querySelector('#reviewEditModal')?.classList.remove('is-open');
            await loadAll();
          } catch (err) {
            window.dispatchEvent(new CustomEvent('toast:show', {
              detail: { message: err?.message || 'Failed to update review', type: 'error' },
            }));
            throw err;
          }
        },
      });
    }
  }

  await loadAll();

  return () => {
    abortToken += 1;
  };
}
