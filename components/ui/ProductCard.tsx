"use client";

import MediaImage from "@/components/ui/MediaImage";
import Link from "next/link";
import IconButton from "@/components/ui/IconButton";
import RatingStars from "@/components/ui/RatingStars";
import { CartIcon, DealIcon, HeartIcon } from "@/components/ui/icons";
import type { ProductListItem } from "@/lib/api-types";
import { resolveMediaUrl } from "@/lib/media";
import {
  getDefaultVariant,
  getProductDisplayPrice,
  getProductHref,
  toCartRef,
  toWishlistRef,
} from "@/lib/product-display";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addToCart } from "@/store/slices";
import {
  selectCurrency,
  selectFeatureEnabled,
} from "@/store/slices/userSlice";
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
  const showDiscounts = useAppSelector(selectFeatureEnabled("discounts"));
  const { price, oldPrice } = getProductDisplayPrice(
    product,
    currencyCode,
    showDiscounts
  );
  const href = getProductHref(product);
  const imageSrc = resolveMediaUrl(product.primaryImageUrl);

  const variant = getDefaultVariant(product);
  const stock = variant?.stockQuantity ?? 0;
  const discountPercent =
    showDiscounts && oldPrice ? variant?.discountPercent : null;
  const rating = product.averageRating ?? null;
  const sold = product.salesCount ?? null;

  const handleWishlist = () => {
    if (isAuthenticated) {
      dispatch(toggleWishlistApi({ productId: product.id }));
    } else {
      dispatch(toggleWishlistLocal(toWishlistRef(product, currencyCode)));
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

      <div
        className={`relative overflow-hidden bg-neutral-200 ${
          large ? "flex-1 min-h-90" : ""
        }`.trim()}
      >
        {large ? (
          <MediaImage
            src={imageSrc}
            alt={product.name}
            fill
            sizes="(min-width: 1201px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <MediaImage
            src={imageSrc}
            alt={product.name}
            width={500}
            height={500}
            className="w-full h-55 transition-transform duration-300 ease-out group-hover:scale-105 object-cover"
          />
        )}

        {/* Floating add-to-cart, AliExpress style. */}
        <IconButton
          label={`Add ${product.name} to cart`}
          disabled={!product.isPurchasable}
          onClick={() =>
            dispatch(
              addToCart({ ...toCartRef(product, currencyCode), quantity: 1 })
            )
          }
          className="absolute bottom-3 right-3 z-20 h-10 w-10 rounded-full bg-white shadow-card disabled:opacity-50"
        >
          <CartIcon />
        </IconButton>

        {discountPercent != null && (
          <span className="absolute bottom-0 left-0 z-10 flex items-center gap-1 rounded-tr-base bg-red-600 px-2 py-1 text-xs font-bold uppercase tracking-wide text-white">
            Deal · −{discountPercent}%
          </span>
        )}
      </div>

      <div className="p-4 grid content-start gap-1.5 justify-items-start">
        <p className={`text-neutral-1000 line-clamp-2 ${large ? "text-lg" : "text-sm"}`.trim()}>
          {product.brandName && (
            <span className="mr-1.5 inline-block rounded-sm bg-primary-100 px-1.5 py-0.5 align-middle text-xs font-semibold text-primary-700">
              {product.brandName}
            </span>
          )}
          {product.name}
        </p>

        <div className={large ? "text-2xl" : "text-xl"}>
          <strong className={oldPrice ? "text-red-600" : undefined}>
            {price}
          </strong>{" "}
          {oldPrice && (
            <del className="text-sm font-normal text-secondary">{oldPrice}</del>
          )}
        </div>

        {(rating != null || sold != null) && (
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-secondary">
            {rating != null && (
              <RatingStars rating={rating} value={rating.toFixed(1)} />
            )}
            {rating != null && sold != null && <span aria-hidden>|</span>}
            {sold != null && <span>{sold.toLocaleString("en-US")} sold</span>}
          </p>
        )}

        {discountPercent != null && (
          <p className="flex items-center gap-1 text-sm font-semibold text-red-600">
            <DealIcon aria-hidden className="h-4 w-4 fill-red-600" />
            Save {discountPercent}% right now
          </p>
        )}

        {!product.isPurchasable || stock === 0 ? (
          <p className="text-sm font-semibold text-red-600">Out of stock</p>
        ) : stock <= 5 ? (
          <p className="text-sm font-semibold text-orange-600">
            Only {stock} left
          </p>
        ) : null}

        {cta && <span className="btn btn-default mt-1">{cta}</span>}
      </div>
    </div>
  );
}
