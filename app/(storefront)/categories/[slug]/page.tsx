import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/ui/Container";
import ProductsListing from "@/components/products/ProductsListing";
import {
  findCategoryBySlug,
  getCategoryTree,
} from "@/services/home.server";

export const metadata: Metadata = {
  title: "Category — Brandname",
  description: "Browse products by category",
};

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);

  let categoryName: string | null = null;
  try {
    const tree = await getCategoryTree();
    categoryName = findCategoryBySlug(tree, decoded)?.name ?? null;
  } catch {
    // Backend unavailable — fall through to the friendly card below.
  }

  if (categoryName) {
    return (
      <Suspense>
        <ProductsListing
          categorySlug={decoded}
          listingTitle={categoryName}
        />
      </Suspense>
    );
  }

  return (
    <section className="my-10">
      <Container className="max-w-150">
        <div className="card p-10 text-center">
          <h5>Category unavailable</h5>
          <p className="mt-1 text-secondary">
            We could not find this category right now. It may have been moved,
            or the store is briefly offline.
          </p>
          <div className="mt-4">
            <Link href="/products" className="btn btn-primary">
              Browse all products
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
