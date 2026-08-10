"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import ProductCard from "@/components/ui/ProductCard";
import { CartIcon, HeartIcon } from "@/components/ui/icons";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addToCart,
  selectIsAuthenticated,
  selectWishlistItems,
  selectWishlistList,
} from "@/store/slices";
import { removeFromWishlist } from "@/store/slices/wishlistSlice";
import {
  fetchWishlist,
  removeFromWishlistApi,
} from "@/services/thunks/wishlistThunks";

function WishlistSkeleton() {
  return (
    <div
      aria-busy
      className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="card overflow-hidden animate-pulse">
          <div className="h-40 bg-neutral-200" />
          <div className="p-4 grid gap-3">
            <div className="h-4 w-2/3 rounded-full bg-neutral-200" />
            <div className="h-4 w-1/3 rounded-full bg-neutral-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

const EMPTY = (
  <EmptyState
    icon={<HeartIcon />}
    title="Your wishlist is empty"
    message="Tap the heart on any product to save it for later."
    ctaLabel="Browse products"
    ctaHref="/products"
  />
);

/** Signed-in wishlist — GET /wishlist, removal via DELETE /wishlist/:productId. */
function ServerWishlist() {
  const dispatch = useAppDispatch();
  const { data: entries, status, error } = useAppSelector(selectWishlistList);

  useEffect(() => {
    dispatch(fetchWishlist());
  }, [dispatch]);

  if (status === "loading" || status === "idle") return <WishlistSkeleton />;

  if (status === "failed") {
    return (
      <div className="card p-10 text-center">
        <p className="text-secondary mb-4">
          Could not load your wishlist: {error}
        </p>
        <button
          type="button"
          className="btn btn-default"
          onClick={() => dispatch(fetchWishlist())}
        >
          Try again
        </button>
      </div>
    );
  }

  if (entries.length === 0) return EMPTY;

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {entries.map((entry) =>
        entry.product ? (
          <ProductCard key={entry.id} product={entry.product} />
        ) : (
          <div key={entry.id} className="card grid gap-3 p-4">
            <p className="text-secondary">Product #{entry.productId}</p>
            <button
              type="button"
              onClick={() => dispatch(removeFromWishlistApi(entry.productId))}
              className="btn btn-default"
            >
              Remove
            </button>
          </div>
        )
      )}
    </div>
  );
}

/** Guest wishlist — local Redux snapshots until the visitor signs in. */
function GuestWishlist() {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectWishlistItems);

  if (items.length === 0) return EMPTY;

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => {
        const href = `/products/${item.productId ?? item.id}`;
        return (
          <div key={item.id} className="card p-4 grid gap-3">
            <Link href={href}>
              <Image
                src={item.image}
                alt={item.name}
                width={200}
                height={200}
                className="w-full h-40 object-cover rounded-base"
              />
            </Link>
            <Link
              href={href}
              className="font-semibold no-underline text-inherit hover:text-primary"
            >
              {item.name}
            </Link>
            <p>
              <strong>{item.price}</strong>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => dispatch(addToCart(item))}
                className="btn btn-primary flex-1"
              >
                <CartIcon />
                Add to cart
              </button>
              <button
                type="button"
                onClick={() => dispatch(removeFromWishlist(item.id))}
                className="btn btn-default"
                aria-label={`Remove ${item.name}`}
              >
                <HeartIcon className="fill-red-500 text-red-500" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Wishlist page: /wishlist */
export default function WishlistView() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const serverList = useAppSelector(selectWishlistList);
  const guestItems = useAppSelector(selectWishlistItems);

  const count = isAuthenticated
    ? serverList.data.length
    : guestItems.length;

  return (
    <section className="my-5">
      <Container>
        <header className="mb-6">
          <h3>Wishlist</h3>
          <p className="text-secondary">
            {count === 0
              ? "Nothing saved yet"
              : `${count} saved ${count === 1 ? "product" : "products"}`}
            {!isAuthenticated && (
              <>
                {" · "}
                <Link href="/signin" className="text-primary">
                  Sign in
                </Link>{" "}
                to keep your list on every device
              </>
            )}
          </p>
        </header>

        {isAuthenticated ? <ServerWishlist /> : <GuestWishlist />}
      </Container>
    </section>
  );
}
