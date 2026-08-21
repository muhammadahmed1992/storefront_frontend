/** Backend order_status.status values from seed data. */
export const ORDER_STATUS = {
  PENDING: "pending",
  PROCESSING: "processing",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

export type OrderStatusGroup = "active" | "completed" | "cancelled";

const ACTIVE_STATUSES: OrderStatus[] = [
  ORDER_STATUS.PENDING,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.SHIPPED,
];

export function normalizeOrderStatus(status: string | null | undefined): OrderStatus | null {
  const value = String(status ?? "").trim().toLowerCase();
  return (Object.values(ORDER_STATUS) as string[]).includes(value)
    ? (value as OrderStatus)
    : null;
}

export function getOrderStatusGroup(
  status: string | null | undefined
): OrderStatusGroup | null {
  const normalized = normalizeOrderStatus(status);
  if (!normalized) return null;
  if (normalized === ORDER_STATUS.CANCELLED) return "cancelled";
  if (normalized === ORDER_STATUS.DELIVERED) return "completed";
  if (ACTIVE_STATUSES.includes(normalized)) return "active";
  return null;
}

export function getOrderStatusLabel(status: string | null | undefined): string {
  const normalized = normalizeOrderStatus(status);
  if (!normalized) return "Unknown";
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

export function getOrderStatusGroupLabel(group: OrderStatusGroup): string {
  switch (group) {
    case "active":
      return "Current orders";
    case "completed":
      return "Completed orders";
    case "cancelled":
      return "Cancelled orders";
  }
}

export function getOrderStatusVariant(
  status: string | null | undefined
): "default" | "primary" | "success" | "warning" | "danger" {
  const normalized = normalizeOrderStatus(status);
  if (!normalized) return "default";
  switch (normalized) {
    case ORDER_STATUS.PENDING:
      return "warning";
    case ORDER_STATUS.PROCESSING:
      return "primary";
    case ORDER_STATUS.SHIPPED:
      return "primary";
    case ORDER_STATUS.DELIVERED:
      return "success";
    case ORDER_STATUS.CANCELLED:
      return "danger";
    default:
      return "default";
  }
}
