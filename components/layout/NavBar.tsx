"use client";

import Link from "next/link";
import Container from "@/components/ui/Container";
import CategoryMenu from "@/components/layout/CategoryMenu";
import { GlobeIcon } from "@/components/ui/icons";
import {
  formatCurrencyLabel,
  useNavigation,
} from "@/components/layout/NavigationContext";

export default function NavBar() {
  const { navCategories, currencyCode } = useNavigation();

  return (
    <nav className="py-1 bg-white border-b max-sm:hidden">
      <Container>
        <ul className="flex flex-wrap items-center gap-0.5">
          <CategoryMenu />
          {navCategories.map((category) => (
            <li key={category.id}>
              <Link
                className="nav-link"
                href={
                  category.slug
                    ? `/categories/${category.slug}`
                    : "/products"
                }
              >
                {category.name}
              </Link>
            </li>
          ))}
          <li className="relative group">
            <a className="nav-link caret-down" href="#">
              More
            </a>
            <nav className="dropdown lg:min-w-50 hidden group-hover:block">
              <Link className="dropdown-item" href="/products">
                All products
              </Link>
              <Link className="dropdown-item" href="/brands">
                All brands
              </Link>
            </nav>
          </li>
          <li className="ml-auto relative group">
            <a className="nav-link caret-down" href="#">
              <GlobeIcon />
              {formatCurrencyLabel(currencyCode)}
            </a>
          </li>
        </ul>
      </Container>
    </nav>
  );
}
