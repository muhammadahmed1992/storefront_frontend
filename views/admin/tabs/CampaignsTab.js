/**
 * Campaigns Tab Component
 * Campaign management UI for marketing campaigns
 * Requires 'campaigns' feature to be enabled
 */

import { ICON } from '../config/icons.js';
import { esc, fmt, fmtDate } from '../utils/helpers.js';

/**
 * Render campaigns tab
 * @param {HTMLElement} el - Container element
 * @param {Object} stores - Zustand stores
 * @param {Function} showToast - Toast notification function
 */
export function renderCampaigns(el, stores, showToast) {
  const { campaignsStore } = stores;
  
  // Get data from store
  const campaigns = campaignsStore.campaigns || [];
  const loading = campaignsStore.loading;

  // Render HTML
  el.innerHTML = `
<div class="admin-card-head" style="margin-bottom:16px;">
  <div>
    <span class="admin-card-title">${ICON.campaigns} Campaign Management</span>
    <p style="font-size:13px;color:#64748b;margin:4px 0 0 0;">Create and manage marketing campaigns</p>
  </div>
  <button class="btn btn-primary" id="addCampaignBtn">
    ${ICON.plus} New Campaign
  </button>
</div>

${loading ? `
<div class="admin-card" style="padding:40px;text-align:center;">
  <div class="spinner-border" role="status"></div>
  <p style="margin-top:12px;color:#64748b;">Loading campaigns...</p>
</div>
` : `
<div class="admin-card">
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead>
        <tr>
          <th>Campaign Name</th>
          <th>Start Date</th>
          <th>End Date</th>
          <th>Status</th>
          <th class="right">Actions</th>
        </tr>
      </thead>
      <tbody>
        ${campaigns.length === 0 ? `
        <tr>
          <td colspan="5" style="text-align:center;color:#9ca3af;padding:40px 20px;">
            <div>${ICON.campaigns}</div>
            <p style="margin-top:12px;">No campaigns yet. Create your first campaign to get started.</p>
          </td>
        </tr>
        ` : campaigns.map(c => {
          const now = new Date();
          const start = c.start_date ? new Date(c.start_date) : null;
          const end = c.end_date ? new Date(c.end_date) : null;
          
          let status = 'draft';
          let statusClass = 'badge-neutral';
          
          if (c.is_active) {
            if (start && start > now) {
              status = 'scheduled';
              statusClass = 'badge-blue';
            } else if (end && end < now) {
              status = 'ended';
              statusClass = 'badge-neutral';
            } else {
              status = 'active';
              statusClass = 'badge-green';
            }
          }
          
          return `
        <tr>
          <td style="font-weight:600;">${esc(c.name)}</td>
          <td style="color:#64748b;font-size:13px;">${start ? fmtDate(c.start_date) : '—'}</td>
          <td style="color:#64748b;font-size:13px;">${end ? fmtDate(c.end_date) : '—'}</td>
          <td><span class="badge ${statusClass}">${status}</span></td>
          <td class="right">
            <button class="btn btn-default-subtle btn-sm edit-campaign-btn" data-id="${c.id}" title="Edit">
              ${ICON.edit}
            </button>
            <button class="btn btn-default-subtle btn-sm delete-campaign-btn" data-id="${c.id}" title="Delete">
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
  el.querySelector('#addCampaignBtn')?.addEventListener('click', () => {
    openCampaignForm(el, null, campaignsStore, showToast);
  });

  el.querySelectorAll('.edit-campaign-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const campaignId = Number(btn.dataset.id);
      const campaign = campaigns.find(c => c.id === campaignId);
      if (campaign) {
        openCampaignForm(el, campaign, campaignsStore, showToast);
      }
    });
  });

  el.querySelectorAll('.delete-campaign-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const campaignId = Number(btn.dataset.id);
      const campaign = campaigns.find(c => c.id === campaignId);
      
      if (!confirm(`Delete campaign "${campaign?.name}"? This action cannot be undone.`)) {
        return;
      }

      try {
        await campaignsStore.deleteCampaign(campaignId);
        showToast('Campaign deleted successfully', 'success');
        renderCampaigns(el, stores, showToast);
      } catch (err) {
        showToast(err.message || 'Failed to delete campaign', 'error');
      }
    });
  });
}

/**
 * Open campaign form (create or edit)
 * @param {HTMLElement} el - Container element
 * @param {Object|null} campaign - Campaign to edit, or null for create
 * @param {Object} campaignsStore - Campaigns store
 * @param {Function} showToast - Toast notification function
 */
function openCampaignForm(el, campaign, campaignsStore, showToast) {
  const isEdit = !!campaign;
  
  const formHtml = `
<div class="modal-overlay" id="campaignModal">
  <div class="modal-content" style="max-width:600px;">
    <div class="modal-header">
      <h3>${isEdit ? 'Edit Campaign' : 'New Campaign'}</h3>
      <button class="modal-close" id="closeCampaignModal">${ICON.x}</button>
    </div>
    <form id="campaignForm" class="modal-body">
      <div class="form-group">
        <label>Campaign Name <span style="color:#dc2626;">*</span></label>
        <input type="text" name="name" value="${esc(campaign?.name || '')}" required placeholder="e.g., Summer Sale 2026">
      </div>
      
      <div class="form-group">
        <label>Description</label>
        <textarea name="description" rows="3" placeholder="Campaign description (optional)">${esc(campaign?.description || '')}</textarea>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>Start Date</label>
          <input type="datetime-local" name="start_date" value="${campaign?.start_date ? new Date(campaign.start_date).toISOString().slice(0, 16) : ''}">
        </div>
        
        <div class="form-group">
          <label>End Date</label>
          <input type="datetime-local" name="end_date" value="${campaign?.end_date ? new Date(campaign.end_date).toISOString().slice(0, 16) : ''}">
        </div>
      </div>

      <div class="form-group">
        <label class="flex align-items-center gap-2">
          <input type="checkbox" name="is_active" ${campaign?.is_active !== false ? 'checked' : ''}>
          <span>Active</span>
        </label>
        <small style="color:#64748b;">Inactive campaigns will not be displayed.</small>
      </div>
    </form>
    <div class="modal-footer">
      <button class="btn btn-neutral" id="cancelCampaignBtn">Cancel</button>
      <button class="btn btn-primary" id="saveCampaignBtn">${isEdit ? 'Update' : 'Create'} Campaign</button>
    </div>
  </div>
</div>`;

  // Inject modal
  const modalContainer = document.createElement('div');
  modalContainer.innerHTML = formHtml;
  document.body.appendChild(modalContainer);

  const modal = document.getElementById('campaignModal');
  const closeModal = () => {
    modal.classList.add('modal-closing');
    setTimeout(() => modalContainer.remove(), 200);
  };

  // Event listeners
  document.getElementById('closeCampaignModal').addEventListener('click', closeModal);
  document.getElementById('cancelCampaignBtn').addEventListener('click', closeModal);
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.getElementById('saveCampaignBtn').addEventListener('click', async () => {
    const form = document.getElementById('campaignForm');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = new FormData(form);
    const data = {
      name: formData.get('name'),
      description: formData.get('description') || null,
      start_date: formData.get('start_date') || null,
      end_date: formData.get('end_date') || null,
      is_active: formData.get('is_active') === 'on',
    };

    try {
      if (isEdit) {
        await campaignsStore.updateCampaign(campaign.id, data);
        showToast('Campaign updated successfully', 'success');
      } else {
        await campaignsStore.createCampaign(data);
        showToast('Campaign created successfully', 'success');
      }
      closeModal();
      
      // Refresh campaign list
      const stores = { campaignsStore };
      renderCampaigns(el, stores, showToast);
    } catch (err) {
      showToast(err.message || 'Failed to save campaign', 'error');
    }
  });
}
