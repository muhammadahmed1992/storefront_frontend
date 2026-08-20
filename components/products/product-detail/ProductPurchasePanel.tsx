"use client";

import { useRouter } from "next/navigation";
import QuantityStepper from "@/components/ui/QuantityStepper";
import IconButton from "@/components/ui/IconButton";
import { CartIcon, HeartIcon } from "@/components/ui/icons";
import type { ProductVariant } from "@/lib/api-types";

interface ProductPurchasePanelProps {
  productName: string;
  variant: ProductVariant | undefined;
  pricing: { price: string; oldPrice?: string };
  quantity: number;
  onQuantityChange: (value: number) => void;
  inStock: boolean;
  canBuy: boolean;
  wishlisted: boolean;
  onAddToCart: () => void;
  onBuyNow: () => void;
  onToggleWishlist: () => void;
}

export default function ProductPurchasePanel({
  productName,
  variant,
  pricing,
  quantity,
  onQuantityChange,
  inStock,
  canBuy,
  wishlisted,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
}: ProductPurchasePanelProps) {
  const router = useRouter();

  return (
    <div className="card border-2 border-primary p-6 shadow-lg lg:sticky lg:top-4">
      <div className="mb-5 border-b pb-5">
        <div className="mb-2">
          <strong className="text-3xl font-bold text-primary block">
            {pricing.price}
          </strong>
          {pricing.oldPrice && (
            <del className="ml-3 text-base text-secondary">{pricing.oldPrice}</del>
          )}
        </div>

        {variant?.sku && (
          <p className="text-xs text-secondary">
            SKU: <span className="font-semibold text-neutral-700">{variant.sku}</span>
          </p>
        )}
      </div>

      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[120px]">
          <label className="mb-2 block text-sm font-semibold text-neutral-700">
            Quantity
          </label>
          <QuantityStepper
            value={quantity}
            onChange={onQuantityChange}
            max={inStock && variant ? variant.stockQuantity : 1}
            label={`quantity of ${productName}`}
          />
        </div>
        <div>
          <IconButton
            label={
              wishlisted
                ? `Remove ${productName} from wishlist`
                : `Save ${productName} for later`
            }
            aria-pressed={wishlisted}
            onClick={onToggleWishlist}
            className="h-11 w-11 rounded-full"
          >
            <HeartIcon
              className={wishlisted ? "fill-red-500 text-red-500" : undefined}
            />
          </IconButton>
        </div>
      </div>

      <div className="grid gap-3">
        <button
          type="button"
          onClick={onAddToCart}
          disabled={!canBuy}
          className="btn btn-primary btn-lg w-full disabled:opacity-50"
        >
          <CartIcon />
          {canBuy ? "Add to cart" : "Unavailable"}
        </button>
        <button
          type="button"
          onClick={onBuyNow}
          disabled={!canBuy}
          className="btn btn-default btn-lg w-full disabled:opacity-50"
        >
          Buy now
        </button>
        <button
          type="button"
          onClick={() => router.push("/cart")}
          className="btn btn-ghost btn-sm w-full"
        >
          View cart
        </button>
      </div>
    </div>
  );
}
