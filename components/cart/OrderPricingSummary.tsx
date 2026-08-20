import { formatMoney } from "@/lib/format";
import {
  getCampaignDiscountLabel,
  getPromoDiscountLabel,
  shouldShowCampaignDiscount,
  shouldShowPromoDiscount,
} from "@/lib/order-pricing";
import type { OrderPreview } from "@/lib/api-types";

interface OrderPricingSummaryProps {
  preview: OrderPreview;
  currencyCode: string;
  totalLabel?: string;
}

function TotalsRow({
  label,
  value,
  negative = false,
}: {
  label: string;
  value: string;
  negative?: boolean;
}) {
  return (
    <div className="flex justify-between">
      <dt className="text-secondary">{label}</dt>
      <dd className={negative ? "text-green-600" : undefined}>
        {negative && "−"}
        {value}
      </dd>
    </div>
  );
}

/** Backend-authoritative pricing breakdown — cart, checkout, and confirmation. */
export default function OrderPricingSummary({
  preview,
  currencyCode,
  totalLabel = "Total",
}: OrderPricingSummaryProps) {
  return (
    <dl className="grid gap-2">
      <TotalsRow
        label="Subtotal"
        value={formatMoney(preview.subtotal, currencyCode)}
      />
      {shouldShowCampaignDiscount(preview) && (
        <TotalsRow
          label={getCampaignDiscountLabel(preview)}
          value={formatMoney(preview.campaignDiscount, currencyCode)}
          negative
        />
      )}
      {shouldShowPromoDiscount(preview) && (
        <TotalsRow
          label={getPromoDiscountLabel(preview)}
          value={formatMoney(preview.promoDiscount, currencyCode)}
          negative
        />
      )}
      <TotalsRow
        label="Shipping"
        value={
          preview.shipping > 0
            ? formatMoney(preview.shipping, currencyCode)
            : "Free"
        }
      />
      <div className="flex justify-between border-t pt-2">
        <dt>{totalLabel}</dt>
        <dd>
          <strong>{formatMoney(preview.total, currencyCode)}</strong>
        </dd>
      </div>
    </dl>
  );
}
