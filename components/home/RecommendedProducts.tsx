import Container from "@/components/ui/Container";
import ProductCard from "@/components/ui/ProductCard";
import { recommendedProducts } from "@/lib/home-data";

export default function RecommendedProducts() {
  return (
    <section className="py-2">
      <Container>
        <header className="mb-6">
          <h4>Recommended items</h4>
        </header>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {recommendedProducts.map((product, index) => (
            <ProductCard key={index} product={product} />
          ))}
        </div>
      </Container>
    </section>
  );
}
