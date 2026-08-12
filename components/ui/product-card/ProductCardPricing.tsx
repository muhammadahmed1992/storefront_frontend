import type { ProductCardLayout } from "@/components/ui/product-card/product-card-config";

interface ProductCardPricingProps {
  price: string;
  oldPrice?: string;
  layout: ProductCardLayout;
}

/** Reference-style row: bold current price + smaller gray strikethrough reference. */
export default function ProductCardPricing({
  price,
  oldPrice,
  layout,
}: ProductCardPricingProps) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={`${layout.priceClass} font-bold text-neutral-1000`}>
        {price}
      </span>
      {oldPrice && (
        <del className={`${layout.oldPriceClass} font-normal text-neutral-500`}>
          {oldPrice}
        </del>
      )}
    </div>
  );
}
