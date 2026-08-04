/**
 * Orders Tab Component
 * Displays orders list with filtering, search, and order detail panel
 */

import { ICON } from '../config/icons.js';
import { esc, fmt, fmtDate, ORDER_STATUSES, statusBadge } from '../utils/helpers.js';
import { formatCurrency } from '../../../utils/currency.js';
import { useOrdersStore } from '../../../stores/ordersStore.js';

/**
 * Render orders tab
 * @param {HTMLElement} el - Container element
 * @param {Object} stores - Zustand stores
 * @param {Function} showToast - Toast notification function
 */
export function renderOrders(el, stores, showToast) {
  const { ordersStore } = stores;

  // Local state for filters
  let filterStatus = "all";
  let search = "";
  let selectedOrderId = null;
  let selectedOrderData = null;
  let detailLoading = false;

  const liveOrders = () => useOrdersStore.getState().orders;

  /**
   * Filter orders based on status and search query
   * @returns {Array} Filtered orders
   */
  function filteredOrders() {
    const orders = liveOrders();

    return orders.filter((o) => {
      const statusId = Number(o.status_id || o.statusId || 1);
      const statusMeta = ORDER_STATUSES.find((s) => s.id === statusId);
      const matchStatus = filterStatus === 'all' || statusMeta?.value === filterStatus;
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        String(o.order_number || o.orderId || "")
          .toLowerCase()
          .includes(q) ||
        String(o.customer_name || o.customerName || "")
          .toLowerCase()
          .includes(q);
      return matchStatus && matchSearch;
    });
  }

  function formatShippingAddress(o) {
    if (o.shippingAddress || o.shipping_address) {
      return o.shippingAddress || o.shipping_address;
    }
    const parts = [
      o.address || o.street,
      o.city,
      o.state,
      o.postal_code || o.postalCode,
      o.country,
    ].filter(Boolean);
    return parts.join(', ') || '—';
  }

  function renderDetailShell() {
    if (detailLoading) {
      return `
<div style="display:flex;align-items:center;justify-content:center;padding:40px;">
  <div class="spinner" style="width:32px;height:32px;border:3px solid #e5e7eb;border-top-color:#0d6efd;border-radius:50%;animation:spin 0.6s linear infinite;"></div>
</div>`;
    }
    if (selectedOrderData) {
      return renderOrderDetailHtml(selectedOrderData);
    }
    return '';
  }

  /**
   * Render the orders list and detail panel
   */
  function draw() {
    const orders = liveOrders();
    const list = filteredOrders();
    
    el.innerHTML = `
<div class="admin-card">
  <div class="admin-card-head" style="flex-wrap:wrap;gap:10px;">
    <span class="admin-card-title">Orders (${orders.length})</span>
    <input class="admin-search" id="orderSearch" placeholder="Search by order # or customer…" value="${esc(search)}">
  </div>
  <div style="padding:10px 14px;border-bottom:1px solid #e6e8ec;">
    <div class="tab-bar" id="orderTabBar">
      ${[{ value: 'all', label: 'All' }, ...ORDER_STATUSES.map((s) => ({ value: s.value, label: s.label }))]
        .map(
          (s) =>
            `<button class="tab-pill${filterStatus === s.value ? " active" : ""}" data-status="${s.value}">${esc(s.label)}</button>`,
        )
        .join("")}
    </div>
  </div>
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead>
        <tr>
          <th>Order #</th><th>Date</th><th>Customer</th>
          <th>Phone</th><th>Shipping Address</th><th>Status</th><th class="right">Total</th><th class="right">Action</th>
        </tr>
      </thead>
      <tbody>
        ${
          list.length
            ? list
                .map((o) => {
                  const statusId = Number(o.status_id || o.statusId || 1);
                  const orderId = o.id || o.orderId;
                  const isSelected = String(selectedOrderId) === String(orderId);
                  const shippingAddress = formatShippingAddress(o);
                  return `
          <tr class="${isSelected ? 'order-row-selected' : ''}">
            <td style="font-weight:600;color:#0d6efd;">${esc(o.order_number || o.orderId || "—")}</td>
            <td>${fmtDate(o.created_at || o.createdAt)}</td>
            <td>${esc(o.customer_name || o.customerName || "—")}</td>
            <td>${esc(o.delivery_phone || o.deliveryPhone || o.phone || "—")}</td>
            <td style="max-width:220px;white-space:normal;line-height:1.4;">${esc(shippingAddress)}</td>
            <td>${statusBadge(statusId, o.status)}</td>
            <td class="right" style="font-weight:600;">${formatCurrency(o.total_amount || o.totalAmount, o.currencyCode || o.currency_code)}</td>
            <td class="right">
              <button class="btn btn-default btn-sm view-order-btn" data-id="${esc(orderId)}">${ICON.eye} ${isSelected ? 'Hide' : 'View'}</button>
            </td>
          </tr>
          ${isSelected ? `
          <tr class="order-detail-row">
            <td colspan="8" style="padding:0;background:#f8f9fb;border-top:none;">
              <div class="admin-detail-panel open order-inline-detail" id="orderDetailPanel">${renderDetailShell()}</div>
            </td>
          </tr>` : ''}`;
                })
                .join("")
            : `<tr><td colspan="8" style="text-align:center;padding:32px;color:#9ca3af;">No orders found</td></tr>`
        }
      </tbody>
    </table>
  </div>
</div>`;

    attachEventListeners(el);

    if (selectedOrderData) {
      attachDetailListeners(el, selectedOrderData, showToast);
    }
  }

  /**
   * Attach event listeners to the rendered elements
   * @param {HTMLElement} el - Container element
   */
  function attachEventListeners(el) {
    // Tab filter
    el.querySelector("#orderTabBar").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-status]");
      if (!btn) return;
      filterStatus = btn.dataset.status;
      draw();
    });

    // Search
    el.querySelector("#orderSearch").addEventListener("input", (e) => {
      search = e.target.value;
      draw();
    });

    // View order buttons
    el.querySelectorAll(".view-order-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        if (String(selectedOrderId) === String(id)) {
          selectedOrderId = null;
          selectedOrderData = null;
          detailLoading = false;
          draw();
          return;
        }
        showOrderDetail(el, id);
      });
    });
  }

  /**
   * Show order detail panel
   * @param {HTMLElement} el - Container element
   * @param {string} orderId - Order ID
   */
  async function showOrderDetail(el, orderId) {
    selectedOrderId = orderId;
    selectedOrderData = null;
    detailLoading = true;
    draw();

    try {
      const { api } = await import('../../../components/api.js');
      selectedOrderData = await api.orders.get(orderId);
      detailLoading = false;
      draw();
    } catch (err) {
      detailLoading = false;
      selectedOrderData = null;
      draw();

      const panel = el.querySelector("#orderDetailPanel");
      if (panel) {
        panel.innerHTML = `
<div style="padding:20px;text-align:center;">
  <p style="color:#ef4444;margin-bottom:12px;">Failed to load order details</p>
  <button class="btn btn-default btn-sm" id="closeDetailBtn">Close</button>
</div>`;
        panel.querySelector("#closeDetailBtn")?.addEventListener("click", () => {
          selectedOrderId = null;
          draw();
        });
      }

      showToast(err?.message || "Failed to load order details", "error");
    }
  }

  function renderDiscountSummary(o, subtotal, orderTotal, shipping, tax, currency) {
    const discountSource = o.discountSource || o.discount_source || 'none';
    const storedDiscount = Number(o.discountAmount || o.discount_amount || 0);
    const fallbackDiscount = subtotal > orderTotal ? subtotal - orderTotal - shipping - tax : 0;
    const discountAmount = storedDiscount > 0 ? storedDiscount : fallbackDiscount;

    if (discountAmount <= 0) return '';

    const promoCode = o.appliedPromoCode || o.applied_promo_code || null;
    const campaignTitle = o.appliedCampaignTitle || o.applied_campaign_title || null;
    const campaignCode = o.appliedCampaignCode || o.applied_campaign_code || null;

    if (discountSource === 'promo' || ((discountSource === 'none' || !discountSource) && promoCode)) {
      const label = promoCode ? `Promo discount (${promoCode})` : 'Promo discount';
      return `
  <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:14px;gap:12px;">
    <span style="color:#059669;">${esc(label)}</span>
    <span style="color:#059669;font-weight:600;white-space:nowrap;">-${formatCurrency(discountAmount, currency)}</span>
  </div>`;
    }

    if (discountSource === 'campaign' || campaignTitle || campaignCode) {
      const parts = ['Campaign discount'];
      if (campaignTitle) parts.push(campaignTitle);
      const codeSuffix = campaignCode ? ` (${campaignCode})` : '';
      const label = `${parts.join(' — ')}${codeSuffix}`;
      return `
  <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:14px;gap:12px;">
    <span style="color:#059669;">${esc(label)}</span>
    <span style="color:#059669;font-weight:600;white-space:nowrap;">-${formatCurrency(discountAmount, currency)}</span>
  </div>`;
    }

    return `
  <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:14px;">
    <span style="color:#059669;">Discount</span>
    <span style="color:#059669;font-weight:600;">-${formatCurrency(discountAmount, currency)}</span>
  </div>`;
  }

  function renderOrderDetailHtml(o) {
    const statusId = Number(o.status_id || o.statusId || 1);
    const items = o.items || o.orderItems || o.order_items || [];
    const currency = o.currencyCode || o.currency_code || 'PKR';
    const shippingAddress = formatShippingAddress(o);

    let calculatedSubtotal = 0;
    if (items.length > 0) {
      calculatedSubtotal = items.reduce((sum, item) => {
        const price = Number(item.unitPrice || item.price || item.unit_price || 0);
        const qty = Number(item.quantity || 1);
        return sum + (price * qty);
      }, 0);
    }

    const orderTotal = Number(o.totalAmount || o.total_amount || 0);
    const orderSubtotal = Number(o.subtotalAmount || o.subtotal_amount || o.subtotal || 0);
    const shipping = Number(o.shippingCost || o.shipping_cost || 0);
    const tax = Number(o.taxAmount || o.tax_amount || 0);
    const subtotal = orderSubtotal > 0 ? orderSubtotal : calculatedSubtotal;
    const total = orderTotal;
    const discountSummaryHtml = renderDiscountSummary(o, subtotal, orderTotal, shipping, tax, currency);

    return `
<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;padding-bottom:16px;border-bottom:2px solid #e5e7eb;">
  <div>
    <h3 style="font-size:18px;font-weight:700;color:#1a2a4a;margin:0 0 4px;">Order ${esc(o.order_number || o.orderId)}</h3>
    <p style="font-size:13px;color:#6b7280;margin:0;">${fmtDate(o.created_at || o.createdAt)}</p>
  </div>
  <button class="btn btn-neutral btn-sm" id="closeDetailBtn">${ICON.x} Close</button>
</div>

${items.length > 0 ? `
<div style="margin-bottom:24px;">
  <h4 style="font-size:14px;font-weight:700;color:#1a2a4a;margin:0 0 12px;">Order Items</h4>
  <div style="border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
    ${items.map((item, idx) => {
      const itemPrice = Number(item.unitPrice || item.price || item.unit_price || 0);
      const itemQty = Number(item.quantity || 1);
      const itemTotal = itemPrice * itemQty;
      const itemDiscount = Number(item.discountAmount || item.discount_amount || 0);
      const imgSrc = item.productImage || item.product_image || item.image || '';
      
      return `
    <div style="display:flex;gap:12px;padding:12px;background:${idx % 2 === 0 ? '#fff' : '#f9fafb'};align-items:start;">
      <div style="width:60px;height:60px;flex-shrink:0;border-radius:8px;overflow:hidden;background:#f3f4f6;display:flex;align-items:center;justify-content:center;">
        ${imgSrc 
          ? `<img src="${esc(imgSrc)}" alt="${esc(item.productName || item.product_name || item.name)}" style="width:100%;height:100%;object-fit:contain;padding:4px;">`
          : `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="opacity:0.3;">
              <path d="M2.5 12c0-4.478 0-6.718 1.391-8.109S7.521 2.5 12 2.5c4.478 0 6.718 0 8.109 1.391S21.5 7.521 21.5 12c0 4.478 0 6.718-1.391 8.109S16.479 21.5 12 21.5c-4.478 0-6.718 0-8.109-1.391S2.5 16.479 2.5 12Z"/>
              <path d="M11 7h2M7 12h10M9 17h6"/>
            </svg>`}
      </div>
      <div style="flex:1;min-width:0;">
        <p style="font-size:14px;font-weight:600;color:#1f2937;margin:0 0 4px;line-height:1.3;">${esc(item.productName || item.product_name || item.name || 'Product')}</p>
        ${item.sku ? `<p style="font-size:12px;color:#6b7280;margin:0 0 4px;">SKU: ${esc(item.sku)}</p>` : ''}
        ${item.variantName || item.variant_name ? `<p style="font-size:12px;color:#6b7280;margin:0 0 4px;">Variant: ${esc(item.variantName || item.variant_name)}</p>` : ''}
        <div style="display:flex;align-items:center;gap:8px;margin-top:6px;">
          <span style="font-size:13px;color:#6b7280;">Qty: ${itemQty}</span>
          <span style="font-size:13px;color:#6b7280;">×</span>
          <span style="font-size:13px;color:#6b7280;">${formatCurrency(itemPrice, currency)}</span>
          ${itemDiscount > 0 ? `<span style="font-size:12px;color:#059669;font-weight:600;">-${formatCurrency(itemDiscount, currency)}</span>` : ''}
        </div>
      </div>
      <div style="text-align:right;flex-shrink:0;">
        <p style="font-size:15px;font-weight:700;color:#1f2937;margin:0;">${formatCurrency(itemTotal - itemDiscount, currency)}</p>
      </div>
    </div>`;
    }).join('')}
  </div>
</div>` : `
<div style="padding:24px;text-align:center;background:#f9fafb;border-radius:8px;margin-bottom:24px;">
  <p style="color:#6b7280;margin:0;">No items found for this order</p>
</div>`}

<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:24px;">
  <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:16px;">
    <h4 style="font-size:13px;font-weight:700;color:#1a2a4a;margin:0 0 12px;text-transform:uppercase;letter-spacing:0.03em;">Customer</h4>
    <div class="detail-row"><span class="detail-label">Name</span><span>${esc(o.customer_name || o.customerName || "—")}</span></div>
    <div class="detail-row"><span class="detail-label">Email</span><span>${esc(o.email || "—")}</span></div>
    <div class="detail-row"><span class="detail-label">User Phone</span><span>${esc(o.phone || "—")}</span></div>
    <div class="detail-row"><span class="detail-label">Delivery Phone</span><span>${esc(o.delivery_phone || o.deliveryPhone || "—")}</span></div>
  </div>
  
  <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:16px;">
    <h4 style="font-size:13px;font-weight:700;color:#1a2a4a;margin:0 0 12px;text-transform:uppercase;letter-spacing:0.03em;">Payment & Delivery</h4>
    <div class="detail-row"><span class="detail-label">Payment</span><span>${esc(o.payment_method || o.paymentMethod || "COD")}</span></div>
    <div class="detail-row"><span class="detail-label">Delivery</span><span>${esc(o.delivery_type || o.deliveryType || "Standard")}</span></div>
    <div class="detail-row"><span class="detail-label">Status</span><span>${statusBadge(statusId, o.status)}</span></div>
  </div>
</div>

<div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin-bottom:24px;">
  <h4 style="font-size:13px;font-weight:700;color:#1a2a4a;margin:0 0 12px;text-transform:uppercase;letter-spacing:0.03em;">Shipping Address</h4>
  <p style="font-size:14px;color:#374151;margin:0;line-height:1.6;">${esc(shippingAddress)}</p>
  ${o.country ? `<p style="font-size:14px;color:#374151;margin:4px 0 0;">Country: ${esc(o.country)}</p>` : ''}
</div>

<div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin-bottom:24px;">
  <h4 style="font-size:13px;font-weight:700;color:#1a2a4a;margin:0 0 12px;text-transform:uppercase;letter-spacing:0.03em;">Order Summary</h4>
  <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:14px;">
    <span style="color:#6b7280;">Subtotal</span>
    <span style="color:#1f2937;font-weight:600;">${formatCurrency(subtotal, currency)}</span>
  </div>
  ${discountSummaryHtml}
  ${shipping > 0 ? `
  <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:14px;">
    <span style="color:#6b7280;">Shipping</span>
    <span style="color:#1f2937;font-weight:600;">${formatCurrency(shipping, currency)}</span>
  </div>` : ''}
  ${tax > 0 ? `
  <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:14px;">
    <span style="color:#6b7280;">Tax</span>
    <span style="color:#1f2937;font-weight:600;">${formatCurrency(tax, currency)}</span>
  </div>` : ''}
  <hr style="margin:12px 0;border:none;border-top:2px solid #e5e7eb;">
  <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:16px;">
    <span style="color:#1a2a4a;font-weight:700;">Total</span>
    <span style="color:#1a2a4a;font-weight:700;">${formatCurrency(total, currency)}</span>
  </div>
</div>

${o.notes ? `
<div style="background:#fef3c7;border:1px solid #fbbf24;border-radius:8px;padding:12px;margin-bottom:16px;">
  <p style="font-size:13px;font-weight:600;color:#92400e;margin:0 0 4px;">Customer Notes:</p>
  <p style="font-size:13px;color:#78350f;margin:0;">${esc(o.notes)}</p>
</div>` : ''}

<div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:16px;">
  <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;flex-wrap:wrap;">
    <label style="font-size:13px;font-weight:700;color:#1a2a4a;">Update Status:</label>
    <select class="form-select" id="statusSelect" style="width:auto;min-width:160px;padding:8px 12px;font-size:13px;border:1.5px solid #d1d5db;border-radius:6px;">
      ${ORDER_STATUSES.map(
        (s) =>
          `<option value="${s.id}" ${s.id === statusId ? "selected" : ""}>${s.label}</option>`,
      ).join("")}
    </select>
    <button class="btn btn-primary btn-sm" id="saveStatusBtn">${ICON.check} Save Status</button>
  </div>
  ${
    o.admin_notes !== undefined
      ? `
  <div>
    <label style="font-size:13px;font-weight:700;color:#1a2a4a;display:block;margin-bottom:6px;">Admin Notes (Internal)</label>
    <textarea id="adminNotesInput" style="width:100%;padding:10px 12px;border:1.5px solid #d1d5db;border-radius:6px;font-size:13px;resize:vertical;min-height:80px;font-family:inherit;">${esc(o.admin_notes || "")}</textarea>
  </div>`
      : ""
  }
</div>`;
  }

  function attachDetailListeners(el, o, showToast) {
    const panel = el.querySelector("#orderDetailPanel");
    if (!panel) return;

    panel.querySelector("#closeDetailBtn")?.addEventListener("click", () => {
      selectedOrderId = null;
      selectedOrderData = null;
      draw();
    });

    panel.querySelector("#saveStatusBtn")?.addEventListener("click", async () => {
      const newStatusId = Number(panel.querySelector("#statusSelect").value);

      try {
        const success = await useOrdersStore.getState().updateOrderStatus(
          o.id || o.orderId,
          newStatusId,
        );

        if (success) {
          showToast("Order status updated!", "success");
          selectedOrderData = await (async () => {
            const { api } = await import('../../../components/api.js');
            return api.orders.get(o.id || o.orderId);
          })();
          draw();
        }
      } catch (err) {
        showToast(err?.message || "Order update failed.", "error");
      }
    });
  }

  // Initial render
  draw();
}
