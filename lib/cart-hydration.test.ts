import { describe, expect, it } from "vitest";
import { isCartHydrating, isCartReady } from "@/lib/cart-hydration";

describe("isCartHydrating", () => {
  it("treats idle/loading with no lines as hydrating", () => {
    expect(isCartHydrating("loading", 0)).toBe(true);
    expect(isCartHydrating("idle", 0)).toBe(true);
  });

  it("does not show empty state while lines are already present", () => {
    expect(isCartHydrating("loading", 2)).toBe(false);
  });

  it("allows empty state after hydration completes", () => {
    expect(isCartHydrating("succeeded", 0)).toBe(false);
    expect(isCartHydrating("failed", 0)).toBe(false);
  });
});

describe("isCartReady", () => {
  it("is ready after succeeded or failed hydration", () => {
    expect(isCartReady("succeeded")).toBe(true);
    expect(isCartReady("failed")).toBe(true);
    expect(isCartReady("loading")).toBe(false);
  });
});
