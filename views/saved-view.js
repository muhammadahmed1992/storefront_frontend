import { navigate, Routes } from '../utils/routing/navigation.js';
import { formatCurrency } from '../utils/currency.js';

function getSaved() {
  try { return JSON.parse(localStorage.getItem('spa_saved') || '[]'); } catch { return []; }
}
function removeSaved(id) {
  const list = getSaved().filter(i => i.id !== id);
  localStorage.setItem('spa_saved', JSON.stringify(list));
  window.dispatchEvent(new CustomEvent('saved:updated'));
}

export function mountSaved(outlet) {
  const items = getSaved();

  if (items.length === 0) {
    outlet.innerHTML = `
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
    return;
  }

  outlet.innerHTML = `
<div class="container py-8">
  <div class="d-flex align-items-center justify-content-between mb-6">
    <div>
      <h3 style="font-weight:700;margin:0;">Saved items</h3>
      <p class="text-secondary" style="font-size:14px;margin:4px 0 0;">${items.length} item${items.length !== 1 ? 's' : ''} saved</p>
    </div>
  </div>

  <div class="product-grid" id="savedGrid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:1.25rem;display:grid;">
    ${items.map(item => `
    <div class="card hover:shadow-md transition" style="overflow:hidden;border-radius:12px;" data-id="${item.id}">
      <a href="${Routes.product({ slug: item.slug || String(item.id) })}" data-spa>
        <div style="aspect-ratio:1;overflow:hidden;background:#f8f7f4;">
          <img src="${item.image || ''}" alt="${escHtml(item.name)}"
            onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%22120%22%3E%3Crect width=%22120%22 height=%22120%22 fill=%22%23f0ede6%22/%3E%3C/svg%3E'"
            style="width:100%;height:100%;object-fit:contain;padding:16px;transition:transform .3s;" />
        </div>
      </a>
      <div style="padding:12px;">
        <a href="${Routes.product({ slug: item.slug || String(item.id) })}" data-spa
          class="text-decoration-none text-neutral-1000 fw-medium"
          style="font-size:14px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escHtml(item.name)}</a>
        <div style="margin-top:8px;font-size:16px;font-weight:700;color:var(--primary-500);">
          ${formatCurrency(item.price || 0, item.currency)}
        </div>
        <div class="d-flex gap-2 mt-3">
          <a href="${Routes.product({ slug: item.slug || String(item.id) })}" data-spa class="btn btn-primary btn-sm flex-grow-1">
            View product
          </a>
          <button class="btn btn-default btn-icon btn-sm remove-saved-btn" data-id="${item.id}" title="Remove">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
    `).join('')}
  </div>
</div>`;

  outlet.querySelectorAll('.remove-saved-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      removeSaved(id);
      btn.closest('[data-id]')?.remove();
      const remaining = outlet.querySelectorAll('[data-id]').length;
      if (remaining === 0) mountSaved(outlet);
    });
  });
}

function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
