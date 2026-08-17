"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import IconButton from "@/components/ui/IconButton";
import { CloseIcon } from "@/components/ui/icons";
import ProductListingFilters from "@/components/products/listing/ProductListingFilters";
import { DURATION, EASE } from "@/lib/animations";
import type { BrandListItem, CategoryTreeNode } from "@/lib/api-types";
import type {
  ProductListingParamUpdates,
  ProductListingParams,
} from "@/lib/product-listing";

interface ProductListingFilterDrawerProps {
  open: boolean;
  onClose: () => void;
  params: ProductListingParams;
  lockedBrandId?: number;
  onApply: (updates: ProductListingParamUpdates, resetPage?: boolean) => void;
  categoryTree: CategoryTreeNode[];
  brands: BrandListItem[];
  catalogPriceMax?: number | null;
}

/** Mobile filter sheet — reuses the same filter panel as the desktop sidebar. */
export default function ProductListingFilterDrawer({
  open,
  onClose,
  params,
  lockedBrandId,
  onApply,
  categoryTree,
  brands,
  catalogPriceMax = null,
}: ProductListingFilterDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  const handleApply: typeof onApply = (updates, resetPage) => {
    onApply(updates, resetPage);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DURATION / 2, ease: EASE }}
            onClick={onClose}
            aria-hidden
            className="fixed inset-0 z-50 bg-alpha-6 lg:hidden"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Product filters"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: DURATION / 2, ease: EASE }}
            className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[90vw] flex-col bg-white shadow-dropdown lg:hidden"
          >
            <header className="flex items-center justify-between border-b p-4">
              <h5>Filters</h5>
              <IconButton label="Close filters" autoFocus onClick={onClose}>
                <CloseIcon />
              </IconButton>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto">
              <ProductListingFilters
                params={params}
                lockedBrandId={lockedBrandId}
                onApply={handleApply}
                categoryTree={categoryTree}
                brands={brands}
                catalogPriceMax={catalogPriceMax}
              />
            </div>

            <footer className="space-y-2 border-t p-4">
              <button
                type="button"
                className="btn btn-primary w-full"
                onClick={onClose}
              >
                Show results
              </button>
            </footer>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
