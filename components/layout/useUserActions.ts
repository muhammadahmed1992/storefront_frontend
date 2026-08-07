"use client";

import {
  OrdersIcon,
  HeartIcon,
  CartIcon,
  UserIcon,
} from "@/components/ui/icons";
import { useAppSelector } from "@/store/hooks";
import { selectCartCount } from "@/store/slices";
import { selectWishlistCount } from "@/store/slices/wishlistSlice";
import {
  selectIsAuthenticated,
  selectUserProfile,
} from "@/store/slices/userSlice";
import { getDisplayName } from "@/services/thunks/userThunks";
import { recentOrders } from "@/lib/home-data";

const activeOrderCount = recentOrders.filter(
  (order) => order.status !== "Delivered"
).length;

export function useUserActions() {
  const cartCount = useAppSelector(selectCartCount);
  const wishlistCount = useAppSelector(selectWishlistCount);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const profile = useAppSelector(selectUserProfile);

  const accountLabel =
    isAuthenticated && profile.data
      ? getDisplayName(profile.data).split(" ")[0] ?? "Account"
      : "Sign in";

  const accountHref = isAuthenticated ? "/account/orders" : "/signin";

  return [
    {
      id: "orders",
      label: "Orders",
      href: "/account/orders",
      Icon: OrdersIcon,
      count: activeOrderCount,
    },
    {
      id: "saved",
      label: "Saved",
      href: "/wishlist",
      Icon: HeartIcon,
      count: wishlistCount,
    },
    {
      id: "cart",
      label: "My cart",
      href: "/cart",
      Icon: CartIcon,
      count: cartCount,
    },
    {
      id: "signin",
      label: accountLabel,
      href: accountHref,
      Icon: UserIcon,
      count: 0,
    },
  ];
}

export type UserAction = ReturnType<typeof useUserActions>[number];
