"use client";

import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import IconButton from "@/components/ui/IconButton";
import QuantityStepper from "@/components/ui/QuantityStepper";
import PromoCodeBox from "@/components/cart/PromoCodeBox";
import { CartIcon, TrashIcon } from "@/components/ui/icons";
import { useCartPreview } from "@/hooks/useCartPreview";
import { cartLinesToOrderItems, findPreviewLineItem } from "@/lib/cart";
import { formatMoney } from "@/lib/format";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearCart,
  removeFromCart,
  selectCartLines,
  selectCartSubtotal,
  selectCartTotal,
  selectCurrency,
  setQuantity,
} from "@/store/slices";

/** Cart page body: /cart — lines synced with POST /orders/preview for pricing. */
export default function CartView() {
  const dispatch = useAppDispatch();
  const lines = useAppSelector(selectCartLines);
  const subtotal = useAppSelector(selectCartSubtotal);
  const total = useAppSelector(selectCartTotal);
  const currencyCode = useAppSelector(selectCurrency);
  const previewState = useCartPreview();
  const preview = previewState.data;

  const orderItems = cartLinesToOrderItems(lines);
  const previewLoading = previewState.status === "loading" && lines.length > 0;
  const previewError =
    previewState.status === "failed" ? previewState.error : null;

  return (
    <section className="my-5">
      <Container>
        <header className="mb-6">
          <h3>Shopping cart</h3>
          <p className="text-secondary">
            {lines.length === 0
              ? "Nothing here yet"
              : `${lines.length} ${lines.length === 1 ? "product" : "products"} in your cart`}
          </p>
        </header>

        {lines.length === 0 ? (
          <EmptyState
            icon={<CartIcon />}
            title="Your cart is empty"
            message="Browse the catalog and add products you like."
            ctaLabel="Browse products"
            ctaHref="/products"
          />
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
            <div className="card divide-y">
              {lines.map((line) => {
                const previewLine = findPreviewLineItem(
                  line,
                  preview?.lineItems
                );
                const unitPrice = previewLine?.unitPrice;
                const referencePrice = previewLine?.referencePrice;
                const displayName = previewLine?.productName ?? line.name;
                const displaySku = previewLine?.sku ?? line.sku;
                const lineTotal =
                  unitPrice != null
                    ? unitPrice * line.quantity
                    : null;
                const href = `/products/${line.productId ?? line.id}`;

                return (
                  <div
                    key={line.id}
                    className="flex flex-wrap items-center gap-4 p-4"
                  >
                    <Link
                      href={href}
                      className="h-20 w-20 shrink-0 overflow-hidden rounded-base border bg-neutral-100"
                    >
                      <Image
                        src={line.image}
                        alt={displayName}
                        width={80}
                        height={80}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={href}
                        className="block truncate no-underline text-inherit hover:text-primary"
                      >
                        {displayName}
                      </Link>
                      {displaySku && (
                        <p className="text-xs text-secondary">
                          SKU: {displaySku}
                        </p>
                      )}
                      <p className="text-sm text-secondary">
                        {unitPrice != null ? (
                          <>
                            {formatMoney(unitPrice, currencyCode)}
                            {referencePrice != null &&
                              referencePrice > unitPrice && (
                                <del className="ml-2">
                                  {formatMoney(referencePrice, currencyCode)}
                                </del>
                              )}
                          </>
                        ) : (
                          line.price
                        )}
                      </p>
                    </div>
                    <QuantityStepper
                      value={line.quantity}
                      onChange={(value) =>
                        dispatch(setQuantity({ id: line.id, quantity: value }))
                      }
                      label={`quantity of ${displayName}`}
                    />
                    <strong className="w-24 text-right">
                      {lineTotal != null
                        ? formatMoney(lineTotal, currencyCode)
                        : previewLoading
                          ? "…"
                          : line.price}
                    </strong>
                    <IconButton
                      label={`Remove ${displayName} from cart`}
                      onClick={() => dispatch(removeFromCart(line.id))}
                    >
                      <TrashIcon />
                    </IconButton>
                  </div>
                );
              })}

              <div className="flex justify-end p-4">
                <button
                  type="button"
                  onClick={() => dispatch(clearCart())}
                  className="btn btn-default"
                >
                  <TrashIcon />
                  Clear cart
                </button>
              </div>
            </div>

            <aside className="card grid gap-4 p-5">
              <h5>Order summary</h5>
              <PromoCodeBox items={orderItems} />
              {previewError && (
                <p className="text-sm text-red-600">
                  Could not refresh cart totals: {previewError}
                </p>
              )}
              <dl className="grid gap-2">
                <div className="flex justify-between">
                  <dt className="text-secondary">Subtotal</dt>
                  <dd>
                    {previewLoading && !preview
                      ? "…"
                      : formatMoney(subtotal, currencyCode)}
                  </dd>
                </div>
                {preview && preview.discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <dt>Discount</dt>
                    <dd>−{formatMoney(preview.discount, currencyCode)}</dd>
                  </div>
                )}
                {preview && (
                  <div className="flex justify-between">
                    <dt className="text-secondary">Estimated total</dt>
                    <dd>{formatMoney(total, currencyCode)}</dd>
                  </div>
                )}
                <p className="text-sm text-secondary">
                  Final shipping and discounts are confirmed at checkout.
                </p>
              </dl>
              <Link href="/checkout" className="btn btn-primary btn-lg w-full">
                Proceed to checkout
              </Link>
              <Link href="/products" className="btn btn-default w-full">
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </Container>
    </section>
  );
}
