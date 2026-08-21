"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircleIcon } from "lucide-react";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import OrderPricingSummary from "@/components/cart/OrderPricingSummary";
import { CheckCircleIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format";
import {
  orderToPreviewPricing,
  type OrderConfirmationSnapshot,
  type OrderDetail,
  type OrderLineItem,
} from "@/lib/order-detail";
import { readOrderConfirmation } from "@/lib/order-confirmation-storage";
import { fetchMyOrder } from "@/services/orders";
import { getUserFacingErrorMessage } from "@/services/helpers";
import { useAppSelector } from "@/store/hooks";
import { selectCurrency, selectIsAuthenticated } from "@/store/slices";

interface OrderConfirmationViewProps {
  orderReference?: string;
}

function ConfirmationSkeleton() {
  return (
    <div aria-busy className="card p-10 text-center animate-pulse">
      <div className="mx-auto h-16 w-16 rounded-full bg-neutral-200" />
      <div className="mx-auto mt-4 h-6 w-48 rounded bg-neutral-200" />
      <div className="mx-auto mt-3 h-4 w-full max-w-md rounded bg-neutral-200" />
    </div>
  );
}

export default function OrderConfirmationView({
  orderReference,
}: OrderConfirmationViewProps) {
  const currencyCode = useAppSelector(selectCurrency);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const [snapshot, setSnapshot] = useState<OrderConfirmationSnapshot | null>(
    null
  );
  const [fetchedOrder, setFetchedOrder] = useState<OrderDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(orderReference));

  useEffect(() => {
    if (!orderReference) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);

      const stored = readOrderConfirmation(orderReference);
      if (stored && !cancelled) {
        setSnapshot(stored);
      }

      if (!isAuthenticated) {
        if (!cancelled) {
          setLoading(false);
          if (!stored) {
            setLoadError(
              "We could not verify this order. If you just placed it, try refreshing this page once."
            );
          }
        }
        return;
      }

      try {
        const order = await fetchMyOrder(orderReference);
        if (!cancelled) setFetchedOrder(order);
      } catch (error) {
        if (!cancelled && !stored) {
          setLoadError(
            getUserFacingErrorMessage(
              error,
              "We could not find this order. It may not exist or you may not have access to it."
            )
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [orderReference, isAuthenticated]);

  if (!orderReference) {
    return (
      <section className="my-10">
        <Container className="max-w-150">
          <EmptyState
            icon={<AlertCircleIcon />}
            title="Order not found"
            message="This confirmation link is missing an order reference. Return to checkout or your account to find your order."
            ctaLabel="Continue shopping"
            ctaHref="/products"
          />
        </Container>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="my-10">
        <Container className="max-w-150">
          <ConfirmationSkeleton />
        </Container>
      </section>
    );
  }

  const order = fetchedOrder ?? snapshot?.order ?? null;
  const pricing =
    snapshot?.pricing ?? (order ? orderToPreviewPricing(order) : null);
  const showSuccessHeader = Boolean(order) || !loadError;

  return (
    <section className="my-10">
      <Container className="max-w-150">
        {showSuccessHeader ? (
          <div className="card p-10 text-center">
            <CheckCircleIcon
              aria-hidden
              className="mx-auto h-16 w-16 text-green-500"
            />
            <h3 className="mt-4">Thank you for your order!</h3>
            <p className="mt-2 text-secondary">
              Order{" "}
              <strong className="text-neutral-1000">{orderReference}</strong> has
              been placed. Please keep the total ready in cash — you pay when the
              courier arrives.
            </p>

            {order && pricing && (
              <div className="mt-8 text-left">
                <dl className="mb-6 grid gap-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-secondary">Status</dt>
                    <dd className="capitalize">{order.status}</dd>
                  </div>
                  {order.phone && (
                    <div className="flex justify-between">
                      <dt className="text-secondary">Phone</dt>
                      <dd>{order.phone}</dd>
                    </div>
                  )}
                  {order.address && (
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-secondary">
                        Delivery address
                      </dt>
                      <dd className="text-right">
                        {[
                          order.address,
                          order.city,
                          order.postalCode,
                          order.country,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </dd>
                    </div>
                  )}
                </dl>

                {order.items.length > 0 && (
                  <ul className="mb-6 divide-y rounded-base border">
                    {order.items.map((item: OrderLineItem) => (
                      <li
                        key={`${item.productId}-${item.variantId}-${item.id ?? item.sku}`}
                        className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                      >
                        <span>
                          {item.productName}
                          {item.sku ? ` · ${item.sku}` : ""}
                        </span>
                        <span className="text-secondary">
                          {item.quantity} ×{" "}
                          {formatMoney(
                            item.unitPrice,
                            order.currencyCode || currencyCode
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <OrderPricingSummary
                  preview={pricing}
                  currencyCode={order.currencyCode || currencyCode}
                  totalLabel="Order total"
                />
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/products" className="btn btn-primary">
                Continue shopping
              </Link>
              {isAuthenticated && (
                <Link href="/account/orders" className="btn btn-default">
                  View my orders
                </Link>
              )}
              <Link href="/" className="btn btn-default">
                Back to home
              </Link>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={<AlertCircleIcon />}
            title="Unable to confirm this order"
            message={loadError ?? "This order could not be verified."}
            ctaLabel="View my orders"
            ctaHref={isAuthenticated ? "/account/orders" : "/signin?next=/account/orders"}
          />
        )}
      </Container>
    </section>
  );
}
