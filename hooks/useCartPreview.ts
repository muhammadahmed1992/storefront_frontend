"use client";

import { useEffect } from "react";
import { cartLinesToOrderItems } from "@/lib/cart";
import { previewCart } from "@/services/thunks/cartThunks";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectCartLines,
  selectCartPreviewKey,
  selectPromoCode,
} from "@/store/slices";

/** Keeps cart pricing in sync with POST /orders/preview. */
export function useCartPreview() {
  const dispatch = useAppDispatch();
  const lines = useAppSelector(selectCartLines);
  const promoCode = useAppSelector(selectPromoCode);
  const previewKey = useAppSelector(selectCartPreviewKey);

  useEffect(() => {
    const items = cartLinesToOrderItems(lines);
    if (items.length === 0) {
      dispatch(previewCart({ items: [], promoCode }));
      return;
    }

    dispatch(previewCart({ items, promoCode }));
  }, [dispatch, previewKey, promoCode]);

  return useAppSelector((state) => state.cart.preview);
}
