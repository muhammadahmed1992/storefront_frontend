"use client";

import Container from "@/components/ui/Container";
import Carousel from "@/components/ui/Carousel";
import ProductCard from "@/components/ui/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import type { ProductListItem } from "@/lib/api-types";

interface RecommendedProductsProps {
  products: ProductListItem[];
}

export default function RecommendedProducts({
  products,
}: RecommendedProductsProps) {
  return (
    <section className="py-2">
      <Container>
        <Reveal>
          <header className="mb-6">
            <h4>Recommended items</h4>
            <p className="text-secondary">Popular choices right now</p>
          </header>

          {products.length === 0 ? (
            <p className="text-secondary">No recommendations available yet.</p>
          ) : (
            <Carousel
              perView={{ base: 1, sm: 2, md: 3, lg: 5 }}
              spacing={16}
              loop
              autoplay
              ariaLabel="Recommended items"
            >
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="compact"
                />
              ))}
            </Carousel>
          )}
        </Reveal>
      </Container>
    </section>
  );
}
