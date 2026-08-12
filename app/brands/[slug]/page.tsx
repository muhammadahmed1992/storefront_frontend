import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/ui/Container";
import ProductsListing from "@/components/products/ProductsListing";
import { getBrands } from "@/services/home.server";

export const metadata: Metadata = {
  title: "Brand — Brandname",
  description: "Browse products by brand",
};

export default async function BrandPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);

  let brandName: string | null = null;
  try {
    const brands = await getBrands(200);
    brandName = brands.find((brand) => brand.slug === decoded)?.name ?? null;
  } catch {
    // Backend unavailable — fall through to the friendly card below.
  }

  if (brandName) {
    return (
      <Suspense>
        <ProductsListing brandSlug={decoded} listingTitle={brandName} />
      </Suspense>
    );
  }

  return (
    <section className="my-10">
      <Container className="max-w-150">
        <div className="card p-10 text-center">
          <h5>Brand unavailable</h5>
          <p className="mt-1 text-secondary">
            We could not find this brand right now. It may have been moved, or
            the store is briefly offline.
          </p>
          <div className="mt-4">
            <Link href="/brands" className="btn btn-primary">
              Browse all brands
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
