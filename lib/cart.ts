import type { OrderItemInput, OrderPreviewLineItem } from "@/lib/api-types";
import type { CartLine } from "@/store/slices/cartSlice";

/** Stable cart line key — one row per product + variant. */
export function cartLineKey(
  productId: number,
  variantId?: number | null
): string {
  return variantId != null ? `${productId}-${variantId}` : String(productId);
}

export function cartLinesToOrderItems(lines: CartLine[]): OrderItemInput[] {
  return lines
    .filter((line) => line.productId != null)
    .map((line) => ({
      productId: line.productId as number,
      variantId: line.variantId,
      quantity: line.quantity,
    }));
}

export function findPreviewLineItem(
  line: CartLine,
  lineItems: OrderPreviewLineItem[] | undefined
): OrderPreviewLineItem | undefined {
  if (!lineItems?.length || line.productId == null) return undefined;

  const variantId = line.variantId;
  return (
    lineItems.find(
      (item) =>
        item.productId === line.productId &&
        (variantId == null || item.variantId === variantId)
    ) ??
    lineItems.find((item) => item.productId === line.productId)
  );
}
