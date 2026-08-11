"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import type { CategoryListItem } from "@/lib/api-types";

interface NavCategoryLinksProps {
  categories: CategoryListItem[];
  containerRef: React.RefObject<HTMLElement | null>;
}

/** Renders only root nav category links that fit the available row width. */
export default function NavCategoryLinks({
  categories,
  containerRef,
}: NavCategoryLinksProps) {
  const measureRef = useRef<HTMLUListElement>(null);
  const [visibleCount, setVisibleCount] = useState(categories.length);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const measureList = measureRef.current;
    if (!container || !measureList) return;

    const recalculate = () => {
      const menuEl = container.querySelector("[data-category-menu]");
      const menuWidth = menuEl?.getBoundingClientRect().width ?? 0;
      const gap = 2;
      const available = container.clientWidth - menuWidth;

      const items = measureList.children;
      let used = 0;
      let count = 0;

      for (let index = 0; index < items.length; index++) {
        const itemWidth = (items[index] as HTMLElement).offsetWidth;
        const nextUsed = used + (count > 0 ? gap : 0) + itemWidth;
        if (nextUsed <= available) {
          used = nextUsed;
          count++;
        } else {
          break;
        }
      }

      setVisibleCount(count);
    };

    recalculate();

    const observer = new ResizeObserver(recalculate);
    observer.observe(container);
    return () => observer.disconnect();
  }, [categories, containerRef]);

  if (categories.length === 0) return null;

  return (
    <>
      <ul
        ref={measureRef}
        aria-hidden
        className="pointer-events-none invisible absolute flex flex-nowrap gap-0.5"
      >
        {categories.map((category) => (
          <li key={category.id}>
            <span className="nav-link">{category.name}</span>
          </li>
        ))}
      </ul>

      <ul className="flex min-w-0 flex-1 flex-nowrap items-center gap-0.5 overflow-hidden">
        {categories.slice(0, visibleCount).map((category) => (
          <li key={category.id} className="shrink-0">
            <Link
              className="nav-link"
              href={
                category.slug
                  ? `/categories/${category.slug}`
                  : "/products"
              }
            >
              {category.name}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
