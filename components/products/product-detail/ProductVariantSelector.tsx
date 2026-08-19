import type { ProductVariant } from "@/lib/api-types";
import type { VariantOptionGroup } from "@/lib/product-detail";
import { getVariantLabel } from "@/lib/product-detail";

interface ProductVariantSelectorProps {
  variants: ProductVariant[];
  selectedVariantId: number | undefined;
  variantOptionGroups: VariantOptionGroup[];
  useAttributeSelector: boolean;
  optionSelection: Record<number, string>;
  onSelectVariant: (variant: ProductVariant) => void;
  onSelectOption: (attributeTypeId: number, valueKey: string) => void;
}

function isOptionAvailable(
  variants: ProductVariant[],
  attributeTypeId: number,
  valueKey: string,
  optionSelection: Record<number, string>
): boolean {
  return variants.some((variant) => {
    const attributes = variant.attributes ?? [];
    const hasOption = attributes.some((attribute) => {
      const typeId = attribute.attributeTypeId;
      const key = String(attribute.attributeValueId ?? attribute.attributeValue ?? "");
      return typeId === attributeTypeId && key === valueKey;
    });
    if (!hasOption) return false;

    return Object.entries(optionSelection).every(([typeId, selectedKey]) => {
      if (Number(typeId) === attributeTypeId) return true;
      const match = attributes.find((attribute) => attribute.attributeTypeId === Number(typeId));
      if (!match) return true;
      return String(match.attributeValueId ?? match.attributeValue ?? "") === selectedKey;
    });
  });
}

export default function ProductVariantSelector({
  variants,
  selectedVariantId,
  variantOptionGroups,
  useAttributeSelector,
  optionSelection,
  onSelectVariant,
  onSelectOption,
}: ProductVariantSelectorProps) {
  if (variants.length <= 1) return null;

  if (useAttributeSelector && variantOptionGroups.length > 0) {
    return (
      <div className="grid gap-4">
        {variantOptionGroups.map((group) => (
          <div key={group.attributeTypeId} className="grid gap-2.5">
            <label className="text-sm font-semibold text-neutral-900">
              {group.name}
            </label>
            <div className="flex flex-wrap gap-2.5">
              {group.options.map((option) => {
                const selected =
                  optionSelection[group.attributeTypeId] === option.valueKey;
                const available = isOptionAvailable(
                  variants,
                  group.attributeTypeId,
                  option.valueKey,
                  optionSelection
                );

                return (
                  <button
                    key={option.valueKey}
                    type="button"
                    aria-pressed={selected}
                    disabled={!available && !selected}
                    onClick={() =>
                      onSelectOption(group.attributeTypeId, option.valueKey)
                    }
                    className={`btn btn-sm ${
                      selected ? "btn-primary" : "btn-default"
                    } ${!available && !selected ? "cursor-not-allowed opacity-40 line-through" : ""}`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-2.5">
      <label className="text-sm font-semibold text-neutral-900">Options</label>
      <div className="flex flex-wrap gap-2.5">
        {variants.map((entry) => {
          const outOfStock = (entry.stockQuantity ?? 0) <= 0;
          const selected = entry.id === selectedVariantId;

          return (
            <button
              key={entry.id}
              type="button"
              aria-pressed={selected}
              disabled={outOfStock && !selected}
              onClick={() => onSelectVariant(entry)}
              className={`btn btn-sm ${
                selected ? "btn-primary" : "btn-default"
              } ${outOfStock && !selected ? "cursor-not-allowed opacity-40 line-through" : ""}`}
            >
              {getVariantLabel(entry)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
