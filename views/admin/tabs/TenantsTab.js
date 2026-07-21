/**
 * Tenants Tab Component
 * Displays tenant list, create, edit, and manage features
 * Super Admin Only
 */

import { ICON } from '../config/icons.js';
import { esc, fmt, fmtDate } from '../utils/helpers.js';
import { tenantStatusLabel, tenantStatusBadgeClass, TENANT_STATUS_FILTERS } from '../../../utils/tenant-lifecycle.js';
import { superAdminStore as useSuperAdminStore } from '../../../stores/superAdminStore.js';

const CONFIGURABLE_FEATURE_SLUGS = ['discounts', 'campaigns', 'promotions', 'currency_configuration'];

function getConfigurableFeatures(features) {
  return (features || []).filter((f) => {
    const slug = f.slug;
    const isPlatformActive = f.is_active !== false && f.isActive !== false;
    return CONFIGURABLE_FEATURE_SLUGS.includes(slug) && isPlatformActive;
  });
}

function renderFeatureTogglesHtml(features, { inputClass, defaultEnabled = false, enabledField = 'is_enabled' }) {
  const configurable = getConfigurableFeatures(features);

  if (configurable.length === 0) {
    return `<p style="font-size:13px;color:#64748b;">No configurable features available.</p>`;
  }

  return `
    <div style="display:grid;gap:12px;">
      ${configurable
        .map((f) => {
          const isEnabled = f[enabledField] ?? f.isEnabled ?? defaultEnabled;
          return `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:12px;background:#f8fafc;border-radius:8px;">
        <div>
          <div style="font-weight:600;font-size:14px;">${esc(f.name)}</div>
          <div style="font-size:12px;color:#64748b;margin-top:2px;">${esc(f.description || '')}</div>
        </div>
        <label class="toggle-switch">
          <input type="checkbox" class="${inputClass}" data-feature-id="${f.id}" ${isEnabled ? 'checked' : ''}>
          <span class="toggle-slider"></span>
        </label>
      </div>`;
        })
        .join('')}
    </div>`;
}

function collectFeatureUpdates(container, inputClass) {
  const toggles = container.querySelectorAll(`.${inputClass}`);
  return Array.from(toggles).map((toggle) => ({
    feature_id: Number(toggle.dataset.featureId),
    is_enabled: toggle.checked,
  }));
}

async function confirmDeleteTenant(tenant, storeApi, el, showToast, setTab, { returnToList = false } = {}) {
  if (
    !confirm(
      `Delete tenant "${tenant.name}"?\n\nThis tenant will be deactivated and archived.\n\nNo business data will be deleted.\n\nThe tenant can be restored later.`,
    )
  ) {
    return;
  }

  try {
    if (returnToList) {
      storeApi.selectTenant(null);
    }
    await storeApi.deleteTenant(tenant.id);
    showToast('Tenant archived successfully', 'success');
    const freshStores = { superAdminStore: useSuperAdminStore.getState() };
    renderTenants(el, freshStores, showToast, setTab);
  } catch (err) {
    showToast(err.message || 'Failed to archive tenant', 'error');
  }
}

async function confirmRestoreTenant(tenant, storeApi, el, showToast, setTab) {
  if (!confirm(`Restore tenant "${tenant.name}"? The tenant will become active again.`)) {
    return;
  }

  try {
    await storeApi.restoreTenant(tenant.id);
    showToast('Tenant restored successfully', 'success');
    await storeApi.loadTenants();
    const freshStores = { superAdminStore: useSuperAdminStore.getState() };
    renderTenants(el, freshStores, showToast, setTab);
  } catch (err) {
    showToast(err.message || 'Failed to restore tenant', 'error');
  }
}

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
  const statusFilter = superAdminStore.tenantStatusFilter || 'active';

  // If a tenant is selected, show detail view
  if (selectedTenant) {
    renderTenantDetail(el, storeApi, showToast, setTab);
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

<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">
  ${TENANT_STATUS_FILTERS.map((f) => `
    <button
      class="btn btn-sm ${statusFilter === f.value ? 'btn-primary' : 'btn-neutral'}"
      data-status-filter="${f.value}"
    >${esc(f.label)}</button>
  `).join('')}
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
            <p style="margin-top:12px;">No ${esc(tenantStatusLabel(statusFilter).toLowerCase())} tenants found.</p>
          </td>
        </tr>
        ` : tenants.map(t => {
          const status = t.status || 'active';
          const isDeleted = status === 'deleted';
          return `
        <tr>
          <td style="font-weight:600;">${esc(t.name)}</td>
          <td><code style="font-size:12px;background:#f1f5f9;padding:2px 6px;border-radius:4px;">${esc(t.domain_identifier || t.domainIdentifier)}</code></td>
          <td><code style="font-size:12px;background:#f1f5f9;padding:2px 6px;border-radius:4px;">${esc(t.storage_key || t.storageKey)}</code></td>
          <td>
            <span class="badge ${tenantStatusBadgeClass(status)}">
              ${esc(tenantStatusLabel(status))}
            </span>
          </td>
          <td style="color:#64748b;font-size:13px;">${fmtDate(t.created_at || t.createdAt)}</td>
          <td class="right">
            <button class="btn btn-default-subtle btn-sm view-tenant-btn" data-id="${t.id}" title="View Details">
              ${ICON.eye}
            </button>
            ${isDeleted ? `
            <button class="btn btn-default-subtle btn-sm restore-tenant-btn" data-id="${t.id}" title="Restore">
              Restore
            </button>
            ` : `
            <button class="btn btn-default-subtle btn-sm edit-tenant-btn" data-id="${t.id}" title="Edit">
              ${ICON.edit}
            </button>
            <button class="btn btn-default-subtle btn-sm delete-tenant-btn" data-id="${t.id}" title="Delete Tenant">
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

  // Attach event listeners
  el.querySelector('#addTenantBtn')?.addEventListener('click', () => {
    openTenantForm(el, null, storeApi, showToast, setTab);
  });

  el.querySelectorAll('[data-status-filter]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const filter = btn.dataset.statusFilter;
      await storeApi.setTenantStatusFilter(filter);
      storeApi.selectTenant(null);
      const freshStores = { superAdminStore: useSuperAdminStore.getState() };
      renderTenants(el, freshStores, showToast, setTab);
    });
  });

  el.querySelectorAll('.restore-tenant-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tenantId = Number(btn.dataset.id);
      const tenant = tenants.find(t => t.id === tenantId);
      if (tenant) {
        confirmRestoreTenant(tenant, storeApi, el, showToast, setTab);
      }
    });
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
        openTenantForm(el, tenant, storeApi, showToast, setTab);
      }
    });
  });

  el.querySelectorAll('.delete-tenant-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tenantId = Number(btn.dataset.id);
      const tenant = tenants.find(t => t.id === tenantId);
      if (tenant) {
        confirmDeleteTenant(tenant, storeApi, el, showToast, setTab);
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
function renderTenantDetail(el, storeApi, showToast, setTab) {
  // Get fresh state from store
  const state = useSuperAdminStore.getState();
  const tenant = state.selectedTenant;
  const features = state.tenantFeatures || [];
  const loading = state.loading;
  const configurableFeatures = getConfigurableFeatures(features);
  const status = tenant.status || 'active';
  const isDeleted = status === 'deleted';

  el.innerHTML = `
<div class="admin-card-head" style="margin-bottom:16px;">
  <div>
    <button class="btn btn-default-subtle btn-sm" id="backToTenantsBtn">
      ${ICON.back} Back to Tenants
    </button>
  </div>
  <div style="display:flex;gap:8px;">
    ${isDeleted ? `
    <button class="btn btn-primary" id="restoreTenantBtn">
      Restore Tenant
    </button>
    ` : `
    <button class="btn btn-neutral" id="deleteTenantBtn">
      ${ICON.trash} Delete Tenant
    </button>
    <button class="btn btn-primary" id="editTenantBtn">
      ${ICON.edit} Edit Tenant
    </button>
    `}
  </div>
</div>

<div class="admin-card" style="margin-bottom:16px;">
  <div class="admin-card-head">
    <span class="admin-card-title">${ICON.tenants} ${esc(tenant.name)}</span>
    <span class="badge ${tenantStatusBadgeClass(status)}">
      ${esc(tenantStatusLabel(status))}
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
    ${!isDeleted ? `
    <button class="btn btn-primary btn-sm" id="saveFeaturesBtn" ${loading ? 'disabled' : ''}>
      ${loading ? 'Saving...' : 'Save Changes'}
    </button>
    ` : ''}
  </div>
  <div style="padding:20px;">
    ${isDeleted ? `
    <p style="font-size:13px;color:#64748b;">Restore this tenant to manage platform features.</p>
    ` : `
    <p style="font-size:13px;color:#64748b;margin-bottom:16px;">Enable or disable platform features for this tenant.</p>
    ${loading && configurableFeatures.length === 0 ? `
    <div style="text-align:center;padding:20px;">
      <div class="spinner-border" role="status"></div>
      <p style="margin-top:12px;color:#64748b;">Loading features...</p>
    </div>
    ` : renderFeatureTogglesHtml(configurableFeatures, {
      inputClass: 'feature-toggle',
      enabledField: 'is_enabled',
    })}
    `}
  </div>
</div>`;

  // Attach event listeners
  el.querySelector('#backToTenantsBtn')?.addEventListener('click', () => {
    storeApi.selectTenant(null);
    const freshStores = { superAdminStore: useSuperAdminStore.getState() };
    renderTenants(el, freshStores, showToast, setTab);
  });

  el.querySelector('#editTenantBtn')?.addEventListener('click', () => {
    openTenantForm(el, tenant, storeApi, showToast, setTab);
  });

  el.querySelector('#restoreTenantBtn')?.addEventListener('click', () => {
    confirmRestoreTenant(tenant, storeApi, el, showToast, setTab);
  });

  el.querySelector('#deleteTenantBtn')?.addEventListener('click', () => {
    confirmDeleteTenant(tenant, storeApi, el, showToast, setTab, { returnToList: true });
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
      renderTenantDetail(el, useSuperAdminStore.getState(), showToast, setTab);
    } catch (err) {
      showToast(err.message || 'Failed to update features', 'error');
    }
  });
}

/**
 * Open tenant form (create or edit)
 * @param {HTMLElement} el - Container element
 * @param {Object|null} tenant - Tenant to edit, or null for create
 * @param {Object} superAdminStore - Super admin store API
 * @param {Function} showToast - Toast notification function
 * @param {Function} setTab - Function to switch tabs
 */
async function openTenantForm(el, tenant, superAdminStore, showToast, setTab) {
  const isEdit = !!tenant;

  if (!isEdit) {
    const state = useSuperAdminStore.getState();
    if (!state.platformFeatures?.length) {
      try {
        await state.loadPlatformFeatures();
      } catch (err) {
        showToast(err.message || 'Failed to load platform features', 'error');
        return;
      }
    }
  }

  const platformFeatures = useSuperAdminStore.getState().platformFeatures || [];
  const configurableFeatures = getConfigurableFeatures(platformFeatures);
  
  const formHtml = `
<div class="modal-overlay" id="tenantModal">
  <div class="modal-content" style="max-width:640px;">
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

      <div class="form-group" style="margin-top:20px;padding-top:20px;border-top:1px solid #e2e8f0;">
        <label style="font-weight:600;margin-bottom:8px;display:block;">Platform Features</label>
        <p style="font-size:13px;color:#64748b;margin-bottom:12px;">Choose which features are enabled for this tenant at creation time.</p>
        ${renderFeatureTogglesHtml(configurableFeatures, {
          inputClass: 'feature-toggle-create',
          defaultEnabled: false,
        })}
      </div>
      ` : ''}

      ${isEdit ? `
      <div class="form-group">
        <label class="flex align-items-center gap-2">
          <input type="checkbox" name="is_active" ${tenant.is_active || tenant.isActive ? 'checked' : ''}>
          <span>Active</span>
        </label>
        <small style="color:#64748b;">Suspended tenants cannot log in or access the storefront.</small>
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

    try {
      if (isEdit) {
        const data = {
          name: String(formData.get('name') || '').trim(),
          is_active: formData.get('is_active') === 'on',
        };
        await superAdminStore.updateTenant(tenant.id, data);
        showToast('Tenant updated successfully', 'success');
      } else {
        const data = {
          name: String(formData.get('name') || '').trim(),
          domain_identifier: formData.get('domain_identifier'),
          storage_key: formData.get('storage_key'),
          admin_email: formData.get('admin_email'),
          admin_password: formData.get('admin_password'),
        };
        const newTenant = await superAdminStore.createTenant(data);
        const toggleMap = new Map(
          collectFeatureUpdates(modal, 'feature-toggle-create').map((f) => [f.feature_id, f.is_enabled]),
        );

        const featureUpdates = platformFeatures
          .filter((f) => f.is_active !== false)
          .map((f) => {
            const isConfigurable = CONFIGURABLE_FEATURE_SLUGS.includes(f.slug);
            return {
              feature_id: f.id,
              is_enabled: isConfigurable ? (toggleMap.get(f.id) ?? false) : false,
            };
          });

        if (featureUpdates.length > 0 && newTenant?.id) {
          await superAdminStore.updateTenantFeatures(newTenant.id, featureUpdates);
        }

        showToast('Tenant created successfully', 'success');
      }
      closeModal();
      
      // Refresh tenant list
      await superAdminStore.loadTenants();
      const freshStores = { superAdminStore: useSuperAdminStore.getState() };
      renderTenants(el, freshStores, showToast, setTab);
    } catch (err) {
      showToast(err.message || 'Failed to save tenant', 'error');
    }
  });
}
