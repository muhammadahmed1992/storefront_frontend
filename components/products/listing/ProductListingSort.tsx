"use client";

import {
  PRODUCT_LISTING_SORT_OPTIONS,
  type ProductListingParamUpdates,
  type ProductListingParams,
} from "@/lib/product-listing";

interface ProductListingSortProps {
  params: ProductListingParams;
  onApply: (updates: ProductListingParamUpdates, resetPage?: boolean) => void;
  className?: string;
  id?: string;
}

export default function ProductListingSort({
  params,
  onApply,
  className = "",
  id,
}: ProductListingSortProps) {
  const sortValue = `${params.sortBy}:${params.sortDir}`;

  return (
    <select
      id={id}
      aria-label="Sort products"
      value={sortValue}
      onChange={(event) => {
        const [sortBy, sortDir] = event.target.value.split(":") as [
          string,
          "asc" | "desc",
        ];
        onApply({ sortBy, sortDir }, true);
      }}
      className={`form-select ${className}`.trim()}
    >
      {PRODUCT_LISTING_SORT_OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
