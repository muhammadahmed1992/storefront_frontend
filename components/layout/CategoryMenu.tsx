"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  MenuIcon,
  ChevronRightIcon,
  ArrowRightIcon,
} from "@/components/ui/icons";
import { DURATION, EASE } from "@/lib/animations";
import { categoryDiscoverLinks, categoryMenuGroups } from "@/lib/home-data";

/** Small uppercase label above each group of links in the detail pane. */
function SectionLabel({ children }: { children: string }) {
  return (
    <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-secondary">
      {children}
    </p>
  );
}

/**
 * "All categories" mega menu (AliExpress-style), three panes:
 * category list → detail pane (shop-by-category, discover, popular shots)
 * → product spotlight for the highlighted category. Opens on hover or
 * click; closes on mouse-out, outside click, Escape, or navigation click.
 * Rendered as an <li> inside the NavBar list.
 */
export default function CategoryMenu() {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLLIElement>(null);
  const close = () => setOpen(false);

  // While open: close on Escape and on clicks outside the menu.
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

  const activeGroup = categoryMenuGroups[activeIndex];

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
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: DURATION / 2, ease: EASE }}
            className="dropdown left-0 flex w-130 lg:w-200 overflow-hidden p-0"
          >
            {/* Pane 1 — category list */}
            <ul className="w-55 lg:w-65 shrink-0 border-r bg-neutral-50 p-1">
              {categoryMenuGroups.map((group, index) => (
                <li key={group.label}>
                  <Link
                    href="/products"
                    onClick={close}
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    className={`dropdown-item flex items-center gap-2 ${
                      index === activeIndex
                        ? "bg-alpha-1 text-neutral-1000"
                        : ""
                    }`.trim()}
                  >
                    <Image src={group.icon} alt="" width={20} height={20} />
                    <span className="truncate">{group.label}</span>
                    <ChevronRightIcon
                      aria-hidden
                      className="ml-auto h-4 w-4 text-muted"
                    />
                  </Link>
                </li>
              ))}
            </ul>

            {/* Pane 2 — details of the highlighted category */}
            <div className="flex-1 p-4">
              <header className="mb-4 flex items-center gap-3 border-b px-3 pb-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-base border bg-neutral-50">
                  <Image src={activeGroup.icon} alt="" width={24} height={24} />
                </span>
                <h5>{activeGroup.label}</h5>
              </header>

              <SectionLabel>Shop by category</SectionLabel>
              <ul className="mb-4 grid grid-cols-2 gap-x-2">
                {activeGroup.subcategories.map((subcategory) => (
                  <li key={subcategory}>
                    <Link
                      href="/products"
                      onClick={close}
                      className="dropdown-item text-secondary hover:text-neutral-1000"
                    >
                      {subcategory}
                    </Link>
                  </li>
                ))}
              </ul>

              <SectionLabel>Discover</SectionLabel>
              <ul className="mb-4 grid grid-cols-2 gap-x-2">
                {categoryDiscoverLinks.map((link) => (
                  <li key={link}>
                    <Link
                      href="/products"
                      onClick={close}
                      className="dropdown-item text-secondary hover:text-neutral-1000"
                    >
                      {link}
                    </Link>
                  </li>
                ))}
              </ul>

              {/* Popular product shots for this category */}
              {activeGroup.featured && (
                <>
                  <SectionLabel>Popular</SectionLabel>
                  <ul className="mb-2 flex flex-wrap gap-3 px-3">
                    {activeGroup.featured.map((item) => (
                      <li key={item.name}>
                        <Link
                          href="/products"
                          onClick={close}
                          className="group flex w-18 flex-col items-center gap-1 text-center no-underline"
                        >
                          <span className="h-14 w-14 overflow-hidden rounded-full border bg-neutral-100">
                            <Image
                              src={item.image}
                              alt={item.name}
                              width={56}
                              height={56}
                              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-110"
                            />
                          </span>
                          <span className="text-xs text-secondary group-hover:text-neutral-1000">
                            {item.name}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <Link
                href="/products"
                onClick={close}
                className="nav-link mt-1 text-primary hover:text-primary-600"
              >
                View all {activeGroup.label.toLowerCase()}
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>

            {/* Pane 3 — product spotlight */}
            {activeGroup.spotlight && (
              <aside className="hidden w-60 shrink-0 flex-col border-l bg-neutral-50 p-4 lg:flex">
                <div className="mb-3 overflow-hidden rounded-base border bg-white">
                  <Image
                    src={activeGroup.spotlight.image}
                    alt={activeGroup.spotlight.name}
                    width={208}
                    height={208}
                    className="h-45 w-full object-contain p-2"
                  />
                </div>
                <p className="font-semibold">{activeGroup.spotlight.name}</p>
                {activeGroup.spotlight.price && (
                  <p className="mt-1">
                    <strong>{activeGroup.spotlight.price}</strong>
                  </p>
                )}
                {activeGroup.spotlight.description && (
                  <p className="mt-1 text-sm text-secondary">
                    {activeGroup.spotlight.description}
                  </p>
                )}
                <Link
                  href="/products"
                  onClick={close}
                  className="btn btn-primary mt-4"
                >
                  Shop all {activeGroup.label.toLowerCase()}
                </Link>
              </aside>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
