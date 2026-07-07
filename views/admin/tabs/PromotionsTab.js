/**
 * Promotions Tab Component
 * Promo code management UI for Tenant Admins
 * Requires 'promotions' feature to be enabled for the tenant
 * 
 * Super Admin: Only enables/disables this feature
 * Tenant Admin: Creates, edits, deletes promo codes (business data)
 */

import { ICON } from '../config/icons.js';
import { esc, fmt, fmtDate } from '../utils/helpers.js';

/**
 * Render promotions tab
 * @param {HTMLElement} el - Container element
 * @param {Object} stores - Zustand stores
 * @param {Function} showToast - Toast notification function
 */
export function renderPromotions(el, stores, showToast) {
  const { promotionsStore } = stores;
  
  // Get data from store
  const promoCodes = promotionsStore.promoCodes || [];
  const loading = promotionsStore.loading;

  // Render HTML
  el.innerHTML = `
<div class="admin-card-head" style="margin-bottom:16px;">
  <div>
    <span class="admin-card-title">${ICON.promotions} Promo Code Management</span>
    <p style="font-size:13px;color:#64748b;margin:4px 0 0 0;">Create and manage promotional discount codes</p>
  </div>
  <button class="btn btn-primary" id="addPromoCodeBtn">
    ${ICON.plus} New Promo Code
  </button>
</div>

${loading ? `
<div class="admin-card" style="padding:40px;text-align:center;">
  <div class="spinner-border" role="status"></div>
  <p style="margin-top:12px;color:#64748b;">Loading promo codes...</p>
</div>
` : `
<div class="admin-card">
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead>
        <tr>
          <th>Code</th>
          <th>Type</th>
          <th>Value</th>
          <th>Usage</th>
          <th>Valid Until</th>
          <th>Status</th>
          <th class="right">Actions</th>
        </tr>
      </thead>
      <tbody>
        ${promoCodes.length === 0 ? `
        <tr>
          <td colspan="7" style="text-align:center;color:#9ca3af;padding:40px 20px;">
            <div>${ICON.promotions}</div>
            <p style="margin-top:12px;">No promo codes yet. Create your first promo code to get started.</p>
          </td>
        </tr>
        ` : promoCodes.map(p => {
          const now = new Date();
          const validFrom = p.valid_from ? new Date(p.valid_from) : null;
          const validUntil = p.valid_until ? new Date(p.valid_until) : null;
          
          let status = 'inactive';
          let statusClass = 'badge-neutral';
          
          if (p.is_active) {
            if (validFrom && validFrom > now) {
              status = 'scheduled';
              statusClass = 'badge-blue';
            } else if (validUntil && validUntil < now) {
              status = 'expired';
              statusClass = 'badge-neutral';
            } else if (p.max_uses && p.current_uses >= p.max_uses) {
              status = 'used up';
              statusClass = 'badge-neutral';
            } else {
              status = 'active';
              statusClass = 'badge-green';
            }
          }
          
          const discountType = p.discount_type === 'percentage' ? '%' : 'PKR';
          const usageText = p.max_uses ? `${p.current_uses || 0}/${p.max_uses}` : `${p.current_uses || 0}/∞`;
          
          return `
        <tr>
          <td><code style="font-weight:700;background:#f1f5f9;padding:4px 8px;border-radius:4px;">${esc(p.code)}</code></td>
          <td style="font-size:13px;color:#64748b;">${p.discount_type === 'percentage' ? 'Percentage' : 'Fixed Amount'}</td>
          <td style="font-weight:600;">${p.discount_value}${discountType}</td>
          <td style="font-size:13px;color:#64748b;">${usageText}</td>
          <td style="font-size:13px;color:#64748b;">${validUntil ? fmtDate(p.valid_until) : '—'}</td>
          <td><span class="badge ${statusClass}">${status}</span></td>
          <td class="right">
            <button class="btn btn-default-subtle btn-sm edit-promo-btn" data-id="${p.id}" title="Edit">
              ${ICON.edit}
            </button>
            <button class="btn btn-default-subtle btn-sm delete-promo-btn" data-id="${p.id}" title="Delete">
              ${ICON.trash}
            </button>
          </td>
        </tr>
        `;
        }).join('')}
      </tbody>
    </table>
  </div>
</div>
`}`;

  // Attach event listeners
  el.querySelector('#addPromoCodeBtn')?.addEventListener('click', () => {
    openPromoCodeForm(el, null, promotionsStore, showToast);
  });

  el.querySelectorAll('.edit-promo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const promoId = Number(btn.dataset.id);
      const promo = promoCodes.find(p => p.id === promoId);
      if (promo) {
        openPromoCodeForm(el, promo, promotionsStore, showToast);
      }
    });
  });

  el.querySelectorAll('.delete-promo-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const promoId = Number(btn.dataset.id);
      const promo = promoCodes.find(p => p.id === promoId);
      
      if (!confirm(`Delete promo code "${promo?.code}"? This action cannot be undone.`)) {
        return;
      }

      try {
        await promotionsStore.deletePromoCode(promoId);
        showToast('Promo code deleted successfully', 'success');
        renderPromotions(el, stores, showToast);
      } catch (err) {
        showToast(err.message || 'Failed to delete promo code', 'error');
      }
    });
  });
}

/**
 * Open promo code form (create or edit)
 * @param {HTMLElement} el - Container element
 * @param {Object|null} promoCode - Promo code to edit, or null for create
 * @param {Object} promotionsStore - Promotions store
 * @param {Function} showToast - Toast notification function
 */
function openPromoCodeForm(el, promoCode, promotionsStore, showToast) {
  const isEdit = !!promoCode;
  
  const formHtml = `
<div class="modal-overlay" id="promoModal">
  <div class="modal-content" style="max-width:600px;">
    <div class="modal-header">
      <h3>${isEdit ? 'Edit Promo Code' : 'New Promo Code'}</h3>
      <button class="modal-close" id="closePromoModal">${ICON.x}</button>
    </div>
    <form id="promoForm" class="modal-body">
      <div class="form-group">
        <label>Code <span style="color:#dc2626;">*</span></label>
        <input type="text" name="code" value="${esc(promoCode?.code || '')}" required 
          placeholder="e.g., SUMMER25" style="text-transform:uppercase;" ${isEdit ? 'readonly style="background:#f1f5f9;"' : ''}>
        <small style="color:#64748b;">Unique code customers will use. Cannot be changed after creation.</small>
      </div>
      
      <div class="form-group">
        <label>Description</label>
        <textarea name="description" rows="2" placeholder="Internal description (optional)">${esc(promoCode?.description || '')}</textarea>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>Discount Type <span style="color:#dc2626;">*</span></label>
          <select name="discount_type" required id="discountTypeSelect">
            <option value="percentage" ${promoCode?.discount_type === 'percentage' || !isEdit ? 'selected' : ''}>Percentage (%)</option>
            <option value="fixed" ${promoCode?.discount_type === 'fixed' ? 'selected' : ''}>Fixed Amount (PKR)</option>
          </select>
        </div>
        
        <div class="form-group">
          <label>Discount Value <span style="color:#dc2626;">*</span></label>
          <input type="number" name="discount_value" step="0.01" min="0" 
            value="${promoCode?.discount_value || ''}" required placeholder="e.g., 25">
        </div>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>Valid From</label>
          <input type="datetime-local" name="valid_from" value="${promoCode?.valid_from ? new Date(promoCode.valid_from).toISOString().slice(0, 16) : ''}">
        </div>
        
        <div class="form-group">
          <label>Valid Until</label>
          <input type="datetime-local" name="valid_until" value="${promoCode?.valid_until ? new Date(promoCode.valid_until).toISOString().slice(0, 16) : ''}">
        </div>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>Max Uses <span style="font-size:10px;font-weight:600;padding:1px 6px;border-radius:20px;margin-left:5px;background:#dbeafe;color:#1d4ed8;">optional</span></label>
          <input type="number" name="max_uses" min="1" value="${promoCode?.max_uses || ''}" placeholder="Unlimited if empty">
        </div>
        
        <div class="form-group">
          <label>Min Order Value (PKR) <span style="font-size:10px;font-weight:600;padding:1px 6px;border-radius:20px;margin-left:5px;background:#dbeafe;color:#1d4ed8;">optional</span></label>
          <input type="number" name="min_order_value" step="0.01" min="0" value="${promoCode?.min_order_value || ''}" placeholder="No minimum">
        </div>
      </div>

      <div class="form-group">
        <label class="flex align-items-center gap-2">
          <input type="checkbox" name="is_active" ${promoCode?.is_active !== false ? 'checked' : ''}>
          <span>Active</span>
        </label>
        <small style="color:#64748b;">Inactive promo codes cannot be used by customers.</small>
      </div>
    </form>
    <div class="modal-footer">
      <button class="btn btn-neutral" id="cancelPromoBtn">Cancel</button>
      <button class="btn btn-primary" id="savePromoBtn">${isEdit ? 'Update' : 'Create'} Promo Code</button>
    </div>
  </div>
</div>`;

  // Inject modal
  const modalContainer = document.createElement('div');
  modalContainer.innerHTML = formHtml;
  document.body.appendChild(modalContainer);

  const modal = document.getElementById('promoModal');
  const closeModal = () => {
    modal.classList.add('modal-closing');
    setTimeout(() => modalContainer.remove(), 200);
  };

  // Event listeners
  document.getElementById('closePromoModal').addEventListener('click', closeModal);
  document.getElementById('cancelPromoBtn').addEventListener('click', closeModal);
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.getElementById('savePromoBtn').addEventListener('click', async () => {
    const form = document.getElementById('promoForm');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = new FormData(form);
    const data = {
      code: formData.get('code').toUpperCase(),
      description: formData.get('description') || null,
      discount_type: formData.get('discount_type'),
      discount_value: parseFloat(formData.get('discount_value')),
      valid_from: formData.get('valid_from') || null,
      valid_until: formData.get('valid_until') || null,
      max_uses: formData.get('max_uses') ? parseInt(formData.get('max_uses')) : null,
      min_order_value: formData.get('min_order_value') ? parseFloat(formData.get('min_order_value')) : null,
      is_active: formData.get('is_active') === 'on',
    };

    try {
      if (isEdit) {
        await promotionsStore.updatePromoCode(promoCode.id, data);
        showToast('Promo code updated successfully', 'success');
      } else {
        await promotionsStore.createPromoCode(data);
        showToast('Promo code created successfully', 'success');
      }
      closeModal();
      
      // Refresh promo codes list
      const stores = { promotionsStore };
      renderPromotions(el, stores, showToast);
    } catch (err) {
      showToast(err.message || 'Failed to save promo code', 'error');
    }
  });
}
