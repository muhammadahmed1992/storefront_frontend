import type { OrderPreview, OrderPreviewLineItem } from "@/lib/api-types";

export interface OrderLineItem {
  id?: number;
  productId: number;
  variantId: number;
  quantity: number;
  unitPrice: number;
  productName: string;
  sku: string;
}

export interface OrderDetail {
  id: number;
  orderNumber: string;
  status: string;
  totalAmount: number;
  currencyCode: string;
  discountAmount: number;
  discountSource: "promo" | "campaign" | "none";
  appliedPromoCode: string | null;
  appliedCampaignTitle: string | null;
  appliedCampaignCode: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  postalCode: string | null;
  notes: string | null;
  items: OrderLineItem[];
  createdAt?: string | null;
}

/** Summary row from GET /orders/mine. */
export interface OrderListItem {
  id: number;
  orderNumber: string;
  status: string;
  totalAmount: number;
  currencyCode: string;
  createdAt: string | null;
  itemCount: number;
}

export function normalizeOrderListItem(raw: Record<string, unknown>): OrderListItem {
  return {
    id: Number(raw.id),
    orderNumber: String(raw.orderNumber ?? raw.order_number ?? raw.id),
    status: String(raw.status ?? "pending"),
    totalAmount: Number(raw.totalAmount ?? raw.total_amount ?? 0),
    currencyCode: String(raw.currencyCode ?? raw.currency_code ?? "PKR"),
    createdAt:
      (raw.createdAt as string | null | undefined) ??
      (raw.created_at as string | null | undefined) ??
      null,
    itemCount: Number(raw.itemCount ?? raw.item_count ?? 0),
  };
}

function normalizeOrderLineItem(raw: Record<string, unknown>): OrderLineItem {
  return {
    id: raw.id != null ? Number(raw.id) : undefined,
    productId: Number(raw.productId ?? raw.product_id),
    variantId: Number(raw.variantId ?? raw.variant_id),
    quantity: Number(raw.quantity),
    unitPrice: Number(raw.unitPrice ?? raw.unit_price ?? 0),
    productName: String(raw.productName ?? raw.product_name ?? ""),
    sku: String(raw.sku ?? ""),
  };
}

export function normalizeOrderDetail(raw: Record<string, unknown>): OrderDetail {
  const itemsRaw = Array.isArray(raw.items) ? raw.items : [];

  return {
    id: Number(raw.id),
    orderNumber: String(raw.orderNumber ?? raw.order_number ?? raw.id),
    status: String(raw.status ?? "pending"),
    totalAmount: Number(raw.totalAmount ?? raw.total_amount ?? 0),
    currencyCode: String(raw.currencyCode ?? raw.currency_code ?? "PKR"),
    discountAmount: Number(raw.discountAmount ?? raw.discount_amount ?? 0),
    discountSource:
      (raw.discountSource as OrderDetail["discountSource"]) ??
      (raw.discount_source as OrderDetail["discountSource"]) ??
      "none",
    appliedPromoCode:
      (raw.appliedPromoCode as string | null | undefined) ??
      (raw.applied_promo_code as string | null | undefined) ??
      null,
    appliedCampaignTitle:
      (raw.appliedCampaignTitle as string | null | undefined) ??
      (raw.applied_campaign_title as string | null | undefined) ??
      null,
    appliedCampaignCode:
      (raw.appliedCampaignCode as string | null | undefined) ??
      (raw.applied_campaign_code as string | null | undefined) ??
      null,
    phone:
      (raw.deliveryPhone as string | null | undefined) ??
      (raw.delivery_phone as string | null | undefined) ??
      (raw.phone as string | null | undefined) ??
      null,
    address:
      (raw.address as string | null | undefined) ??
      (raw.street as string | null | undefined) ??
      null,
    city: (raw.city as string | null | undefined) ?? null,
    country: (raw.country as string | null | undefined) ?? null,
    postalCode:
      (raw.postalCode as string | null | undefined) ??
      (raw.postal_code as string | null | undefined) ??
      null,
    notes: (raw.notes as string | null | undefined) ?? null,
    items: itemsRaw.map((item) =>
      normalizeOrderLineItem(item as Record<string, unknown>)
    ),
    createdAt:
      (raw.createdAt as string | null | undefined) ??
      (raw.created_at as string | null | undefined) ??
      null,
  };
}

export function orderSubtotal(order: OrderDetail): number {
  return order.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
}

export function orderDiscountLabel(order: OrderDetail): string {
  if (order.discountSource === "promo" && order.appliedPromoCode) {
    return `Promo discount (${order.appliedPromoCode})`;
  }
  if (order.discountSource === "campaign") {
    if (order.appliedCampaignTitle) {
      return `Campaign discount (${order.appliedCampaignTitle})`;
    }
    if (order.appliedCampaignCode) {
      return `Campaign discount (${order.appliedCampaignCode})`;
    }
    return "Campaign discount";
  }
  return "Discount";
}

/** Pricing snapshot saved at checkout for confirmation breakdown. */
export interface OrderConfirmationSnapshot {
  order: OrderDetail;
  pricing: OrderPreview;
}

export function orderLineItemsToPreviewLines(
  items: OrderLineItem[]
): OrderPreviewLineItem[] {
  return items.map((item) => ({
    productId: item.productId,
    variantId: item.variantId,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    referencePrice: item.unitPrice,
    productName: item.productName,
    sku: item.sku,
  }));
}

export function orderToPreviewPricing(order: OrderDetail): OrderPreview {
  const subtotal = orderSubtotal(order);
  const campaignDiscount =
    order.discountSource === "campaign" ? order.discountAmount : 0;
  const promoDiscount =
    order.discountSource === "promo" ? order.discountAmount : 0;

  return {
    subtotal,
    campaignDiscount,
    promoDiscount,
    shipping: 0,
    total: order.totalAmount,
    appliedPromoCode: order.appliedPromoCode,
    appliedCampaignTitle: order.appliedCampaignTitle,
    appliedCampaignCode: order.appliedCampaignCode,
    discountSource: order.discountSource,
    lineItems: orderLineItemsToPreviewLines(order.items),
    discount: order.discountAmount,
    deliveryFee: 0,
  };
}
