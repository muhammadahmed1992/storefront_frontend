import Image from "next/image";
import Link from "next/link";
import { OrdersIcon } from "@/components/ui/icons";
import { orderStatusClasses } from "@/components/account/orderStatus";
import { recentOrders } from "@/lib/home-data";

/**
 * Hover panel under the header orders link — same pattern as
 * <CartDropdown>: shown via CSS group-hover/focus from a
 * `group relative` wrapper in <HeaderActions>.
 */
export default function OrdersDropdown() {
  return (
    <div className="dropdown right-0 hidden w-80 p-4 group-hover:block group-focus-within:block">
      <h6 className="mb-3">My orders</h6>

      {recentOrders.length === 0 ? (
        <div className="py-4 text-center">
          <OrdersIcon
            aria-hidden
            className="mx-auto h-12 w-12 text-neutral-300"
          />
          <p className="mt-2 text-secondary">You have no orders yet</p>
        </div>
      ) : (
        <ul className="flex max-h-80 flex-col gap-3 overflow-y-auto">
          {recentOrders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/account/orders/${order.id}`}
                className="flex items-center gap-3 no-underline text-inherit hover:bg-alpha-1 rounded-base p-1 -m-1"
              >
                <span className="h-12 w-12 shrink-0 overflow-hidden rounded-base border bg-neutral-100">
                  <Image
                    src={order.image}
                    alt=""
                    width={48}
                    height={48}
                    className="h-full w-full object-cover"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {order.id}
                    <span className="ml-2 font-normal text-secondary">
                      {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
                    </span>
                  </span>
                  <span className="text-sm text-secondary">
                    {order.placedOn} ·{" "}
                    <span className={orderStatusClasses[order.status]}>
                      {order.status}
                    </span>
                  </span>
                </span>
                <strong className="text-sm">{order.total}</strong>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link
        href="/account/orders"
        className="btn btn-default mt-3 w-full rounded-full"
      >
        View all orders
      </Link>
    </div>
  );
}
