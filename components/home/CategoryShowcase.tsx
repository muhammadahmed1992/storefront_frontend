import Link from "next/link";
import Container from "@/components/ui/Container";
import ProductCard from "@/components/ui/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import { ArrowRightIcon } from "@/components/ui/icons";
import { resolveMediaUrl } from "@/lib/media";
import type { CategoryListItem, ProductListItem } from "@/lib/api-types";

interface CategoryShowcaseProps {
  category: CategoryListItem;
  products: ProductListItem[];
  currencyCode: string;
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

  return (
    <section className="pb-5">
      <Container>
        <Reveal amount={0.15}>
          <div className="card overflow-hidden">
            <div className="md:flex">
              <aside
                className="md:w-60 lg:w-70 shrink-0 border-r bg-orange-100 bg-cover bg-center"
                style={
                  bannerImage
                    ? { backgroundImage: `url(${resolveMediaUrl(bannerImage)})` }
                    : undefined
                }
              >
                <header className="p-6">
                  <h4 className="mb-4">{category.name}</h4>
                  <Link href={categoryHref} className="btn btn-default">
                    Explore all
                    <ArrowRightIcon />
                  </Link>
                </header>
              </aside>

              <ul className="grid flex-1 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {products.length === 0 ? (
                  <li className="col-span-full p-6 text-secondary">
                    No products in this category yet.
                  </li>
                ) : (
                  products.map((product) => (
                    <li key={product.id} className="min-w-0 border-r border-b">
                      <ProductCard
                        product={product}
                        variant="compact"
                        currencyCode={currencyCode}
                        className="h-full rounded-none border-0 shadow-none hover:shadow-none"
                      />
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
