import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Container from "@/components/ui/Container";
import {
  findCategoryBySlug,
  getCategoryTree,
} from "@/services/home.server";

export const metadata: Metadata = {
  title: "Category — Brandname",
  description: "Browse products by category",
};

/** Resolves a category slug and lands on the filtered product listing. */
export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let categoryId: number | null = null;
  try {
    const tree = await getCategoryTree();
    categoryId = findCategoryBySlug(tree, decodeURIComponent(slug))?.id ?? null;
  } catch {
    // Backend unavailable — fall through to the friendly card below.
  }

  if (categoryId !== null) {
    redirect(`/products?categoryId=${categoryId}`);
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
