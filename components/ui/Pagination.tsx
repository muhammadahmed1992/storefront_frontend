"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import type { PaginationMeta } from "@/lib/api-types";

interface PaginationProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
}

/** Window of page numbers around the current page, always ≤ 5 entries. */
function pageWindow(page: number, totalPages: number): number[] {
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

/** Pager driven entirely by the API's meta.pagination. */
export default function Pagination({
  pagination,
  onPageChange,
}: PaginationProps) {
  const { page, totalPages, hasNext, hasPrevious } = pagination;
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex flex-wrap items-center justify-center gap-2"
    >
      <button
        type="button"
        aria-label="Previous page"
        disabled={!hasPrevious}
        onClick={() => onPageChange(page - 1)}
        className="btn btn-default btn-icon disabled:opacity-40 disabled:pointer-events-none"
      >
        <ChevronLeftIcon />
      </button>

      {pageWindow(page, totalPages).map((value) => (
        <button
          key={value}
          type="button"
          aria-label={`Page ${value}`}
          aria-current={value === page ? "page" : undefined}
          onClick={() => onPageChange(value)}
          className={`btn btn-icon ${
            value === page ? "btn-primary" : "btn-default"
          }`}
        >
          {value}
        </button>
      ))}

      <button
        type="button"
        aria-label="Next page"
        disabled={!hasNext}
        onClick={() => onPageChange(page + 1)}
        className="btn btn-default btn-icon disabled:opacity-40 disabled:pointer-events-none"
      >
        <ChevronRightIcon />
      </button>
    </nav>
  );
}
