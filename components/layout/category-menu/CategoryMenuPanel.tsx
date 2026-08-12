import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";
import CategoryBrandSection from "@/components/layout/category-menu/CategoryBrandSection";
import CategoryMenuImage from "@/components/layout/category-menu/CategoryMenuImage";
import CategorySubcategoryGrid from "@/components/layout/category-menu/CategorySubcategoryGrid";
import {
  categoryHref,
  getCategoryMenuLayout,
} from "@/lib/category-menu";
import type { BrandListItem, CategoryTreeNode } from "@/lib/api-types";

interface CategoryMenuPanelProps {
  category: CategoryTreeNode;
  categoryBrandIds: Record<number, number[]>;
  brands: BrandListItem[];
  onNavigate: () => void;
}

export default function CategoryMenuPanel({
  category,
  categoryBrandIds,
  brands,
  onNavigate,
}: CategoryMenuPanelProps) {
  const layout = getCategoryMenuLayout(category, categoryBrandIds, brands);
  const { hasChildren, hasImage, hasBrands } = layout;

  return (
    <div className="flex min-h-0 min-w-0 flex-1">
      <div
        className={`flex min-w-0 flex-1 flex-col p-4 ${
          hasImage ? "max-w-md lg:max-w-lg" : ""
        }`.trim()}
      >
        <header className="mb-3 border-b px-1 pb-3">
          <h5 className="text-base">{category.name}</h5>
          {category.description?.trim() && !hasChildren && (
            <p className="mt-1 line-clamp-2 text-sm text-secondary">
              {category.description}
            </p>
          )}
        </header>

        {hasChildren && (
          <CategorySubcategoryGrid
            subcategories={category.children}
            onNavigate={onNavigate}
          />
        )}

        {!hasChildren && !hasImage && (
          <p className="mb-3 px-1 text-sm text-secondary">
            Browse products in this category.
          </p>
        )}

        {hasBrands && (
          <CategoryBrandSection
            brands={layout.brands}
            categorySlug={category.slug}
            onNavigate={onNavigate}
          />
        )}

        <Link
          href={categoryHref(category.slug)}
          onClick={onNavigate}
          className="nav-link mt-auto px-1 pt-2 text-primary hover:text-primary-600"
        >
          View all {category.name.toLowerCase()}
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>

      {hasImage && category.imageUrl && (
        <CategoryMenuImage imageUrl={category.imageUrl} alt={category.name} />
      )}
    </div>
  );
}
