import { describe, expect, it } from "vitest";
import {
  buildCreateOrderPayload,
  getCampaignDiscountLabel,
  getPromoDiscountLabel,
  shouldShowCampaignDiscount,
  shouldShowPromoDiscount,
} from "@/lib/order-pricing";
import type { OrderPreview } from "@/lib/api-types";

const basePreview: OrderPreview = {
  subtotal: 10000,
  campaignDiscount: 0,
  promoDiscount: 0,
  shipping: 0,
  total: 10000,
  appliedPromoCode: null,
  appliedCampaignTitle: null,
  appliedCampaignCode: null,
  discountSource: "none",
  lineItems: [],
  discount: 0,
  deliveryFee: 0,
};

describe("order pricing labels", () => {
  it("shows separate campaign and promo discount rows when present", () => {
    const preview: OrderPreview = {
      ...basePreview,
      campaignDiscount: 1000,
      promoDiscount: 500,
      appliedCampaignTitle: "Summer Sale",
      appliedPromoCode: "SAVE10",
      discount: 1500,
      total: 8500,
    };

    expect(shouldShowCampaignDiscount(preview)).toBe(true);
    expect(shouldShowPromoDiscount(preview)).toBe(true);
    expect(getCampaignDiscountLabel(preview)).toBe(
      "Campaign discount (Summer Sale)"
    );
    expect(getPromoDiscountLabel(preview)).toBe("Promo discount (SAVE10)");
  });

  it("hides zero discount rows", () => {
    expect(shouldShowCampaignDiscount(basePreview)).toBe(false);
    expect(shouldShowPromoDiscount(basePreview)).toBe(false);
  });
});

describe("buildCreateOrderPayload", () => {
  it("matches the backend order creation contract", () => {
    expect(
      buildCreateOrderPayload({
        items: [{ productId: 1, variantId: 10, quantity: 2 }],
        promoCode: " SAVE10 ",
        deliveryType: "express",
        phone: "03001234567",
        address: "123 Main Street",
        city: "Lahore",
        expectedTotal: 8500,
      })
    ).toEqual({
      items: [{ productId: 1, variantId: 10, quantity: 2 }],
      promoCode: "SAVE10",
      deliveryType: "express",
      phone: "03001234567",
      address: "123 Main Street",
      city: "Lahore",
      country: undefined,
      postalCode: undefined,
      notes: undefined,
      paymentMethod: "cod",
      expectedTotal: 8500,
    });
  });
});
