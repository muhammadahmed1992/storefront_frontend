"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Container from "@/components/ui/Container";
import ProductCard from "@/components/ui/ProductCard";
import { getDefaultVariant } from "@/lib/product-display";
import type { ProductListItem } from "@/lib/api-types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectAllProducts } from "@/store/slices";
import { fetchProducts } from "@/services/thunks/productThunks";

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

function sortProducts(products: ProductListItem[], sort: SortValue) {
  switch (sort) {
    case "price-asc":
      return [...products].sort((a, b) => {
        const pa = getDefaultVariant(a)?.finalPrice ?? 0;
        const pb = getDefaultVariant(b)?.finalPrice ?? 0;
        return pa - pb;
      });
    case "price-desc":
      return [...products].sort((a, b) => {
        const pa = getDefaultVariant(a)?.finalPrice ?? 0;
        const pb = getDefaultVariant(b)?.finalPrice ?? 0;
        return pb - pa;
      });
    case "name":
      return [...products].sort((a, b) => a.name.localeCompare(b.name));
    default:
      return products;
  }
}

/** Catalog page: /products */
export default function ProductsListing() {
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();
  const sortBy = searchParams.get("sortBy");
  const sortDir = searchParams.get("sortDir");
  const { data: products, status, error } = useAppSelector(selectAllProducts);
  const [sort, setSort] = useState<SortValue>("default");

  useEffect(() => {
    dispatch(
      fetchProducts({
        sortBy: sortBy ?? "created_at",
        sortDir: (sortDir as "asc" | "desc") ?? "desc",
        pageSize: 40,
      })
    );
  }, [dispatch, sortBy, sortDir]);

  const visible = useMemo(
    () => sortProducts(products, sort),
    [products, sort]
  );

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
              onClick={() =>
                dispatch(fetchProducts({ sortBy: "created_at", sortDir: "desc" }))
              }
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
