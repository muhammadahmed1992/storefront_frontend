import { ShoppingBagIcon } from "@/components/ui/icons";

interface ProductCardActionsProps {
  productName: string;
  canPurchase: boolean;
  buttonClass: string;
  onAddToCartClick: () => void;
}


export default function ProductCardActions({
  productName,
  canPurchase,
  buttonClass,
  onAddToCartClick,
}: ProductCardActionsProps) {
  return (
    <div className="relative z-20 pt-1">
      {canPurchase ? (
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onAddToCartClick();
          }}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border-0 bg-neutral-200 font-medium text-neutral-800 shadow-none transition-[background-color,color] duration-150 hover:bg-neutral-300 hover:text-neutral-1000 active:bg-neutral-300 hover:cursor-pointer ${buttonClass}`.trim()}
        >
      <ShoppingBagIcon className="h-4 w-4" />
          Add to cart
        </button>
      ) : (
        <button
          type="button"
          disabled
          className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border-0 bg-neutral-100 font-medium text-neutral-500 ${buttonClass}`.trim()}
          aria-label={`${productName} is out of stock`}
        >
          Out of stock
        </button>
      )}
    </div>
  );
}
