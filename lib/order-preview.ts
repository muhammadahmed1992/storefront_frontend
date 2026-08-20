import type { OrderPreview, OrderPreviewLineItem } from "@/lib/api-types";

function normalizeLineItem(raw: Record<string, unknown>): OrderPreviewLineItem {
  return {
    productId: Number(raw.productId ?? raw.product_id),
    variantId: Number(raw.variantId ?? raw.variant_id),
    quantity: Number(raw.quantity ?? 0),
    unitPrice: Number(raw.unitPrice ?? raw.unit_price ?? 0),
    referencePrice: Number(raw.referencePrice ?? raw.reference_price ?? 0),
    productName: String(raw.productName ?? raw.product_name ?? ""),
    sku: String(raw.sku ?? ""),
  };
}

/** Normalizes POST /orders/preview into the storefront OrderPreview shape. */
export function normalizeOrderPreview(
  raw: Record<string, unknown>
): OrderPreview {
  const campaignDiscount = Number(raw.campaignDiscount ?? 0);
  const promoDiscount = Number(raw.promoDiscount ?? 0);
  const shipping = Number(raw.shipping ?? raw.deliveryFee ?? 0);
  const subtotal = Number(raw.subtotal ?? 0);
  const total = Number(raw.total ?? 0);

  const lineItems = Array.isArray(raw.lineItems)
    ? raw.lineItems.map((item) =>
        normalizeLineItem(item as Record<string, unknown>)
      )
    : [];

  return {
    subtotal,
    campaignDiscount,
    promoDiscount,
    shipping,
    total,
    appliedPromoCode:
      (raw.appliedPromoCode as string | null | undefined) ?? null,
    appliedCampaignTitle:
      (raw.appliedCampaignTitle as string | null | undefined) ?? null,
    appliedCampaignCode:
      (raw.appliedCampaignCode as string | null | undefined) ?? null,
    discountSource:
      (raw.discountSource as OrderPreview["discountSource"]) ?? "none",
    lineItems,
    discount: campaignDiscount + promoDiscount,
    deliveryFee: shipping,
  };
}
