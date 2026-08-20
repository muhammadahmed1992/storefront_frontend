import type { OrderPreview } from "@/lib/api-types";

export function getCampaignDiscountLabel(preview: OrderPreview): string {
  if (preview.appliedCampaignTitle) {
    return `Campaign discount (${preview.appliedCampaignTitle})`;
  }
  if (preview.appliedCampaignCode) {
    return `Campaign discount (${preview.appliedCampaignCode})`;
  }
  return "Campaign discount";
}

export function getPromoDiscountLabel(preview: OrderPreview): string {
  if (preview.appliedPromoCode) {
    return `Promo discount (${preview.appliedPromoCode})`;
  }
  return "Promo discount";
}

export function shouldShowCampaignDiscount(preview: OrderPreview): boolean {
  return preview.campaignDiscount > 0;
}

export function shouldShowPromoDiscount(preview: OrderPreview): boolean {
  return preview.promoDiscount > 0;
}

/** Build POST /orders payload from cart + checkout form + preview total. */
export function buildCreateOrderPayload(input: {
  items: Array<{ productId: number; variantId?: number; quantity: number }>;
  promoCode?: string | null;
  deliveryType?: string;
  phone: string;
  address: string;
  city?: string;
  country?: string;
  postalCode?: string;
  notes?: string;
  expectedTotal: number;
}) {
  return {
    items: input.items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
    })),
    promoCode: input.promoCode?.trim() || undefined,
    deliveryType: input.deliveryType,
    phone: input.phone,
    address: input.address,
    city: input.city,
    country: input.country,
    postalCode: input.postalCode,
    notes: input.notes,
    paymentMethod: "cod" as const,
    expectedTotal: input.expectedTotal,
  };
}
