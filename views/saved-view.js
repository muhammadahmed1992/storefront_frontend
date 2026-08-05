import { navigate, Routes } from '../utils/routing/navigation.js';
import { formatCurrency } from '../utils/currency.js';
import { previewUrl, resolveCategorySlug } from '../utils/storefront-catalog.js';
import { updatePageSeo, staticPageMetaDescription } from '../utils/page-seo.js';
import { useWishlistStore } from '../stores/wishlistStore.js';
import { isAuthenticated, setAuthRedirect } from '../utils/auth.js';
import { renderWishlistButton } from '../ui/wishlist/wishlist-button.js';
import { paginationControls, bindPaginationControls } from '../utils/storefront-catalog.js';

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderEmptyState() {
  return `
<section class="py-20 text-center" style="min-height:60vh;display:flex;align-items:center;">
  <div class="container">
    <div style="max-width:360px;margin:0 auto;">
      <div style="width:80px;height:80px;background:var(--neutral-100,#f3f4f6);border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 24px;">
        <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--neutral-400,#9ca3af)" stroke-width="1.5">
          <path d="M12 20.5C12 20.5 2 14.5 2 8.69C2 5.83 4.11 3.5 7 3.5C8.5 3.5 10 4 12 6C14 4 15.5 3.5 17 3.5C19.89 3.5 22 5.83 22 8.69C22 14.5 12 20.5 12 20.5Z"/>
        </svg>
      </div>
      <h4 style="font-weight:700;margin-bottom:8px;">Your wishlist is empty</h4>
      <p class="text-secondary" style="font-size:14px;margin-bottom:24px;">
        Browse our products and save the ones you love. They'll show up here.
      </p>
      <a href="${Routes.products()}" data-spa class="btn btn-primary">Start browsing</a>
    </div>
  </div>
</section>`;
}

function renderWishlistItem(item) {
  const product = item.product || {};
  const pricing = item.pricing || {};
  const slug = product.slug || String(item.productId);
  const categorySlug = resolveCategorySlug(product);
  const href = categorySlug
    ? Routes.product({ category: categorySlug, slug })
    : Routes.product({ slug });
  const image = previewUrl(product.image) || '';
  const price = pricing.price ?? 0;
  const comparePrice = pricing.comparePrice;
  const hasCompare = comparePrice != null && comparePrice > price;

  return `
<div class="card hover:shadow-md transition wishlist-item-card" style="overflow:hidden;border-radius:12px;" data-product-id="${item.productId}">
  <a href="${href}" data-spa>
    <div style="aspect-ratio:1;overflow:hidden;background:#f8f7f4;position:relative;">
      <img src="${escHtml(image)}" alt="${escHtml(product.name || 'Product')}"
        onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%22120%22%3E%3Crect width=%22120%22 height=%22120%22 fill=%22%23f0ede6%22/%3E%3C/svg%3E'"
        style="width:100%;height:100%;object-fit:contain;padding:16px;" loading="lazy" />
      ${renderWishlistButton(item.productId, { active: true })}
    </div>
  </a>
  <div style="padding:12px;">
    ${product.brandName ? `<div class="text-secondary" style="font-size:12px;margin-bottom:4px;">${escHtml(product.brandName)}</div>` : ''}
    <a href="${href}" data-spa
      class="text-decoration-none text-neutral-1000 fw-medium"
      style="font-size:14px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escHtml(product.name || 'Product')}</a>
    ${item.averageRating > 0 ? `<div class="text-secondary" style="font-size:12px;margin-top:4px;">★ ${Number(item.averageRating).toFixed(1)}</div>` : ''}
    <div style="margin-top:8px;font-size:16px;font-weight:700;color:var(--primary-500);">
      ${hasCompare ? `<del class="text-secondary fw-normal" style="font-size:13px;margin-right:6px;">${formatCurrency(comparePrice)}</del>` : ''}
      ${formatCurrency(price)}
    </div>
    ${item.isPurchasable === false ? '<div class="text-secondary" style="font-size:12px;margin-top:4px;">Currently unavailable</div>' : ''}
    <div class="d-flex gap-2 mt-3">
      <a href="${href}" data-spa class="btn btn-primary btn-sm flex-grow-1">View product</a>
      <button type="button" class="btn btn-default btn-icon btn-sm remove-wishlist-btn" data-product-id="${item.productId}" title="Remove">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M18 6L6 18M6 6l12 12"/>
        </svg>
      </button>
    </div>
  </div>
</div>`;
}

export async function mountSaved(outlet) {
  updatePageSeo({
    title: 'Saved Items — StoreFront',
    description: staticPageMetaDescription('Your saved wishlist items'),
  });

  if (!isAuthenticated()) {
    setAuthRedirect(Routes.saved());
    navigate('login');
    return;
  }

  outlet.innerHTML = `
<section class="py-8">
  <div class="container">
    <div class="d-flex align-items-center justify-content-between mb-6">
      <div>
        <h3 style="font-weight:700;margin:0;">Saved items</h3>
        <p class="text-secondary" style="font-size:14px;margin:4px 0 0;" id="savedCountLabel">Loading wishlist…</p>
      </div>
    </div>
    <div id="savedState"></div>
  </div>
</section>`;

  const stateEl = outlet.querySelector('#savedState');
  const countLabel = outlet.querySelector('#savedCountLabel');
  const store = useWishlistStore.getState();

  await store.loadWishlist({ page: 1, limit: 20 });
  const { items, pagination, loading, error } = useWishlistStore.getState();

  if (loading) {
    stateEl.innerHTML = `<div class="text-center py-10 text-secondary">Loading your wishlist…</div>`;
    return;
  }

  if (error) {
    stateEl.innerHTML = `
<div class="text-center py-10">
  <p class="text-secondary mb-4">${escHtml(error)}</p>
  <button type="button" class="btn btn-primary" id="savedRetryBtn">Try again</button>
</div>`;
    outlet.querySelector('#savedRetryBtn')?.addEventListener('click', () => mountSaved(outlet));
    return;
  }

  if (!items.length) {
    outlet.innerHTML = renderEmptyState();
    return;
  }

  countLabel.textContent = `${pagination?.total ?? items.length} item${(pagination?.total ?? items.length) !== 1 ? 's' : ''} saved`;

  stateEl.innerHTML = `
<div class="product-grid" id="savedGrid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:1.25rem;display:grid;">
  ${items.map(renderWishlistItem).join('')}
</div>
<div id="savedPagination" class="mt-6"></div>`;

  const paginationEl = outlet.querySelector('#savedPagination');
  if (pagination && pagination.totalPages > 1) {
    paginationEl.innerHTML = paginationControls(pagination);
    bindPaginationControls(paginationEl, async (page) => {
      await useWishlistStore.getState().loadWishlist({ page, limit: pagination.limit || 20 });
      mountSaved(outlet);
    });
  }

  outlet.querySelectorAll('.remove-wishlist-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const productId = Number(btn.dataset.productId);
      btn.disabled = true;
      try {
        await useWishlistStore.getState().remove(productId);
        const remaining = useWishlistStore.getState().items.length;
        if (remaining === 0 && (useWishlistStore.getState().pagination?.page ?? 1) > 1) {
          await useWishlistStore.getState().loadWishlist({
            page: (useWishlistStore.getState().pagination?.page ?? 2) - 1,
          });
        } else if (remaining === 0) {
          outlet.innerHTML = renderEmptyState();
          return;
        }
        mountSaved(outlet);
      } catch (err) {
        window.dispatchEvent(new CustomEvent('toast:show', {
          detail: { message: err.message || 'Could not remove item', type: 'error' },
        }));
        btn.disabled = false;
      }
    });
  });
}
