import Container from "@/components/ui/Container";
import ProductCard from "@/components/ui/ProductCard";
import SectionActionLink from "@/components/ui/SectionActionLink";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import type { ProductListItem } from "@/lib/api-types";

interface NewArrivalsProps {
  products: ProductListItem[];
}

export default function NewArrivals({ products }: NewArrivalsProps) {
  return (
    <section className="my-5 py-6 sm:py-8 bg-white border-y">
      <Container>
        <Reveal>
          <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h4>New Arrivals</h4>
              <p className="text-secondary">
                Fresh drops added to the catalog this week
              </p>
            </div>
            <SectionActionLink href="/products?sortBy=created_at&sortDir=desc">
              View all
            </SectionActionLink>
          </header>
        </Reveal>

        {products.length === 0 ? (
          <p className="text-secondary">No new products yet.</p>
        ) : (
          <RevealGroup
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] sm:gap-4 md:grid md:grid-cols-2 md:overflow-visible md:pb-0 lg:grid-cols-4"
            stagger={0.06}
          >
            {products.map((product) => (
              <RevealItem
                key={product.id}
                className="grid min-w-[78%] snap-start sm:min-w-[48%] md:min-w-0"
              >
                <ProductCard product={product} />
              </RevealItem>
            ))}
          </RevealGroup>
        )}
      </Container>
    </section>
  );
}
