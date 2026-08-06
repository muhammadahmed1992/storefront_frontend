"use client";

import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import ProductCard from "@/components/ui/ProductCard";
import { CartIcon, HeartIcon } from "@/components/ui/icons";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addToCart, selectWishlistItems } from "@/store/slices";

/** Wishlist page body: /wishlist — everything saved via the heart buttons. */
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
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
