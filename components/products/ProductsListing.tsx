"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Container from "@/components/ui/Container";
import ProductCard from "@/components/ui/ProductCard";
import { parsePrice } from "@/lib/format";
import type { ProductCollection } from "@/lib/catalog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectAllProducts } from "@/store/slices";
import { fetchProducts } from "@/services/thunks/productThunks";

type CollectionFilter = ProductCollection | "all";

const COLLECTION_TABS: { value: CollectionFilter; label: string }[] = [
  { value: "all", label: "All products" },
  { value: "recommended", label: "Recommended" },
  { value: "featured", label: "Featured" },
  { value: "new-arrivals", label: "New arrivals" },
];

const SORT_OPTIONS = [
  { value: "default", label: "Sort: Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name A–Z" },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]["value"];

function ListingSkeleton() {
  return (
    <div
      aria-busy
      className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="card overflow-hidden animate-pulse">
          <div className="h-55 bg-neutral-200" />
          <div className="p-4 grid gap-3">
            <div className="h-4 w-1/3 rounded-full bg-neutral-200" />
            <div className="h-4 w-2/3 rounded-full bg-neutral-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Catalog page: /products, optionally pre-filtered via ?collection=… */
export default function ProductsListing() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { data: products, status, error } = useAppSelector(selectAllProducts);

  // The URL is the single source of truth for the filter (shareable links);
  // the tabs below navigate to update it.
  const urlCollection = useSearchParams().get("collection");
  const collection: CollectionFilter = COLLECTION_TABS.some(
    (tab) => tab.value === urlCollection
  )
    ? (urlCollection as CollectionFilter)
    : "all";

  const [sort, setSort] = useState<SortValue>("default");

  // Always refetch on mount: the `all` slot is shared with /search results.
  useEffect(() => {
    dispatch(fetchProducts());
  }, [dispatch]);

  const visible = useMemo(() => {
    const filtered =
      collection === "all"
        ? products
        : products.filter((product) => product.collection === collection);

    switch (sort) {
      case "price-asc":
        return [...filtered].sort(
          (a, b) => parsePrice(a.price) - parsePrice(b.price)
        );
      case "price-desc":
        return [...filtered].sort(
          (a, b) => parsePrice(b.price) - parsePrice(a.price)
        );
      case "name":
        return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
      default:
        return filtered;
    }
  }, [products, collection, sort]);

  return (
    <section className="my-5">
      <Container>
        <header className="mb-6">
          <h3>All products</h3>
          <p className="text-secondary">
            {status === "succeeded"
              ? `${visible.length} products`
              : "Browsing the full catalog"}
          </p>
        </header>

        <div className="mb-6 flex flex-wrap items-center gap-2">
          {COLLECTION_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={collection === tab.value}
              onClick={() =>
                router.replace(
                  tab.value === "all"
                    ? "/products"
                    : `/products?collection=${tab.value}`,
                  { scroll: false }
                )
              }
              className={`btn ${
                collection === tab.value ? "btn-primary" : "btn-default"
              }`}
            >
              {tab.label}
            </button>
          ))}

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortValue)}
            className="form-select ml-auto w-auto"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {status === "failed" ? (
          <div className="card p-10 text-center">
            <p className="text-secondary mb-4">
              Could not load products: {error}
            </p>
            <button
              type="button"
              className="btn btn-default"
              onClick={() => dispatch(fetchProducts())}
            >
              Try again
            </button>
          </div>
        ) : status === "succeeded" ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {visible.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <ListingSkeleton />
        )}
      </Container>
    </section>
  );
}
