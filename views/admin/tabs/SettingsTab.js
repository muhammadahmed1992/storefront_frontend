/**
 * Settings Tab — tenant store settings.
 * Currency selector is feature-gated; the page is always accessible.
 */
import { ICON } from '../config/icons.js';
import { esc } from '../utils/helpers.js';
import { hasFeature, FEATURES } from '../../../utils/features.js';
import {
  SUPPORTED_CURRENCY_CODES,
  getCurrencyLabel,
} from '../../../utils/currency.js';
import { setTenantCurrency } from '../../../utils/tenant-currency.js';
import AdminService from '../../../services/admin.service.js';

/**
 * @param {HTMLElement} el
 * @param {Function} showToast
 */
export async function renderSettings(el, showToast) {
  el.innerHTML = `
<div class="admin-card">
  <div class="admin-card-head">
    <span class="admin-card-title">${ICON.settings} Store Settings</span>
  </div>
  <div style="padding:20px;">
    <p style="margin:0 0 16px;color:#64748b;font-size:13px;">Loading settings…</p>
  </div>
</div>`;

  try {
    const settings = await AdminService.getSettings();
    const currencyCode = settings?.currencyCode || 'PKR';
    const editable = settings?.currencyEditable ?? hasFeature(FEATURES.CURRENCY_CONFIGURATION);

    el.innerHTML = `
<div class="admin-card">
  <div class="admin-card-head">
    <span class="admin-card-title">${ICON.settings} Store Settings</span>
    <p style="font-size:13px;color:#64748b;margin:4px 0 0 0;">Configure your storefront preferences</p>
  </div>
  <div style="padding:20px;max-width:520px;">
    <div class="form-group">
      <label for="${editable ? 'storeCurrencySelect' : 'storeCurrencyDisplay'}">Store Currency</label>
      ${
        editable
          ? `<select id="storeCurrencySelect" class="admin-select" style="width:100%;padding:8px 10px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;">
        ${SUPPORTED_CURRENCY_CODES.map(
          (code) =>
            `<option value="${code}" ${code === currencyCode ? 'selected' : ''}>${esc(getCurrencyLabel(code))}</option>`,
        ).join('')}
      </select>`
          : `<input id="storeCurrencyDisplay" class="admin-search" style="width:100%;background:#f8fafc;cursor:not-allowed;" value="${esc(getCurrencyLabel(currencyCode))}" disabled readonly>
        <p style="font-size:12px;color:#64748b;margin:8px 0 0;">Currency is managed by your platform administrator.</p>`
      }
    </div>
    ${
      editable
        ? `<div style="margin-top:16px;">
      <button class="btn btn-primary" id="saveCurrencyBtn">Save Settings</button>
    </div>`
        : ''
    }
  </div>
</div>`;

    if (editable) {
      el.querySelector('#saveCurrencyBtn')?.addEventListener('click', async () => {
        const select = el.querySelector('#storeCurrencySelect');
        const nextCode = select?.value;
        if (!nextCode) return;

        const btn = el.querySelector('#saveCurrencyBtn');
        btn.disabled = true;
        btn.textContent = 'Saving…';

        try {
          const updated = await AdminService.updateSettings({ currencyCode: nextCode });
          setTenantCurrency(updated?.currencyCode || nextCode);
          showToast('Store currency updated', 'success');
          await renderSettings(el, showToast);
        } catch (err) {
          showToast(err.message || 'Failed to update currency', 'error');
          btn.disabled = false;
          btn.textContent = 'Save Settings';
        }
      });
    }
  } catch (err) {
    el.innerHTML = `
<div class="admin-card">
  <div class="admin-card-head"><span class="admin-card-title">${ICON.settings} Store Settings</span></div>
  <div style="padding:20px;color:#dc2626;font-size:13px;">${esc(err.message || 'Failed to load settings')}</div>
</div>`;
  }
}
