"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import PromoCodeBox from "@/components/cart/PromoCodeBox";
import { CartIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format";
import { getErrorMessage } from "@/services/helpers";
import { createOrder, previewOrder } from "@/services/orders";
import type { OrderItemInput, OrderPreview } from "@/lib/api-types";
import { useCartActions } from "@/hooks/useCartActions";
import { useAppSelector } from "@/store/hooks";
import {
  selectCartLines,
  selectCurrency,
  selectPromoCode,
} from "@/store/slices";

const DELIVERY_TYPES = [
  { value: "standard", label: "Standard delivery" },
  { value: "express", label: "Express delivery" },
] as const;

function Field({
  label,
  ...inputProps
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-1">
      <span className="text-sm text-secondary">
        {label}
        {!inputProps.required && " (optional)"}
      </span>
      <input className="form-control" {...inputProps} />
    </label>
  );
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

/**
 * Checkout page body: /checkout.
 * Totals come from POST /orders/preview; placing the order does
 * POST /orders with the previewed total as expectedTotal. COD only.
 */
export default function CheckoutForm() {
  const { clearAll } = useCartActions();
  const router = useRouter();
  const lines = useAppSelector(selectCartLines);
  const currencyCode = useAppSelector(selectCurrency);
  const promoCode = useAppSelector(selectPromoCode);

  const [deliveryType, setDeliveryType] = useState<string>("standard");
  const [previewResult, setPreviewResult] = useState<{
    key: string;
    preview?: OrderPreview;
    error?: string;
  } | null>(null);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);

  const items: OrderItemInput[] = lines
    .filter((line) => line.productId != null)
    .map((line) => ({
      productId: line.productId as number,
      variantId: line.variantId,
      quantity: line.quantity,
    }));
  const itemsKey = JSON.stringify(items);
  const previewKey = `${itemsKey}|${promoCode ?? ""}|${deliveryType}`;

  useEffect(() => {
    const parsedItems = JSON.parse(itemsKey) as OrderItemInput[];
    if (parsedItems.length === 0) return;
    let cancelled = false;
    const key = `${itemsKey}|${promoCode ?? ""}|${deliveryType}`;
    previewOrder({
      items: parsedItems,
      promoCode: promoCode ?? undefined,
      deliveryType,
    })
      .then((result) => {
        if (!cancelled) setPreviewResult({ key, preview: result });
      })
      .catch((error) => {
        if (!cancelled) setPreviewResult({ key, error: getErrorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [itemsKey, promoCode, deliveryType]);

  // Loading/error/success are derived: a result only counts for the request
  // that produced it, so stale previews never show for the current cart.
  const current = previewResult?.key === previewKey ? previewResult : null;
  const preview = current?.preview ?? null;
  const previewError = current?.error ?? null;
  const previewStatus: "loading" | "succeeded" | "failed" = current
    ? current.error
      ? "failed"
      : "succeeded"
    : "loading";

  const placeOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!preview) return;

    const form = new FormData(event.currentTarget);
    const optional = (name: string) => {
      const value = String(form.get(name) ?? "").trim();
      return value || undefined;
    };

    setPlacing(true);
    setPlaceError(null);
    try {
      const order = await createOrder({
        items,
        promoCode: promoCode ?? undefined,
        deliveryType,
        phone: String(form.get("phone") ?? "").trim(),
        address: String(form.get("address") ?? "").trim(),
        city: optional("city"),
        country: optional("country"),
        postalCode: optional("postalCode"),
        notes: optional("notes"),
        paymentMethod: "cod",
        expectedTotal: preview.total,
      });
      clearAll();
      const reference = order.orderNumber ?? String(order.id);
      router.push(`/checkout/success?order=${encodeURIComponent(reference)}`);
    } catch (error) {
      setPlaceError(getErrorMessage(error));
      setPlacing(false);
    }
  };

  return (
    <section className="my-5">
      <Container>
        <header className="mb-6">
          <h3>Checkout</h3>
          <p className="text-secondary">
            Almost there — confirm your details to place the order
          </p>
        </header>

        {lines.length === 0 ? (
          <EmptyState
            icon={<CartIcon />}
            title="Nothing to check out"
            message="Your cart is empty. Add some products first."
            ctaLabel="Browse products"
            ctaHref="/products"
          />
        ) : (
          <form
            onSubmit={placeOrder}
            className="grid items-start gap-6 lg:grid-cols-[1fr_360px]"
          >
            <div className="grid gap-6">
              <fieldset className="card grid gap-4 p-5">
                <legend className="sr-only">Delivery details</legend>
                <h5>Delivery details</h5>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Phone number"
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    required
                  />
                  <label className="grid gap-1">
                    <span className="text-sm text-secondary">Delivery type</span>
                    <select
                      name="deliveryType"
                      value={deliveryType}
                      onChange={(event) => setDeliveryType(event.target.value)}
                      className="form-select"
                    >
                      {DELIVERY_TYPES.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <Field
                  label="Street address"
                  name="address"
                  autoComplete="street-address"
                  required
                />
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="City" name="city" autoComplete="address-level2" />
                  <Field
                    label="Postal code"
                    name="postalCode"
                    autoComplete="postal-code"
                  />
                  <Field
                    label="Country"
                    name="country"
                    autoComplete="country-name"
                  />
                </div>
                <label className="grid gap-1">
                  <span className="text-sm text-secondary">
                    Order notes (optional)
                  </span>
                  <textarea
                    name="notes"
                    rows={3}
                    placeholder="Anything the courier should know?"
                    className="form-control h-auto py-2"
                  />
                </label>
              </fieldset>

              <fieldset className="card grid gap-3 p-5">
                <legend className="sr-only">Payment</legend>
                <h5>Payment</h5>
                <label className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    defaultChecked
                    readOnly
                  />
                  Cash on delivery
                </label>
                <p className="text-sm text-secondary">
                  Pay in cash when your order arrives. Online payment is not
                  available yet.
                </p>
              </fieldset>
            </div>

            <aside className="card grid gap-4 p-5">
              <h5>Your order</h5>
              <ul className="grid gap-3">
                {lines.map((line) => (
                  <li key={line.id} className="flex items-center gap-3">
                    <span className="h-12 w-12 shrink-0 overflow-hidden rounded-base border bg-neutral-100">
                      <Image
                        src={line.image}
                        alt=""
                        width={48}
                        height={48}
                        className="h-full w-full object-cover"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{line.name}</span>
                      <span className="text-sm text-secondary">
                        {line.quantity} × {line.price}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>

              <PromoCodeBox items={items} />

              <div className="border-t pt-4">
                {previewStatus === "loading" ? (
                  <div aria-busy className="grid gap-2 animate-pulse">
                    <div className="h-4 w-full rounded-full bg-neutral-200" />
                    <div className="h-4 w-2/3 rounded-full bg-neutral-200" />
                    <div className="h-6 w-1/2 rounded-full bg-neutral-200" />
                  </div>
                ) : previewStatus === "failed" ? (
                  <p className="text-sm text-red-600">
                    Could not calculate totals: {previewError}
                  </p>
                ) : preview ? (
                  <dl className="grid gap-2">
                    <TotalsRow
                      label="Subtotal"
                      value={formatMoney(preview.subtotal, currencyCode)}
                    />
                    {preview.discount > 0 && (
                      <TotalsRow
                        label="Discount"
                        value={formatMoney(preview.discount, currencyCode)}
                        negative
                      />
                    )}
                    <TotalsRow
                      label="Delivery"
                      value={
                        preview.deliveryFee > 0
                          ? formatMoney(preview.deliveryFee, currencyCode)
                          : "Free"
                      }
                    />
                    <div className="flex justify-between border-t pt-2 text-lg">
                      <dt>Total</dt>
                      <dd>
                        <strong>
                          {formatMoney(preview.total, currencyCode)}
                        </strong>
                      </dd>
                    </div>
                  </dl>
                ) : null}
              </div>

              {placeError && (
                <p className="text-sm text-red-600">{placeError}</p>
              )}

              <button
                type="submit"
                disabled={placing || previewStatus !== "succeeded"}
                className="btn btn-primary btn-lg w-full disabled:opacity-60"
              >
                {placing ? "Placing order…" : "Place order (COD)"}
              </button>
            </aside>
          </form>
        )}
      </Container>
    </section>
  );
}
