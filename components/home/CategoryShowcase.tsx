import ProductCard from "@/components/ui/ProductCard";
import SectionActionLink from "@/components/ui/SectionActionLink";
import { resolveMediaUrl } from "@/lib/media";
import type { CategoryListItem, ProductListItem } from "@/lib/api-types";

export const SHOWCASE_PRODUCT_LIMIT = 4;

/** Compact side-by-side card — only for categories with very few products. */
export function isCompactCategoryShowcase(productCount: number): boolean {
  return productCount <= 2;
}

interface CategoryShowcaseProps {
  category: CategoryListItem;
  products: ProductListItem[];
  currencyCode: string;
}

function CategoryBanner({
  name,
  categoryHref,
  bannerImage,
  compact,
}: {
  name: string;
  categoryHref: string;
  bannerImage: string | null | undefined;
  compact: boolean;
}) {
  const style = bannerImage
    ? { backgroundImage: `url(${resolveMediaUrl(bannerImage)})` }
    : undefined;

  if (compact) {
    return (
      <aside
        className="shrink-0 border-b bg-orange-100 bg-cover bg-center min-h-28 sm:min-h-32"
        style={style}
      >
        <header className="p-4 sm:p-5">
          <h4 className="mb-3">{name}</h4>
          <SectionActionLink href={categoryHref}>Explore all</SectionActionLink>
        </header>
      </aside>
    );
  }

  return (
    <aside
      className="shrink-0 border-b bg-orange-100 bg-cover bg-center min-h-32 sm:min-h-36 md:min-h-0 md:w-60 md:border-b-0 md:border-r lg:w-70"
      style={style}
    >
      <header className="p-4 sm:p-6">
        <h4 className="mb-4">{name}</h4>
        <SectionActionLink href={categoryHref}>Explore all</SectionActionLink>
      </header>
    </aside>
  );
}

function ProductGrid({
  products,
  currencyCode,
}: {
  products: ProductListItem[];
  currencyCode: string;
}) {
  if (products.length === 0) {
    return (
      <li className="col-span-full p-4 text-sm text-secondary sm:p-6">
        No products in this category yet.
      </li>
    );
  }

  return (
    <>
      {products.map((product) => (
        <li key={product.id} className="min-w-0 border-r border-b">
          <ProductCard
            product={product}
            variant="compact"
            currencyCode={currencyCode}
            className="h-fit rounded-none border-0 shadow-none hover:shadow-none"
          />
        </li>
      ))}
    </>
  );
}

export default function CategoryShowcase({
  category,
  products,
  currencyCode,
}: CategoryShowcaseProps) {
  const bannerImage = category.imageUrl ?? category.image_url;
  const categoryHref = category.slug
    ? `/categories/${category.slug}`
    : "/products";
  const visibleProducts = products.slice(0, SHOWCASE_PRODUCT_LIMIT);
  const compact = isCompactCategoryShowcase(visibleProducts.length);

  if (compact) {
    return (
      <article className="card flex h-full min-w-0 flex-col overflow-hidden">
        <CategoryBanner
          name={category.name}
          categoryHref={categoryHref}
          bannerImage={bannerImage}
          compact
        />
        <ul className="grid min-h-0 flex-1 grid-cols-2">
          <ProductGrid
            products={visibleProducts}
            currencyCode={currencyCode}
          />
        </ul>
      </article>
    );
  }

  return (
    <article className="card min-w-0 overflow-hidden">
      <div className="md:flex md:items-stretch">
        <CategoryBanner
          name={category.name}
          categoryHref={categoryHref}
          bannerImage={bannerImage}
          compact={false}
        />
        <ul className="grid min-w-0 flex-1 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          <ProductGrid
            products={visibleProducts}
            currencyCode={currencyCode}
          />
        </ul>
      </div>
    </article>
  );
}
