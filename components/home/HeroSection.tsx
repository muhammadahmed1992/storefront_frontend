"use client";

import MediaImage from "@/components/ui/MediaImage";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Carousel from "@/components/ui/Carousel";
import CampaignCountdown from "@/components/home/CampaignCountdown";
import { Reveal } from "@/components/ui/Reveal";
import {
  campaignDetailHref,
  formatCampaignDiscountLabel,
  parseCampaignEndDate,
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
  const isCampaign = Boolean(campaign);
  const title = campaign?.title?.trim() || "New trending Electronic items";
  const subtitle = campaign?.description?.trim() || null;
  const heroImage = campaign?.imageUrl
    ? resolveMediaUrl(campaign.imageUrl)
    : "/images/banners/main-phone.png";
  const ctaHref = campaign ? campaignDetailHref(campaign.slug) : "/products";
  const discountLabel = campaign
    ? formatCampaignDiscountLabel(campaign, currencyCode)
    : null;
  const endsAt = campaign ? parseCampaignEndDate(campaign.validUntil) : null;

  return (
    <article className="relative overflow-hidden rounded-base bg-primary-200">
      <MediaImage
        src={heroImage}
        alt={title}
        width={800}
        height={421}
        priority={priority}
        className="aspect-[16/11] w-full rounded-base object-cover sm:aspect-[16/9] lg:aspect-auto lg:h-90"
      />

      {isCampaign && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/10 sm:via-black/35"
        />
      )}

      <div
        className={`absolute inset-0 z-10 flex items-end p-3 sm:items-center sm:p-6 lg:p-10 ${
          isCampaign ? "text-white" : "text-neutral-1000"
        }`.trim()}
      >
        <Reveal delay={0.1} amount={0.4} className="w-full max-w-lg lg:max-w-xl">
          <div className="flex flex-col gap-3 sm:gap-4">
            {isCampaign && discountLabel && (
              <p className="inline-flex w-fit items-center rounded-full bg-primary px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white sm:text-sm">
                {discountLabel}
              </p>
            )}

            <div className="space-y-2 sm:space-y-3">
              <h2 className="text-xl font-bold leading-tight sm:text-2xl md:text-3xl lg:text-4xl">
                {isCampaign ? (
                  title
                ) : (
                  <>
                    <span className="text-primary">New trending</span>
                    <br />
                    Electronic items
                  </>
                )}
              </h2>

              {subtitle && (
                <p
                  className={`max-w-md text-sm leading-relaxed sm:text-base ${
                    isCampaign ? "text-white/85" : "text-secondary"
                  }`.trim()}
                >
                  {subtitle}
                </p>
              )}
            </div>

            {isCampaign && endsAt && (
              <CampaignCountdown validUntil={endsAt} className="pt-1" />
            )}

            <div className="pt-1 sm:pt-2">
              <Link
                href={ctaHref}
                className={`btn btn-lg inline-flex w-full justify-center shadow-card sm:w-fit sm:min-w-36 ${
                  isCampaign ? "btn-primary" : "btn-neutral"
                }`.trim()}
              >
                {isCampaign ? "Shop offer" : "Learn more"}
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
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
        <main className="card min-w-0 overflow-hidden p-2 sm:p-3">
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
