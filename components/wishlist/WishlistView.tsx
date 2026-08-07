"use client";

import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import { CartIcon, HeartIcon } from "@/components/ui/icons";
import { resolveMediaUrl } from "@/lib/media";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addToCart, selectWishlistItems } from "@/store/slices";
import { removeFromWishlist } from "@/store/slices/wishlistSlice";

/** Wishlist page — guest items from local Redux until full API list integration. */
export default function WishlistView() {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectWishlistItems);

  return (
    <section className="my-5">
      <Container>
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3>Wishlist</h3>
            <p className="text-secondary">
              {items.length === 0
                ? "Nothing saved yet"
                : `${items.length} saved ${items.length === 1 ? "product" : "products"}`}
            </p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => items.forEach((item) => dispatch(addToCart(item)))}
              className="btn btn-primary"
            >
              <CartIcon />
              Add all to cart
            </button>
          )}
        </header>

        {items.length === 0 ? (
          <EmptyState
            icon={<HeartIcon />}
            title="Your wishlist is empty"
            message="Tap the heart on any product to save it for later."
            ctaLabel="Browse products"
            ctaHref="/products"
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              <div key={item.id} className="card p-4 grid gap-3">
                <Link href={`/products/${item.id}`}>
                  <Image
                    src={resolveMediaUrl(item.image)}
                    alt={item.name}
                    width={200}
                    height={200}
                    className="w-full h-40 object-cover rounded-base"
                  />
                </Link>
                <Link
                  href={`/products/${item.id}`}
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
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
