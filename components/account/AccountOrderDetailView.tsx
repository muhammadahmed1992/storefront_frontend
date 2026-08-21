"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import OrderPricingSummary from "@/components/cart/OrderPricingSummary";
import StatusBadge from "@/components/ui/StatusBadge";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format";
import { formatOrderDate } from "@/lib/format-date";
import {
  orderToPreviewPricing,
  type OrderDetail,
  type OrderLineItem,
} from "@/lib/order-detail";
import { getOrderStatusLabel, getOrderStatusVariant } from "@/lib/order-status";
import { fetchMyOrder } from "@/services/orders";
import { getUserFacingErrorMessage } from "@/services/helpers";
import { useAppSelector } from "@/store/hooks";
import { selectCurrency } from "@/store/slices";
import { useRequireAuth } from "@/hooks/useRequireAuth";

interface AccountOrderDetailViewProps {
  orderNumber: string;
}

function DetailSkeleton() {
  return (
    <div aria-busy className="grid gap-6 animate-pulse">
      <div className="card p-6">
        <div className="space-y-4">
          <div className="h-5 w-24 rounded bg-neutral-200" />
          <div className="h-4 w-48 rounded bg-neutral-200" />
          <div className="h-4 w-64 rounded bg-neutral-200" />
        </div>
      </div>
      <div className="card p-6">
        <div className="h-48 rounded bg-neutral-200" />
      </div>
    </div>
  );
}

/** Single order detail from GET /orders/mine/:orderNumber. */
export default function AccountOrderDetailView({
  orderNumber,
}: AccountOrderDetailViewProps) {
  const currencyCode = useAppSelector(selectCurrency);
  const { initializing, resolved, isAuthenticated } = useRequireAuth(
    `/account/orders/${orderNumber}`
  );
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!resolved || !isAuthenticated) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchMyOrder(orderNumber)
      .then((detail) => {
        if (!cancelled) {
          setOrder(detail);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            getUserFacingErrorMessage(
              err,
              "Unable to load this order. It may not exist or you may not have access."
            )
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [resolved, isAuthenticated, orderNumber]);

  const pricing = order ? orderToPreviewPricing(order) : null;
  const showSkeleton = initializing || !resolved || loading;

  if (showSkeleton) {
    return (
      <>
        <Link
          href="/account/orders"
          className="mb-6 inline-flex items-center gap-2 text-sm text-secondary hover:text-neutral-800"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back to orders
        </Link>
        <DetailSkeleton />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Link
          href="/account/orders"
          className="mb-6 inline-flex items-center gap-2 text-sm text-secondary hover:text-neutral-800"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back to orders
        </Link>
        <div className="rounded-base bg-red-50 border border-red-200 p-6 text-center text-red-700">
          <p className="font-medium">Unable to load order</p>
          <p className="mt-1 text-sm">{error}</p>
        </div>
      </>
    );
  }

  if (!order || !pricing) return null;

  return (
    <div>
      <Link
        href="/account/orders"
        className="mb-6 inline-flex items-center gap-2 text-sm text-secondary hover:text-neutral-800"
      >
        <ChevronLeftIcon className="h-4 w-4" />
        Back to orders
      </Link>

      <div className="grid gap-6">
        {/* Order header */}
        <div className="card overflow-hidden">
          <div className="border-b bg-neutral-50 px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="mb-1">Order {orderNumber}</h4>
                <p className="text-sm text-secondary">
                  Placed {formatOrderDate(order.createdAt ?? null)}
                </p>
              </div>
              <StatusBadge variant={getOrderStatusVariant(order.status)}>
                {getOrderStatusLabel(order.status)}
              </StatusBadge>
            </div>
          </div>

          <dl className="divide-y">
            {order.phone && (
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                <dt className="text-sm font-medium text-secondary">Phone</dt>
                <dd className="text-sm">{order.phone}</dd>
              </div>
            )}
            {order.address && (
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                <dt className="text-sm font-medium text-secondary">
                  Delivery address
                </dt>
                <dd className="text-right text-sm">
                  {[order.address, order.city, order.postalCode, order.country]
                    .filter(Boolean)
                    .join(", ")}
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* Items */}
        {order.items.length > 0 && (
          <div className="card overflow-hidden">
            <div className="border-b bg-neutral-50 px-6 py-4">
              <h5>Items ({order.items.length})</h5>
            </div>
            <ul className="divide-y">
              {order.items.map((item: OrderLineItem) => (
                <li
                  key={`${item.productId}-${item.variantId}-${item.id ?? item.sku}`}
                  className="flex items-center justify-between gap-4 px-6 py-4"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">{item.productName}</p>
                    {item.sku && (
                      <p className="text-sm text-secondary">SKU: {item.sku}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">
                      {formatMoney(
                        item.unitPrice * item.quantity,
                        order.currencyCode || currencyCode
                      )}
                    </p>
                    <p className="text-sm text-secondary">
                      {item.quantity} × {formatMoney(item.unitPrice, order.currencyCode || currencyCode)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Pricing summary */}
        <div className="card p-6">
          <OrderPricingSummary
            preview={pricing}
            currencyCode={order.currencyCode || currencyCode}
            totalLabel="Order total"
          />
        </div>
      </div>
    </div>
  );
}
