/**
 * ui/wishlist/wishlist-button.js
 * Heart toggle button + delegated click handling.
 */
import { useWishlistStore } from '../../stores/wishlistStore.js';
import { isAuthenticated, setAuthRedirect } from '../../utils/auth.js';
import { navigate, Routes } from '../../utils/routing/navigation.js';
import { escHtml } from '../html.js';

const HEART_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
  fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
</svg>`;

export function renderWishlistButton(productId, options = {}) {
  const id = Number(productId);
  const {
    active = useWishlistStore.getState().isWishlisted(id),
    className = 'wishlist-btn',
    size = 'md',
    label,
  } = options;

  const aria = active ? 'Remove from wishlist' : 'Add to wishlist';
  const sizeClass = size === 'lg' ? 'wishlist-btn--lg' : '';

  const classes = [className, active ? 'is-active' : '', sizeClass].filter(Boolean).join(' ');

  return `
<button type="button"
  class="${escHtml(classes)}"
  data-product-id="${id}"
  aria-label="${escHtml(label || aria)}"
  aria-pressed="${active ? 'true' : 'false'}">
  ${HEART_SVG}
</button>`;
}

export function updateWishlistButtonState(button, active) {
  if (!button) return;
  button.classList.toggle('is-active', !!active);
  button.setAttribute('aria-pressed', active ? 'true' : 'false');
  button.setAttribute('aria-label', active ? 'Remove from wishlist' : 'Add to wishlist');
}

export async function handleWishlistToggle(productId, { variantId, redirectPath } = {}) {
  if (!isAuthenticated()) {
    const returnPath = redirectPath || `${window.location.pathname}${window.location.search || ''}`;
    setAuthRedirect(returnPath || Routes.saved());
    navigate('login');
    return null;
  }

  return useWishlistStore.getState().toggle(Number(productId), variantId);
}

let boundRoot = null;

export function bindWishlistButtons(root = document) {
  if (boundRoot === root) return;
  boundRoot = root;

  root.addEventListener('click', async (event) => {
    const btn = event.target.closest('.wishlist-btn');
    if (!btn || btn.disabled) return;

    event.preventDefault();
    event.stopPropagation();

    const productId = Number(btn.dataset.productId);
    if (!productId) return;

    const variantId = btn.dataset.variantId ? Number(btn.dataset.variantId) : undefined;
    const wasActive = btn.classList.contains('is-active');

    btn.disabled = true;
    updateWishlistButtonState(btn, !wasActive);

    try {
      const inWishlist = await handleWishlistToggle(productId, { variantId });
      if (inWishlist == null) {
        updateWishlistButtonState(btn, wasActive);
        return;
      }
      updateWishlistButtonState(btn, inWishlist);
      window.dispatchEvent(new CustomEvent('toast:show', {
        detail: {
          message: inWishlist ? 'Added to wishlist' : 'Removed from wishlist',
          type: 'success',
        },
      }));
    } catch (error) {
      updateWishlistButtonState(btn, wasActive);
      window.dispatchEvent(new CustomEvent('toast:show', {
        detail: { message: error.message || 'Wishlist update failed', type: 'error' },
      }));
    } finally {
      btn.disabled = false;
    }
  });
}

export function refreshWishlistButtons(root = document) {
  const { isWishlisted } = useWishlistStore.getState();
  root.querySelectorAll('.wishlist-btn[data-product-id]').forEach((btn) => {
    const productId = Number(btn.dataset.productId);
    updateWishlistButtonState(btn, isWishlisted(productId));
  });
}
