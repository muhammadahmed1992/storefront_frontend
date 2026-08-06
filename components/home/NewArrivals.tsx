import Link from "next/link";
import Container from "@/components/ui/Container";
import ProductCard from "@/components/ui/ProductCard";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { ArrowRightIcon } from "@/components/ui/icons";
import { getCollection } from "@/lib/catalog";

/* Catalog-tagged copy of the list, so every card links to its detail page. */
const newArrivals = getCollection("new-arrivals");

/**
 * Fresh products on a white band to break up the page rhythm.
 * Desktop: 4-column grid. Below lg: horizontal snap scroll.
 */
export default function NewArrivals() {
  return (
    <section className="my-5 py-8 bg-white border-y">
      <Container>
        <Reveal>
          <header className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h4>New Arrivals</h4>
              <p className="text-secondary">
                Fresh drops added to the catalog this week
              </p>
            </div>
            <Link
              href="/products?collection=new-arrivals"
              className="btn btn-default"
            >
              View all
              <ArrowRightIcon />
            </Link>
          </header>
        </Reveal>

        <RevealGroup
          className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory [scrollbar-width:none] lg:grid lg:grid-cols-4 lg:overflow-visible lg:pb-0"
          stagger={0.06}
        >
          {newArrivals.map((product) => (
            <RevealItem
              key={product.id}
              className="grid min-w-[72%] sm:min-w-[45%] md:min-w-[30%] snap-start lg:min-w-0"
            >
              <ProductCard product={product} />
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}
