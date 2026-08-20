import type {
  CartItemResponse,
  OrderItemInput,
  OrderPreviewLineItem,
} from "@/lib/api-types";
import { resolveMediaUrl } from "@/lib/media";
import type { CartLine } from "@/store/slices/cartSlice";

/** Stable cart line key — one row per product + variant (guest carts). */
export function cartLineKey(
  productId: number,
  variantId?: number | null
): string {
  return variantId != null ? `${productId}-${variantId}` : String(productId);
}

export function cartItemToLine(item: CartItemResponse): CartLine {
  return {
    id: String(item.id),
    cartItemId: item.id,
    productId: item.productId,
    variantId: item.variantId,
    sku: item.variant.sku,
    name: item.product.name,
    price: "",
    image: resolveMediaUrl(item.image),
    quantity: item.quantity,
    productSlug: item.product.slug ?? undefined,
    brandSlug: item.product.brandSlug ?? undefined,
  };
}

export function cartResponseToLines(
  items: CartItemResponse[]
): Record<string, CartLine> {
  return Object.fromEntries(items.map((item) => [String(item.id), cartItemToLine(item)]));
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
