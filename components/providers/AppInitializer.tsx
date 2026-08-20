"use client";

import { useEffect, type ReactNode } from "react";
import { useAppDispatch } from "@/store/hooks";
import {
  fetchCurrentUser,
  fetchStorefrontFeatures,
  fetchStorefrontSettings,
} from "@/services/thunks/userThunks";
import {
  fetchWishlistCount,
  fetchWishlistProductIds,
} from "@/services/thunks/wishlistThunks";
import { fetchCart } from "@/services/thunks/cartThunks";
import { setCurrency } from "@/store/slices/userSlice";

interface AppInitializerProps {
  children: ReactNode;
  initialCurrency?: string;
}

/** Hydrates settings, session, and wishlist on the client after SSR shell data. */
export default function AppInitializer({
  children,
  initialCurrency,
}: AppInitializerProps) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (initialCurrency) {
      dispatch(setCurrency(initialCurrency));
    }
    dispatch(fetchStorefrontSettings());
    dispatch(fetchStorefrontFeatures());

    dispatch(fetchCurrentUser()).then((result) => {
      if (fetchCurrentUser.fulfilled.match(result)) {
        dispatch(fetchWishlistProductIds());
        dispatch(fetchWishlistCount());
        dispatch(fetchCart());
      }
    });
  }, [dispatch, initialCurrency]);

  return children;
}
