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
    <div className="card border-2 border-primary p-4 lg:sticky lg:top-4">
      <div className="mb-1">
        <strong className="text-2xl">{pricing.price}</strong>
        {pricing.oldPrice && (
          <del className="ml-2 text-lg text-secondary">{pricing.oldPrice}</del>
        )}
      </div>

      {variant?.sku && (
        <p className="text-sm text-secondary">
          SKU: <span className="text-neutral-1000">{variant.sku}</span>
        </p>
      )}

      <div className="my-5 flex flex-wrap items-center gap-3">
        <QuantityStepper
          value={quantity}
          onChange={onQuantityChange}
          max={inStock && variant ? variant.stockQuantity : 1}
          label={`quantity of ${productName}`}
        />
        <IconButton
          label={
            wishlisted
              ? `Remove ${productName} from wishlist`
              : `Save ${productName} for later`
          }
          aria-pressed={wishlisted}
          onClick={onToggleWishlist}
          className="rounded-full"
        >
          <HeartIcon
            className={wishlisted ? "fill-red-500 text-red-500" : undefined}
          />
        </IconButton>
      </div>

      <div className="grid gap-2">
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
          className="btn btn-default w-full disabled:opacity-50"
        >
          Buy now
        </button>
        <button
          type="button"
          onClick={() => router.push("/cart")}
          className="btn btn-default w-full"
        >
          View cart
        </button>
      </div>
    </div>
  );
}
