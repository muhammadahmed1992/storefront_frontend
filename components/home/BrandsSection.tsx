import Link from "next/link";
import Container from "@/components/ui/Container";
import BrandCard from "@/components/ui/BrandCard";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { ArrowRightIcon } from "@/components/ui/icons";
import { scaleIn } from "@/lib/animations";
import { popularBrands } from "@/lib/brands-data";

export default function BrandsSection() {
  return (
    <section className="pb-5">
      <Container>
        <div className="card p-6">
          <Reveal>
            <header className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h4>Popular brands</h4>
                <p className="text-secondary">
                  Official stores from trusted manufacturers
                </p>
              </div>
              <Link href="/brands" className="btn btn-default">
                Show more
                <ArrowRightIcon />
              </Link>
            </header>
          </Reveal>

          <RevealGroup
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
            stagger={0.05}
          >
            {popularBrands.map((brand) => (
              <RevealItem key={brand.slug} variants={scaleIn} className="grid">
                <BrandCard brand={brand} />
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </Container>
    </section>
  );
}
