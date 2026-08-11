import type { Metadata } from "next";
import MediaImage from "@/components/ui/MediaImage";
import Link from "next/link";
import Container from "@/components/ui/Container";
import ProductCard from "@/components/ui/ProductCard";
import { resolveMediaUrl } from "@/lib/media";
import type { CampaignListItem, ProductListItem } from "@/lib/api-types";
import {
  getCampaignBySlug,
  getCampaignProducts,
} from "@/services/home.server";

export const metadata: Metadata = {
  title: "Campaign — Brandname",
  description: "Campaign offers on the Brandname marketplace",
};

export default async function CampaignPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);

  let campaign: CampaignListItem | null = null;
  let products: ProductListItem[] = [];
  try {
    campaign = await getCampaignBySlug(decoded);
    products = await getCampaignProducts(decoded);
  } catch {
    // Backend unavailable — the friendly card below covers it.
  }

  if (!campaign) {
    return (
      <section className="my-10">
        <Container className="max-w-150">
          <div className="card p-10 text-center">
            <h5>Campaign unavailable</h5>
            <p className="mt-1 text-secondary">
              This campaign may have ended, or the store is briefly offline.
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

  return (
    <section className="my-5">
      <Container>
        <div className="card relative mb-6 overflow-hidden bg-primary-200">
          {campaign.imageUrl && (
            <MediaImage
              src={resolveMediaUrl(campaign.imageUrl)}
              alt={campaign.title}
              width={1200}
              height={360}
              priority
              className="h-40 w-full object-cover sm:h-60"
            />
          )}
          <div className="p-5 sm:p-8">
            <h2 className="text-primary">{campaign.title}</h2>
            {campaign.description && (
              <p className="mt-2 max-w-2xl text-secondary">
                {campaign.description}
              </p>
            )}
          </div>
        </div>

        {products.length === 0 ? (
          <div className="card p-10 text-center text-secondary">
            No products in this campaign yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
