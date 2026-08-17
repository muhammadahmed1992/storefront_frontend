import {
  normalizeSpecificationAttributes,
  productDescriptionText,
} from "@/lib/product-detail";
import type { ProductDetailItem } from "@/lib/api-types";

interface ProductDetailsSectionProps {
  product: ProductDetailItem;
}

export default function ProductDetailsSection({
  product,
}: ProductDetailsSectionProps) {
  const description = productDescriptionText(product);
  const specifications = normalizeSpecificationAttributes(product.attributes);
  const hasIngredients = (product.ingredients?.length ?? 0) > 0;

  if (!description && !specifications.length && !hasIngredients) return null;

  return (
    <section className="card mt-6 p-5 lg:p-8">
      <h2 className="mb-4 text-lg font-semibold">Product information</h2>

      {description && (
        <div className="mb-6">
          <h3 className="mb-2 text-base font-semibold">Description</h3>
          <p className="whitespace-pre-line text-secondary leading-relaxed">
            {description}
          </p>
        </div>
      )}

      {specifications.length > 0 && (
        <div className="mb-6">
          <h3 className="mb-2 text-base font-semibold">Specifications</h3>
          <dl className="grid gap-0 border-t">
            {specifications.map((row) => (
              <div
                key={`${row.name}-${row.value}`}
                className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-4 border-b py-3 text-sm"
              >
                <dt className="text-secondary">{row.name}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {hasIngredients && (
        <div>
          <h3 className="mb-2 text-base font-semibold">Ingredients</h3>
          <ul className="flex flex-wrap gap-2">
            {product.ingredients!.map((ingredient, index) => (
              <li
                key={`${ingredient.name}-${index}`}
                className="rounded-full border bg-neutral-100 px-3 py-1 text-sm"
              >
                {ingredient.name}
                {ingredient.concentration
                  ? ` (${ingredient.concentration})`
                  : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
