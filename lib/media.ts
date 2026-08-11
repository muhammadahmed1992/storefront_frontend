import { getApiOrigin } from "@/lib/api-config";

/** True for absolute URLs pointing outside this storefront/API origin. */
export function isThirdPartyMediaUrl(value: string): boolean {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    const apiHostname = new URL(getApiOrigin()).hostname.toLowerCase();
    return (
      hostname !== apiHostname &&
      hostname !== "localhost" &&
      hostname !== "127.0.0.1"
    );
  } catch {
    return true;
  }
}

/** Resolve product/category/brand image paths from the backend. */
export function resolveMediaUrl(value: string | null | undefined): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "/images/product-basic/1.png";
  if (raw.startsWith("data:")) return raw;

  let path = raw;
  if (/^https?:\/\//i.test(raw)) {
    try {
      path = new URL(raw).pathname;
    } catch {
      return raw;
    }
  } else {
    path = raw.startsWith("/") ? raw : `/${raw}`;
  }

  // Same-origin path — proxied to NestJS via next.config rewrites.
  if (path.startsWith("/uploads/")) {
    return path;
  }

  if (/^https?:\/\//i.test(raw)) return raw;

  return `${getApiOrigin().replace(/\/$/, "")}${path}`;
}
