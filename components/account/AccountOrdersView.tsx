"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import EmptyState from "@/components/ui/EmptyState";
import StatusBadge from "@/components/ui/StatusBadge";
import { OrdersIcon, ChevronRightIcon } from "@/components/ui/icons";
import { useAppDispatch } from "@/store/hooks";
import { loadMyOrders } from "@/services/thunks/orderThunks";
import type { OrderListItem } from "@/lib/order-detail";
import { formatMoney } from "@/lib/format";
import { formatOrderDate } from "@/lib/format-date";
import {
  getOrderStatusGroup,
  getOrderStatusGroupLabel,
  getOrderStatusLabel,
  getOrderStatusVariant,
  type OrderStatusGroup,
} from "@/lib/order-status";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const GROUP_ORDER: OrderStatusGroup[] = ["active", "completed", "cancelled"];

function OrdersSkeleton() {
  return (
    <div aria-busy className="grid gap-3 animate-pulse">
      {[1, 2, 3].map((key) => (
        <div key={key} className="card p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1 space-y-2">
              <div className="h-4 w-32 rounded bg-neutral-200" />
              <div className="h-3 w-48 rounded bg-neutral-200" />
            </div>
            <div className="h-8 w-24 rounded bg-neutral-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

function OrderRow({ order }: { order: OrderListItem }) {
  return (
    <Link
      href={`/account/orders/${encodeURIComponent(order.orderNumber)}`}
      className="card group block p-4 transition hover:border-primary hover:shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold truncate">{order.orderNumber}</p>
            <StatusBadge
              size="sm"
              variant={getOrderStatusVariant(order.status)}
            >
              {getOrderStatusLabel(order.status)}
            </StatusBadge>
          </div>
          <p className="mt-1 text-sm text-secondary">
            {formatOrderDate(order.createdAt)} · {order.itemCount}{" "}
            {order.itemCount === 1 ? "item" : "items"}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <p className="text-right font-semibold">
            {formatMoney(order.totalAmount, order.currencyCode)}
          </p>
          <ChevronRightIcon className="h-5 w-5 text-neutral-400 transition-transform group-hover:translate-x-1" />
        </div>
      </div>
    </Link>
  );
}

/** Paginated order history from GET /orders/mine. */
export default function AccountOrdersView() {
  const dispatch = useAppDispatch();
  const { initializing, resolved, isAuthenticated } =
    useRequireAuth("/account/orders");
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    if (!resolved || !isAuthenticated) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    dispatch(loadMyOrders({ page, pageSize: 20 })).then((result) => {
      if (cancelled) return;
      if (loadMyOrders.fulfilled.match(result)) {
        setOrders(result.payload.items);
        setTotalPages(result.payload.totalPages);
        setLoading(false);
        return;
      }
      setError(result.payload ?? "Could not load orders.");
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [dispatch, resolved, isAuthenticated, page]);

  const grouped = useMemo(() => {
    const buckets: Record<OrderStatusGroup, OrderListItem[]> = {
      active: [],
      completed: [],
      cancelled: [],
    };

    for (const order of orders) {
      const group = getOrderStatusGroup(order.status);
      if (group) buckets[group].push(order);
    }

    return GROUP_ORDER.map((group) => ({
      group,
      label: getOrderStatusGroupLabel(group),
      items: buckets[group],
    })).filter((section) => section.items.length > 0);
  }, [orders]);

  const showSkeleton = initializing || !resolved || loading;

  if (showSkeleton) {
    return <OrdersSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-base bg-red-50 border border-red-200 p-6 text-center text-red-700">
        <p className="font-medium">Unable to load orders</p>
        <p className="mt-1 text-sm">{error}</p>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={<OrdersIcon />}
        title="No orders yet"
        message="When you place an order, it will appear here."
        ctaLabel="Browse products"
        ctaHref="/products"
      />
    );
  }

  return (
    <div className="grid gap-8">
      {grouped.map((section) => (
        <div key={section.group}>
          <h5 className="mb-4">{section.label}</h5>
          <div className="grid gap-3">
            {section.items.map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
          </div>
        </div>
      ))}

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button
            type="button"
            className="btn btn-default"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </button>
          <span className="self-center text-sm text-secondary">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-default"
            disabled={page >= totalPages}
            onClick={() =>
              setPage((current) => Math.min(totalPages, current + 1))
            }
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
