import Link from "next/link";
import MediaImage from "@/components/ui/MediaImage";
import { resolveMediaUrl } from "@/lib/media";
import { brandHref, categoryBrandFilterHref } from "@/lib/product-listing";
import type { BrandListItem } from "@/lib/api-types";

interface CategoryBrandSectionProps {
  brands: BrandListItem[];
  categorySlug?: string | null;
  onNavigate: () => void;
}

export default function CategoryBrandSection({
  brands,
  categorySlug,
  onNavigate,
}: CategoryBrandSectionProps) {
  if (brands.length === 0) return null;

  return (
    <section className="mt-4 border-t pt-4">
      <h6 className="mb-3 px-1 text-xs font-semibold uppercase tracking-wide text-secondary">
        Shop by brand
      </h6>
      <ul className="flex flex-wrap gap-3 px-1">
        {brands.map((brand) => (
          <li key={brand.id}>
            <Link
              href={
                categorySlug && brand.slug
                  ? categoryBrandFilterHref(categorySlug, brand.slug)
                  : brandHref(brand.slug)
              }
              onClick={onNavigate}
              className="group flex w-18 flex-col items-center gap-1.5 text-center no-underline"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-base border bg-white p-1.5 transition-[border-color,box-shadow] group-hover:border-primary-300 group-hover:shadow-card">
                <MediaImage
                  src={resolveMediaUrl(brand.logoUrl ?? brand.logo_url)}
                  alt=""
                  width={40}
                  height={40}
                  className="max-h-8 max-w-full object-contain grayscale opacity-80 transition-[filter,opacity] group-hover:grayscale-0 group-hover:opacity-100"
                />
              </span>
              <span className="line-clamp-2 text-[11px] leading-tight text-secondary group-hover:text-neutral-1000">
                {brand.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
