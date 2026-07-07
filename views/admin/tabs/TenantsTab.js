/**
 * Tenants Tab Component
 * Displays tenant list, create, edit, and manage features
 * Super Admin Only
 */

import { ICON } from '../config/icons.js';
import { esc, fmt, fmtDate } from '../utils/helpers.js';
import { superAdminStore as useSuperAdminStore } from '../../../stores/superAdminStore.js';

/**
 * Render tenants tab
 * @param {HTMLElement} el - Container element
 * @param {Object} stores - Zustand stores (state snapshots for rendering)
 * @param {Function} showToast - Toast notification function
 * @param {Function} setTab - Function to switch tabs
 */
export function renderTenants(el, stores, showToast, setTab) {
  // Get state snapshot for rendering
  const { superAdminStore } = stores;
  
  // Get store API for calling methods
  const storeApi = useSuperAdminStore.getState();
  
  // Get data from store
  const tenants = superAdminStore.tenants || [];
  const loading = superAdminStore.loading;
  const selectedTenant = superAdminStore.selectedTenant;

  // If a tenant is selected, show detail view
  if (selectedTenant) {
    renderTenantDetail(el, storeApi, showToast);
    return;
  }

  // Render tenant list
  el.innerHTML = `
<div class="admin-card-head" style="margin-bottom:16px;">
  <div>
    <span class="admin-card-title">${ICON.tenants} Tenant Management</span>
    <p style="font-size:13px;color:#64748b;margin:4px 0 0 0;">Manage all tenants and their configurations</p>
  </div>
  <button class="btn btn-primary" id="addTenantBtn">
    ${ICON.plus} Add Tenant
  </button>
</div>

${loading ? `
<div class="admin-card" style="padding:40px;text-align:center;">
  <div class="spinner-border" role="status"></div>
  <p style="margin-top:12px;color:#64748b;">Loading tenants...</p>
</div>
` : `
<div class="admin-card">
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead>
        <tr>
          <th>Tenant Name</th>
          <th>Domain</th>
          <th>Storage Key</th>
          <th>Status</th>
          <th>Created</th>
          <th class="right">Actions</th>
        </tr>
      </thead>
      <tbody>
        ${tenants.length === 0 ? `
        <tr>
          <td colspan="6" style="text-align:center;color:#9ca3af;padding:40px 20px;">
            <div>${ICON.tenants}</div>
            <p style="margin-top:12px;">No tenants yet. Create your first tenant to get started.</p>
          </td>
        </tr>
        ` : tenants.map(t => `
        <tr>
          <td style="font-weight:600;">${esc(t.name)}</td>
          <td><code style="font-size:12px;background:#f1f5f9;padding:2px 6px;border-radius:4px;">${esc(t.domain_identifier || t.domainIdentifier)}</code></td>
          <td><code style="font-size:12px;background:#f1f5f9;padding:2px 6px;border-radius:4px;">${esc(t.storage_key || t.storageKey)}</code></td>
          <td>
            <span class="badge ${t.is_active || t.isActive ? 'badge-green' : 'badge-neutral'}">
              ${t.is_active || t.isActive ? 'Active' : 'Inactive'}
            </span>
          </td>
          <td style="color:#64748b;font-size:13px;">${fmtDate(t.created_at || t.createdAt)}</td>
          <td class="right">
            <button class="btn btn-default-subtle btn-sm view-tenant-btn" data-id="${t.id}" title="View Details">
              ${ICON.eye}
            </button>
            <button class="btn btn-default-subtle btn-sm edit-tenant-btn" data-id="${t.id}" title="Edit">
              ${ICON.edit}
            </button>
          </td>
        </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
</div>
`}`;

  // Attach event listeners
  el.querySelector('#addTenantBtn')?.addEventListener('click', () => {
    openTenantForm(el, null, storeApi, showToast);
  });

  el.querySelectorAll('.view-tenant-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const tenantId = Number(btn.dataset.id);
      // Use the imported store API to call methods
      await useSuperAdminStore.getState().selectTenant(tenantId);
      // Get fresh state snapshot after async operation
      const freshStores = { 
        superAdminStore: useSuperAdminStore.getState()
      };
      renderTenants(el, freshStores, showToast, setTab);
    });
  });

  el.querySelectorAll('.edit-tenant-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tenantId = Number(btn.dataset.id);
      const tenant = tenants.find(t => t.id === tenantId);
      if (tenant) {
        openTenantForm(el, tenant, storeApi, showToast);
      }
    });
  });
}

/**
 * Render tenant detail view with feature management
 * @param {HTMLElement} el - Container element
 * @param {Object} storeApi - Super admin store API (for calling methods)
 * @param {Function} showToast - Toast notification function
 */
function renderTenantDetail(el, storeApi, showToast) {
  // Get fresh state from store
  const state = useSuperAdminStore.getState();
  const tenant = state.selectedTenant;
  const features = state.tenantFeatures || [];
  const loading = state.loading;

  el.innerHTML = `
<div class="admin-card-head" style="margin-bottom:16px;">
  <div>
    <button class="btn btn-default-subtle btn-sm" id="backToTenantsBtn">
      ${ICON.back} Back to Tenants
    </button>
  </div>
  <button class="btn btn-primary" id="editTenantBtn">
    ${ICON.edit} Edit Tenant
  </button>
</div>

<div class="admin-card" style="margin-bottom:16px;">
  <div class="admin-card-head">
    <span class="admin-card-title">${ICON.tenants} ${esc(tenant.name)}</span>
    <span class="badge ${tenant.is_active || tenant.isActive ? 'badge-green' : 'badge-neutral'}">
      ${tenant.is_active || tenant.isActive ? 'Active' : 'Inactive'}
    </span>
  </div>
  <div style="padding:20px;display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px;">
    <div>
      <label style="font-size:12px;font-weight:600;color:#64748b;text-transform:uppercase;">Domain Identifier</label>
      <p style="margin:4px 0 0 0;"><code style="background:#f1f5f9;padding:4px 8px;border-radius:4px;font-size:13px;">${esc(tenant.domain_identifier || tenant.domainIdentifier)}</code></p>
    </div>
    <div>
      <label style="font-size:12px;font-weight:600;color:#64748b;text-transform:uppercase;">Storage Key</label>
      <p style="margin:4px 0 0 0;"><code style="background:#f1f5f9;padding:4px 8px;border-radius:4px;font-size:13px;">${esc(tenant.storage_key || tenant.storageKey)}</code></p>
    </div>
    <div>
      <label style="font-size:12px;font-weight:600;color:#64748b;text-transform:uppercase;">Created</label>
      <p style="margin:4px 0 0 0;">${fmtDate(tenant.created_at || tenant.createdAt)}</p>
    </div>
  </div>
</div>

<div class="admin-card">
  <div class="admin-card-head">
    <span class="admin-card-title">Platform Features</span>
    <button class="btn btn-primary btn-sm" id="saveFeaturesBtn" ${loading ? 'disabled' : ''}>
      ${loading ? 'Saving...' : 'Save Changes'}
    </button>
  </div>
  <div style="padding:20px;">
    <p style="font-size:13px;color:#64748b;margin-bottom:16px;">Enable or disable platform features for this tenant.</p>
    ${loading && features.length === 0 ? `
    <div style="text-align:center;padding:20px;">
      <div class="spinner-border" role="status"></div>
      <p style="margin-top:12px;color:#64748b;">Loading features...</p>
    </div>
    ` : `
    <div style="display:grid;gap:12px;">
      ${features.map((f, i) => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:12px;background:#f8fafc;border-radius:8px;">
        <div>
          <div style="font-weight:600;font-size:14px;">${esc(f.name)}</div>
          <div style="font-size:12px;color:#64748b;margin-top:2px;">${esc(f.description || '')}</div>
        </div>
        <label class="toggle-switch">
          <input type="checkbox" class="feature-toggle" data-feature-id="${f.id}" data-index="${i}" ${f.is_enabled || f.isEnabled ? 'checked' : ''}>
          <span class="toggle-slider"></span>
        </label>
      </div>
      `).join('')}
    </div>
    `}
  </div>
</div>`;

  // Attach event listeners
  el.querySelector('#backToTenantsBtn')?.addEventListener('click', () => {
    storeApi.selectTenant(null);
    const freshStores = { superAdminStore: useSuperAdminStore.getState() };
    renderTenants(el, freshStores, showToast);
  });

  el.querySelector('#editTenantBtn')?.addEventListener('click', () => {
    openTenantForm(el, tenant, storeApi, showToast);
  });

  el.querySelector('#saveFeaturesBtn')?.addEventListener('click', async () => {
    const toggles = el.querySelectorAll('.feature-toggle');
    const featureUpdates = Array.from(toggles).map(toggle => ({
      feature_id: Number(toggle.dataset.featureId),
      is_enabled: toggle.checked,
    }));

    try {
      await storeApi.updateTenantFeatures(tenant.id, featureUpdates);
      showToast('Features updated successfully', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update features', 'error');
    }
  });
}

/**
 * Open tenant form (create or edit)
 * @param {HTMLElement} el - Container element
 * @param {Object|null} tenant - Tenant to edit, or null for create
 * @param {Object} superAdminStore - Super admin store
 * @param {Function} showToast - Toast notification function
 */
function openTenantForm(el, tenant, superAdminStore, showToast) {
  const isEdit = !!tenant;
  
  const formHtml = `
<div class="modal-overlay" id="tenantModal">
  <div class="modal-content" style="max-width:600px;">
    <div class="modal-header">
      <h3>${isEdit ? 'Edit Tenant' : 'Add New Tenant'}</h3>
      <button class="modal-close" id="closeTenantModal">${ICON.x}</button>
    </div>
    <form id="tenantForm" class="modal-body">
      <div class="form-group">
        <label>Tenant Name <span style="color:#dc2626;">*</span></label>
        <input type="text" name="name" value="${esc(tenant?.name || '')}" required placeholder="e.g., Acme Corporation">
      </div>
      
      <div class="form-group">
        <label>Domain Identifier <span style="color:#dc2626;">*</span></label>
        <input type="text" name="domain_identifier" value="${esc(tenant?.domain_identifier || tenant?.domainIdentifier || '')}" 
          required placeholder="e.g., acme.example.com" ${isEdit ? 'readonly style="background:#f1f5f9;"' : ''}>
        <small style="color:#64748b;">Used to identify tenant by domain. Cannot be changed after creation.</small>
      </div>
      
      <div class="form-group">
        <label>Storage Key <span style="color:#dc2626;">*</span></label>
        <input type="text" name="storage_key" value="${esc(tenant?.storage_key || tenant?.storageKey || '')}" 
          required placeholder="e.g., acme" ${isEdit ? 'readonly style="background:#f1f5f9;"' : ''}>
        <small style="color:#64748b;">Used for data isolation. Cannot be changed after creation.</small>
      </div>

      ${!isEdit ? `
      <div class="form-group">
        <label>Admin Email <span style="color:#dc2626;">*</span></label>
        <input type="email" name="admin_email" required placeholder="admin@acme.com">
        <small style="color:#64748b;">Email for the tenant admin account.</small>
      </div>
      
      <div class="form-group">
        <label>Admin Password <span style="color:#dc2626;">*</span></label>
        <input type="password" name="admin_password" required placeholder="••••••••" minlength="8">
        <small style="color:#64748b;">Minimum 8 characters.</small>
      </div>
      ` : ''}

      ${isEdit ? `
      <div class="form-group">
        <label class="flex align-items-center gap-2">
          <input type="checkbox" name="is_active" ${tenant.is_active || tenant.isActive ? 'checked' : ''}>
          <span>Active</span>
        </label>
        <small style="color:#64748b;">Inactive tenants cannot be accessed.</small>
      </div>
      ` : ''}
    </form>
    <div class="modal-footer">
      <button class="btn btn-neutral" id="cancelTenantBtn">Cancel</button>
      <button class="btn btn-primary" id="saveTenantBtn">${isEdit ? 'Update' : 'Create'} Tenant</button>
    </div>
  </div>
</div>`;

  // Inject modal
  const modalContainer = document.createElement('div');
  modalContainer.innerHTML = formHtml;
  document.body.appendChild(modalContainer);

  const modal = document.getElementById('tenantModal');
  const closeModal = () => {
    modal.classList.add('modal-closing');
    setTimeout(() => modalContainer.remove(), 200);
  };

  // Event listeners
  document.getElementById('closeTenantModal').addEventListener('click', closeModal);
  document.getElementById('cancelTenantBtn').addEventListener('click', closeModal);
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.getElementById('saveTenantBtn').addEventListener('click', async () => {
    const form = document.getElementById('tenantForm');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = new FormData(form);
    const data = {
      name: formData.get('name'),
      domain_identifier: formData.get('domain_identifier'),
      storage_key: formData.get('storage_key'),
    };

    if (!isEdit) {
      data.admin_email = formData.get('admin_email');
      data.admin_password = formData.get('admin_password');
    } else {
      data.is_active = formData.get('is_active') === 'on';
    }

    try {
      if (isEdit) {
        await superAdminStore.updateTenant(tenant.id, data);
        showToast('Tenant updated successfully', 'success');
      } else {
        await superAdminStore.createTenant(data);
        showToast('Tenant created successfully', 'success');
      }
      closeModal();
      
      // Refresh tenant list
      await superAdminStore.loadTenants();
      const freshStores = { superAdminStore: useSuperAdminStore.getState() };
      renderTenants(el, freshStores, showToast);
    } catch (err) {
      showToast(err.message || 'Failed to save tenant', 'error');
    }
  });
}
