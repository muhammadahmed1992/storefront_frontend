import type { OrderConfirmationSnapshot } from "@/lib/order-detail";

export const ORDER_CONFIRMATION_STORAGE_KEY = "pharmaceries_order_confirmation";

export function saveOrderConfirmation(snapshot: OrderConfirmationSnapshot): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(
      ORDER_CONFIRMATION_STORAGE_KEY,
      JSON.stringify(snapshot)
    );
  } catch {
    // Ignore storage errors — confirmation can still show the order reference.
  }
}

export function readOrderConfirmation(
  orderNumber: string
): OrderConfirmationSnapshot | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(ORDER_CONFIRMATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OrderConfirmationSnapshot;
    const reference = orderNumber.trim();
    const matchesNumber = parsed.order.orderNumber === reference;
    const matchesId = String(parsed.order.id) === reference;
    if (!matchesNumber && !matchesId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearOrderConfirmation(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(ORDER_CONFIRMATION_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
