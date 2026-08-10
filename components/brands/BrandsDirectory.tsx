"use client";

import { useEffect, useMemo, useState } from "react";
import BrandCard from "@/components/ui/BrandCard";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { scaleIn } from "@/lib/animations";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectAllBrands } from "@/store/slices";
import { fetchBrands } from "@/services/thunks/brandThunks";

function DirectorySkeleton() {
  return (
    <div
      aria-busy
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: 8 }, (_, index) => (
        <div
          key={index}
          className="card h-32 animate-pulse bg-neutral-100"
        />
      ))}
    </div>
  );
}

/** Brand directory: /brands — GET /brands, each tile filters the catalog. */
export default function BrandsDirectory() {
  const dispatch = useAppDispatch();
  const { data: brands, status, error } = useAppSelector(selectAllBrands);
  const [query, setQuery] = useState("");

  useEffect(() => {
    dispatch(fetchBrands());
  }, [dispatch]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter((brand) => brand.name.toLowerCase().includes(q));
  }, [brands, query]);

  return (
    <div>
      <div className="mb-6 max-w-100">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search brands"
          aria-label="Search brands"
          className="form-control"
        />
      </div>

      {status === "loading" || status === "idle" ? (
        <DirectorySkeleton />
      ) : status === "failed" ? (
        <div className="card p-10 text-center">
          <p className="text-secondary mb-4">Could not load brands: {error}</p>
          <button
            type="button"
            className="btn btn-default"
            onClick={() => dispatch(fetchBrands())}
          >
            Try again
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center text-secondary">
          {query ? <>No brands match “{query}”.</> : "No brands available yet."}
        </div>
      ) : (
        <RevealGroup
          key={query ? "filtered" : "all"}
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
          stagger={0.04}
          amount={0.05}
        >
          {filtered.map((brand) => (
            <RevealItem key={brand.id} variants={scaleIn} className="grid">
              <BrandCard brand={brand} showMeta />
            </RevealItem>
          ))}
        </RevealGroup>
      )}
    </div>
  );
}
