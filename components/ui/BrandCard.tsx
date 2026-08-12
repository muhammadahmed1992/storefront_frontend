import MediaImage from "@/components/ui/MediaImage";
import Link from "next/link";
import { resolveMediaUrl } from "@/lib/media";
import { brandHref } from "@/lib/product-listing";
import type { BrandListItem } from "@/lib/api-types";

interface BrandCardProps {
  brand: BrandListItem;
  /** Show the name and description under the logo (used on /brands). */
  showMeta?: boolean;
}

/** Brand tile linking to the catalog filtered by this brand. */
export default function BrandCard({ brand, showMeta = false }: BrandCardProps) {
  return (
    <Link
      href={brandHref(brand.slug)}
      className="card group items-center justify-center p-4 transition-[border-color,box-shadow,transform] duration-200 hover:border-primary-300 hover:shadow-card hover:-translate-y-1"
    >
      <MediaImage
        src={resolveMediaUrl(brand.logoUrl ?? brand.logo_url)}
        alt={`${brand.name} logo`}
        width={150}
        height={48}
        className="h-10 w-auto grayscale opacity-70 transition-[filter,opacity,transform] duration-200 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105"
      />
      {showMeta && (
        <div className="mt-3 text-center">
          <p className="font-semibold">{brand.name}</p>
          {brand.description && (
            <p className="text-sm text-secondary line-clamp-2">
              {brand.description}
            </p>
          )}
        </div>
      )}
    </Link>
  );
}
