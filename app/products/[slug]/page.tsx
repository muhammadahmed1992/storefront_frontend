import type { Metadata } from "next";
import ProductDetail from "@/components/products/ProductDetail";

export const metadata: Metadata = {
  title: "Product details — Brandname",
  description: "Product details on the Brandname marketplace",
};

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetail id={slug} />;
}
