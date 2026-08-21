import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ProductDetailView from "@/components/products/product-detail/ProductDetailView";
import {
  getDefaultVariant,
  getProductHref,
} from "@/lib/product-display";
import { resolveMediaUrl } from "@/lib/media";
import {
  findProductByLegacyId,
  getRelatedProducts,
} from "@/services/product.server";

interface LegacyProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: LegacyProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await findProductByLegacyId(slug);

  if (!product) {
    return { title: "Product not found — Brandname" };
  }

  // Meta description: shortDescription doesn't exist in DB, so excerpt from description
  const description =
    product.shortDescription ??
    product.description?.slice(0, 160) ??
    `${product.name} on Brandname`;

  return {
    title: `${product.name} — Brandname`,
    description,
    alternates: { canonical: getProductHref(product) },
    openGraph: {
      title: product.name,
      description,
      images: product.primaryImageUrl
        ? [{ url: resolveMediaUrl(product.primaryImageUrl) }]
        : undefined,
    },
  };
}

/** Legacy numeric id route — redirects to canonical URL when possible. */
export default async function LegacyProductPage({
  params,
}: LegacyProductPageProps) {
  const { slug } = await params;
  const product = await findProductByLegacyId(slug);

  if (!product) {
    notFound();
  }

  const canonicalHref = getProductHref(product);
  if (canonicalHref !== `/products/${product.id}`) {
    redirect(canonicalHref);
  }

  const variant = getDefaultVariant(product);
  const relatedProducts = await getRelatedProducts(product);

  return (
    <ProductDetailView
      product={product}
      initialSku={variant?.sku ?? ""}
      relatedProducts={relatedProducts}
    />
  );
}
