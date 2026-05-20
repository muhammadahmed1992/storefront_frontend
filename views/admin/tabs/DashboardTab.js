/**
 * Dashboard Tab Component
 * Displays overview statistics, sales chart, and recent orders
 */

import { ICON } from '../config/icons.js';
import { esc, fmt } from '../utils/helpers.js';

/**
 * Render dashboard tab
 * @param {HTMLElement} el - Container element
 * @param {Object} stores - Zustand stores
 * @param {Function} setTab - Function to switch tabs
 */
export function renderDashboard(el, stores, setTab) {
  const { ordersStore, productsStore, catalogStore } = stores;
  
  // Get data from stores
  const orders = ordersStore.orders;
  const products = productsStore.products;
  const categories = catalogStore.categories;
  
  // Calculate statistics
  const totalRev = orders.reduce(
    (s, o) => s + Number(o.total_amount || o.totalAmount || 0),
    0,
  );
  const pendingCnt = orders.filter(
    (o) => (o.status_id || o.statusId || 1) <= 1,
  ).length;
  const todayOrds = orders.filter((o) => {
    const d = new Date(o.created_at || o.createdAt || 0);
    return d.toDateString() === new Date().toDateString();
  }).length;

  // Render HTML
  el.innerHTML = `
<div class="admin-stats">
  <div class="stat-card">
    <div class="stat-card-icon" style="background:#dbeafe;">${ICON.orders}</div>
    <div class="stat-card-val">${orders.length}</div>
    <div class="stat-card-label">Total Orders</div>
    <div class="stat-card-sub text-blue">${todayOrds} today</div>
  </div>
  <div class="stat-card">
    <div class="stat-card-icon" style="background:#d1fae5;">${ICON.products.replace('stroke="currentColor"', 'stroke="#059669"')}</div>
    <div class="stat-card-val">PKR ${fmt(totalRev)}</div>
    <div class="stat-card-label">Gross Revenue</div>
    <div class="stat-card-sub" style="color:#059669;">from all orders</div>
  </div>
  <div class="stat-card">
    <div class="stat-card-icon" style="background:#fef9c3;">${ICON.orders.replace('stroke="currentColor"', 'stroke="#d97706"')}</div>
    <div class="stat-card-val">${pendingCnt}</div>
    <div class="stat-card-label">Pending Orders</div>
    <div class="stat-card-sub" style="color:#d97706;">needs attention</div>
  </div>
  <div class="stat-card">
    <div class="stat-card-icon" style="background:#ede9fe;">${ICON.products.replace('stroke="currentColor"', 'stroke="#7c3aed"')}</div>
    <div class="stat-card-val">${products.length}</div>
    <div class="stat-card-label">Products</div>
    <div class="stat-card-sub" style="color:#7c3aed;">${categories.length} categories</div>
  </div>
</div>

<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
  <div class="admin-card">
    <div class="admin-card-head"><span class="admin-card-title">Sales Chart</span><span style="font-size:11px;color:#9ca3af;">Last 6 months</span></div>
    <div style="padding:16px;"><canvas id="adminSalesChart" height="180"></canvas></div>
  </div>
  <div class="admin-card">
    <div class="admin-card-head"><span class="admin-card-title">Recent Orders</span>
      <button class="btn btn-primary-subtle btn-sm" id="viewAllOrdersBtn">View all</button>
    </div>
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr><th>Order #</th><th>Customer</th><th>Status</th><th class="right">Total</th></tr></thead>
        <tbody>
          ${
            orders
              .slice(0, 6)
              .map(
                (o) => `
            <tr>
              <td style="font-weight:600;color:#0d6efd;">${esc(o.order_number || o.orderId || "—")}</td>
              <td>${esc(o.customer_name || o.customerName || "—")}</td>
              <td>${statusBadge(o.status_id || o.statusId, o.status)}</td>
              <td class="right">PKR ${fmt(o.total_amount || o.totalAmount)}</td>
            </tr>
          `,
              )
              .join("") ||
            `<tr><td colspan="4" style="text-align:center;color:#9ca3af;padding:20px;">No orders yet</td></tr>`
          }
        </tbody>
      </table>
    </div>
  </div>
</div>`;

  // Attach event listeners
  el.querySelector("#viewAllOrdersBtn")?.addEventListener("click", () =>
    setTab("orders"),
  );

  // Initialize Chart.js
  initSalesChart(el);
}

/**
 * Generate status badge HTML
 * @param {number} statusId - Status ID
 * @param {string} statusName - Status name
 * @returns {string} Badge HTML
 */
function statusBadge(statusId, statusName) {
  const id = Number(statusId || 0);
  let cls = "badge-neutral";
  if (id === 1) cls = "badge-orange";
  else if (id === 2) cls = "badge-blue";
  else if (id === 3) cls = "badge-green";
  else if (id === 4) cls = "badge-red";
  return `<span class="badge ${cls}">${esc(statusName || "Unknown")}</span>`;
}

/**
 * Initialize sales chart with Chart.js
 * @param {HTMLElement} el - Container element
 */
async function initSalesChart(el) {
  // Load Chart.js if not already loaded
  if (typeof Chart === "undefined") {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js";
    document.head.appendChild(script);
    await new Promise((resolve) => {
      script.onload = resolve;
    });
  }

  // Get canvas element
  const ctx = el.querySelector("#adminSalesChart");
  if (!ctx) return;

  // Create chart
  new Chart(ctx, {
    type: "line",
    data: {
      labels: ["Nov", "Dec", "Jan", "Feb", "Mar", "Apr"],
      datasets: [
        {
          label: "Revenue (PKR)",
          data: [42000, 58000, 51000, 73000, 65000, 89000],
          borderColor: "#0d6efd",
          backgroundColor: "rgba(13,110,253,.08)",
          borderWidth: 2,
          pointRadius: 4,
          fill: true,
          tension: 0.35,
        },
      ],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true } },
    },
  });
}
