"use client";

import Image from "next/image";
import Link from "next/link";
import IconButton from "@/components/ui/IconButton";
import { CartIcon, HeartIcon } from "@/components/ui/icons";
import type { ProductListItem } from "@/lib/api-types";
import { resolveMediaUrl } from "@/lib/media";
import {
  getProductDisplayPrice,
  getProductHref,
  toCartRef,
} from "@/lib/product-display";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addToCart } from "@/store/slices";
import { selectCurrency } from "@/store/slices/userSlice";
import {
  selectIsWishlisted,
  toggleWishlistLocal,
} from "@/store/slices/wishlistSlice";
import { selectIsAuthenticated } from "@/store/slices/userSlice";
import { toggleWishlistApi } from "@/services/thunks/wishlistThunks";

interface ProductCardProps {
  product: ProductListItem;
  cta?: string;
  large?: boolean;
}

export default function ProductCard({
  product,
  cta,
  large = false,
}: ProductCardProps) {
  const dispatch = useAppDispatch();
  const currencyCode = useAppSelector(selectCurrency);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const wishlisted = useAppSelector(selectIsWishlisted(product.id));
  const { price, oldPrice } = getProductDisplayPrice(product, currencyCode);
  const href = getProductHref(product);
  const imageSrc = resolveMediaUrl(product.primaryImageUrl);

  const handleWishlist = () => {
    const ref = toCartRef(product, currencyCode);
    if (isAuthenticated) {
      dispatch(
        toggleWishlistApi({
          productId: product.id,
          variantId: ref.variantId,
        })
      );
    } else {
      dispatch(toggleWishlistLocal(ref));
    }
  };

  return (
    <div className="card group relative h-full overflow-hidden transition-[border-color,box-shadow,transform] duration-200 hover:border-primary-300 hover:shadow-card hover:-translate-y-1">
      <Link
        href={href}
        aria-label={product.name}
        className="absolute inset-0 z-10"
      />

      <IconButton
        label={
          wishlisted
            ? `Remove ${product.name} from wishlist`
            : `Save ${product.name} for later`
        }
        aria-pressed={wishlisted}
        onClick={handleWishlist}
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
            src={imageSrc}
            alt={product.name}
            fill
            sizes="(min-width: 1201px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
        </div>
      ) : (
        <div className="bg-neutral-200 overflow-hidden">
          <Image
            src={imageSrc}
            alt={product.name}
            width={500}
            height={500}
            className="w-full h-55 transition-transform duration-300 ease-out group-hover:scale-105 object-cover"
          />
        </div>
      )}

      <div className="p-4 grid gap-2 justify-items-start">
        <div className={large ? "text-xl" : undefined}>
          <strong>{price}</strong>{" "}
          {oldPrice && <del className="text-secondary">{oldPrice}</del>}
        </div>
        <p className={`text-secondary ${large ? "text-lg" : ""}`.trim()}>
          {product.name}
        </p>
        {cta && <span className="btn btn-default mt-1">{cta}</span>}
        <button
          type="button"
          onClick={() =>
            dispatch(
              addToCart({ ...toCartRef(product, currencyCode), quantity: 1 })
            )
          }
          disabled={!product.isPurchasable}
          className="btn btn-primary z-20 mt-1 w-full disabled:opacity-50"
        >
          <CartIcon />
          Add to cart
        </button>
      </div>
    </div>
  );
}
