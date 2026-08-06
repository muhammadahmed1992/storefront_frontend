import type { OrderStatus } from "@/lib/home-data";

/** Status → text color, shared by the orders dropdown and account pages. */
export const orderStatusClasses: Record<OrderStatus, string> = {
  Delivered: "text-green-600",
  "In transit": "text-orange-600",
  Processing: "text-secondary",
};
