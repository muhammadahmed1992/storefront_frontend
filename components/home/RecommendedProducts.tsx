"use client";

import { useEffect } from "react";
import Container from "@/components/ui/Container";
import Carousel from "@/components/ui/Carousel";
import ProductCard from "@/components/ui/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectRecommended } from "@/store/slices";
import { fetchRecommendedProducts } from "@/services/thunks/productThunks";

/**
 * Example of the full data flow:
 * component → dispatch(thunk) → apiClient → endpoint → slice → UI.
 */
export default function RecommendedProducts() {
  const dispatch = useAppDispatch();
  const { data: products, status, error } = useAppSelector(selectRecommended);

  useEffect(() => {
    if (status === "idle") dispatch(fetchRecommendedProducts());
  }, [status, dispatch]);

  return (
    <section className="py-2">
      <Container>
        <Reveal>
          <header className="mb-6">
            <h4>Recommended items</h4>
          </header>

          {status === "failed" ? (
            <div className="card p-10 text-center">
              <p className="text-secondary mb-4">
                Could not load recommendations: {error}
              </p>
              <button
                type="button"
                className="btn btn-default"
                onClick={() => dispatch(fetchRecommendedProducts())}
              >
                Try again
              </button>
            </div>
          ) : status === "succeeded" ? (
            <Carousel
              perView={{ base: 2, md: 3, lg: 5 }}
              spacing={16}
              loop
              autoplay
              ariaLabel="Recommended items"
            >
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </Carousel>
          ) : (
            <div
              aria-busy
              className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5"
            >
              {Array.from({ length: 5 }, (_, index) => (
                <div
                  key={index}
                  className={`card overflow-hidden animate-pulse ${
                    index >= 2 ? "max-md:hidden" : ""
                  } ${index >= 3 ? "md:max-lg:hidden" : ""}`.trim()}
                >
                  <div className="h-55 bg-neutral-200" />
                  <div className="p-4 grid gap-3">
                    <div className="h-4 w-1/3 rounded-full bg-neutral-200" />
                    <div className="h-4 w-2/3 rounded-full bg-neutral-200" />
                    <div className="h-4 w-full rounded-full bg-neutral-200" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Reveal>
      </Container>
    </section>
  );
}
