"use client";

import { useState, type KeyboardEvent } from "react";
import { CloseIcon } from "@/components/ui/icons";
import { toast } from "@/lib/toast";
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
 * Uses a div + button (not a nested form) so it works inside checkout forms.
 */
export default function PromoCodeBox({ items }: PromoCodeBoxProps) {
  const dispatch = useAppDispatch();
  const promotionsEnabled = useAppSelector(selectFeatureEnabled("promotions"));
  const appliedCode = useAppSelector(selectPromoCode);
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!promotionsEnabled) return null;

  const apply = async () => {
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

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void apply();
    }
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
          onClick={() => {
            dispatch(setPromoCode(null));
            toast.info("Promo code removed");
          }}
          className="btn btn-default btn-icon h-8 w-8"
        >
          <CloseIcon />
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-1">
      <div className="flex gap-2">
        <input
          type="text"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Promo code"
          aria-label="Promo code"
          className="form-control flex-1"
        />
        <button
          type="button"
          disabled={checking || !code.trim() || items.length === 0}
          onClick={() => void apply()}
          className="btn btn-default disabled:opacity-50"
        >
          {checking ? "Checking…" : "Apply"}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
