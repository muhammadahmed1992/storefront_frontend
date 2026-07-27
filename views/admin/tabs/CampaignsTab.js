/**
 * Campaigns Tab Component
 * Campaign management UI for Tenant Admins
 * Requires 'campaigns' feature to be enabled for the tenant
 */

import { ICON } from '../config/icons.js';
import {
  esc,
  fmtDate,
  toDatetimeLocalValue,
  fromDatetimeLocalValue,
  fileAccept,
  toPreviewUrl,
  isManagedUploadPath,
} from '../utils/helpers.js';
import { api } from '../../../components/api.js';
import CampaignsService from '../../../services/campaigns.service.js';
import {
  campaignStatusLabel,
  campaignStatusBadgeClass,
  isMarketingArchived,
  MARKETING_STATUS_FILTERS,
} from '../../../utils/marketing-lifecycle.js';

function mergeCampaignTargetIds(checkedIds, existingIds, activeIds) {
  const activeSet = new Set((activeIds || []).map(Number));
  const preservedArchived = (existingIds || [])
    .map(Number)
    .filter((id) => id > 0 && !activeSet.has(id));
  return [
    ...new Set([
      ...(checkedIds || []).map(Number).filter(Boolean),
      ...preservedArchived,
    ]),
  ];
}

const TARGET_TYPES = [
  { value: 'store', label: 'Entire Store' },
  { value: 'categories', label: 'Categories' },
  { value: 'brands', label: 'Brands' },
  { value: 'products', label: 'Products' },
  { value: 'variants', label: 'Variants' },
];

function normalizeTargetType(value) {
  const legacy = {
    all: 'store',
    global: 'store',
    category: 'categories',
    brand: 'brands',
    product: 'products',
    variant: 'variants',
  };
  return legacy[value] || value || 'store';
}

function targetTypeLabel(value) {
  return TARGET_TYPES.find((t) => t.value === normalizeTargetType(value))?.label || value;
}

async function uploadImageFromInput(inputEl, folder = 'general') {
  const file = inputEl?.files?.[0];
  if (!file) throw new Error('Please select an image file first.');
  const result = await api.uploads.uploadImage(file, { folder });
  return result.relativePath;
}

function renderSearchableCheckboxList({
  items,
  name,
  selectedIds,
  labelKey = 'name',
  valueKey = 'id',
  searchPlaceholder = 'Search…',
  emptyLabel = 'No items found.',
}) {
  if (!items.length) {
    return `<p style="font-size:12px;color:#9ca3af;">${esc(emptyLabel)}</p>`;
  }

  return `
    <input type="search" class="admin-search campaign-target-search" placeholder="${esc(searchPlaceholder)}" style="margin-bottom:8px;">
    <div class="campaign-target-list" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;border:1px solid #e5e7eb;border-radius:8px;padding:10px;background:#fff;max-height:220px;overflow:auto;">
      ${items
        .map((item) => {
          const value = Number(item[valueKey]);
          const selected = selectedIds.some((id) => Number(id) === value);
          return `<label class="campaign-target-option" data-search="${esc(String(item[labelKey] || '').toLowerCase())}" style="display:flex;align-items:center;gap:6px;font-size:13px;">
            <input type="checkbox" name="${esc(name)}" value="${value}" ${selected ? 'checked' : ''}>
            <span>${esc(item[labelKey] || `#${value}`)}</span>
          </label>`;
        })
        .join('')}
    </div>`;
}

function renderVariantSelector(products, selectedIds) {
  const variants = products.flatMap((product) =>
    (product.variants || []).map((variant) => ({
      id: variant.id,
      label: `${product.name} — ${variant.sku || variant.displayName || `Variant #${variant.id}`}`,
      search: `${product.name} ${variant.sku || ''} ${variant.displayName || ''}`.toLowerCase(),
    })),
  );

  if (!variants.length) {
    return '<p style="font-size:12px;color:#9ca3af;">No variants found. Add variants to products first.</p>';
  }

  return `
    <input type="search" class="admin-search campaign-target-search" placeholder="Search variants by product or SKU…" style="margin-bottom:8px;">
    <div class="campaign-target-list" style="display:grid;grid-template-columns:1fr;gap:8px;border:1px solid #e5e7eb;border-radius:8px;padding:10px;background:#fff;max-height:260px;overflow:auto;">
      ${variants
        .map((variant) => {
          const selected = selectedIds.some((id) => Number(id) === Number(variant.id));
          return `<label class="campaign-target-option" data-search="${esc(variant.search)}" style="display:flex;align-items:center;gap:6px;font-size:13px;">
            <input type="checkbox" name="target_variant_ids" value="${variant.id}" ${selected ? 'checked' : ''}>
            <span>${esc(variant.label)}</span>
          </label>`;
        })
        .join('')}
    </div>`;
}

function bindTargetSearch(modal) {
  modal.querySelectorAll('.campaign-target-search').forEach((input) => {
    input.addEventListener('input', () => {
      const term = input.value.trim().toLowerCase();
      const panel = input.nextElementSibling;
      panel?.querySelectorAll('.campaign-target-option').forEach((option) => {
        const haystack = option.dataset.search || '';
        option.style.display = !term || haystack.includes(term) ? 'flex' : 'none';
      });
    });
  });
}

function bindTargetTypeToggle(modal) {
  const panels = modal.querySelectorAll('[data-target-panel]');
  const updatePanels = () => {
    const selected = modal.querySelector('input[name="target_type"]:checked')?.value || 'store';
    panels.forEach((panel) => {
      panel.style.display = panel.dataset.targetPanel === selected ? 'block' : 'none';
    });
  };

  modal.querySelectorAll('input[name="target_type"]').forEach((input) => {
    input.addEventListener('change', updatePanels);
  });
  updatePanels();
}

function readCheckedIds(form, name) {
  return [...form.querySelectorAll(`input[name="${name}"]:checked`)].map((el) =>
    Number(el.value),
  );
}

/**
 * Render campaigns tab
 */
export function renderCampaigns(el, stores, showToast) {
  const { campaignsStore } = stores;
  const campaigns = campaignsStore.campaigns || [];
  const loading = campaignsStore.loading;
  const statusFilter = campaignsStore.campaignStatusFilter || 'active';

  const statusFilterButtons = MARKETING_STATUS_FILTERS.map((f) => `
    <button
      class="btn btn-sm ${statusFilter === f.value ? 'btn-primary' : 'btn-neutral'}"
      data-campaign-status-filter="${f.value}"
    >${esc(f.label)}</button>
  `).join('');

  el.innerHTML = `
<div class="admin-section-header">
  <div>
    <h2 class="admin-section-title">${ICON.campaigns} Campaign Management</h2>
    <p class="admin-section-subtitle">Create and manage marketing campaigns, discounts, and promotions</p>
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
  <div class="admin-filters-bar">
    ${statusFilterButtons}
  </div>
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead>
        <tr>
          <th>Campaign Name</th>
          <th>Target</th>
          <th>Start Date</th>
          <th>End Date</th>
          <th>Status</th>
          <th class="right">Actions</th>
        </tr>
      </thead>
      <tbody>
        ${campaigns.length === 0 ? `
        <tr>
          <td colspan="6" style="text-align:center;color:#9ca3af;padding:40px 20px;">
            <div>${ICON.campaigns}</div>
            <p style="margin-top:12px;">No campaigns found.</p>
          </td>
        </tr>
        ` : campaigns.map(c => {
          const start = c.validFrom ? new Date(c.validFrom) : null;
          const end = c.validUntil ? new Date(c.validUntil) : null;
          const status = c.status || 'active';
          const archived = isMarketingArchived(c);

          const targetCount =
            (c.categoryIds?.length || 0) +
            (c.brandIds?.length || 0) +
            (c.productIds?.length || 0) +
            (c.variantIds?.length || 0);
          const targetSummary =
            normalizeTargetType(c.targetType) === 'store'
              ? targetTypeLabel(c.targetType)
              : `${targetTypeLabel(c.targetType)} (${targetCount})`;

          return `
        <tr class="${archived ? 'row-archived' : ''}">
          <td>
            <div class="campaign-name">${esc(c.title)}</div>
            ${c.subtitle ? `<div class="campaign-subtitle">${esc(c.subtitle)}</div>` : ''}
          </td>
          <td><span class="badge badge-neutral">${esc(targetSummary)}</span></td>
          <td style="color:#6b7280;font-size:13px;">${start ? fmtDate(c.validFrom) : '—'}</td>
          <td style="color:#6b7280;font-size:13px;">${end ? fmtDate(c.validUntil) : '—'}</td>
          <td><span class="badge ${campaignStatusBadgeClass(status)}">${esc(campaignStatusLabel(status))}</span></td>
          <td class="right" style="white-space:nowrap;">
            ${archived ? `
            <button class="btn btn-success btn-sm restore-campaign-btn" data-id="${c.id}" title="Restore">${ICON.refresh} Restore</button>
            ` : `
            <button class="btn btn-default btn-sm edit-campaign-btn" data-id="${c.id}" title="Edit" style="margin-right:4px;">${ICON.edit}</button>
            <button class="btn btn-danger-subtle btn-sm archive-campaign-btn" data-id="${c.id}" title="Archive">${ICON.trash}</button>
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

  el.querySelector('#addCampaignBtn')?.addEventListener('click', () => {
    openCampaignForm(el, null, stores, showToast);
  });

  el.querySelectorAll('[data-campaign-status-filter]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await campaignsStore.setCampaignStatusFilter(btn.dataset.campaignStatusFilter);
    });
  });

  el.querySelectorAll('.edit-campaign-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const campaignId = Number(btn.dataset.id);
      try {
        const campaign = await CampaignsService.getById(campaignId);
        openCampaignForm(el, campaign, stores, showToast);
      } catch (err) {
        showToast(err?.message || 'Failed to load campaign.', 'error');
      }
    });
  });

  el.querySelectorAll('.archive-campaign-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const campaignId = Number(btn.dataset.id);
      const campaign = campaigns.find(c => c.id === campaignId);

      if (!confirm(`Archive campaign "${campaign?.title}"? It can be restored later.`)) {
        return;
      }

      try {
        await campaignsStore.archiveCampaign(campaignId);
        showToast('Campaign archived successfully', 'success');
      } catch (err) {
        showToast(err.message || 'Failed to archive campaign', 'error');
      }
    });
  });

  el.querySelectorAll('.restore-campaign-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const campaignId = Number(btn.dataset.id);
      const campaign = campaigns.find(c => c.id === campaignId);

      if (!confirm(`Restore campaign "${campaign?.title}"?`)) {
        return;
      }

      try {
        await campaignsStore.restoreCampaign(campaignId);
        showToast('Campaign restored successfully', 'success');
      } catch (err) {
        showToast(err.message || 'Failed to restore campaign', 'error');
      }
    });
  });
}

async function openCampaignForm(el, campaign, stores, showToast) {
  const { campaignsStore, catalogStore, productsStore } = stores;
  const isEdit = !!campaign;

  if (isEdit && isMarketingArchived(campaign)) {
    showToast('Archived campaigns cannot be edited. Restore the campaign first.', 'error');
    return;
  }

  const selectedTargetType = normalizeTargetType(campaign?.targetType);

  await Promise.all([
    catalogStore.loadCategories(true),
    catalogStore.loadBrands(true),
    productsStore.loadProducts(true),
  ]);

  const categories = catalogStore.categories || [];
  const brands = catalogStore.brands || [];
  const products = productsStore.products || [];
  const imageUrl = String(campaign?.imageUrl ?? campaign?.image_url ?? '').trim();
  let imageCleared = false;

  const formHtml = `
<div class="modal-overlay" id="campaignModal">
  <div class="modal-content" style="max-width:720px;">
    <div class="modal-header">
      <h3>${isEdit ? 'Edit Campaign' : 'New Campaign'}</h3>
      <button class="modal-close" id="closeCampaignModal">${ICON.x}</button>
    </div>
    <form id="campaignForm" class="modal-body">
      <div class="form-group">
        <label>Campaign Name <span style="color:#dc2626;">*</span></label>
        <input type="text" name="name" value="${esc(campaign?.title || '')}" required placeholder="e.g., Summer Sale 2026">
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>URL Slug</label>
          <input type="text" name="slug" value="${esc(campaign?.slug || '')}" placeholder="auto-generated from name">
        </div>
        <div class="form-group">
          <label>Display Priority</label>
          <input type="number" name="priority" min="0" step="1" value="${esc(String(campaign?.priority ?? 0))}">
          <p class="field-help" style="font-size:12px;color:#9ca3af;">Higher numbers appear first on the homepage.</p>
        </div>
      </div>

      <div class="form-group">
        <label>Banner Image</label>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <input type="file" id="campaignImageFile" accept="${fileAccept}" style="flex:1;min-width:220px;">
        </div>
        <input name="image_url" id="campaignImagePath" value="${esc(imageUrl)}" placeholder="Uploaded relative path" readonly style="margin-top:6px;background:#f8fafc;">
        <div style="margin-top:8px;">
          <app-thumbnail id="campaignImageThumb" src="${esc(toPreviewUrl(imageUrl))}" alt="Campaign banner preview" size="120" fit="cover" is-close-button="true"></app-thumbnail>
        </div>
      </div>

      <div class="form-group">
        <label>Description</label>
        <textarea name="description" rows="3" placeholder="Campaign description (optional)">${esc(campaign?.description || '')}</textarea>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>Discount Type <span style="color:#dc2626;">*</span></label>
          <select name="discount_type" required>
            <option value="percent" ${(campaign?.discountType || 'percent') === 'percent' ? 'selected' : ''}>Percentage</option>
            <option value="fixed_amount" ${campaign?.discountType === 'fixed_amount' ? 'selected' : ''}>Fixed Amount</option>
          </select>
        </div>
        <div class="form-group">
          <label>Discount Value <span style="color:#dc2626;">*</span></label>
          <input type="number" name="discount_value" min="0.01" step="0.01" required
            value="${esc(String(campaign?.discountValue ?? ''))}" placeholder="e.g. 10 or 500">
        </div>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>Minimum Order Amount</label>
          <input type="number" name="min_order_amount" min="0" step="0.01"
            value="${esc(String(campaign?.minOrderAmount ?? 0))}" placeholder="0">
        </div>
        <div class="form-group">
          <label>Maximum Discount Cap</label>
          <input type="number" name="max_discount_amount" min="0" step="0.01"
            value="${campaign?.maxDiscountAmount != null ? esc(String(campaign.maxDiscountAmount)) : ''}" placeholder="Optional">
        </div>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>Start Date</label>
          <input type="datetime-local" name="start_date" value="${toDatetimeLocalValue(campaign?.validFrom)}">
        </div>

        <div class="form-group">
          <label>End Date</label>
          <input type="datetime-local" name="end_date" value="${toDatetimeLocalValue(campaign?.validUntil)}">
        </div>
      </div>

      <div class="form-group">
        <label>Target Type</label>
        <div style="display:grid;gap:8px;margin-top:6px;">
          ${TARGET_TYPES.map((option) => `
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;">
              <input type="radio" name="target_type" value="${option.value}" ${selectedTargetType === option.value ? 'checked' : ''}>
              <span>${esc(option.label)}</span>
            </label>
          `).join('')}
        </div>
      </div>

      <div data-target-panel="categories" style="display:none;">
        <div class="form-group">
          <label>Categories</label>
          ${renderSearchableCheckboxList({
            items: categories,
            name: 'target_category_ids',
            selectedIds: campaign?.categoryIds || [],
            searchPlaceholder: 'Search categories…',
            emptyLabel: 'No categories found. Create categories first.',
          })}
        </div>
      </div>

      <div data-target-panel="brands" style="display:none;">
        <div class="form-group">
          <label>Brands</label>
          ${renderSearchableCheckboxList({
            items: brands,
            name: 'target_brand_ids',
            selectedIds: campaign?.brandIds || [],
            searchPlaceholder: 'Search brands…',
            emptyLabel: 'No brands found. Create brands first.',
          })}
        </div>
      </div>

      <div data-target-panel="products" style="display:none;">
        <div class="form-group">
          <label>Products</label>
          ${renderSearchableCheckboxList({
            items: products,
            name: 'target_product_ids',
            selectedIds: campaign?.productIds || [],
            searchPlaceholder: 'Search products…',
            emptyLabel: 'No products found. Create products first.',
          })}
        </div>
      </div>

      <div data-target-panel="variants" style="display:none;">
        <div class="form-group">
          <label>Variants</label>
          ${renderVariantSelector(products, campaign?.variantIds || [])}
        </div>
      </div>

      <div class="form-group">
        <label class="flex align-items-center gap-2">
          <input type="checkbox" name="is_active" ${campaign?.isActive !== false ? 'checked' : ''}>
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

  const modalContainer = document.createElement('div');
  modalContainer.innerHTML = formHtml;
  document.body.appendChild(modalContainer);

  const modal = document.getElementById('campaignModal');
  bindTargetTypeToggle(modal);
  bindTargetSearch(modal);

  const closeModal = () => {
    modal.classList.add('modal-closing');
    setTimeout(() => modalContainer.remove(), 200);
  };

  document.getElementById('closeCampaignModal').addEventListener('click', closeModal);
  document.getElementById('cancelCampaignBtn').addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  modal.querySelector('#campaignImageFile')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    const thumb = modal.querySelector('#campaignImageThumb');
    if (!thumb) return;
    if (file) thumb.setInput(file);
    else thumb.setInput(toPreviewUrl(modal.querySelector('#campaignImagePath')?.value || ''));
  });

  modal.querySelector('#campaignImageThumb')?.addEventListener('thumbnail:close', () => {
    imageCleared = true;
    const pathInput = modal.querySelector('#campaignImagePath');
    const fileInput = modal.querySelector('#campaignImageFile');
    const thumb = modal.querySelector('#campaignImageThumb');
    if (pathInput) pathInput.value = '';
    if (fileInput) fileInput.value = '';
    thumb?.setInput('');
  });

  document.getElementById('saveCampaignBtn').addEventListener('click', async () => {
    const form = document.getElementById('campaignForm');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const saveBtn = document.getElementById('saveCampaignBtn');
    const fileInput = modal.querySelector('#campaignImageFile');
    const pathInput = modal.querySelector('#campaignImagePath');
    const formData = new FormData(form);
    const targetType = formData.get('target_type') || 'store';
    const startRaw = formData.get('start_date');
    const endRaw = formData.get('end_date');
    const existingImageUrl = String(campaign?.imageUrl ?? campaign?.image_url ?? '').trim();
    let nextImageUrl = String(pathInput?.value || formData.get('image_url') || '').trim();
    const selectedFile = fileInput?.files?.[0];

    const data = {
      title: formData.get('name'),
      slug: String(formData.get('slug') || '').trim() || undefined,
      priority: formData.get('priority') !== '' ? Number(formData.get('priority')) : 0,
      description: formData.get('description') || null,
      discountType: formData.get('discount_type') || 'percent',
      discountValue: Number(formData.get('discount_value')),
      minOrderAmount: Number(formData.get('min_order_amount') || 0),
      maxDiscountAmount: formData.get('max_discount_amount')
        ? Number(formData.get('max_discount_amount'))
        : null,
      validFrom: startRaw
        ? fromDatetimeLocalValue(startRaw)
        : (isEdit ? campaign.validFrom : new Date()),
      validUntil: endRaw
        ? fromDatetimeLocalValue(endRaw)
        : (isEdit ? campaign.validUntil : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
      targetType,
      isActive: formData.get('is_active') === 'on',
    };

    if (!isEdit) {
      data.type = 'campaign';
      data.code = null;
    }

    if (targetType === 'categories') {
      data.categoryIds = mergeCampaignTargetIds(
        readCheckedIds(form, 'target_category_ids'),
        campaign?.categoryIds,
        categories.map((c) => c.id),
      );
    } else if (targetType === 'brands') {
      data.brandIds = mergeCampaignTargetIds(
        readCheckedIds(form, 'target_brand_ids'),
        campaign?.brandIds,
        brands.map((b) => b.id),
      );
    } else if (targetType === 'products') {
      data.productIds = mergeCampaignTargetIds(
        readCheckedIds(form, 'target_product_ids'),
        campaign?.productIds,
        products.map((p) => p.id),
      );
    } else if (targetType === 'variants') {
      data.variantIds = mergeCampaignTargetIds(
        readCheckedIds(form, 'target_variant_ids'),
        campaign?.variantIds,
        products.flatMap((p) => (p.variants || []).map((v) => v.id)),
      );
    }

    try {
      saveBtn.disabled = true;
      if (selectedFile) {
        nextImageUrl = await uploadImageFromInput(fileInput, 'campaigns');
        if (pathInput) pathInput.value = nextImageUrl;
        data.imageUrl = nextImageUrl;
      } else if (isEdit && imageCleared && existingImageUrl) {
        if (isManagedUploadPath(existingImageUrl)) {
          await api.uploads.deleteImage(existingImageUrl).catch(() => {});
        }
        data.imageUrl = null;
      } else if (isEdit && nextImageUrl) {
        data.imageUrl = nextImageUrl;
      } else if (!isEdit) {
        data.imageUrl = nextImageUrl || null;
      }

      if (isEdit) {
        await campaignsStore.updateCampaign(campaign.id, data);
        showToast('Campaign updated successfully', 'success');
      } else {
        await campaignsStore.createCampaign(data);
        showToast('Campaign created successfully', 'success');
      }
      closeModal();
    } catch (err) {
      showToast(err.message || 'Failed to save campaign', 'error');
    } finally {
      saveBtn.disabled = false;
    }
  });
}
