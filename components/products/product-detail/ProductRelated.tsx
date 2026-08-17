import ProductCard from "@/components/ui/ProductCard";
import type { ProductListItem } from "@/lib/api-types";

interface ProductRelatedProps {
  products: ProductListItem[];
}

export default function ProductRelated({ products }: ProductRelatedProps) {
  if (!products.length) return null;

  return (
    <section className="mt-10">
      <h2 className="mb-4 text-lg font-semibold">Related products</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
