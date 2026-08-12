import Container from "@/components/ui/Container";
import BrandMarquee from "@/components/home/BrandMarquee";
import SectionActionLink from "@/components/ui/SectionActionLink";
import { Reveal } from "@/components/ui/Reveal";
import type { BrandListItem } from "@/lib/api-types";

interface BrandsSectionProps {
  brands: BrandListItem[];
}

export default function BrandsSection({ brands }: BrandsSectionProps) {
  return (
    <section className="border-y bg-neutral-50 py-6 sm:py-8">
      <Container>
        <Reveal>
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h4>Popular brands</h4>
              <p className="text-secondary">
                Official stores from trusted manufacturers
              </p>
            </div>
            <SectionActionLink href="/brands">Show more</SectionActionLink>
          </header>
        </Reveal>
      </Container>

      {brands.length === 0 ? (
        <Container className="mt-4">
          <p className="text-secondary">No brands available yet.</p>
        </Container>
      ) : (
        <div className="brand-marquee-shell relative mt-5 w-full sm:mt-6">
          <BrandMarquee brands={brands} />
        </div>
      )}
    </section>
  );
}
