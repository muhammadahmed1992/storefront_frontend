"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import { CartIcon } from "@/components/ui/icons";
import { formatUsd, parsePrice } from "@/lib/format";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearCart,
  selectCartLines,
  selectCartSubtotal,
} from "@/store/slices";

function Field({
  label,
  ...inputProps
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-1">
      <span className="text-sm text-secondary">{label}</span>
      <input className="form-control" {...inputProps} />
    </label>
  );
}

/** Checkout page body: /checkout — mock order flow ending in /checkout/success. */
export default function CheckoutForm() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const lines = useAppSelector(selectCartLines);
  const subtotal = useAppSelector(selectCartSubtotal);
  const [placing, setPlacing] = useState(false);
  const freeShipping = subtotal >= 50;
  const shipping = freeShipping ? 0 : 6.9;

  const placeOrder = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPlacing(true);
    // Demo flow: a real implementation would POST the order here.
    const orderId = `ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    dispatch(clearCart());
    router.push(`/checkout/success?order=${orderId}`);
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
                <legend className="sr-only">Contact</legend>
                <h5>Contact</h5>
                <Field
                  label="Email address"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                />
              </fieldset>

              <fieldset className="card grid gap-4 p-5">
                <legend className="sr-only">Shipping address</legend>
                <h5>Shipping address</h5>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="First name" name="firstName" autoComplete="given-name" required />
                  <Field label="Last name" name="lastName" autoComplete="family-name" required />
                </div>
                <Field label="Street address" name="address" autoComplete="street-address" required />
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="City" name="city" autoComplete="address-level2" required />
                  <Field label="Postal code" name="zip" autoComplete="postal-code" required />
                  <label className="grid gap-1">
                    <span className="text-sm text-secondary">Country</span>
                    <select name="country" className="form-select" defaultValue="Germany" required>
                      <option>Germany</option>
                      <option>Austria</option>
                      <option>Netherlands</option>
                      <option>Portugal</option>
                      <option>United States</option>
                    </select>
                  </label>
                </div>
              </fieldset>

              <fieldset className="card grid gap-4 p-5">
                <legend className="sr-only">Payment</legend>
                <h5>Payment</h5>
                <label className="flex items-center gap-3">
                  <input type="radio" name="payment" value="card" defaultChecked />
                  Credit or debit card
                </label>
                <div className="grid gap-4 sm:grid-cols-[1fr_120px_120px]">
                  <Field label="Card number" name="cardNumber" inputMode="numeric" placeholder="1234 5678 9012 3456" required />
                  <Field label="Expiry" name="cardExpiry" placeholder="MM/YY" required />
                  <Field label="CVC" name="cardCvc" inputMode="numeric" placeholder="123" required />
                </div>
                <label className="flex items-center gap-3">
                  <input type="radio" name="payment" value="cod" />
                  Cash on delivery
                </label>
                <p className="text-sm text-secondary">
                  Demo checkout — no payment is processed and no card data is
                  stored.
                </p>
              </fieldset>
            </div>

            <aside className="card p-5">
              <h5 className="mb-4">Your order</h5>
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
                    <strong className="text-sm">
                      {formatUsd(parsePrice(line.price) * line.quantity)}
                    </strong>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 grid gap-2 border-t pt-4">
                <div className="flex justify-between">
                  <dt className="text-secondary">Subtotal</dt>
                  <dd>{formatUsd(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-secondary">Shipping</dt>
                  <dd>{freeShipping ? "Free" : formatUsd(shipping)}</dd>
                </div>
                <div className="flex justify-between border-t pt-2 text-lg">
                  <dt>Total</dt>
                  <dd>
                    <strong>{formatUsd(subtotal + shipping)}</strong>
                  </dd>
                </div>
              </dl>
              <button
                type="submit"
                disabled={placing}
                className="btn btn-primary btn-lg mt-4 w-full disabled:opacity-60"
              >
                {placing ? "Placing order…" : "Place order"}
              </button>
            </aside>
          </form>
        )}
      </Container>
    </section>
  );
}
