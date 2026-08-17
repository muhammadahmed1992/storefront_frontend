import Link from "next/link";
import Container from "@/components/ui/Container";
import { categoryHref } from "@/lib/category-menu";
import { brandHref } from "@/lib/product-listing";
import type { ProductDetailItem } from "@/lib/api-types";

interface ProductBreadcrumbProps {
  product: ProductDetailItem;
}

export default function ProductBreadcrumb({ product }: ProductBreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className="bg-neutral-100 py-4">
      <Container>
        <ol className="flex flex-wrap items-center gap-1 text-sm text-secondary">
        <li>
          <Link href="/" className="hover:text-primary">
            Home
          </Link>
        </li>
        {product.categorySlug && product.categoryName && (
          <>
            <li aria-hidden>/</li>
            <li>
              <Link href={categoryHref(product.categorySlug)} className="hover:text-primary">
                {product.categoryName}
              </Link>
            </li>
          </>
        )}
        {product.brandSlug && product.brandName && (
          <>
            <li aria-hidden>/</li>
            <li>
              <Link href={brandHref(product.brandSlug)} className="hover:text-primary">
                {product.brandName}
              </Link>
            </li>
          </>
        )}
        <li aria-hidden>/</li>
        <li aria-current="page" className="text-neutral-1000">
          {product.name}
        </li>
        </ol>
      </Container>
    </nav>
  );
}
