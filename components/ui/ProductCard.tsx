"use client";

import Image from "next/image";
import Link from "next/link";
import IconButton from "@/components/ui/IconButton";
import RatingStars from "@/components/ui/RatingStars";
import { CartIcon, HeartIcon } from "@/components/ui/icons";
import { toProductRef } from "@/lib/catalog";
import type { Product } from "@/lib/home-data";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addToCart, selectIsWishlisted, toggleWishlist } from "@/store/slices";

interface ProductCardProps {
  /** Catalog products carry an id; static home-data products fall back to a derived one. */
  product: Product & { id?: string };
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
  const dispatch = useAppDispatch();
  const productRef = toProductRef(product);
  const wishlisted = useAppSelector(selectIsWishlisted(productRef.id));

  return (
    <div className="card group relative h-full overflow-hidden transition-[border-color,box-shadow,transform] duration-200 hover:border-primary-300 hover:shadow-card hover:-translate-y-1">
      <Link
        href={product.id ? `/products/${product.id}` : "/products"}
        aria-label={product.name}
        className="absolute inset-0 z-10"
      />

      {product.badge && (
        <span className="absolute top-3 left-3 z-10 bg-green-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
          {product.badge}
        </span>
      )}

      {/* Wishlist toggle — always visible on touch sizes, hover-revealed on desktop */}
      <IconButton
        label={
          wishlisted
            ? `Remove ${product.name} from wishlist`
            : `Save ${product.name} for later`
        }
        aria-pressed={wishlisted}
        onClick={() => dispatch(toggleWishlist(productRef))}
        className={`rounded-full absolute top-3 right-3 z-20 transition-all duration-150 ${
          wishlisted
            ? ""
            : "lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
        }`.trim()}
      >
        <HeartIcon
          className={wishlisted ? "fill-red-500 text-red-500" : undefined}
        />
      </IconButton>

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
          <RatingStars rating={Number(product.rating)} value={product.rating} />
        )}
        <p className={`text-secondary ${large ? "text-lg" : ""}`.trim()}>
          {product.name}
        </p>
        {cta && <span className="btn btn-default mt-1">{cta}</span>}
        <button
          type="button"
          onClick={() => dispatch(addToCart(productRef))}
          className="btn btn-primary z-20 mt-1 w-full"
        >
          <CartIcon />
          Add to cart
        </button>
      </div>
    </div>
  );
}
