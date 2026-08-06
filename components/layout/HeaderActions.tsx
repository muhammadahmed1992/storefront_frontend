"use client";

import { CountBadge } from "@/components/ui/IconButton";
import CartDropdown from "@/components/layout/CartDropdown";
import OrdersDropdown from "@/components/layout/OrdersDropdown";
import {
  useUserActions,
  type UserAction,
} from "@/components/layout/useUserActions";

function ActionLink({ action }: { action: UserAction }) {
  const { label, href, Icon, count } = action;
  return (
    <a
      href={href}
      aria-label={count > 0 ? `${label} (${count})` : label}
      className="group/link flex flex-col items-center text-center no-underline p-1"
    >
      <span className="relative group-hover/link:text-primary">
        <Icon className="mx-auto" />
        <CountBadge count={count} />
      </span>
      <span className="mt-1 text-sm text-secondary group-hover/link:text-primary group-hover/link:underline max-sm:hidden">
        {label}
      </span>
    </a>
  );
}

/**
 * Header action links (Orders / Saved / Cart / Sign in) with reactive
 * count badges. Labels collapse to icons below the `sm` breakpoint.
 * The cart link additionally shows a mini-cart dropdown on hover.
 */
export default function HeaderActions() {
  const actions = useUserActions();

  return (
    <div className="flex gap-2 sm:gap-4">
      {actions.map((action) => (
        <div key={action.id} className="group relative">
          <ActionLink action={action} />
          {action.id === "cart" && <CartDropdown />}
          {action.id === "orders" && <OrdersDropdown />}
        </div>
      ))}
    </div>
  );
}
