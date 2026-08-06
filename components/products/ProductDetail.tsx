"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import ProductCard from "@/components/ui/ProductCard";
import IconButton from "@/components/ui/IconButton";
import RatingStars from "@/components/ui/RatingStars";
import QuantityStepper from "@/components/ui/QuantityStepper";
import {
  CartIcon,
  ChevronLeftIcon,
  HeartIcon,
} from "@/components/ui/icons";
import { getCollection, toProductRef, type ProductCollection } from "@/lib/catalog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addToCart,
  clearProductDetail,
  selectIsWishlisted,
  selectProductDetail,
  toggleWishlist,
} from "@/store/slices";
import { fetchProductById } from "@/services/thunks/productThunks";

const collectionLabels: Record<ProductCollection, string> = {
  recommended: "Recommended",
  featured: "Featured",
  "new-arrivals": "New arrivals",
};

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

/** Product page body: /products/[slug] — data flows through the store. */
export default function ProductDetail({ id }: { id: string }) {
  const dispatch = useAppDispatch();
  const { data: product, status, error } = useAppSelector(selectProductDetail);
  const wishlisted = useAppSelector(selectIsWishlisted(id));
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    dispatch(fetchProductById(id));
    return () => {
      dispatch(clearProductDetail());
    };
  }, [id, dispatch]);

  const related = product
    ? getCollection(product.collection)
        .filter((item) => item.id !== product.id)
        .slice(0, 4)
    : [];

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
        ) : status === "succeeded" && product ? (
          <>
            <div className="card grid gap-8 p-5 lg:grid-cols-2 lg:p-8">
              <div className="overflow-hidden rounded-base bg-neutral-200">
                <Image
                  src={product.image}
                  alt={product.name}
                  width={product.imageWidth ?? 600}
                  height={product.imageHeight ?? 600}
                  priority
                  className="w-full object-cover"
                />
              </div>

              <div className="grid content-start gap-4">
                {product.badge && (
                  <span className="justify-self-start rounded-full bg-green-500 px-2.5 py-1 text-xs font-semibold text-white">
                    {product.badge}
                  </span>
                )}
                <h3>{product.name}</h3>
                {product.rating && (
                  <RatingStars
                    rating={Number(product.rating)}
                    value={product.rating}
                  />
                )}
                <p className="text-2xl">
                  <strong>{product.price}</strong>{" "}
                  {product.oldPrice && (
                    <del className="text-lg text-secondary">
                      {product.oldPrice}
                    </del>
                  )}
                </p>
                <p className="text-secondary">
                  Part of our {collectionLabels[product.collection].toLowerCase()}{" "}
                  selection. Quality-checked by the Brandname team, shipped from
                  our own warehouse, and covered by a 30-day free return policy.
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
                        addToCart({ ...toProductRef(product), quantity })
                      )
                    }
                    className="btn btn-primary btn-lg"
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
                    onClick={() => dispatch(toggleWishlist(toProductRef(product)))}
                    className="rounded-full"
                  >
                    <HeartIcon
                      className={
                        wishlisted ? "fill-red-500 text-red-500" : undefined
                      }
                    />
                  </IconButton>
                </div>

                <ul className="mt-2 grid gap-1 border-t pt-4 text-sm text-secondary">
                  <li>Free shipping on orders over $50</li>
                  <li>30-day returns, no questions asked</li>
                  <li>Ships within 1–2 business days</li>
                </ul>
              </div>
            </div>

            {related.length > 0 && (
              <div className="mt-8">
                <h4 className="mb-4">More like this</h4>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                  {related.map((item) => (
                    <ProductCard key={item.id} product={item} />
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <DetailSkeleton />
        )}
      </Container>
    </section>
  );
}
