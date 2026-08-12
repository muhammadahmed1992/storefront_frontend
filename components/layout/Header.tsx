import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import MobileMenu from "@/components/layout/MobileMenu";
import HeaderActions from "@/components/layout/HeaderActions";
import HeaderCurrency from "@/components/layout/HeaderCurrency";
import { SearchIcon } from "@/components/ui/icons";
export default function Header() {
  return (
    <header className="border-b bg-white">
      <section>
        <Container className="max-sm:px-2">
          <div className="flex max-sm:flex-wrap py-3 gap-2 items-center justify-between">
            <div className="flex items-center sm:mr-6">
              <MobileMenu className="mr-2 sm:hidden" />

              <Link
                href="/"
                className="flex shrink-0 items-center no-underline hover:opacity-80"
              >
                <Image
                  src="/images/logo-shape.svg"
                  alt="Brandname logo"
                  width={40}
                  height={40}
                  className="h-10 w-auto"
                />
                <div className="max-lg:hidden text-2xl font-semibold ml-1 text-neutral-1000">
                  Brand<span className="text-primary">name</span>
                </div>
              </Link>
            </div>

            {/* Search */}
            <div className="grow max-sm:order-2 max-sm:w-full lg:mr-5">
              <form action="/search" className="flex w-full">
                <div className="relative w-full">
                  <input
                    type="search"
                    name="q"
                    placeholder="Search products"
                    className="form-control bg-neutral-100 border-2 border-primary-500 rounded-[10px] rounded-r-none focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary -ml-px shrink-0 rounded-l-none px-3 sm:px-4"
                >
                  <SearchIcon className="sm:hidden" aria-hidden />
                  <span className="hidden sm:inline">Search</span>
                  <span className="sr-only sm:hidden">Search</span>
                </button>              </form>
            </div>

            {/* Currency + action links with live cart/wishlist counts */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
              <HeaderCurrency />
              <HeaderActions />
            </div>
          </div>
        </Container>
      </section>
    </header>
  );
}
