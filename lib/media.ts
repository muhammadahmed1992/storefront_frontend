import { getApiBaseUrl, getApiOrigin } from "@/lib/api-config";

/** Resolve product/category/brand image paths from the backend. */
export function resolveMediaUrl(value: string | null | undefined): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "/images/product-basic/1.png";
  if (/^https?:\/\//i.test(raw) || raw.startsWith("data:")) return raw;

  const apiOrigin = getApiOrigin();
  const base = raw.startsWith("/uploads") ? getApiBaseUrl().replace(/\/api$/, "") : apiOrigin;
  const normalizedBase = base.replace(/\/$/, "");
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  return `${normalizedBase}${path}`;
}
