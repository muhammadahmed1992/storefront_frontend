import MediaImage from "@/components/ui/MediaImage";
import Link from "next/link";
import Container from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { ArrowRightIcon } from "@/components/ui/icons";
import { resolveMediaUrl } from "@/lib/media";
import { formatMoney, getDefaultVariant } from "@/lib/product-display";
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

              <ul className="flex flex-wrap flex-1">
                {products.length === 0 ? (
                  <li className="p-6 text-secondary">
                    No products in this category yet.
                  </li>
                ) : (
                  products.map((product) => {
                    const variant = getDefaultVariant(product);
                    const price = variant
                      ? formatMoney(
                          variant.finalPrice ?? variant.price,
                          currencyCode
                        )
                      : formatMoney(0, currencyCode);

                    return (
                      <li
                        key={product.id}
                        className="w-1/2 md:w-1/3 lg:w-1/4 border-r border-b"
                      >
                        <Link
                          href={
                            product.slug
                              ? `/products/${product.id}`
                              : "/products"
                          }
                          className="p-4 block no-underline text-inherit"
                        >
                          <p className="hover:text-primary hover:underline">
                            {product.name}
                          </p>
                          <MediaImage
                            src={resolveMediaUrl(product.primaryImageUrl)}
                            alt={product.name}
                            width={80}
                            height={80}
                            className="w-20 h-20 float-right mb-2 object-cover"
                          />
                          <p className="text-secondary">
                            From <br /> {price}
                          </p>
                        </Link>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
