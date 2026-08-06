import Image from "next/image";
import { HeartIcon } from "@/components/ui/icons";
import type { Product } from "@/lib/home-data";

interface ProductCardProps {
  product: Product;
  /** Renders a call-to-action, e.g. "View product". */
  cta?: string;
  /** Hero variant: fills its grid cell with a tall cover image. */
  large?: boolean;
}

export default function ProductCard({
  product,
  cta,
  large = false,
}: ProductCardProps) {
  return (
    <div className="card group relative h-full overflow-hidden transition-[border-color,box-shadow,transform] duration-200 hover:border-primary-300 hover:shadow-card hover:-translate-y-1">
      <a href="#" aria-label={product.name} className="absolute inset-0 z-10" />

      {product.badge && (
        <span className="absolute top-3 left-3 z-10 bg-green-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
          {product.badge}
        </span>
      )}

      <button
        type="button"
        aria-label={`Save ${product.name} for later`}
        className="btn btn-default btn-icon rounded-full absolute top-3 right-3 z-20 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-all duration-150"
      >
        <HeartIcon />
      </button>

      {large ? (
        <div className="relative flex-1 min-h-90 bg-neutral-200 overflow-hidden">
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(min-width: 1201px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
        </div>
      ) : (
        <div className="bg-neutral-200 overflow-hidden">
          <Image
            src={product.image}
            alt={product.name}
            width={product.imageWidth ?? 500}
            height={product.imageHeight ?? 500}
            className="w-full h-55 transition-transform duration-300 ease-out group-hover:scale-105"
          />
        </div>
      )}

      <div className="p-4 grid gap-2 justify-items-start">
        <div className={large ? "text-xl" : undefined}>
          <strong>{product.price}</strong>{" "}
          {product.oldPrice && (
            <del className="text-secondary">{product.oldPrice}</del>
          )}
        </div>
        {product.rating && (
          <span className="text-orange-400">⭐⭐⭐⭐⭐ {product.rating}</span>
        )}
        <p className={`text-secondary ${large ? "text-lg" : ""}`.trim()}>
          {product.name}
        </p>
        {cta && <span className="btn btn-default mt-1">{cta}</span>}
      </div>
    </div>
  );
}
