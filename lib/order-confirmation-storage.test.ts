import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderConfirmationSnapshot } from "@/lib/order-detail";
import {
  ORDER_CONFIRMATION_STORAGE_KEY,
  readOrderConfirmation,
  saveOrderConfirmation,
} from "@/lib/order-confirmation-storage";

const storage = new Map<string, string>();

const snapshot: OrderConfirmationSnapshot = {
  order: {
    id: 1,
    orderNumber: "ORD-ABC",
    status: "pending",
    totalAmount: 9000,
    currencyCode: "PKR",
    discountAmount: 1000,
    discountSource: "campaign",
    appliedPromoCode: null,
    appliedCampaignTitle: "Summer Sale",
    appliedCampaignCode: "SUMMER",
    phone: "03001234567",
    address: "123 Main Street",
    city: "Lahore",
    country: "PK",
    postalCode: null,
    notes: null,
    items: [],
  },
  pricing: {
    subtotal: 10000,
    campaignDiscount: 1000,
    promoDiscount: 0,
    shipping: 0,
    total: 9000,
    appliedPromoCode: null,
    appliedCampaignTitle: "Summer Sale",
    appliedCampaignCode: "SUMMER",
    discountSource: "campaign",
    lineItems: [],
    discount: 1000,
    deliveryFee: 0,
  },
};

beforeEach(() => {
  storage.clear();
  vi.stubGlobal("window", {
    sessionStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
    },
  });
});

describe("order confirmation storage", () => {
  it("persists and reads confirmation snapshots by order number", () => {
    saveOrderConfirmation(snapshot);
    expect(readOrderConfirmation("ORD-ABC")).toEqual(snapshot);
  });

  it("returns null for mismatched order numbers", () => {
    saveOrderConfirmation(snapshot);
    expect(readOrderConfirmation("ORD-OTHER")).toBeNull();
  });

  it("reads confirmation snapshots by numeric order id", () => {
    saveOrderConfirmation(snapshot);
    expect(readOrderConfirmation("1")).toEqual(snapshot);
  });

  it("returns null for malformed storage", () => {
    storage.set(ORDER_CONFIRMATION_STORAGE_KEY, "{bad-json");
    expect(readOrderConfirmation("ORD-ABC")).toBeNull();
  });
});
