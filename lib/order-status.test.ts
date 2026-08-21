import { describe, expect, it } from "vitest";
import {
  getOrderStatusGroup,
  getOrderStatusLabel,
  ORDER_STATUS,
} from "@/lib/order-status";
import { normalizeOrderListItem } from "@/lib/order-detail";

describe("order status classification", () => {
  it("groups active statuses", () => {
    expect(getOrderStatusGroup(ORDER_STATUS.PENDING)).toBe("active");
    expect(getOrderStatusGroup(ORDER_STATUS.PROCESSING)).toBe("active");
    expect(getOrderStatusGroup(ORDER_STATUS.SHIPPED)).toBe("active");
  });

  it("groups completed and cancelled statuses", () => {
    expect(getOrderStatusGroup(ORDER_STATUS.DELIVERED)).toBe("completed");
    expect(getOrderStatusGroup(ORDER_STATUS.CANCELLED)).toBe("cancelled");
  });

  it("labels unknown statuses safely", () => {
    expect(getOrderStatusLabel("processing")).toBe("Processing");
    expect(getOrderStatusLabel("unknown-status")).toBe("Unknown");
  });
});

describe("normalizeOrderListItem", () => {
  it("maps snake_case and camelCase list rows", () => {
    expect(
      normalizeOrderListItem({
        id: 5,
        order_number: "ORD-1005",
        total_amount: 1200,
        currency_code: "PKR",
        status: "shipped",
        created_at: "2026-01-15T10:00:00.000Z",
        item_count: 3,
      })
    ).toEqual({
      id: 5,
      orderNumber: "ORD-1005",
      status: "shipped",
      totalAmount: 1200,
      currencyCode: "PKR",
      createdAt: "2026-01-15T10:00:00.000Z",
      itemCount: 3,
    });
  });
});
