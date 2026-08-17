import type { ProductVariant } from "@/lib/api-types";

interface ProductVariantSelectorProps {
  variants: ProductVariant[];
  selectedVariantId: number | undefined;
  onSelect: (variant: ProductVariant) => void;
}

export default function ProductVariantSelector({
  variants,
  selectedVariantId,
  onSelect,
}: ProductVariantSelectorProps) {
  if (variants.length <= 1) return null;

  return (
    <div className="grid gap-2">
      <span className="text-sm font-semibold">Variant</span>
      <div className="flex flex-wrap gap-2">
        {variants.map((entry) => {
          const outOfStock = (entry.stockQuantity ?? 0) <= 0;
          const selected = entry.id === selectedVariantId;

          return (
            <button
              key={entry.id}
              type="button"
              aria-pressed={selected}
              disabled={outOfStock && !selected}
              onClick={() => onSelect(entry)}
              className={`btn ${
                selected ? "btn-primary" : "btn-default"
              } ${outOfStock && !selected ? "opacity-50" : ""}`}
            >
              {entry.sku}
            </button>
          );
        })}
      </div>
    </div>
  );
}
