import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { fadeIn } from "@/lib/animations";
import { resolveMediaUrl } from "@/lib/media";
import type { CampaignListItem, CategoryTreeNode } from "@/lib/api-types";

interface HeroSectionProps {
  campaign?: CampaignListItem | null;
  categoryTree?: CategoryTreeNode[];
}

export default function HeroSection({
  campaign = null,
  categoryTree = [],
}: HeroSectionProps) {
  const title = campaign?.title ?? "New trending Electronic items";
  const subtitle =
    campaign?.description?.trim() || campaign?.title || "Discover our latest collection";
  const heroImage = campaign?.imageUrl
    ? resolveMediaUrl(campaign.imageUrl)
    : "/images/banners/main-phone.png";
  const ctaHref = campaign?.slug
    ? `/campaigns/${campaign.slug}`
    : "/products";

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
                      <Image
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
              <div className="grid gap-3 md:grid-cols-12">
                <div className="md:col-span-9">
                  <article className="bg-primary-200 relative rounded-base overflow-hidden">
                    <div className="absolute top-4 left-4 sm:top-10 sm:left-10 z-10">
                      <Reveal delay={0.1} amount={0.4}>
                        <h2 className="mb-3 sm:mb-5 max-sm:text-lg">
                          {campaign ? (
                            <span className="text-primary">{title}</span>
                          ) : (
                            <>
                              <span className="text-primary">New trending</span>{" "}
                              <br />
                              Electronic items
                            </>
                          )}
                        </h2>
                        {campaign && (
                          <p className="mb-4 max-w-md text-secondary">
                            {subtitle}
                          </p>
                        )}
                        <Link href={ctaHref} className="btn btn-neutral btn-lg">
                          {campaign ? "Shop offer" : "Learn more"}
                        </Link>
                      </Reveal>
                    </div>
                    <Image
                      src={heroImage}
                      alt={title}
                      width={800}
                      height={421}
                      priority
                      className="w-full max-sm:h-50 max-sm:object-cover lg:h-90 rounded-base"
                    />
                  </article>
                </div>

                <div className="md:col-span-3">
                  <article
                    className="rounded-base overflow-hidden bg-neutral-900 h-full bg-center bg-cover"
                    style={{ backgroundImage: "url(/images/banners/man.png)" }}
                  >
                    <Reveal
                      variants={fadeIn}
                      delay={0.25}
                      className="bg-alpha-6 py-10 text-white text-center flex flex-col justify-between h-full"
                    >
                      <h5 className="text-xl mb-5">
                        Get US $10 off <br /> for first order
                      </h5>
                      <div>
                        <Link
                          href="/products"
                          className="btn btn-outline border-white text-white rounded-full"
                        >
                          Get offer
                        </Link>
                      </div>
                    </Reveal>
                  </article>
                </div>
              </div>
            </div>
          </div>
        </main>
      </Container>
    </section>
  );
}
