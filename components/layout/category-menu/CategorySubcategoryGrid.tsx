import Link from "next/link";
import { categoryHref } from "@/lib/category-menu";
import type { CategoryTreeNode } from "@/lib/api-types";

interface CategorySubcategoryGridProps {
  subcategories: CategoryTreeNode[];
  onNavigate: () => void;
}

export default function CategorySubcategoryGrid({
  subcategories,
  onNavigate,
}: CategorySubcategoryGridProps) {
  const columnClass =
    subcategories.length > 8
      ? "grid-cols-2 lg:grid-cols-3"
      : "grid-cols-2";

  return (
    <ul className={`mb-4 grid ${columnClass} gap-x-3 gap-y-0`}>
      {subcategories.map((subcategory) => (
        <li key={subcategory.id}>
          <Link
            href={categoryHref(subcategory.slug)}
            onClick={onNavigate}
            className="dropdown-item text-secondary hover:text-neutral-1000"
          >
            {subcategory.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
