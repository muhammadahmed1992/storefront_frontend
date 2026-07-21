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
  let selectedOrder = null;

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
          <th>Phone</th><th>Status</th><th class="right">Total</th><th class="right">Action</th>
        </tr>
      </thead>
      <tbody>
        ${
          list.length
            ? list
                .map((o) => {
                  const statusId = Number(o.status_id || o.statusId || 1);
                  return `
          <tr>
            <td style="font-weight:600;color:#0d6efd;">${esc(o.order_number || o.orderId || "—")}</td>
            <td>${fmtDate(o.created_at || o.createdAt)}</td>
            <td>${esc(o.customer_name || o.customerName || "—")}</td>
            <td>${esc(o.phone || "—")}</td>
            <td>${statusBadge(statusId, o.status)}</td>
            <td class="right" style="font-weight:600;">${formatCurrency(o.total_amount || o.totalAmount, o.currencyCode || o.currency_code)}</td>
            <td class="right">
              <button class="btn btn-default btn-sm view-order-btn" data-id="${esc(o.id || o.orderId)}">${ICON.eye} View</button>
            </td>
          </tr>`;
                })
                .join("")
            : `<tr><td colspan="7" style="text-align:center;padding:32px;color:#9ca3af;">No orders found</td></tr>`
        }
      </tbody>
    </table>
  </div>
</div>

<div class="admin-detail-panel" id="orderDetailPanel"></div>`;

    // Attach event listeners
    attachEventListeners(el);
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
        showOrderDetail(el, id);
      });
    });
  }

  /**
   * Show order detail panel
   * @param {HTMLElement} el - Container element
   * @param {string} orderId - Order ID
   */
  function showOrderDetail(el, orderId) {
    const orders = liveOrders();
    const o = orders.find((x) => String(x.id || x.orderId) === orderId) || {};
    const panel = el.querySelector("#orderDetailPanel");
    const statusId = Number(o.status_id || o.statusId || 1);
    
    panel.innerHTML = `
<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
  <span style="font-size:14px;font-weight:700;color:#1a2a4a;">Order ${esc(o.order_number || o.orderId)}</span>
  <button class="btn btn-neutral btn-sm" id="closeDetailBtn">Close</button>
</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px 24px;">
  <div class="detail-row"><span class="detail-label">Customer</span><span>${esc(o.customer_name || o.customerName || "—")}</span></div>
  <div class="detail-row"><span class="detail-label">Phone</span><span>${esc(o.phone || "—")}</span></div>
  <div class="detail-row"><span class="detail-label">Email</span><span>${esc(o.email || "—")}</span></div>
  <div class="detail-row"><span class="detail-label">Date</span><span>${fmtDate(o.created_at || o.createdAt)}</span></div>
  <div class="detail-row"><span class="detail-label">Payment</span><span>${esc(o.payment_method || o.paymentMethod || "—")}</span></div>
  <div class="detail-row"><span class="detail-label">Delivery</span><span>${esc(o.delivery_type || o.deliveryType || "Standard")}</span></div>
  <div class="detail-row" style="grid-column:1/-1"><span class="detail-label">Delivery Address</span><span>${esc(o.address || "—")}</span></div>
  <div class="detail-row"><span class="detail-label">Notes</span><span>${esc(o.notes || "—")}</span></div>
  <div class="detail-row"><span class="detail-label">Total</span><strong>${formatCurrency(o.total_amount || o.totalAmount, o.currencyCode || o.currency_code)}</strong></div>
</div>
<hr style="margin:14px 0;">
<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
  <label style="font-size:12px;font-weight:600;color:#374151;">Update Status:</label>
  <select class="form-select" id="statusSelect" style="width:auto;padding:6px 10px;font-size:13px;">
    ${ORDER_STATUSES.map(
      (s) =>
        `<option value="${s.id}" ${s.id === statusId ? "selected" : ""}>${s.label}</option>`,
    ).join("")}
  </select>
  <button class="btn btn-primary btn-sm" id="saveStatusBtn">Save</button>
  ${
    o.admin_notes !== undefined
      ? `
  <div style="flex-basis:100%;margin-top:8px;">
    <label style="font-size:12px;font-weight:600;color:#374151;display:block;margin-bottom:4px;">Admin Notes</label>
    <textarea id="adminNotesInput" style="width:100%;padding:7px 9px;border:1.5px solid #d1d5db;border-radius:6px;font-size:13px;resize:vertical;min-height:60px;">${esc(o.admin_notes || "")}</textarea>
  </div>`
      : ""
  }
</div>`;

    panel.classList.add("open");
    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });

    // Close button
    panel
      .querySelector("#closeDetailBtn")
      .addEventListener("click", () => {
        panel.classList.remove("open");
      });
    
    // Save status button
    panel
      .querySelector("#saveStatusBtn")
      .addEventListener("click", async () => {
        const newStatusId = Number(
          panel.querySelector("#statusSelect").value,
        );
        const adminNotes =
          panel.querySelector("#adminNotesInput")?.value || "";
        
        try {
          const success = await useOrdersStore.getState().updateOrderStatus(
            o.id || o.orderId,
            newStatusId
          );
          
          if (success) {
            showToast("Order status updated!", "success");
            draw(); // Re-render the orders list
          }
        } catch (err) {
          showToast(err?.message || "Order update failed.", "error");
        }
      });
  }

  // Initial render
  draw();
}
