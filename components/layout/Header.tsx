import Image from "next/image";
import Container from "@/components/ui/Container";
import {
  MenuIcon,
  OrdersIcon,
  HeartIcon,
  CartIcon,
  UserIcon,
} from "@/components/ui/icons";

const actionLinks = [
  { label: "Orders", Icon: OrdersIcon },
  { label: "Saved", Icon: HeartIcon },
  { label: "My cart", Icon: CartIcon },
  { label: "Sign in", Icon: UserIcon },
];

export default function Header() {
  return (
    <header className="border-b bg-white">
      <section>
        <Container className="max-sm:px-2">
          <div className="flex max-sm:flex-wrap py-3 gap-2 items-center justify-between">
            <div className="flex items-center mr-6">
              <button
                type="button"
                aria-label="Open menu"
                className="btn btn-default btn-icon mr-2 sm:hidden"
              >
                <MenuIcon />
              </button>

              <a
                href="#"
                className="flex shrink-0 items-center no-underline hover:opacity-80"
              >
                <Image
                  src="/images/logo-shape.svg"
                  alt="Brandname logo"
                  width={40}
                  height={40}
                  className="h-10 w-auto"
                />
                <div className="max-lg:hidden text-[24px] font-semibold ml-1 text-neutral-1000">
                  Brand<span className="text-primary">name</span>
                </div>
              </a>
            </div>

            {/* Search */}
            <div className="grow max-sm:order-2 max-sm:w-full lg:mr-5">
              <form className="flex w-full">
                <div className="relative w-full">
                  <input
                    type="search"
                    placeholder="Search country"
                    className="form-control bg-neutral-100 border-2 border-primary-500 rounded-[10px] rounded-r-none focus:outline-none"
                  />
                </div>
                <button type="submit" className="btn btn-primary rounded-l-none -ml-px">
                  Search
                </button>
              </form>
            </div>

            {/* Action links */}
            <div className="flex gap-4 ml-10">
              {actionLinks.map(({ label, Icon }) => (
                <a
                  key={label}
                  href="#"
                  className="group flex flex-col text-center no-underline"
                >
                  <span className="group-hover:text-primary">
                    <Icon className="mx-auto" />
                  </span>
                  <span className="text-sm mt-1 text-secondary group-hover:text-primary group-hover:underline">
                    {label}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </header>
  );
}
