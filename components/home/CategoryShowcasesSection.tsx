import Container from "@/components/ui/Container";
import CategoryShowcase, {
  isCompactCategoryShowcase,
} from "@/components/home/CategoryShowcase";
import { Reveal } from "@/components/ui/Reveal";
import type { CategoryListItem, ProductListItem } from "@/lib/api-types";

export interface CategoryShowcaseItem {
  category: CategoryListItem;
  products: ProductListItem[];
}

interface CategoryShowcasesSectionProps {
  showcases: CategoryShowcaseItem[];
  currencyCode: string;
}

export default function CategoryShowcasesSection({
  showcases,
  currencyCode,
}: CategoryShowcasesSectionProps) {
  if (showcases.length === 0) return null;

  const allCompact = showcases.every((showcase) =>
    isCompactCategoryShowcase(
      Math.min(showcase.products.length, 4)
    )
  );
  const gridClass =
    allCompact && showcases.length > 1
      ? "grid-cols-1 lg:grid-cols-2"
      : "grid-cols-1";

  return (
    <section className="pb-5">
      <Container>
        <Reveal amount={0.15}>
          <div className={`grid min-w-0 gap-3 sm:gap-4 ${gridClass}`.trim()}>
            {showcases.map((showcase) => (
              <CategoryShowcase
                key={showcase.category.id}
                category={showcase.category}
                products={showcase.products}
                currencyCode={currencyCode}
              />
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
