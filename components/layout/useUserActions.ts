"use client";

import {
  OrdersIcon,
  HeartIcon,
  CartIcon,
  UserIcon,
} from "@/components/ui/icons";
import { useAppSelector } from "@/store/hooks";
import { selectCartCount, selectWishlistCount } from "@/store/slices";
import { recentOrders } from "@/lib/home-data";

/** Orders still on their way — shown as the badge on the orders icon. */
const activeOrderCount = recentOrders.filter(
  (order) => order.status !== "Delivered"
).length;

/**
 * Account/action links shown in the header and the mobile drawer,
 * with live cart & wishlist counts from the store. Single source so
 * both surfaces always stay in sync.
 */
export function useUserActions() {
  const cartCount = useAppSelector(selectCartCount);
  const wishlistCount = useAppSelector(selectWishlistCount);

  return [
    { id: "orders", label: "Orders", href: "/account/orders", Icon: OrdersIcon, count: activeOrderCount },
    { id: "saved", label: "Saved", href: "/wishlist", Icon: HeartIcon, count: wishlistCount },
    { id: "cart", label: "My cart", href: "/cart", Icon: CartIcon, count: cartCount },
    { id: "signin", label: "Sign in", href: "/signin", Icon: UserIcon, count: 0 },
  ];
}

export type UserAction = ReturnType<typeof useUserActions>[number];
