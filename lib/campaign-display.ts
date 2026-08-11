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

export function parseCampaignEndDate(
  validUntil: string | Date | null | undefined
): Date | null {
  if (!validUntil) return null;
  const date = validUntil instanceof Date ? validUntil : new Date(validUntil);
  return Number.isNaN(date.getTime()) ? null : date;
}

export interface CampaignTimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

export function getCampaignTimeRemaining(
  validUntil: string | Date | null | undefined,
  now = Date.now()
): CampaignTimeRemaining | null {
  const end = parseCampaignEndDate(validUntil);
  if (!end) return null;

  const diff = end.getTime() - now;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    expired: false,
  };
}

export function formatCampaignValidUntil(
  validUntil: string | Date | null | undefined
): string | null {
  const date = parseCampaignEndDate(validUntil);
  if (!date) return null;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
