/**
 * Promotions Tab Component
 * Promo code management UI for Tenant Admins
 * Requires 'promotions' feature to be enabled for the tenant
 * 
 * Super Admin: Only enables/disables this feature
 * Tenant Admin: Creates, edits, deletes promo codes (business data)
 */

import { ICON } from '../config/icons.js';
import { esc, fmt, fmtDate, toDatetimeLocalValue, fromDatetimeLocalValue } from '../utils/helpers.js';
import { getTenantCurrency } from '../../../utils/tenant-currency.js';
import PromotionsService from '../../../services/promotions.service.js';
import {
  promoStatusLabel,
  promoStatusBadgeClass,
  isMarketingArchived,
  MARKETING_STATUS_FILTERS,
} from '../../../utils/marketing-lifecycle.js';

/**
 * Render promotions tab
 * @param {HTMLElement} el - Container element
 * @param {Object} stores - Zustand stores
 * @param {Function} showToast - Toast notification function
 */
export function renderPromotions(el, stores, showToast) {
  const { promotionsStore } = stores;
  
  const promoCodes = promotionsStore.promoCodes || [];
  const loading = promotionsStore.loading;
  const statusFilter = promotionsStore.promoStatusFilter || 'active';

  const statusFilterButtons = MARKETING_STATUS_FILTERS.map((f) => `
    <button
      class="btn btn-sm ${statusFilter === f.value ? 'btn-primary' : 'btn-neutral'}"
      data-promo-status-filter="${f.value}"
    >${esc(f.label)}</button>
  `).join('');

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
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
    ${statusFilterButtons}
  </div>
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
            <p style="margin-top:12px;">No promo codes found.</p>
          </td>
        </tr>
        ` : promoCodes.map(p => {
          const status = p.status || 'active';
          const archived = isMarketingArchived(p);
          const discountType = p.discountType === 'percent' ? '%' : getTenantCurrency();
          const usageText = p.maxUses ? `${p.usedCount || 0}/${p.maxUses}` : `${p.usedCount || 0}/∞`;
          
          return `
        <tr>
          <td><code style="font-weight:700;background:#f1f5f9;padding:4px 8px;border-radius:4px;">${esc(p.code)}</code></td>
          <td style="font-size:13px;color:#64748b;">${p.discountType === 'percent' ? 'Percentage' : 'Fixed Amount'}</td>
          <td style="font-weight:600;">${p.discountValue}${discountType}</td>
          <td style="font-size:13px;color:#64748b;">${usageText}</td>
          <td style="font-size:13px;color:#64748b;">${p.validUntil ? fmtDate(p.validUntil) : '—'}</td>
          <td><span class="badge ${promoStatusBadgeClass(status)}">${esc(promoStatusLabel(status))}</span></td>
          <td class="right">
            ${archived ? `
            <button class="btn btn-default btn-sm restore-promo-btn" data-id="${p.id}">Restore</button>
            ` : `
            <button class="btn btn-default-subtle btn-sm edit-promo-btn" data-id="${p.id}" title="Edit">
              ${ICON.edit}
            </button>
            <button class="btn btn-default-subtle btn-sm archive-promo-btn" data-id="${p.id}" title="Archive">
              ${ICON.trash}
            </button>
            `}
          </td>
        </tr>
        `;
        }).join('')}
      </tbody>
    </table>
  </div>
</div>
`}`;

  el.querySelector('#addPromoCodeBtn')?.addEventListener('click', () => {
    openPromoCodeForm(el, null, promotionsStore, showToast);
  });

  el.querySelectorAll('[data-promo-status-filter]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await promotionsStore.setPromoStatusFilter(btn.dataset.promoStatusFilter);
    });
  });

  el.querySelectorAll('.edit-promo-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const promoId = Number(btn.dataset.id);
      try {
        const promo = await PromotionsService.getById(promoId);
        openPromoCodeForm(el, promo, promotionsStore, showToast);
      } catch (err) {
        showToast(err?.message || 'Failed to load promo code.', 'error');
      }
    });
  });

  el.querySelectorAll('.archive-promo-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const promoId = Number(btn.dataset.id);
      const promo = promoCodes.find(p => p.id === promoId);
      
      if (!confirm(`Archive promo code "${promo?.code}"? It can be restored later.`)) {
        return;
      }

      try {
        await promotionsStore.archivePromoCode(promoId);
        showToast('Promo code archived successfully', 'success');
      } catch (err) {
        showToast(err.message || 'Failed to archive promo code', 'error');
      }
    });
  });

  el.querySelectorAll('.restore-promo-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const promoId = Number(btn.dataset.id);
      const promo = promoCodes.find(p => p.id === promoId);

      if (!confirm(`Restore promo code "${promo?.code}"?`)) {
        return;
      }

      try {
        await promotionsStore.restorePromoCode(promoId);
        showToast('Promo code restored successfully', 'success');
      } catch (err) {
        showToast(err.message || 'Failed to restore promo code', 'error');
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

  if (isEdit && isMarketingArchived(promoCode)) {
    showToast('Archived promo codes cannot be edited. Restore the promo code first.', 'error');
    return;
  }

  const storeCurrency = getTenantCurrency();
  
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

      <div class="form-grid">
        <div class="form-group">
          <label>Discount Type <span style="color:#dc2626;">*</span></label>
          <select name="discount_type" required id="discountTypeSelect">
            <option value="percent" ${promoCode?.discountType === 'percent' || !isEdit ? 'selected' : ''}>Percentage (%)</option>
            <option value="fixed_amount" ${promoCode?.discountType === 'fixed_amount' ? 'selected' : ''}>Fixed Amount (${esc(storeCurrency)})</option>
          </select>
        </div>
        
        <div class="form-group">
          <label>Discount Value <span style="color:#dc2626;">*</span></label>
          <input type="number" name="discount_value" step="0.01" min="0" 
            value="${promoCode?.discountValue || ''}" required placeholder="e.g., 25">
        </div>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>Valid From</label>
          <input type="datetime-local" name="valid_from" value="${toDatetimeLocalValue(promoCode?.validFrom)}">
        </div>
        
        <div class="form-group">
          <label>Valid Until</label>
          <input type="datetime-local" name="valid_until" value="${toDatetimeLocalValue(promoCode?.validUntil)}">
        </div>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>Max Uses <span style="font-size:10px;font-weight:600;padding:1px 6px;border-radius:20px;margin-left:5px;background:#dbeafe;color:#1d4ed8;">optional</span></label>
          <input type="number" name="max_uses" min="1" value="${promoCode?.maxUses || ''}" placeholder="Unlimited if empty">
        </div>
        
        <div class="form-group">
          <label>Min Order Value (${esc(storeCurrency)}) <span style="font-size:10px;font-weight:600;padding:1px 6px;border-radius:20px;margin-left:5px;background:#dbeafe;color:#1d4ed8;">optional</span></label>
          <input type="number" name="min_order_value" step="0.01" min="0" value="${promoCode?.minOrderAmount || ''}" placeholder="No minimum">
        </div>
      </div>

      <div class="form-group">
        <label class="flex align-items-center gap-2">
          <input type="checkbox" name="is_active" ${promoCode?.isActive !== false ? 'checked' : ''}>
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
      discountType: formData.get('discount_type'),
      discountValue: parseFloat(formData.get('discount_value')),
      validFrom: formData.get('valid_from')
        ? fromDatetimeLocalValue(formData.get('valid_from'))
        : (isEdit ? promoCode.validFrom : null),
      validUntil: formData.get('valid_until')
        ? fromDatetimeLocalValue(formData.get('valid_until'))
        : (isEdit ? promoCode.validUntil : null),
      maxUses: formData.get('max_uses') ? parseInt(formData.get('max_uses'), 10) : null,
      minOrderAmount:
        formData.get('min_order_value') !== ''
          ? parseFloat(formData.get('min_order_value'))
          : null,
      isActive: formData.get('is_active') === 'on',
    };

    if (!isEdit) {
      data.code = formData.get('code').toUpperCase();
    }

    try {
      if (isEdit) {
        await promotionsStore.updatePromoCode(promoCode.id, data);
        showToast('Promo code updated successfully', 'success');
      } else {
        await promotionsStore.createPromoCode(data);
        showToast('Promo code created successfully', 'success');
      }
      closeModal();
    } catch (err) {
      showToast(err.message || 'Failed to save promo code', 'error');
    }
  });
}
