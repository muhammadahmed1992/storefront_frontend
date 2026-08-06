import { Suspense } from "react";
import type { Metadata } from "next";
import ProductsListing from "@/components/products/ProductsListing";

export const metadata: Metadata = {
  title: "All products — Brandname",
  description: "Browse the full Brandname catalog",
};

export default function ProductsPage() {
  return (
    <Suspense>
      <ProductsListing />
    </Suspense>
  );
}
