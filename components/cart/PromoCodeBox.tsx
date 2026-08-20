"use client";

import { useState, type FormEvent } from "react";
import { CloseIcon } from "@/components/ui/icons";
import { applyPromoCode } from "@/services/thunks/cartThunks";
import type { OrderItemInput } from "@/lib/api-types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectFeatureEnabled,
  selectPromoCode,
  setPromoCode,
} from "@/store/slices";

interface PromoCodeBoxProps {
  /** Cart contents sent with POST /orders/preview when applying a code. */
  items: OrderItemInput[];
}

/**
 * Promo code entry — validated through POST /orders/preview with the code.
 * The accepted code is kept in the cart slice and sent with preview/create.
 */
export default function PromoCodeBox({ items }: PromoCodeBoxProps) {
  const dispatch = useAppDispatch();
  const promotionsEnabled = useAppSelector(selectFeatureEnabled("promotions"));
  const appliedCode = useAppSelector(selectPromoCode);
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!promotionsEnabled) return null;

  const apply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const promoCode = code.trim();
    if (!promoCode || items.length === 0) return;

    setChecking(true);
    setError(null);

    const result = await dispatch(applyPromoCode({ items, promoCode }));
    if (applyPromoCode.fulfilled.match(result)) {
      setCode("");
    } else {
      setError(result.payload ?? "This code is not valid.");
    }

    setChecking(false);
  };

  if (appliedCode) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-base border border-green-300 bg-green-50 px-3 py-2">
        <span className="text-sm">
          Promo code <strong>{appliedCode}</strong> applied
        </span>
        <button
          type="button"
          aria-label="Remove promo code"
          onClick={() => dispatch(setPromoCode(null))}
          className="btn btn-default btn-icon h-8 w-8"
        >
          <CloseIcon />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={apply} className="grid gap-1">
      <div className="flex gap-2">
        <input
          type="text"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="Promo code"
          aria-label="Promo code"
          className="form-control flex-1"
        />
        <button
          type="submit"
          disabled={checking || !code.trim() || items.length === 0}
          className="btn btn-default disabled:opacity-50"
        >
          {checking ? "Checking…" : "Apply"}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
