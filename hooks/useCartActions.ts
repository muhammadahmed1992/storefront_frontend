"use client";

import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { toast } from "@/lib/toast";
import {
  clearCart,
  removeFromCart,
  setPromoCode,
  setQuantity,
} from "@/store/slices/cartSlice";
import { selectIsAuthenticated } from "@/store/slices/userSlice";
import {
  addCartItem,
  clearCartApi,
  removeCartItem,
  updateCartItem,
} from "@/services/thunks/cartThunks";
import type { ProductRef } from "@/lib/catalog";
import { addToCart } from "@/store/slices";

/** Cart mutations — server-backed when signed in, local Redux for guests. */
export function useCartActions() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  const addItem = useCallback(
    (payload: ProductRef & { quantity?: number }) => {
      const { quantity = 1, productId, variantId } = payload;
      if (productId == null) return;

      if (isAuthenticated) {
        dispatch(addCartItem({ productId, variantId, quantity }));
        return;
      }

      dispatch(addToCart(payload));
      toast.success("Added to cart");
    },
    [dispatch, isAuthenticated]
  );

  const changeQuantity = useCallback(
    (line: { id: string; cartItemId?: number; quantity: number }, quantity: number) => {
      if (isAuthenticated && line.cartItemId != null) {
        dispatch(updateCartItem({ cartItemId: line.cartItemId, quantity }));
        return;
      }

      dispatch(setQuantity({ id: line.id, quantity }));
    },
    [dispatch, isAuthenticated]
  );

  const removeItem = useCallback(
    (line: { id: string; cartItemId?: number }) => {
      if (isAuthenticated && line.cartItemId != null) {
        dispatch(removeCartItem(line.cartItemId));
        return;
      }

      dispatch(removeFromCart(line.id));
      toast.success("Removed from cart");
    },
    [dispatch, isAuthenticated]
  );

  const clearAll = useCallback(async () => {
    if (isAuthenticated) {
      await dispatch(clearCartApi());
      dispatch(setPromoCode(null));
      return;
    }

    dispatch(clearCart());
  }, [dispatch, isAuthenticated]);

  return { addItem, changeQuantity, removeItem, clearAll, isAuthenticated };
}
