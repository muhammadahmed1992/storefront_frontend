/**
 * Dashboard Tab Component
 * Displays overview statistics, sales chart, and recent orders
 */

import { ICON } from '../config/icons.js';
import { esc, fmt, statusBadge } from '../utils/helpers.js';
import { formatCurrency } from '../../../utils/currency.js';
import { getTenantCurrency } from '../../../utils/tenant-currency.js';

let dashboardRenderGen = 0;
let salesChartInstance = null;

/**
 * Render dashboard tab
 * @param {HTMLElement} el - Container element
 * @param {Object} stores - Zustand stores
 * @param {Function} setTab - Function to switch tabs
 */
export async function renderDashboard(el, stores, setTab) {
  const renderGen = ++dashboardRenderGen;

  const { ordersStore, productsStore, catalogStore } = stores;
  const financialStats = ordersStore.financialStats;
  const orders = ordersStore.orders || [];
  const products = productsStore.products || [];
  const categories = catalogStore.categories || [];

  const totalRev = Number(
    financialStats?.grossRevenue ?? financialStats?.gross_revenue ?? 0,
  );
  const completedCnt = Number(
    financialStats?.completedOrderCount ?? financialStats?.completed_order_count ?? 0,
  );
  const pendingCnt = orders.filter(
    (o) => (o.status_id || o.statusId || 1) <= 1,
  ).length;
  const todayOrds = orders.filter((o) => {
    const d = new Date(o.created_at || o.createdAt || 0);
    return d.toDateString() === new Date().toDateString();
  }).length;

  el.innerHTML = `
<div class="admin-stats">
  <div class="stat-card stat-card--primary">
    <div class="stat-card-header">
      <div class="stat-card-icon" style="background:#dbeafe;color:#0d6efd;">${ICON.orders}</div>
      <div class="stat-card-badge">${todayOrds > 0 ? `+${todayOrds}` : '0'}</div>
    </div>
    <div class="stat-card-body">
      <div class="stat-card-val">${orders.length}</div>
      <div class="stat-card-label">Total Orders</div>
      <div class="stat-card-sub text-blue">${todayOrds} today</div>
    </div>
  </div>
  
  <div class="stat-card stat-card--success">
    <div class="stat-card-header">
      <div class="stat-card-icon" style="background:#d1fae5;color:#059669;">${ICON.products}</div>
    </div>
    <div class="stat-card-body">
      <div class="stat-card-val">${formatCurrency(totalRev)}</div>
      <div class="stat-card-label">Gross Revenue</div>
      <div class="stat-card-sub" style="color:#059669;">${completedCnt} delivered</div>
    </div>
  </div>
  
  <div class="stat-card stat-card--warning">
    <div class="stat-card-header">
      <div class="stat-card-icon" style="background:#fef9c3;color:#d97706;">${ICON.orders}</div>
      ${pendingCnt > 0 ? `<div class="stat-card-badge stat-card-badge--warning">${pendingCnt}</div>` : ''}
    </div>
    <div class="stat-card-body">
      <div class="stat-card-val">${pendingCnt}</div>
      <div class="stat-card-label">Pending Orders</div>
      <div class="stat-card-sub" style="color:#d97706;">${pendingCnt > 0 ? 'needs attention' : 'all clear'}</div>
    </div>
  </div>
  
  <div class="stat-card stat-card--purple">
    <div class="stat-card-header">
      <div class="stat-card-icon" style="background:#ede9fe;color:#7c3aed;">${ICON.products}</div>
    </div>
    <div class="stat-card-body">
      <div class="stat-card-val">${products.length}</div>
      <div class="stat-card-label">Products</div>
      <div class="stat-card-sub" style="color:#7c3aed;">${categories.length} categories</div>
    </div>
  </div>
</div>

<div class="dashboard-grid">
  <div class="admin-card admin-card--chart">
    <div class="admin-card-head">
      <div>
        <span class="admin-card-title">Sales Overview</span>
        <p class="admin-card-subtitle">Revenue from delivered orders · last 6 months</p>
      </div>
    </div>
    <div class="admin-card-body" style="padding:20px;">
      <canvas id="adminSalesChart" height="180"></canvas>
    </div>
  </div>
  
  <div class="admin-card admin-card--recent">
    <div class="admin-card-head">
      <span class="admin-card-title">Recent Orders</span>
      <button class="btn btn-primary-subtle btn-sm" id="viewAllOrdersBtn">${ICON.arrowRight} View all</button>
    </div>
    <div class="admin-table-wrap">
      <table class="admin-table admin-table--compact">
        <thead>
          <tr>
            <th>Order</th>
            <th>Customer</th>
            <th>Status</th>
            <th class="right">Total</th>
          </tr>
        </thead>
        <tbody>
          ${
            orders.length > 0
              ? orders
                  .slice(0, 6)
                  .map(
                    (o) => `
            <tr>
              <td><span class="order-number">${esc(o.order_number || o.orderId || "—")}</span></td>
              <td><span class="customer-name">${esc(o.customer_name || o.customerName || "—")}</span></td>
              <td>${statusBadge(o.status_id || o.statusId, o.status)}</td>
              <td class="right"><strong>${formatCurrency(o.total_amount || o.totalAmount, o.currencyCode || o.currency_code)}</strong></td>
            </tr>
          `,
                  )
                  .join("")
              : `<tr><td colspan="4" class="empty-state">
                  <div style="padding:32px;text-align:center;">
                    <div style="opacity:0.2;margin-bottom:12px;">
                      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <path d="M20.198 3H3.802C3.05 3 2.68 3 2.42 3.18C2.29 3.27 2.18 3.38 2.11 3.52C1.95 3.79 1.99 4.16 2.06 4.9C2.19 6.13 2.25 6.74 2.58 7.18C2.74 7.4 2.95 7.59 3.18 7.72C3.66 8 4.29 8 5.54 8H18.46C19.71 8 20.34 8 20.82 7.72C21.05 7.59 21.26 7.4 21.42 7.18C21.75 6.74 21.81 6.13 21.94 4.9C22.01 4.16 22.05 3.79 21.89 3.52C21.82 3.38 21.71 3.27 21.58 3.18C21.32 3 20.95 3 20.2 3Z"/>
                        <path d="M3 8L3 13.04C3 16.79 3 18.67 4.17 19.83C5.34 21 7.23 21 11 21H13C16.77 21 18.66 21 19.83 19.83C21 18.67 21 16.79 21 13.04V8"/>
                        <path d="M10 11H14"/>
                      </svg>
                    </div>
                    <p style="color:#9ca3af;margin:0;">No orders yet</p>
                  </div>
                </td></tr>`
          }
        </tbody>
      </table>
    </div>
  </div>
</div>`;

  el.querySelector("#viewAllOrdersBtn")?.addEventListener("click", () =>
    setTab("orders"),
  );

  if (renderGen !== dashboardRenderGen) return;

  await initSalesChart(el, financialStats?.revenueByMonth || []);
}

/**
 * Initialize sales chart with Chart.js
 * @param {HTMLElement} el - Container element
 * @param {Array} revenueByMonth - Derived monthly revenue from API
 */
async function initSalesChart(el, revenueByMonth) {
  if (typeof Chart === "undefined") {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js";
    document.head.appendChild(script);
    await new Promise((resolve) => {
      script.onload = resolve;
    });
  }

  const ctx = el.querySelector("#adminSalesChart");
  if (!ctx) return;

  if (salesChartInstance) {
    salesChartInstance.destroy();
    salesChartInstance = null;
  }

  const labels = revenueByMonth.map((row) => row.label || row.monthKey || "");
  const data = revenueByMonth.map((row) => Number(row.revenue || 0));

  salesChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels.length ? labels : ["No delivered orders yet"],
      datasets: [
        {
          label: `Revenue (${getTenantCurrency()})`,
          data: labels.length ? data : [0],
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
