/**
 * Reviews Tab — Admin review moderation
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

function renderPaginationBar(pagination, page) {
  if (!pagination || pagination.totalPages <= 1) {
    return pagination ? `<span class="admin-pagination-meta">${pagination.total || 0} review(s)</span>` : '';
  }

  const pages = [];
  const windowSize = 5;
  let start = Math.max(1, page - Math.floor(windowSize / 2));
  let end = Math.min(pagination.totalPages, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);
  for (let i = start; i <= end; i += 1) pages.push(i);

  return `
<div class="admin-pagination">
  <button class="btn btn-default btn-sm" data-page="${Math.max(1, page - 1)}" ${page <= 1 ? 'disabled' : ''}>Prev</button>
  ${pages.map((n) => `<button class="btn btn-default btn-sm${n === page ? ' btn-primary' : ''}" data-page="${n}">${n}</button>`).join('')}
  <span class="admin-pagination-meta">Page ${page} of ${pagination.totalPages} (${pagination.total} total)</span>
</div>`;
}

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

function renderActionButtons(review, prefix = '') {
  const id = review.id;
  return `
<div class="review-actions-inline">
  <button class="btn btn-default btn-sm ${prefix}view-review-btn" data-id="${id}">${ICON.eye} View</button>
  <button class="btn btn-success btn-sm ${prefix}approve-review-btn" data-id="${id}">Approve</button>
  <button class="btn btn-default btn-sm ${prefix}reject-review-btn" data-id="${id}">Reject</button>
  <button class="btn btn-neutral btn-sm ${prefix}hide-review-btn" data-id="${id}">Hide</button>
  <button class="btn btn-danger-subtle btn-sm ${prefix}delete-review-btn" data-id="${id}">${ICON.trash}</button>
</div>`;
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

  let selectedIds = new Set();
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
      selectedIds.delete(Number(id));
      draw();
    } catch (err) {
      showToast(err?.message || 'Failed to delete review', 'error');
    } finally {
      setDrawerLoading?.(false);
    }
  }

  async function runBulkStatus(status, label) {
    const ids = [...selectedIds];
    if (!ids.length) {
      showToast('Select at least one review', 'error');
      return;
    }
    if (!confirm(`${label} ${ids.length} review(s)?`)) return;
    try {
      await storeApi.getState().bulkUpdateStatus(ids, status);
      showToast(`${ids.length} review(s) ${label.toLowerCase()}`, 'success');
      selectedIds.clear();
      draw();
    } catch (err) {
      showToast(err?.message || `Bulk ${label.toLowerCase()} failed`, 'error');
    }
  }

  async function runBulkDelete() {
    const ids = [...selectedIds];
    if (!ids.length) {
      showToast('Select at least one review', 'error');
      return;
    }
    if (!confirm(`Delete ${ids.length} review(s) permanently?`)) return;
    try {
      await storeApi.getState().bulkDelete(ids);
      showToast(`${ids.length} review(s) deleted`, 'success');
      selectedIds.clear();
      draw();
    } catch (err) {
      showToast(err?.message || 'Bulk delete failed', 'error');
    }
  }

  function openReviewDrawer(review) {
    if (!openDrawer) return;
    openDrawer(
      `Review #${review.id}`,
      renderReviewDetailBody(review),
      `<button class="btn btn-neutral btn-sm" id="drawerCancelBtn">Close</button>
       <button class="btn btn-success btn-sm" id="drawerApproveBtn">Approve</button>
       <button class="btn btn-default btn-sm" id="drawerRejectBtn">Reject</button>
       <button class="btn btn-neutral btn-sm" id="drawerHideBtn">Hide</button>
       <button class="btn btn-danger-subtle btn-sm" id="drawerDeleteBtn">Delete</button>`,
    );

    document.querySelector('#drawerCancelBtn')?.addEventListener('click', closeDrawer);
    document.querySelector('#drawerApproveBtn')?.addEventListener('click', () => runStatusAction(review.id, 'approved', 'approved'));
    document.querySelector('#drawerRejectBtn')?.addEventListener('click', () => runStatusAction(review.id, 'rejected', 'rejected'));
    document.querySelector('#drawerHideBtn')?.addEventListener('click', () => runStatusAction(review.id, 'hidden', 'hidden'));
    document.querySelector('#drawerDeleteBtn')?.addEventListener('click', () => runDelete(review.id));
  }

  function draw() {
    const { reviews, pagination, loading, filters } = liveState();
    const allSelected = reviews.length > 0 && reviews.every((r) => selectedIds.has(Number(r.id)));

    el.innerHTML = `
<div class="admin-section-header">
  <div>
    <h2 class="admin-section-title">${ICON.reviews} Reviews</h2>
    <p class="admin-section-subtitle">Moderate customer product reviews</p>
  </div>
</div>

<div class="admin-card">
  <div class="admin-card-head" style="flex-wrap:wrap;gap:10px;">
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

  ${selectedIds.size ? `
  <div class="admin-bulk-bar">
    <span>${selectedIds.size} selected</span>
    <button class="btn btn-success btn-sm" data-bulk-approve>Bulk Approve</button>
    <button class="btn btn-default btn-sm" data-bulk-reject>Bulk Reject</button>
    <button class="btn btn-neutral btn-sm" data-bulk-hide>Bulk Hide</button>
    <button class="btn btn-danger-subtle btn-sm" data-bulk-delete>Bulk Delete</button>
    <button class="btn btn-default btn-sm" data-bulk-clear>Clear</button>
  </div>` : ''}

  ${loading ? `
  <div style="padding:40px;text-align:center;color:#64748b;">
    <div class="spinner-border" role="status"></div>
    <p style="margin-top:12px;">Loading reviews…</p>
  </div>` : `
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead>
        <tr>
          <th width="36"><input type="checkbox" id="reviewSelectAll" ${allSelected ? 'checked' : ''} aria-label="Select all"></th>
          <th>Product</th>
          <th>Customer</th>
          <th>Rating</th>
          <th>Comment</th>
          <th>Verified</th>
          <th>Status</th>
          <th>Created</th>
          <th class="right">Actions</th>
        </tr>
      </thead>
      <tbody>
        ${reviews.length ? reviews.map((r) => {
          const id = Number(r.id);
          const checked = selectedIds.has(id);
          return `
        <tr>
          <td><input type="checkbox" class="review-row-check" data-id="${id}" ${checked ? 'checked' : ''}></td>
          <td style="max-width:160px;">${esc(productReviewName(r))}</td>
          <td>${esc(customerFirstName(r))}</td>
          <td>${renderReviewStars(r.rating, { size: 'sm' })}</td>
          <td style="max-width:220px;" title="${esc(r.comment || '')}">${esc(truncateComment(r.comment, 60))}</td>
          <td>${renderVerifiedBuyerBadgeAdmin(r.verifiedPurchase ?? r.verified_purchase)}</td>
          <td>${reviewStatusBadgeHtml(r.status)}</td>
          <td>${fmtDate(r.createdAt || r.created_at)}</td>
          <td class="right">${renderActionButtons(r)}</td>
        </tr>`;
        }).join('') : `
        <tr><td colspan="9" style="text-align:center;padding:32px;color:#9ca3af;">No reviews found</td></tr>`}
      </tbody>
    </table>
  </div>
  <div style="padding:12px 14px;border-top:1px solid #e6e8ec;">
    ${renderPaginationBar(pagination, filters.page)}
  </div>`}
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

    el.querySelector('#reviewSelectAll')?.addEventListener('change', (e) => {
      const { reviews } = liveState();
      if (e.target.checked) {
        reviews.forEach((r) => selectedIds.add(Number(r.id)));
      } else {
        selectedIds.clear();
      }
      draw();
    });

    el.querySelectorAll('.review-row-check').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = Number(cb.dataset.id);
        if (cb.checked) selectedIds.add(id);
        else selectedIds.delete(id);
        draw();
      });
    });

    el.querySelector('[data-bulk-approve]')?.addEventListener('click', () => runBulkStatus('approved', 'Approved'));
    el.querySelector('[data-bulk-reject]')?.addEventListener('click', () => runBulkStatus('rejected', 'Rejected'));
    el.querySelector('[data-bulk-hide]')?.addEventListener('click', () => runBulkStatus('hidden', 'Hidden'));
    el.querySelector('[data-bulk-delete]')?.addEventListener('click', runBulkDelete);
    el.querySelector('[data-bulk-clear]')?.addEventListener('click', () => {
      selectedIds.clear();
      draw();
    });

    el.querySelectorAll('.view-review-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const review = liveState().reviews.find((r) => String(r.id) === btn.dataset.id);
        if (review) openReviewDrawer(review);
      });
    });

    el.querySelectorAll('.approve-review-btn').forEach((btn) => {
      btn.addEventListener('click', () => runStatusAction(btn.dataset.id, 'approved', 'approved'));
    });
    el.querySelectorAll('.reject-review-btn').forEach((btn) => {
      btn.addEventListener('click', () => runStatusAction(btn.dataset.id, 'rejected', 'rejected'));
    });
    el.querySelectorAll('.hide-review-btn').forEach((btn) => {
      btn.addEventListener('click', () => runStatusAction(btn.dataset.id, 'hidden', 'hidden'));
    });
    el.querySelectorAll('.delete-review-btn').forEach((btn) => {
      btn.addEventListener('click', () => runDelete(btn.dataset.id));
    });
  }

  const unsub = storeApi.subscribe(() => draw());
  draw();

  return () => unsub();
}
