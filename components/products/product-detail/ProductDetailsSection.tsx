import type { ProductDetailItem } from "@/lib/api-types";

interface ProductDetailsSectionProps {
  product: ProductDetailItem;
}

export default function ProductDetailsSection({
  product,
}: ProductDetailsSectionProps) {
  const hasDescription =
    Boolean(product.description) &&
    product.description !== product.shortDescription;
  const hasAttributes = (product.attributes?.length ?? 0) > 0;
  const hasIngredients = (product.ingredients?.length ?? 0) > 0;

  if (!hasDescription && !hasAttributes && !hasIngredients) return null;

  return (
    <section className="card mt-6 p-5 lg:p-8">
      <h2 className="mb-4 text-lg font-semibold">Product information</h2>

      {hasDescription && (
        <div className="mb-6">
          <h3 className="mb-2 text-base font-semibold">About this product</h3>
          <p className="whitespace-pre-line text-secondary leading-relaxed">
            {product.description}
          </p>
        </div>
      )}

      {hasAttributes && (
        <div className="mb-6">
          <h3 className="mb-2 text-base font-semibold">Specifications</h3>
          <dl className="grid gap-0 border-t">
            {product.attributes!.map((attribute) => (
              <div
                key={attribute.id}
                className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-4 border-b py-3 text-sm"
              >
                <dt className="text-secondary">{attribute.name}</dt>
                <dd>{attribute.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {hasIngredients && (
        <div>
          <h3 className="mb-2 text-base font-semibold">Ingredients</h3>
          <ul className="flex flex-wrap gap-2">
            {product.ingredients!.map((ingredient) => (
              <li
                key={ingredient.id}
                className="rounded-full border bg-neutral-100 px-3 py-1 text-sm"
              >
                {ingredient.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
