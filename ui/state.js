import { renderButton } from './button.js';
import { escHtml } from './html.js';

/** Inline loading text (grid cell, count label, etc.). */
export function renderLoadingText(message = 'Loading…') {
  return escHtml(message);
}

/** Full-width grid loading placeholder. */
export function renderGridLoading(message = 'Loading…') {
  return `<div class="col-12 py-10 text-center text-secondary">${escHtml(message)}</div>`;
}

/** Simple inline loading (no grid wrapper). */
export function renderInlineLoading(message = 'Loading…') {
  return `<div class="col-12 text-secondary">${escHtml(message)}</div>`;
}

/** Centered loading block (campaign detail root, etc.). */
export function renderCenteredLoading(message = 'Loading…') {
  return `<div class="text-secondary py-10 text-center">${escHtml(message)}</div>`;
}

/** Grid error with optional retry button. */
export function renderGridError(message, { retryId = 'retryBtn', retryLabel = 'Retry' } = {}) {
  return `<div class="col-12 py-10 text-center"><p class="text-secondary mb-3">${escHtml(message)}</p>${renderButton(retryLabel, { id: retryId })}</div>`;
}

/** Grid empty state (plain text or HTML message). */
export function renderGridEmpty(messageHtml) {
  return `<div class="col-12 py-10 text-center text-secondary">${messageHtml}</div>`;
}

/** Simple inline error (no retry). */
export function renderInlineError(message) {
  return `<div class="col-12 text-secondary">${escHtml(message)}</div>`;
}

/** Centered error block with optional retry. */
export function renderCenteredError(message, { retryId = '', retryLabel = 'Retry' } = {}) {
  const retry = retryId
    ? `<div class="mt-3">${renderButton(retryLabel, { id: retryId })}</div>`
    : '';
  return `<div class="text-center py-10"><p class="text-secondary mb-0">${escHtml(message)}</p>${retry}</div>`;
}

/** Bind a retry button by id within a root element. */
export function bindRetryButton(root, buttonId, onRetry) {
  root?.querySelector(`#${buttonId}`)?.addEventListener('click', onRetry);
}
