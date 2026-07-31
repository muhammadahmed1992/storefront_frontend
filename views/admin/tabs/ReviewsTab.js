/**
 * Reviews Tab — Admin review moderation (list UI aligned with Orders tab)
 */

import { ICON } from '../config/icons.js';
import { esc, fmtDate } from '../utils/helpers.js';
import { useReviewsStore } from '../../../stores/reviewsStore.js';
import {
  REVIEW_STATUSES,
  truncateComment,
  customerFirstName,
  productReviewName,
  reviewStatusBadgeHtml,
} from '../../../utils/review-helpers.js';
import { renderReviewStars } from '../../../ui/reviews/review-stars.js';
import { renderVerifiedBuyerBadgeAdmin } from '../../../ui/reviews/verified-buyer-badge.js';

const STATUS_FILTERS = [{ value: '', label: 'All' }, ...REVIEW_STATUSES.map((s) => ({ value: s.value, label: s.label }))];
const RATING_FILTERS = [
  { value: '', label: 'All ratings' },
  ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} star${n > 1 ? 's' : ''}` })),
];

function renderReviewDetailBody(review) {
  const name = customerFirstName(review);
  const productName = productReviewName(review);

  return `
<dl class="review-detail-grid">
  <dt>Product</dt><dd>${esc(productName)}</dd>
  <dt>Customer</dt><dd>${esc(name)}</dd>
  <dt>Rating</dt><dd>${renderReviewStars(review.rating, { size: 'sm' })}</dd>
  <dt>Comment</dt><dd class="review-detail-comment">${esc(review.comment || '')}</dd>
  <dt>Verified Buyer</dt><dd>${renderVerifiedBuyerBadgeAdmin(review.verifiedPurchase ?? review.verified_purchase)}</dd>
  <dt>Status</dt><dd>${reviewStatusBadgeHtml(review.status)}</dd>
  <dt>Created</dt><dd>${fmtDate(review.createdAt || review.created_at)}</dd>
  <dt>Updated</dt><dd>${fmtDate(review.updatedAt || review.updated_at)}</dd>
</dl>`;
}

/**
 * @param {HTMLElement} el
 * @param {Object} stores
 * @param {Function} showToast
 * @param {{ openDrawer, closeDrawer, setDrawerLoading, productsStore }} drawerApi
 */
export function renderReviews(el, stores, showToast, drawerApi = {}) {
  const { openDrawer, closeDrawer, setDrawerLoading, productsStore } = drawerApi;
  const storeApi = useReviewsStore;

  let selectedReviewId = null;
  let searchDebounce = null;

  function liveState() {
    return storeApi.getState();
  }

  function productOptions() {
    const products = productsStore?.products || [];
    const { productId } = liveState().filters;
    return `
<option value="">All products</option>
${products.map((p) => `<option value="${p.id}" ${String(productId) === String(p.id) ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}`;
  }

  async function runStatusAction(id, status, label) {
    try {
      setDrawerLoading?.(true);
      await storeApi.getState().updateReviewStatus(id, status);
      showToast(`Review ${label}`, 'success');
      closeDrawer?.();
      selectedReviewId = null;
      draw();
    } catch (err) {
      showToast(err?.message || `Failed to ${label.toLowerCase()} review`, 'error');
    } finally {
      setDrawerLoading?.(false);
    }
  }

  async function runDelete(id) {
    if (!confirm('Delete this review permanently?')) return;
    try {
      setDrawerLoading?.(true);
      await storeApi.getState().deleteReview(id);
      showToast('Review deleted', 'success');
      closeDrawer?.();
      selectedReviewId = null;
      draw();
    } catch (err) {
      showToast(err?.message || 'Failed to delete review', 'error');
    } finally {
      setDrawerLoading?.(false);
    }
  }

  function openReviewDrawer(review) {
    if (!openDrawer) return;
    selectedReviewId = Number(review.id);
    draw();

    openDrawer(
      `Review #${review.id}`,
      renderReviewDetailBody(review),
      `<button class="btn btn-neutral btn-sm" id="drawerCancelBtn">Close</button>
       <button class="btn btn-success btn-sm" id="drawerApproveBtn">Approve</button>
       <button class="btn btn-default btn-sm" id="drawerRejectBtn">Reject</button>
       <button class="btn btn-danger-subtle btn-sm" id="drawerDeleteBtn">Delete</button>`,
    );

    document.querySelector('#drawerCancelBtn')?.addEventListener('click', () => {
      selectedReviewId = null;
      closeDrawer?.();
      draw();
    });
    document.querySelector('#drawerApproveBtn')?.addEventListener('click', () => runStatusAction(review.id, 'approved', 'approved'));
    document.querySelector('#drawerRejectBtn')?.addEventListener('click', () => runStatusAction(review.id, 'rejected', 'rejected'));
    document.querySelector('#drawerDeleteBtn')?.addEventListener('click', () => runDelete(review.id));
  }

  function draw() {
    const { reviews, pagination, loading, filters } = liveState();

    el.innerHTML = `
<div class="admin-card">
  <div class="admin-card-head" style="flex-wrap:wrap;gap:10px;">
    <span class="admin-card-title">Reviews (${pagination?.total ?? reviews.length})</span>
    <input class="admin-search" id="reviewSearch" placeholder="Search reviews, products, customers…" value="${esc(filters.search)}">
    <select class="admin-select" id="reviewProductFilter">${productOptions()}</select>
    <select class="admin-select" id="reviewRatingFilter">
      ${RATING_FILTERS.map((f) => `<option value="${f.value}" ${String(filters.rating) === String(f.value) ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}
    </select>
  </div>

  <div style="padding:10px 14px;border-bottom:1px solid #e6e8ec;">
    <div class="tab-bar" id="reviewStatusBar">
      ${STATUS_FILTERS.map((s) => `
        <button class="tab-pill${(!filters.status && !s.value) || filters.status === s.value ? ' active' : ''}" data-status="${s.value}">${esc(s.label)}</button>
      `).join('')}
    </div>
  </div>

  ${loading ? `
  <div style="padding:40px;text-align:center;color:#64748b;">
    <div class="spinner" style="width:32px;height:32px;border:3px solid #e5e7eb;border-top-color:#0d6efd;border-radius:50%;animation:spin 0.6s linear infinite;margin:0 auto;"></div>
    <p style="margin-top:12px;">Loading reviews…</p>
  </div>` : `
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead>
        <tr>
          <th>Product</th>
          <th>Customer</th>
          <th>Rating</th>
          <th>Comment</th>
          <th>Verified</th>
          <th>Status</th>
          <th>Created</th>
          <th class="right">Action</th>
        </tr>
      </thead>
      <tbody>
        ${reviews.length ? reviews.map((r) => {
          const id = Number(r.id);
          const isSelected = selectedReviewId === id;
          return `
        <tr class="${isSelected ? 'order-row-selected' : ''}">
          <td style="max-width:160px;">${esc(productReviewName(r))}</td>
          <td>${esc(customerFirstName(r))}</td>
          <td>${renderReviewStars(r.rating, { size: 'sm' })}</td>
          <td style="max-width:220px;white-space:normal;line-height:1.4;" title="${esc(r.comment || '')}">${esc(truncateComment(r.comment, 60))}</td>
          <td>${renderVerifiedBuyerBadgeAdmin(r.verifiedPurchase ?? r.verified_purchase)}</td>
          <td>${reviewStatusBadgeHtml(r.status)}</td>
          <td>${fmtDate(r.createdAt || r.created_at)}</td>
          <td class="right">
            <button class="btn btn-default btn-sm view-review-btn" data-id="${id}">${ICON.eye} View</button>
          </td>
        </tr>`;
        }).join('') : `
        <tr><td colspan="8" style="text-align:center;padding:32px;color:#9ca3af;">No reviews found</td></tr>`}
      </tbody>
    </table>
  </div>
  ${pagination && pagination.totalPages > 1 ? `
  <div style="padding:12px 14px;border-top:1px solid #e6e8ec;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
    <button class="btn btn-default btn-sm" data-page="${Math.max(1, filters.page - 1)}" ${filters.page <= 1 ? 'disabled' : ''}>Prev</button>
    <span class="admin-pagination-meta">Page ${filters.page} of ${pagination.totalPages} (${pagination.total} total)</span>
    <button class="btn btn-default btn-sm" data-page="${Math.min(pagination.totalPages, filters.page + 1)}" ${filters.page >= pagination.totalPages ? 'disabled' : ''}>Next</button>
  </div>` : ''}`}
</div>`;

    wire();
  }

  function wire() {
    el.querySelector('#reviewSearch')?.addEventListener('input', (e) => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => {
        storeApi.getState().loadReviews({ search: e.target.value, page: 1 });
      }, 350);
    });

    el.querySelector('#reviewProductFilter')?.addEventListener('change', (e) => {
      storeApi.getState().loadReviews({ productId: e.target.value, page: 1 });
    });

    el.querySelector('#reviewRatingFilter')?.addEventListener('change', (e) => {
      storeApi.getState().loadReviews({ rating: e.target.value, page: 1 });
    });

    el.querySelector('#reviewStatusBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-status]');
      if (!btn) return;
      storeApi.getState().loadReviews({ status: btn.dataset.status, page: 1 });
    });

    el.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        storeApi.getState().loadReviews({ page: Number(btn.dataset.page) || 1 });
      });
    });

    el.querySelectorAll('.view-review-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const review = liveState().reviews.find((r) => String(r.id) === btn.dataset.id);
        if (review) openReviewDrawer(review);
      });
    });
  }

  const unsub = storeApi.subscribe(() => draw());
  storeApi.getState().loadReviews();
  draw();

  return () => unsub();
}
