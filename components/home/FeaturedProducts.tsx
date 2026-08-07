import Container from "@/components/ui/Container";
import ProductCard from "@/components/ui/ProductCard";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import type { ProductListItem } from "@/lib/api-types";

interface FeaturedProductsProps {
  products: ProductListItem[];
}

export default function FeaturedProducts({ products }: FeaturedProductsProps) {
  if (products.length === 0) {
    return (
      <section className="py-5">
        <Container>
          <header className="mb-6">
            <h4>Featured Products</h4>
            <p className="text-secondary">No featured products available yet.</p>
          </header>
        </Container>
      </section>
    );
  }

  const [hero, ...rest] = products;

  return (
    <section className="py-5">
      <Container>
        <Reveal>
          <header className="mb-6">
            <h4>Featured Products</h4>
            <p className="text-secondary">
              Hand-picked by our team — quality you can count on
            </p>
          </header>
        </Reveal>

        <RevealGroup
          className="grid gap-4 lg:grid-cols-2 items-stretch"
          stagger={0.1}
        >
          <RevealItem className="grid">
            <ProductCard product={hero} large cta="View product" />
          </RevealItem>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {rest.map((product) => (
              <RevealItem key={product.id} className="grid">
                <ProductCard product={product} cta="View product" />
              </RevealItem>
            ))}
          </div>
        </RevealGroup>
      </Container>
    </section>
  );
}
