"use client";

import { type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Container from "@/components/ui/Container";
import { UserIcon, OrdersIcon, HeartIcon } from "@/components/ui/icons";

interface AccountLayoutProps {
  children: ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  { label: "Profile", href: "/account", icon: UserIcon },
  { label: "Orders", href: "/account/orders", icon: OrdersIcon },
  { label: "Wishlist", href: "/wishlist", icon: HeartIcon },
];

/**
 * Account area layout with sidebar navigation on desktop,
 * tabs on mobile/tablet.
 */
export default function AccountLayout({ children }: AccountLayoutProps) {
  const pathname = usePathname();

  return (
    <section className="my-6 sm:my-8">
      <Container className="max-w-300">
        {/* Mobile tabs */}
        <nav className="mb-6 lg:hidden">
          <div className="flex gap-2 overflow-x-auto border-b">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === pathname;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? "border-primary text-primary"
                      : "border-transparent text-secondary hover:text-neutral-800"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="lg:grid lg:grid-cols-[240px_1fr] lg:gap-8">
          {/* Desktop sidebar */}
          <aside className="hidden lg:block">
            <div className="card sticky top-4 overflow-hidden">
              <nav className="flex flex-col">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.href === pathname;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 border-l-2 px-4 py-3 text-sm font-medium transition-colors ${
                        isActive
                          ? "border-primary bg-primary-50 text-primary"
                          : "border-transparent hover:bg-neutral-50 hover:text-neutral-800"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Main content */}
          <main className="min-w-0">{children}</main>
        </div>
      </Container>
    </section>
  );
}
