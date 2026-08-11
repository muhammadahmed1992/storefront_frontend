"use client";

import { useEffect, useRef, useState } from "react";
import MediaImage from "@/components/ui/MediaImage";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  MenuIcon,
  ChevronRightIcon,
  ArrowRightIcon,
} from "@/components/ui/icons";
import { DURATION, EASE } from "@/lib/animations";
import { useNavigation } from "@/components/layout/NavigationContext";
import { resolveMediaUrl } from "@/lib/media";
import type { CategoryTreeNode } from "@/lib/api-types";

function categoryHref(slug: string | null): string {
  return slug ? `/categories/${slug}` : "/products";
}

/** Mega menu driven by GET /categories/tree — first render matches backend data. */
export default function CategoryMenu() {
  const { categoryTree } = useNavigation();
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

  // Clamp instead of resetting state when the tree shrinks.
  const currentIndex = activeIndex < roots.length ? activeIndex : 0;
  const activeGroup: CategoryTreeNode | undefined = roots[currentIndex];

  return (
    <li
      ref={rootRef}
      className="relative"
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
            className="dropdown left-0 flex w-130 lg:w-160 overflow-hidden p-0"
          >
            <ul className="w-55 lg:w-65 shrink-0 border-r bg-neutral-50 p-1">
              {roots.map((group, index) => (
                <li key={group.id}>
                  <Link
                    href={categoryHref(group.slug)}
                    onClick={close}
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    className={`dropdown-item flex items-center gap-2 ${
                      index === currentIndex
                        ? "bg-alpha-1 text-neutral-1000"
                        : ""
                    }`.trim()}
                  >
                    {group.imageUrl ? (
                      <MediaImage
                        src={resolveMediaUrl(group.imageUrl)}
                        alt=""
                        width={20}
                        height={20}
                        className="rounded-sm object-cover"
                      />
                    ) : null}
                    <span className="truncate">{group.name}</span>
                    <ChevronRightIcon
                      aria-hidden
                      className="ml-auto h-4 w-4 text-muted"
                    />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="flex-1 p-4">
              <header className="mb-4 flex items-center gap-3 border-b px-3 pb-4">
                <h5>{activeGroup.name}</h5>
              </header>

              {activeGroup.children.length > 0 ? (
                <ul className="mb-4 grid grid-cols-2 gap-x-2">
                  {activeGroup.children.map((subcategory) => (
                    <li key={subcategory.id}>
                      <Link
                        href={categoryHref(subcategory.slug)}
                        onClick={close}
                        className="dropdown-item text-secondary hover:text-neutral-1000"
                      >
                        {subcategory.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-3 text-sm text-secondary">
                  No subcategories listed.
                </p>
              )}

              <Link
                href={categoryHref(activeGroup.slug)}
                onClick={close}
                className="nav-link mt-1 text-primary hover:text-primary-600"
              >
                View all {activeGroup.name.toLowerCase()}
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
