import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/ui/Container";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { orderStatusClasses } from "@/components/account/orderStatus";
import { formatUsd, parsePrice } from "@/lib/format";
import { recentOrders } from "@/lib/home-data";

export const metadata: Metadata = {
  title: "Order details — Brandname",
  description: "Details of your Brandname order",
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = recentOrders.find(
    (entry) => entry.id === decodeURIComponent(id)
  );
  if (!order) notFound();

  const subtotal = order.items.reduce(
    (total, item) => total + parsePrice(item.price) * item.quantity,
    0
  );

  return (
    <section className="my-5">
      <Container className="max-w-200">
        <Link href="/account/orders" className="nav-link mb-4 -ml-3">
          <ChevronLeftIcon />
          Back to my orders
        </Link>

        <header className="mb-6 flex flex-wrap items-center gap-3">
          <h3>{order.id}</h3>
          <span
            className={`text-sm font-semibold ${orderStatusClasses[order.status]}`}
          >
            {order.status}
          </span>
          <span className="text-secondary">Placed on {order.placedOn}</span>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
          <div className="card divide-y">
            {order.items.map((item) => (
              <div key={item.name} className="flex items-center gap-4 p-4">
                <span className="h-16 w-16 shrink-0 overflow-hidden rounded-base border bg-neutral-100">
                  <Image
                    src={item.image}
                    alt={item.name}
                    width={64}
                    height={64}
                    className="h-full w-full object-cover"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{item.name}</span>
                  <span className="text-sm text-secondary">
                    {item.quantity} × {item.price}
                  </span>
                </span>
                <strong>
                  {formatUsd(parsePrice(item.price) * item.quantity)}
                </strong>
              </div>
            ))}
          </div>

          <aside className="grid gap-6">
            <div className="card p-5">
              <h5 className="mb-4">Summary</h5>
              <dl className="grid gap-2">
                <div className="flex justify-between">
                  <dt className="text-secondary">Subtotal</dt>
                  <dd>{formatUsd(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-secondary">Shipping</dt>
                  <dd>Free</dd>
                </div>
                <div className="flex justify-between border-t pt-2 text-lg">
                  <dt>Total</dt>
                  <dd>
                    <strong>{order.total}</strong>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="card p-5">
              <h5 className="mb-3">Shipping address</h5>
              <p className="text-secondary">
                Maren Schulz
                <br />
                Torstraße 124
                <br />
                10119 Berlin, Germany
              </p>
            </div>

            <div className="card p-5">
              <h5 className="mb-3">Need help?</h5>
              <p className="text-secondary">
                Questions about this order? Our support team replies within a
                few minutes.
              </p>
              <a href="#" className="btn btn-default mt-3 w-full">
                Contact support
              </a>
            </div>
          </aside>
        </div>
      </Container>
    </section>
  );
}
