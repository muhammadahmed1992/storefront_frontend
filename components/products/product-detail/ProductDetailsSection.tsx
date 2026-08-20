import {
  buildSpecificationRows,
  hasProductDetailsContent,
  productDescriptionText,
} from "@/lib/product-detail";
import type { ProductDetailItem, ProductVariant } from "@/lib/api-types";

interface ProductDetailsSectionProps {
  product: ProductDetailItem;
  variant?: ProductVariant;
  /** Side-by-side specs + list-style ingredients when the reviews column is hidden. */
  splitAttributes?: boolean;
}

/**
 * Displays product information sections conditionally:
 * - Description: from product.description field
 * - Specifications: product.attributes + active variant.attributes (merged; backend-filtered)
 * - Ingredients: from product.ingredients (never shown in Specifications)
 *
 * Each section only renders when data exists. No empty placeholders.
 */
function SpecificationTable({
  rows,
}: {
  rows: ReturnType<typeof buildSpecificationRows>;
}) {
  return (
    <dl className="border-t border-neutral-200">
      {rows.map((row, index) => (
        <div
          key={`${row.name}-${index}`}
          className="grid grid-cols-[minmax(0,180px)_minmax(0,1fr)] gap-4 border-b border-neutral-200 py-3.5 text-sm sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)]"
        >
          <dt className="font-semibold text-neutral-900">{row.name}</dt>
          <dd className="text-neutral-700">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function IngredientsTable({ ingredients }: { ingredients: NonNullable<ProductDetailItem["ingredients"]> }) {
  return (
    <dl className="border-t border-neutral-200">
      {ingredients.map((ingredient, index) => (
        <div
          key={`${ingredient.name}-${index}`}
          className="grid grid-cols-[minmax(0,180px)_minmax(0,1fr)] gap-4 border-b border-neutral-200 py-3.5 text-sm sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)]"
        >
          <dt className="font-semibold text-neutral-900">{ingredient.name}</dt>
          <dd className="text-neutral-700">
            {ingredient.concentration?.trim() ?? ""}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function ProductDetailsSection({
  product,
  variant,
  splitAttributes = false,
}: ProductDetailsSectionProps) {
  const description = productDescriptionText(product);
  const specifications = buildSpecificationRows(product.attributes, variant);
  const hasIngredients = (product.ingredients?.length ?? 0) > 0;

  if (!hasProductDetailsContent(product, variant)) return null;

  return (
    <section>
      <h2 className="mb-5 text-xl font-bold text-neutral-900">
        Detailed information
      </h2>

      {description && (
        <div className="mb-8">
          <p className="whitespace-pre-line text-base leading-7 text-neutral-700">
            {description}
          </p>
        </div>
      )}

      {splitAttributes && (specifications.length > 0 || hasIngredients) ? (
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
          {specifications.length > 0 && (
            <div>
              <h3 className="mb-3 text-lg font-bold text-neutral-900">
                Specifications
              </h3>
              <SpecificationTable rows={specifications} />
            </div>
          )}
          {hasIngredients && (
            <div>
              <h3 className="mb-3 text-lg font-bold text-neutral-900">
                Ingredients
              </h3>
              <IngredientsTable ingredients={product.ingredients!} />
            </div>
          )}
        </div>
      ) : (
        <>
          {specifications.length > 0 && (
            <div className="mb-8">
              <h3 className="mb-3 text-lg font-bold text-neutral-900">
                Specifications
              </h3>
              <SpecificationTable rows={specifications} />
            </div>
          )}

          {hasIngredients && (
            <div>
              <h3 className="mb-3 text-base font-semibold text-neutral-900">
                Ingredients
              </h3>
              <ul className="flex flex-wrap gap-2.5">
                {product.ingredients!.map((ingredient, index) => (
                  <li
                    key={`${ingredient.name}-${index}`}
                    className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800"
                  >
                    {ingredient.name}
                    {ingredient.concentration && (
                      <span className="ml-1.5 text-xs text-neutral-600">
                        ({ingredient.concentration})
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
