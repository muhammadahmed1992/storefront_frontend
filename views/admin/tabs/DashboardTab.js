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
  <div class="stat-card">
    <div class="stat-card-icon" style="background:#dbeafe;">${ICON.orders}</div>
    <div class="stat-card-val">${orders.length}</div>
    <div class="stat-card-label">Total Orders</div>
    <div class="stat-card-sub text-blue">${todayOrds} today</div>
  </div>
  <div class="stat-card">
    <div class="stat-card-icon" style="background:#d1fae5;">${ICON.products.replace('stroke="currentColor"', 'stroke="#059669"')}</div>
    <div class="stat-card-val">${formatCurrency(totalRev)}</div>
    <div class="stat-card-label">Gross Revenue</div>
    <div class="stat-card-sub" style="color:#059669;">from ${completedCnt} delivered orders</div>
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
    <div class="admin-card-head"><span class="admin-card-title">Sales Chart</span><span style="font-size:11px;color:#9ca3af;">Delivered orders · last 6 months</span></div>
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
              <td class="right">${formatCurrency(o.total_amount || o.totalAmount, o.currencyCode || o.currency_code)}</td>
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
