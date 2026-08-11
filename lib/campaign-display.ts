import type { CampaignListItem } from "@/lib/api-types";
import { formatMoney } from "@/lib/product-display";

export function campaignDetailHref(slug: string | null | undefined): string {
  const trimmed = String(slug ?? "").trim();
  return trimmed ? `/campaigns/${encodeURIComponent(trimmed)}` : "/products";
}

/** Mirrors backend home-page.mapper discount label for storefront campaigns. */
export function formatCampaignDiscountLabel(
  campaign: Pick<CampaignListItem, "discountType" | "discountValue">,
  currencyCode: string
): string | null {
  const value = Number(campaign.discountValue);
  if (!Number.isFinite(value) || value <= 0) return null;

  if (campaign.discountType === "percent") {
    return `Save up to ${value}%`;
  }

  return `Save ${formatMoney(value, currencyCode)}`;
}

export function formatCampaignValidUntil(
  validUntil: string | Date | null | undefined
): string | null {
  if (!validUntil) return null;
  const date = validUntil instanceof Date ? validUntil : new Date(validUntil);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
