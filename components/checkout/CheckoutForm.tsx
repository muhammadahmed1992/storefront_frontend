"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import PromoCodeBox from "@/components/cart/PromoCodeBox";
import OrderPricingSummary from "@/components/cart/OrderPricingSummary";
import { CartIcon } from "@/components/ui/icons";
import { useCartPreview } from "@/hooks/useCartPreview";
import { useCartActions } from "@/hooks/useCartActions";
import { cartLinesToOrderItems, findPreviewLineItem } from "@/lib/cart";
import { formatMoney } from "@/lib/format";
import { buildCreateOrderPayload } from "@/lib/order-pricing";
import { saveOrderConfirmation } from "@/lib/order-confirmation-storage";
import { getUserFacingErrorMessage } from "@/services/helpers";
import { createOrder } from "@/services/orders";
import { useAppSelector } from "@/store/hooks";
import {
  selectCartLines,
  selectCurrency,
  selectIsAuthenticated,
  selectIsCartHydrating,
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
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isCartHydrating = useAppSelector(selectIsCartHydrating);
  const previewState = useCartPreview();
  const preview = previewState.data;

  const [deliveryType, setDeliveryType] = useState<string>("standard");
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);

  const items = cartLinesToOrderItems(lines);
  const previewLoading =
    previewState.status === "loading" && lines.length > 0;
  const previewError =
    previewState.status === "failed" ? previewState.error : null;
  const canPlaceOrder =
    previewState.status === "succeeded" && preview != null && !placing;

  const placeOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!preview || !canPlaceOrder) return;

    const form = new FormData(event.currentTarget);
    const optional = (name: string) => {
      const value = String(form.get(name) ?? "").trim();
      return value || undefined;
    };

    setPlacing(true);
    setPlaceError(null);

    try {
      const order = await createOrder(
        buildCreateOrderPayload({
          items,
          promoCode,
          deliveryType,
          phone: String(form.get("phone") ?? "").trim(),
          address: String(form.get("address") ?? "").trim(),
          city: optional("city"),
          country: optional("country"),
          postalCode: optional("postalCode"),
          notes: optional("notes"),
          expectedTotal: preview.total,
        })
      );

      saveOrderConfirmation({ order, pricing: preview });
      await clearAll();

      const reference = order.orderNumber || String(order.id);
      router.push(`/checkout/success?order=${encodeURIComponent(reference)}`);
    } catch (error) {
      setPlaceError(
        getUserFacingErrorMessage(
          error,
          "Unable to place your order. Please review your details and try again."
        )
      );
      setPlacing(false);
    }
  };

  if (isCartHydrating) {
    return (
      <section className="my-5">
        <Container>
          <header className="mb-6">
            <h3>Checkout</h3>
            <p className="text-secondary" aria-busy="true">
              Loading cart…
            </p>
          </header>
        </Container>
      </section>
    );
  }

  if (lines.length === 0) {
    return (
      <section className="my-5">
        <Container>
          <EmptyState
            icon={<CartIcon />}
            title="Nothing to check out"
            message="Your cart is empty. Add some products first."
            ctaLabel="Browse products"
            ctaHref="/products"
          />
        </Container>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="my-5">
        <Container>
          <EmptyState
            icon={<CartIcon />}
            title="Sign in to checkout"
            message="Orders require a registered customer account. Sign in to place your order, or continue shopping as a guest."
            ctaLabel="Sign in"
            ctaHref={`/signin?next=${encodeURIComponent("/checkout")}`}
          />
          <div className="mt-4 text-center">
            <Link href="/cart" className="btn btn-default">
              Back to cart
            </Link>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section className="my-5">
      <Container>
        <header className="mb-6">
          <h3>Checkout</h3>
          <p className="text-secondary">
            Almost there — confirm your details to place the order
          </p>
        </header>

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
              {lines.map((line) => {
                const previewLine = findPreviewLineItem(
                  line,
                  preview?.lineItems
                );
                const unitPrice = previewLine?.unitPrice;
                const displayName = previewLine?.productName ?? line.name;

                return (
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
                      <span className="block truncate text-sm">{displayName}</span>
                      <span className="text-sm text-secondary">
                        {line.quantity} ×{" "}
                        {unitPrice != null
                          ? formatMoney(unitPrice, currencyCode)
                          : line.price || "…"}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>

            <PromoCodeBox items={items} />

            <div className="border-t pt-4">
              {previewLoading && !preview ? (
                <div aria-busy className="grid gap-2 animate-pulse">
                  <div className="h-4 w-full rounded-full bg-neutral-200" />
                  <div className="h-4 w-2/3 rounded-full bg-neutral-200" />
                  <div className="h-6 w-1/2 rounded-full bg-neutral-200" />
                </div>
              ) : previewError ? (
                <p className="text-sm text-red-600">
                  Could not calculate totals: {previewError}
                </p>
              ) : preview ? (
                <OrderPricingSummary preview={preview} currencyCode={currencyCode} />
              ) : null}
            </div>

            {placeError && (
              <p className="text-sm text-red-600">{placeError}</p>
            )}

            <button
              type="submit"
              disabled={!canPlaceOrder}
              className="btn btn-primary btn-lg w-full disabled:opacity-60"
            >
              {placing ? "Placing order…" : "Place order (COD)"}
            </button>
          </aside>
        </form>
      </Container>
    </section>
  );
}
