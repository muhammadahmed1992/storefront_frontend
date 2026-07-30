/**
 * Shared review display helpers
 */
import { esc } from '../views/admin/utils/helpers.js';

export const REVIEW_STATUSES = [
  { value: 'pending', label: 'Pending', color: 'warning' },
  { value: 'approved', label: 'Approved', color: 'success' },
  { value: 'rejected', label: 'Rejected', color: 'danger' },
  { value: 'hidden', label: 'Hidden', color: 'neutral' },
];

export function reviewStatusMeta(status) {
  const value = String(status || 'pending').toLowerCase();
  return REVIEW_STATUSES.find((s) => s.value === value) || REVIEW_STATUSES[0];
}

export function truncateComment(text, max = 80) {
  const raw = String(text || '').trim();
  if (raw.length <= max) return raw;
  return `${raw.slice(0, max - 1)}…`;
}

export function formatReviewDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function customerFirstName(review) {
  return review?.user?.firstName
    || review?.displayName
    || review?.display_name
    || 'Customer';
}

export function productReviewName(review) {
  return review?.product?.name || `Product #${review?.productId || review?.product_id || '—'}`;
}

/** Admin table badge */
export function reviewStatusBadgeHtml(status) {
  const meta = reviewStatusMeta(status);
  return `<span class="badge badge-${meta.color}">${esc(meta.label)}</span>`;
}
