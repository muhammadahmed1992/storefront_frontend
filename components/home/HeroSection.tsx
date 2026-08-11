"use client";

import MediaImage from "@/components/ui/MediaImage";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Carousel from "@/components/ui/Carousel";
import { Reveal } from "@/components/ui/Reveal";
import {
  campaignDetailHref,
  formatCampaignDiscountLabel,
  formatCampaignValidUntil,
} from "@/lib/campaign-display";
import { resolveMediaUrl } from "@/lib/media";
import type { CampaignListItem, CategoryTreeNode } from "@/lib/api-types";

interface HeroSectionProps {
  campaigns?: CampaignListItem[];
  categoryTree?: CategoryTreeNode[];
  currencyCode?: string;
}

interface HeroCampaignBannerProps {
  campaign: CampaignListItem | null;
  currencyCode: string;
  priority?: boolean;
}

function HeroCampaignBanner({
  campaign,
  currencyCode,
  priority = false,
}: HeroCampaignBannerProps) {
  const title = campaign?.title?.trim() || "New trending Electronic items";
  const subtitle =
    campaign?.description?.trim() || campaign?.title?.trim() || null;
  const heroImage = campaign?.imageUrl
    ? resolveMediaUrl(campaign.imageUrl)
    : "/images/banners/main-phone.png";
  const ctaHref = campaign ? campaignDetailHref(campaign.slug) : "/products";
  const discountLabel = campaign
    ? formatCampaignDiscountLabel(campaign, currencyCode)
    : null;
  const validUntilLabel = campaign
    ? formatCampaignValidUntil(campaign.validUntil)
    : null;

  return (
    <article className="bg-primary-200 relative rounded-base overflow-hidden">
      <div className="absolute top-4 left-4 sm:top-10 sm:left-10 z-10">
        <Reveal delay={0.1} amount={0.4}>
          {campaign && discountLabel && (
            <p className="mb-2 inline-block rounded-full bg-primary px-3 py-1 text-sm font-medium text-white">
              {discountLabel}
            </p>
          )}
          <h2 className="mb-3 sm:mb-5 max-sm:text-lg">
            {campaign ? (
              <span className="text-primary">{title}</span>
            ) : (
              <>
                <span className="text-primary">New trending</span> <br />
                Electronic items
              </>
            )}
          </h2>
          {campaign && subtitle && (
            <p className="mb-2 max-w-md text-secondary">{subtitle}</p>
          )}
          {campaign && validUntilLabel && (
            <p className="mb-4 text-sm text-secondary">
              Offer ends {validUntilLabel}
            </p>
          )}
          <Link href={ctaHref} className="btn btn-neutral btn-lg">
            {campaign ? "Shop offer" : "Learn more"}
          </Link>
        </Reveal>
      </div>
      <MediaImage
        src={heroImage}
        alt={title}
        width={800}
        height={421}
        priority={priority}
        className="w-full max-sm:h-50 max-sm:object-cover lg:h-90 rounded-base"
      />
    </article>
  );
}

export default function HeroSection({
  campaigns = [],
  categoryTree = [],
  currencyCode = "EUR",
}: HeroSectionProps) {
  const slides =
    campaigns.length > 0 ? campaigns : [null as CampaignListItem | null];

  return (
    <section className="my-5">
      <Container>
        <main className="card p-3">
          <div className="lg:flex gap-3">
            <aside className="lg:w-65 shrink-0">
              <nav className="flex flex-col max-lg:hidden">
                {categoryTree.map((category) => (
                  <Link
                    key={category.id}
                    href={
                      category.slug
                        ? `/categories/${category.slug}`
                        : "/products"
                    }
                    className="nav-link w-full justify-start"
                  >
                    {category.imageUrl ? (
                      <MediaImage
                        src={resolveMediaUrl(category.imageUrl)}
                        alt=""
                        width={20}
                        height={20}
                        className="rounded-sm object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden
                        className="inline-block h-5 w-5 rounded-sm bg-neutral-200"
                      />
                    )}
                    {category.name}
                  </Link>
                ))}
              </nav>
            </aside>

            <div className="lg:flex-1 min-w-0">
              {slides.length > 1 ? (
                <Carousel
                  perView={{ base: 1 }}
                  spacing={0}
                  loop
                  autoplay
                  autoplayInterval={7000}
                  controls="dots"
                  ariaLabel="Featured campaigns"
                  className="hero-campaign-carousel"
                >
                  {slides.map((campaign, index) => (
                    <HeroCampaignBanner
                      key={campaign?.id ?? "fallback"}
                      campaign={campaign}
                      currencyCode={currencyCode}
                      priority={index === 0}
                    />
                  ))}
                </Carousel>
              ) : (
                <HeroCampaignBanner
                  campaign={slides[0] ?? null}
                  currencyCode={currencyCode}
                  priority
                />
              )}
            </div>
          </div>
        </main>
      </Container>
    </section>
  );
}
