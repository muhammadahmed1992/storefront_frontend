"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import ProductCard from "@/components/ui/ProductCard";
import { SearchIcon } from "@/components/ui/icons";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectAllProducts } from "@/store/slices";
import { fetchProducts } from "@/services/thunks/productThunks";

/** Search page body: /search?q=… — the header form submits here. */
export default function SearchResults() {
  const dispatch = useAppDispatch();
  const query = useSearchParams().get("q")?.trim() ?? "";
  const { data: products, status, error } = useAppSelector(selectAllProducts);

  useEffect(() => {
    dispatch(fetchProducts({ search: query }));
  }, [query, dispatch]);

  return (
    <section className="my-5">
      <Container>
        <header className="mb-6">
          <h3>Search</h3>
          <p className="text-secondary">
            {query
              ? status === "succeeded"
                ? `${products.length} ${products.length === 1 ? "result" : "results"} for “${query}”`
                : `Searching for “${query}”…`
              : "Type something into the search bar above to find products"}
          </p>
        </header>

        {status === "failed" ? (
          <div className="card p-10 text-center">
            <p className="text-secondary mb-4">Search failed: {error}</p>
            <button
              type="button"
              className="btn btn-default"
              onClick={() => dispatch(fetchProducts({ search: query }))}
            >
              Try again
            </button>
          </div>
        ) : status === "succeeded" && products.length === 0 ? (
          <EmptyState
            icon={<SearchIcon />}
            title={`No results for “${query}”`}
            message="Check the spelling or try a more general term."
            ctaLabel="Browse all products"
            ctaHref="/products"
          />
        ) : status === "succeeded" ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div
            aria-busy
            className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="card overflow-hidden animate-pulse">
                <div className="h-55 bg-neutral-200" />
                <div className="p-4 grid gap-3">
                  <div className="h-4 w-1/3 rounded-full bg-neutral-200" />
                  <div className="h-4 w-2/3 rounded-full bg-neutral-200" />
                </div>
              </div>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
