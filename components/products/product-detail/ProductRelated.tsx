import ProductCard from "@/components/ui/ProductCard";
import type { ProductListItem } from "@/lib/api-types";

interface ProductRelatedProps {
  products: ProductListItem[];
}

/**
 * Displays related/recommended products using existing ProductCard component.
 * Only renders when related products are available from backend.
 */
export default function ProductRelated({ products }: ProductRelatedProps) {
  if (!products.length) return null;

  return (
    <section className="mt-10">
      <h2 className="mb-5 text-xl font-bold">You may also like</h2>
      <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
