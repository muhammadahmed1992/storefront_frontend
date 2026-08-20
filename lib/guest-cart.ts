import { cartLineKey } from "@/lib/cart";
import type { CartLine } from "@/store/slices/cartSlice";

/** Single localStorage key for guest cart persistence. */
export const GUEST_CART_STORAGE_KEY = "pharmaceries_guest_cart";

/** Slim persisted shape — display fields are non-authoritative hints for UI. */
export interface GuestCartEntry {
  productId: number;
  variantId?: number;
  quantity: number;
  name: string;
  image: string;
  sku?: string;
  price?: string;
  oldPrice?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function positiveInt(value: unknown): number | null {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) return null;
  return n;
}

/** Normalize a raw stored entry; returns null when invalid. */
export function normalizeGuestCartEntry(raw: unknown): GuestCartEntry | null {
  if (!isRecord(raw)) return null;

  const productId = positiveInt(raw.productId);
  const quantity = positiveInt(raw.quantity);
  if (productId == null || quantity == null) return null;

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const image = typeof raw.image === "string" ? raw.image : "";
  if (!name || !image) return null;

  const variantIdRaw = raw.variantId;
  const variantId =
    variantIdRaw == null ? undefined : positiveInt(variantIdRaw) ?? undefined;

  return {
    productId,
    variantId,
    quantity,
    name,
    image,
    sku: typeof raw.sku === "string" ? raw.sku : undefined,
    price: typeof raw.price === "string" ? raw.price : undefined,
    oldPrice: typeof raw.oldPrice === "string" ? raw.oldPrice : undefined,
  };
}

export function guestEntryToLine(entry: GuestCartEntry): CartLine {
  const id = cartLineKey(entry.productId, entry.variantId);
  return {
    id,
    productId: entry.productId,
    variantId: entry.variantId,
    sku: entry.sku,
    name: entry.name,
    price: entry.price ?? "",
    oldPrice: entry.oldPrice,
    image: entry.image,
    quantity: entry.quantity,
  };
}

export function lineToGuestEntry(line: CartLine): GuestCartEntry | null {
  if (line.productId == null || line.quantity < 1) return null;
  if (!line.name || !line.image) return null;

  return {
    productId: line.productId,
    variantId: line.variantId,
    quantity: line.quantity,
    name: line.name,
    image: line.image,
    sku: line.sku,
    price: line.price || undefined,
    oldPrice: line.oldPrice,
  };
}

export function guestEntriesToLines(
  entries: GuestCartEntry[]
): Record<string, CartLine> {
  const lines: Record<string, CartLine> = {};
  for (const entry of entries) {
    const line = guestEntryToLine(entry);
    lines[line.id] = line;
  }
  return lines;
}

export function linesToGuestEntries(lines: Record<string, CartLine>): GuestCartEntry[] {
  return Object.values(lines)
    .map(lineToGuestEntry)
    .filter((entry): entry is GuestCartEntry => entry != null);
}

function parseStoredEntries(raw: unknown): GuestCartEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(normalizeGuestCartEntry)
    .filter((entry): entry is GuestCartEntry => entry != null);
}

/** Read and normalize guest cart lines from localStorage. */
export function readGuestCart(): Record<string, CartLine> {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return {};
    return guestEntriesToLines(parseStoredEntries(JSON.parse(raw)));
  } catch {
    return {};
  }
}

export function hasGuestCart(): boolean {
  return Object.keys(readGuestCart()).length > 0;
}

/** Persist guest cart lines to localStorage. */
export function writeGuestCart(lines: Record<string, CartLine>): void {
  if (typeof window === "undefined") return;

  const entries = linesToGuestEntries(lines);
  if (entries.length === 0) {
    clearGuestCart();
    return;
  }

  try {
    window.localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Quota or privacy mode — ignore; Redux remains source for current session.
  }
}

export function clearGuestCart(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

/** Whether an authenticated session should merge guest storage (guest → auth transition). */
export function shouldMergeGuestCart(
  isAuthenticated: boolean,
  guestLines: Record<string, CartLine>
): boolean {
  return isAuthenticated && Object.keys(guestLines).length > 0;
}

export type GuestCartAddItem = (item: {
  productId: number;
  variantId?: number;
  quantity: number;
}) => Promise<void>;

/**
 * Push guest lines to the backend one-by-one.
 * Returns failed lines that should remain in localStorage.
 */
export async function mergeGuestLinesIntoBackend(
  lines: Record<string, CartLine>,
  addToBackend: GuestCartAddItem
): Promise<Record<string, CartLine>> {
  const failed: Record<string, CartLine> = {};

  for (const line of Object.values(lines)) {
    if (line.productId == null || line.quantity < 1) continue;

    try {
      await addToBackend({
        productId: line.productId,
        variantId: line.variantId,
        quantity: line.quantity,
      });
    } catch {
      failed[line.id] = line;
    }
  }

  return failed;
}
