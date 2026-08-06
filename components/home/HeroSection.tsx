import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { fadeIn } from "@/lib/animations";
import { sidebarCategories } from "@/lib/home-data";

export default function HeroSection() {
  return (
    <section className="my-5">
      <Container>
        <main className="card p-3">
          <div className="lg:flex gap-3">
            {/* Category sidebar */}
            <aside className="lg:w-65 shrink-0">
              <nav className="flex flex-col max-lg:hidden">
                {sidebarCategories.map((category) => (
                  <Link
                    key={category.label}
                    href="/products"
                    className="nav-link w-full justify-start"
                  >
                    <Image
                      src={category.icon}
                      alt=""
                      width={20}
                      height={20}
                    />
                    {category.label}
                  </Link>
                ))}
              </nav>
            </aside>

            <div className="lg:flex-1 min-w-0">
              <div className="grid gap-3 md:grid-cols-12">
                {/* Main banner */}
                <div className="md:col-span-9">
                  <article className="bg-primary-200 relative rounded-base overflow-hidden">
                    <div className="absolute top-4 left-4 sm:top-10 sm:left-10">
                      <Reveal delay={0.1} amount={0.4}>
                        <h2 className="mb-3 sm:mb-5 max-sm:text-lg">
                          <span className="text-primary">New trending</span> <br />
                          Electronic items
                        </h2>
                        <a href="#" className="btn btn-neutral btn-lg">
                          Learn more
                        </a>
                      </Reveal>
                    </div>
                    <Image
                      src="/images/banners/main-phone.png"
                      alt="Ecommerce banner"
                      width={800}
                      height={421}
                      priority
                      className="w-full max-sm:h-50 max-sm:object-cover lg:h-90 rounded-base"
                    />
                  </article>
                </div>

                {/* Side offer banner */}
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
                        <a
                          href="#"
                          className="btn btn-outline border-white text-white rounded-full"
                        >
                          Get offer
                        </a>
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
