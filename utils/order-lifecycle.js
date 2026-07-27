/**
 * Order status IDs and labels — must match:
 * - seed-initial-data.sql (order_status table)
 * - storefront_backend/src/common/utils/order-lifecycle.ts
 */

/** Seeded order_status.id values used in the admin workflow. */
export const ORDER_STATUS_IDS = {
  PENDING: 1,
  PROCESSING: 2,
  SHIPPED: 3,
  DELIVERED: 4,
  CANCELLED: 5,
};

/** DB order_status.status string values for the admin workflow. */
export const ORDER_STATUS_LABELS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
};

/** Revenue is derived only from delivered orders (status_id = 4). */
export const REVENUE_ELIGIBLE_STATUS_ID = ORDER_STATUS_IDS.DELIVERED;

/** @deprecated Use REVENUE_ELIGIBLE_STATUS_ID */
export const COMPLETED_ORDER_STATUS_ID = REVENUE_ELIGIBLE_STATUS_ID;

/** Statuses exposed in admin filters and status updates. */
export const ORDER_STATUSES = [
  { id: ORDER_STATUS_IDS.PENDING, value: ORDER_STATUS_LABELS.PENDING, label: 'Pending', color: 'orange' },
  { id: ORDER_STATUS_IDS.PROCESSING, value: ORDER_STATUS_LABELS.PROCESSING, label: 'Processing', color: 'blue' },
  { id: ORDER_STATUS_IDS.SHIPPED, value: ORDER_STATUS_LABELS.SHIPPED, label: 'Shipped', color: 'neutral' },
  { id: ORDER_STATUS_IDS.DELIVERED, value: ORDER_STATUS_LABELS.DELIVERED, label: 'Delivered', color: 'green' },
  { id: ORDER_STATUS_IDS.CANCELLED, value: ORDER_STATUS_LABELS.CANCELLED, label: 'Cancelled', color: 'red' },
];

/** Lookup map: filter value → status_id */
export const ORDER_STATUS_VALUE_TO_ID = Object.fromEntries(
  ORDER_STATUSES.map((s) => [s.value, s.id]),
);

export function getOrderStatusById(statusId) {
  return ORDER_STATUSES.find((s) => s.id === Number(statusId));
}

export function getOrderStatusByValue(value) {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return undefined;
  return ORDER_STATUSES.find((s) => s.value === normalized);
}

export function isDeliveredOrder(order) {
  const statusId = Number(order?.status_id ?? order?.statusId ?? 0);
  const status = String(order?.status ?? order?.status_label ?? '').toLowerCase();
  return statusId === REVENUE_ELIGIBLE_STATUS_ID || status === ORDER_STATUS_LABELS.DELIVERED;
}
