import Link from "next/link";
import MediaImage from "@/components/ui/MediaImage";
import { resolveMediaUrl } from "@/lib/media";
import type { BrandListItem } from "@/lib/api-types";

interface BrandMarqueeProps {
  brands: BrandListItem[];
}

/** Continuous horizontal brand strip — logos at natural size, no borders. */
export default function BrandMarquee({ brands }: BrandMarqueeProps) {
  const loop = [...brands, ...brands];

  return (
    <div className="brand-marquee overflow-hidden">
      <div
        className="brand-marquee__track flex w-max items-center"
        style={
          {
            "--brand-marquee-duration": `${Math.max(brands.length * 4, 24)}s`,
          } as React.CSSProperties
        }
      >
        {loop.map((brand, index) => (
          <Link
            key={`${brand.id}-${index}`}
            href={brand.slug ? `/brands/${brand.slug}` : "/brands"}
            aria-label={brand.name}
            className="inline-flex shrink-0 items-center px-6 opacity-75 transition-opacity duration-200 hover:opacity-100 sm:px-8"
          >
            <MediaImage
              src={resolveMediaUrl(brand.logoUrl ?? brand.logo_url)}
              alt=""
              width={160}
              height={48}
              className="h-8 w-auto max-h-12 max-w-40 object-contain sm:h-10 sm:max-w-48"
            />
          </Link>
        ))}
      </div>
    </div>
  );
}
