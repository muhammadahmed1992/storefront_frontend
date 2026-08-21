"use client";

import {
  HeartIcon,
  CartIcon,
  UserIcon,
} from "@/components/ui/icons";
import { useAppSelector } from "@/store/hooks";
import { selectCartCount } from "@/store/slices";
import { selectWishlistCount } from "@/store/slices/wishlistSlice";
import {
  selectAuthInitializing,
  selectIsAuthenticated,
  selectUserProfile,
} from "@/store/slices/userSlice";
import { getDisplayName } from "@/services/thunks/userThunks";

export function useUserActions() {
  const cartCount = useAppSelector(selectCartCount);
  const wishlistCount = useAppSelector(selectWishlistCount);
  const authInitializing = useAppSelector(selectAuthInitializing);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const profile = useAppSelector(selectUserProfile);

  const accountLabel = authInitializing
    ? "Account"
    : isAuthenticated && profile.data
      ? getDisplayName(profile.data).split(" ")[0] ?? "Account"
      : "Sign in";

  const accountHref =
    authInitializing || isAuthenticated ? "/account" : "/signin";

  return [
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
