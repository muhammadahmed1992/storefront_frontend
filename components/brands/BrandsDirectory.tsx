"use client";

import { useMemo, useState } from "react";
import BrandCard from "@/components/ui/BrandCard";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { scaleIn } from "@/lib/animations";
import { brands } from "@/lib/brands-data";

export default function BrandsDirectory() {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter(
      (brand) =>
        brand.name.toLowerCase().includes(q) ||
        brand.category.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div>
      <div className="mb-6 max-w-100">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search brands or categories"
          aria-label="Search brands"
          className="form-control"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-secondary">
          No brands match “{query}”.
        </div>
      ) : (
        <RevealGroup
          key={query ? "filtered" : "all"}
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
          stagger={0.04}
          amount={0.05}
        >
          {filtered.map((brand) => (
            <RevealItem key={brand.slug} variants={scaleIn} className="grid">
              <BrandCard brand={brand} showMeta />
            </RevealItem>
          ))}
        </RevealGroup>
      )}
    </div>
  );
}
