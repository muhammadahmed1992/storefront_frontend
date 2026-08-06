import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import { ChevronRightIcon } from "@/components/ui/icons";
import { orderStatusClasses } from "@/components/account/orderStatus";
import { recentOrders } from "@/lib/home-data";

export const metadata: Metadata = {
  title: "My orders — Brandname",
  description: "Your Brandname order history",
};

export default function OrdersPage() {
  return (
    <section className="my-5">
      <Container className="max-w-200">
        <header className="mb-6">
          <h3>My orders</h3>
          <p className="text-secondary">
            {recentOrders.length} {recentOrders.length === 1 ? "order" : "orders"} placed
          </p>
        </header>

        <div className="card divide-y">
          {recentOrders.map((order) => (
            <Link
              key={order.id}
              href={`/account/orders/${order.id}`}
              className="flex flex-wrap items-center gap-4 p-4 no-underline text-inherit hover:bg-alpha-1"
            >
              <span className="h-16 w-16 shrink-0 overflow-hidden rounded-base border bg-neutral-100">
                <Image
                  src={order.image}
                  alt=""
                  width={64}
                  height={64}
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{order.id}</span>
                <span className="text-sm text-secondary">
                  {order.placedOn} · {order.itemCount}{" "}
                  {order.itemCount === 1 ? "item" : "items"}
                </span>
              </span>
              <span
                className={`text-sm font-semibold ${orderStatusClasses[order.status]}`}
              >
                {order.status}
              </span>
              <strong>{order.total}</strong>
              <ChevronRightIcon aria-hidden className="h-5 w-5 text-muted" />
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
