import Link from "next/link";
import MediaImage from "@/components/ui/MediaImage";
import Container from "@/components/ui/Container";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { ArrowRightIcon } from "@/components/ui/icons";
import { scaleIn } from "@/lib/animations";
import { resolveMediaUrl } from "@/lib/media";
import type { BrandListItem } from "@/lib/api-types";

interface BrandsSectionProps {
  brands: BrandListItem[];
}

export default function BrandsSection({ brands }: BrandsSectionProps) {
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

          {brands.length === 0 ? (
            <p className="text-secondary">No brands available yet.</p>
          ) : (
            <RevealGroup
              className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
              stagger={0.05}
            >
              {brands.map((brand) => (
                <RevealItem key={brand.id} variants={scaleIn} className="grid">
                  <Link
                    href={
                      brand.slug ? `/brands/${brand.slug}` : "/brands"
                    }
                    className="card group items-center justify-center p-4 transition-[border-color,box-shadow,transform] duration-200 hover:border-primary-300 hover:shadow-card hover:-translate-y-1"
                  >
                    <MediaImage
                      src={resolveMediaUrl(brand.logoUrl ?? brand.logo_url)}
                      alt={`${brand.name} logo`}
                      width={150}
                      height={48}
                      className="h-10 w-auto grayscale opacity-70 transition-[filter,opacity,transform] duration-200 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105"
                    />
                  </Link>
                </RevealItem>
              ))}
            </RevealGroup>
          )}
        </div>
      </Container>
    </section>
  );
}
