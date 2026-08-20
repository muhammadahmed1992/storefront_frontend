import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  GUEST_CART_STORAGE_KEY,
  clearGuestCart,
  guestEntryToLine,
  guestEntriesToLines,
  mergeGuestLinesIntoBackend,
  normalizeGuestCartEntry,
  readGuestCart,
  shouldMergeGuestCart,
  writeGuestCart,
} from "@/lib/guest-cart";
import type { CartLine } from "@/store/slices/cartSlice";

const storage = new Map<string, string>();

beforeEach(() => {
  storage.clear();
  vi.stubGlobal("window", {
    localStorage: {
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

describe("normalizeGuestCartEntry", () => {
  it("accepts valid entries", () => {
    expect(
      normalizeGuestCartEntry({
        productId: 1,
        variantId: 10,
        quantity: 2,
        name: "Product",
        image: "/img.jpg",
        sku: "SKU-1",
      })
    ).toEqual({
      productId: 1,
      variantId: 10,
      quantity: 2,
      name: "Product",
      image: "/img.jpg",
      sku: "SKU-1",
    });
  });

  it("rejects invalid or malformed entries", () => {
    expect(normalizeGuestCartEntry(null)).toBeNull();
    expect(normalizeGuestCartEntry({ productId: 0, quantity: 1, name: "x", image: "y" })).toBeNull();
    expect(normalizeGuestCartEntry({ productId: 1, quantity: 0, name: "x", image: "y" })).toBeNull();
    expect(normalizeGuestCartEntry({ productId: 1, quantity: 1, name: "", image: "y" })).toBeNull();
    expect(normalizeGuestCartEntry("not-an-object")).toBeNull();
  });
});

describe("readGuestCart", () => {
  it("reads persisted guest cart lines", () => {
    storage.set(
      GUEST_CART_STORAGE_KEY,
      JSON.stringify([
        {
          productId: 5,
          variantId: 50,
          quantity: 3,
          name: "Vitamin C",
          image: "/vitamin.jpg",
        },
      ])
    );

    const lines = readGuestCart();
    expect(Object.keys(lines)).toHaveLength(1);
    expect(lines["5-50"]).toMatchObject({
      productId: 5,
      variantId: 50,
      quantity: 3,
      name: "Vitamin C",
    });
  });

  it("returns empty cart for malformed storage without throwing", () => {
    storage.set(GUEST_CART_STORAGE_KEY, "{not-json");
    expect(readGuestCart()).toEqual({});

    storage.set(GUEST_CART_STORAGE_KEY, JSON.stringify([{ bad: true }]));
    expect(readGuestCart()).toEqual({});
  });
});

describe("writeGuestCart and clearGuestCart", () => {
  it("persists valid guest lines and clears empty carts", () => {
    const line: CartLine = guestEntryToLine({
      productId: 2,
      variantId: 20,
      quantity: 1,
      name: "Omega",
      image: "/omega.jpg",
    });

    writeGuestCart({ [line.id]: line });
    expect(storage.has(GUEST_CART_STORAGE_KEY)).toBe(true);

    clearGuestCart();
    expect(storage.has(GUEST_CART_STORAGE_KEY)).toBe(false);
  });

  it("clears storage when all lines are removed", () => {
    writeGuestCart({});
    expect(storage.has(GUEST_CART_STORAGE_KEY)).toBe(false);
  });
});

describe("shouldMergeGuestCart", () => {
  it("merges only when authenticated and guest storage has items", () => {
    const lines = guestEntriesToLines([
      {
        productId: 1,
        quantity: 1,
        name: "A",
        image: "/a.jpg",
      },
    ]);

    expect(shouldMergeGuestCart(false, lines)).toBe(false);
    expect(shouldMergeGuestCart(true, {})).toBe(false);
    expect(shouldMergeGuestCart(true, lines)).toBe(true);
  });
});

describe("mergeGuestLinesIntoBackend", () => {
  it("clears guest storage path when all items merge successfully", async () => {
    const lines = guestEntriesToLines([
      {
        productId: 1,
        variantId: 10,
        quantity: 2,
        name: "A",
        image: "/a.jpg",
      },
      {
        productId: 2,
        quantity: 1,
        name: "B",
        image: "/b.jpg",
      },
    ]);

    const calls: Array<{ productId: number; variantId?: number; quantity: number }> =
      [];
    const failed = await mergeGuestLinesIntoBackend(lines, async (item) => {
      calls.push(item);
    });

    expect(failed).toEqual({});
    expect(calls).toHaveLength(2);
    expect(calls).toEqual(
      expect.arrayContaining([
        { productId: 1, variantId: 10, quantity: 2 },
        { productId: 2, quantity: 1, variantId: undefined },
      ])
    );
  });

  it("returns failed lines for backend merge errors", async () => {
    const lines = guestEntriesToLines([
      {
        productId: 1,
        quantity: 1,
        name: "OK",
        image: "/ok.jpg",
      },
      {
        productId: 2,
        quantity: 1,
        name: "Fail",
        image: "/fail.jpg",
      },
    ]);

    const failed = await mergeGuestLinesIntoBackend(lines, async (item) => {
      if (item.productId === 2) {
        throw new Error("Unavailable");
      }
    });

    expect(Object.keys(failed)).toHaveLength(1);
    expect(failed["2"]).toMatchObject({ productId: 2, quantity: 1 });
  });
});

describe("authenticated refresh behavior", () => {
  it("does not merge when guest storage is empty", () => {
    expect(shouldMergeGuestCart(true, readGuestCart())).toBe(false);
  });
});
