import { getCollection, getProductById, type ProductCollection } from "@/lib/catalog";
import { notFound, ok, simulateLatency } from "@/app/api/_lib/respond";

const COLLECTIONS: ProductCollection[] = [
  "recommended",
  "featured",
  "new-arrivals",
];

/**
 * GET /api/products/[slug]
 * - slug ∈ {recommended, featured, new-arrivals} → that collection
 * - otherwise treated as a product id → single product
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  await simulateLatency();
  const { slug } = await params;

  if ((COLLECTIONS as string[]).includes(slug)) {
    return ok(getCollection(slug as ProductCollection));
  }

  const product = getProductById(slug);
  if (!product) return notFound(`No product with id "${slug}"`);
  return ok(product);
}
