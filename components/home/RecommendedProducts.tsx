import Container from "@/components/ui/Container";
import Carousel from "@/components/ui/Carousel";
import ProductCard from "@/components/ui/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import { recommendedProducts } from "@/lib/home-data";

export default function RecommendedProducts() {
  return (
    <section className="py-2">
      <Container>
        <Reveal>
          <header className="mb-6">
            <h4>Recommended items</h4>
          </header>

          <Carousel
            perView={{ base: 2, md: 3, lg: 5 }}
            spacing={16}
            loop
            autoplay
            ariaLabel="Recommended items"
          >
            {recommendedProducts.map((product, index) => (
              <ProductCard key={index} product={product} />
            ))}
          </Carousel>
        </Reveal>
      </Container>
    </section>
  );
}
