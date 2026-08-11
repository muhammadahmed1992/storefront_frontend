"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MenuIcon } from "@/components/ui/icons";
import CategoryMenuPanel from "@/components/layout/category-menu/CategoryMenuPanel";
import CategoryMenuRootList from "@/components/layout/category-menu/CategoryMenuRootList";
import { DURATION, EASE } from "@/lib/animations";
import { useNavigation } from "@/components/layout/NavigationContext";
import { getCategoryMenuLayout } from "@/lib/category-menu";
import type { CategoryTreeNode } from "@/lib/api-types";

function dropdownWidthClass(
  category: CategoryTreeNode,
  categoryBrandIds: Record<number, number[]>,
  brands: ReturnType<typeof useNavigation>["brands"]
): string {
  const layout = getCategoryMenuLayout(category, categoryBrandIds, brands);

  if (layout.hasChildren && layout.hasImage) {
    return "w-auto min-w-220 max-w-[min(99vw,90rem)]";
  }
  if (layout.hasChildren || layout.hasBrands) {
    return "w-auto min-w-180 max-w-[min(98vw,65rem)]";
  }
  if (layout.hasImage) {
    return "w-auto min-w-200 max-w-[min(99vw,80rem)]";
  }
  return "w-auto min-w-150 max-w-[min(97vw,44rem)]";
}

/** Mega menu driven by GET /categories/tree — layout adapts to available data. */
export default function CategoryMenu() {
  const { categoryTree, categoryBrandIds, brands } = useNavigation();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLLIElement>(null);
  const close = () => setOpen(false);

  const roots = categoryTree.length ? categoryTree : [];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const currentIndex = activeIndex < roots.length ? activeIndex : 0;
  const activeGroup: CategoryTreeNode | undefined = roots[currentIndex];

  return (
    <li
      ref={rootRef}
      data-category-menu
      className="relative shrink-0"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={close}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="nav-link caret-down"
      >
        <MenuIcon />
        All categories
      </button>

      <AnimatePresence>
        {open && roots.length > 0 && activeGroup && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: DURATION / 2, ease: EASE }}
            className={`dropdown left-0 flex overflow-hidden p-0 ${dropdownWidthClass(
              activeGroup,
              categoryBrandIds,
              brands
            )}`}
          >
            <CategoryMenuRootList
              roots={roots}
              activeIndex={currentIndex}
              onSelect={setActiveIndex}
              onNavigate={close}
            />

            <CategoryMenuPanel
              category={activeGroup}
              categoryBrandIds={categoryBrandIds}
              brands={brands}
              onNavigate={close}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
