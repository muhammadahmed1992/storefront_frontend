"use client";

import Image from "next/image";
import Link from "next/link";
import IconButton from "@/components/ui/IconButton";
import { CartIcon, CloseIcon } from "@/components/ui/icons";
import { useCartPreview } from "@/hooks/useCartPreview";
import { useCartActions } from "@/hooks/useCartActions";
import { findPreviewLineItem } from "@/lib/cart";
import { formatMoney } from "@/lib/format";
import { useAppSelector } from "@/store/hooks";
import {
  selectCartLines,
  selectCartSubtotal,
  selectCurrency,
} from "@/store/slices";

/**
 * Hover panel under the header cart link: empty state when the cart has nothing,
 * otherwise cart lines with backend-synced subtotal from POST /orders/preview.
 */
export default function CartDropdown() {
  const { removeItem } = useCartActions();
  const lines = useAppSelector(selectCartLines);
  const subtotal = useAppSelector(selectCartSubtotal);
  const currencyCode = useAppSelector(selectCurrency);
  const previewState = useCartPreview();
  const preview = previewState.data;

  return (
    <div className="dropdown right-0 hidden w-80 p-4 group-hover:block group-focus-within:block">
      <h6 className="mb-3">Shopping cart</h6>

      {lines.length === 0 ? (
        <div className="py-4 text-center">
          <CartIcon aria-hidden className="mx-auto h-12 w-12 text-neutral-300" />
          <p className="mt-2 text-secondary">Your cart is empty</p>
        </div>
      ) : (
        <>
          <ul className="flex max-h-80 flex-col gap-3 overflow-y-auto">
            {lines.map((line) => {
              const previewLine = findPreviewLineItem(
                line,
                preview?.lineItems
              );
              const unitPrice = previewLine?.unitPrice;
              const displayName = previewLine?.productName ?? line.name;

              return (
                <li key={line.id} className="flex items-center gap-3">
                  <span className="h-12 w-12 shrink-0 overflow-hidden rounded-base border bg-neutral-100">
                    <Image
                      src={line.image}
                      alt={displayName}
                      width={48}
                      height={48}
                      className="h-full w-full object-cover"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{displayName}</span>
                    <span className="text-sm text-secondary">
                      {line.quantity} ×{" "}
                      <strong>
                        {unitPrice != null
                          ? formatMoney(unitPrice, currencyCode)
                          : line.price}
                      </strong>
                    </span>
                  </span>
                  <IconButton
                    label={`Remove ${displayName} from cart`}
                    onClick={() => removeItem(line)}
                    className="h-8 w-8"
                  >
                    <CloseIcon />
                  </IconButton>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 flex items-center justify-between border-t pt-3">
            <span className="text-secondary">Subtotal</span>
            <strong>{formatMoney(subtotal, currencyCode)}</strong>
          </div>
        </>
      )}

      <Link href="/cart" className="btn btn-default mt-3 w-full rounded-full">
        Go to cart
      </Link>
    </div>
  );
}
