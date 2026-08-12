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
    <div className="relative z-20 mt-auto pt-1">
      {canPurchase ? (
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onAddToCartClick();
          }}
          className={`btn btn-primary w-full ${buttonClass}`.trim()}
        >
          Add to cart
        </button>
      ) : (
        <button
          type="button"
          disabled
          className={`btn btn-default w-full ${buttonClass}`.trim()}
          aria-label={`${productName} is out of stock`}
        >
          Out of stock
        </button>
      )}
    </div>
  );
}
