import {
  buildSpecificationRows,
  productDescriptionText,
} from "@/lib/product-detail";
import type { ProductDetailItem, ProductVariant } from "@/lib/api-types";

interface ProductDetailsSectionProps {
  product: ProductDetailItem;
  variant?: ProductVariant;
}

/**
 * Displays product information sections conditionally:
 * - Description: from product.description field
 * - Specifications: product.attributes + active variant.attributes (merged; backend-filtered)
 * - Ingredients: from product.ingredients (never shown in Specifications)
 * 
 * Each section only renders when data exists. No empty placeholders.
 */
export default function ProductDetailsSection({
  product,
  variant,
}: ProductDetailsSectionProps) {
  const description = productDescriptionText(product);
  const specifications = buildSpecificationRows(product.attributes, variant);
  const hasIngredients = (product.ingredients?.length ?? 0) > 0;

  // Only render if at least one section has data
  if (!description && !specifications.length && !hasIngredients) return null;

  return (
    <section className="card mt-8 p-6 lg:p-8">
      <h2 className="mb-5 text-xl font-bold">Product information</h2>

      {description && (
        <div className="mb-6">
          <h3 className="mb-2.5 text-base font-semibold text-neutral-900">
            Description
          </h3>
          <p className="whitespace-pre-line text-sm leading-relaxed text-secondary">
            {description}
          </p>
        </div>
      )}

      {specifications.length > 0 && (
        <div className="mb-6">
          <h3 className="mb-3 text-base font-semibold text-neutral-900">
            Specifications
          </h3>
          <dl className="grid gap-0 overflow-hidden rounded-lg border">
            {specifications.map((row, index) => (
              <div
                key={`${row.name}-${index}`}
                className={`grid grid-cols-[minmax(0,140px)_minmax(0,1fr)] gap-4 px-4 py-3 text-sm sm:grid-cols-[minmax(0,180px)_minmax(0,1fr)] ${
                  index % 2 === 0 ? "bg-neutral-50" : "bg-white"
                }`}
              >
                <dt className="font-medium text-neutral-700">{row.name}</dt>
                <dd className="text-neutral-900">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {hasIngredients && (
        <div>
          <h3 className="mb-3 text-base font-semibold text-neutral-900">
            Ingredients
          </h3>
          <ul className="flex flex-wrap gap-2">
            {product.ingredients!.map((ingredient, index) => (
              <li
                key={`${ingredient.name}-${index}`}
                className="rounded-full border border-neutral-300 bg-white px-3.5 py-1.5 text-sm font-medium text-neutral-800 shadow-sm"
              >
                {ingredient.name}
                {ingredient.concentration && (
                  <span className="ml-1 text-xs text-neutral-600">
                    ({ingredient.concentration})
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
