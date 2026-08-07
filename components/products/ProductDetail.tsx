"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import IconButton from "@/components/ui/IconButton";
import QuantityStepper from "@/components/ui/QuantityStepper";
import {
  CartIcon,
  ChevronLeftIcon,
  HeartIcon,
} from "@/components/ui/icons";
import { resolveMediaUrl } from "@/lib/media";
import {
  getProductDisplayPrice,
  toCartRef,
} from "@/lib/product-display";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addToCart,
  clearProductDetail,
  selectProductDetail,
} from "@/store/slices";
import { selectCurrency } from "@/store/slices/userSlice";
import {
  selectIsWishlisted,
  toggleWishlistLocal,
} from "@/store/slices/wishlistSlice";
import { selectIsAuthenticated } from "@/store/slices/userSlice";
import { fetchProductById } from "@/services/thunks/productThunks";
import { toggleWishlistApi } from "@/services/thunks/wishlistThunks";

function DetailSkeleton() {
  return (
    <div aria-busy className="card grid gap-8 p-5 lg:grid-cols-2 lg:p-8 animate-pulse">
      <div className="h-90 rounded-base bg-neutral-200" />
      <div className="grid content-start gap-4">
        <div className="h-6 w-2/3 rounded-full bg-neutral-200" />
        <div className="h-4 w-1/3 rounded-full bg-neutral-200" />
        <div className="h-8 w-1/4 rounded-full bg-neutral-200" />
        <div className="h-4 w-full rounded-full bg-neutral-200" />
        <div className="h-11 w-1/2 rounded-base bg-neutral-200" />
      </div>
    </div>
  );
}

export default function ProductDetail({ id }: { id: string }) {
  const dispatch = useAppDispatch();
  const { data: product, status, error } = useAppSelector(selectProductDetail);
  const currencyCode = useAppSelector(selectCurrency);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const wishlisted = useAppSelector(selectIsWishlisted(id));
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    dispatch(fetchProductById(id));
    return () => {
      dispatch(clearProductDetail());
    };
  }, [id, dispatch]);

  const pricing = product
    ? getProductDisplayPrice(product, currencyCode)
    : null;

  return (
    <section className="my-5">
      <Container>
        <Link href="/products" className="nav-link mb-4 -ml-3">
          <ChevronLeftIcon />
          Back to all products
        </Link>

        {status === "failed" ? (
          <div className="card p-10 text-center">
            <h5>Product not found</h5>
            <p className="mt-1 text-secondary">{error}</p>
            <div className="mt-4">
              <Link href="/products" className="btn btn-primary">
                Browse the catalog
              </Link>
            </div>
          </div>
        ) : status === "succeeded" && product && pricing ? (
          <div className="card grid gap-8 p-5 lg:grid-cols-2 lg:p-8">
            <div className="overflow-hidden rounded-base bg-neutral-200">
              <Image
                src={resolveMediaUrl(product.primaryImageUrl)}
                alt={product.name}
                width={600}
                height={600}
                priority
                className="w-full object-cover"
              />
            </div>

            <div className="grid content-start gap-4">
              <h3>{product.name}</h3>
              {product.brandName && (
                <p className="text-secondary">{product.brandName}</p>
              )}
              <p className="text-2xl">
                <strong>{pricing.price}</strong>{" "}
                {pricing.oldPrice && (
                  <del className="text-lg text-secondary">{pricing.oldPrice}</del>
                )}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <QuantityStepper
                  value={quantity}
                  onChange={setQuantity}
                  label={`quantity of ${product.name}`}
                />
                <button
                  type="button"
                  onClick={() =>
                    dispatch(
                      addToCart({
                        ...toCartRef(product, currencyCode),
                        quantity,
                      })
                    )
                  }
                  disabled={!product.isPurchasable}
                  className="btn btn-primary btn-lg disabled:opacity-50"
                >
                  <CartIcon />
                  Add to cart
                </button>
                <IconButton
                  label={
                    wishlisted
                      ? `Remove ${product.name} from wishlist`
                      : `Save ${product.name} for later`
                  }
                  aria-pressed={wishlisted}
                  onClick={() => {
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
                  }}
                  className="rounded-full"
                >
                  <HeartIcon
                    className={
                      wishlisted ? "fill-red-500 text-red-500" : undefined
                    }
                  />
                </IconButton>
              </div>
            </div>
          </div>
        ) : (
          <DetailSkeleton />
        )}
      </Container>
    </section>
  );
}
