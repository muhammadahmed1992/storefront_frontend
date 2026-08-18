import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailView from "@/components/products/product-detail/ProductDetailView";
import { getProductHrefForVariant, pickVariantBySku } from "@/lib/product-display";
import { isReservedProductSegment } from "@/lib/product-routes";
import { resolveMediaUrl } from "@/lib/media";
import {
  findProductByCanonicalRoute,
  getRelatedProducts,
} from "@/services/product.server";

interface ProductDetailPageProps {
  params: Promise<{
    brandSlug: string;
    productSlug: string;
    sku: string;
  }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { brandSlug, productSlug, sku } = await params;
  const decodedBrand = decodeURIComponent(brandSlug);
  const decodedSlug = decodeURIComponent(productSlug);
  const decodedSku = decodeURIComponent(sku);

  const resolved = await findProductByCanonicalRoute(
    decodedBrand,
    decodedSlug,
    decodedSku
  );

  if (!resolved) {
    return { title: "Product not found — Brandname" };
  }

  const { product } = resolved;
  const variant = pickVariantBySku(product, decodedSku);
  const canonical = getProductHrefForVariant(product, variant);
  // Meta description: shortDescription doesn't exist in DB, so excerpt from description
  const description =
    product.shortDescription ??
    product.description?.slice(0, 160) ??
    `${product.name} on Brandname`;
  const image = resolveMediaUrl(product.primaryImageUrl);

  return {
    title: `${product.name} — Brandname`,
    description,
    alternates: { canonical },
    openGraph: {
      title: product.name,
      description,
      url: canonical,
      images: image ? [{ url: image }] : undefined,
    },
  };
}

export default async function CanonicalProductPage({
  params,
}: ProductDetailPageProps) {
  const { brandSlug, productSlug, sku } = await params;
  const decodedBrand = decodeURIComponent(brandSlug);
  const decodedSlug = decodeURIComponent(productSlug);
  const decodedSku = decodeURIComponent(sku);

  if (isReservedProductSegment(decodedBrand)) {
    notFound();
  }

  const resolved = await findProductByCanonicalRoute(
    decodedBrand,
    decodedSlug,
    decodedSku
  );

  if (!resolved) {
    notFound();
  }

  const relatedProducts = await getRelatedProducts(resolved.product);

  return (
    <ProductDetailView
      product={resolved.product}
      initialSku={resolved.variantSku}
      relatedProducts={relatedProducts}
    />
  );
}
