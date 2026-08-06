import Image from "next/image";
import Link from "next/link";
import type { Brand } from "@/lib/brands-data";

interface BrandCardProps {
  brand: Brand;
  /** Show category and product count under the logo (used on /brands). */
  showMeta?: boolean;
}

export default function BrandCard({ brand, showMeta = false }: BrandCardProps) {
  return (
    <Link
      href={`/brands#${brand.slug}`}
      id={showMeta ? brand.slug : undefined}
      className="card group items-center justify-center p-4 scroll-mt-24 transition-[border-color,box-shadow,transform] duration-200 hover:border-primary-300 hover:shadow-card hover:-translate-y-1"
    >
      <Image
        src={brand.logo}
        alt={`${brand.name} logo`}
        width={150}
        height={48}
        className="h-10 w-auto grayscale opacity-70 transition-[filter,opacity,transform] duration-200 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105"
      />
      {showMeta && (
        <div className="mt-3 text-center">
          <p className="font-semibold">{brand.name}</p>
          <p className="text-sm text-secondary">
            {brand.category} · {brand.productCount} products
          </p>
        </div>
      )}
    </Link>
  );
}
