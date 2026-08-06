import Link from "next/link";
import Container from "@/components/ui/Container";
import CategoryMenu from "@/components/layout/CategoryMenu";
import { GlobeIcon } from "@/components/ui/icons";
import { mainNavLinks } from "@/lib/home-data";

export default function NavBar() {
  return (
    <nav className="py-1 bg-white border-b max-sm:hidden">
      <Container>
        <ul className="flex flex-wrap items-center gap-0.5">
          <CategoryMenu />
          {mainNavLinks.map(({ label, href }) => (
            <li key={label}>
              <Link className="nav-link" href={href}>
                {label}
              </Link>
            </li>
          ))}
          <li className="relative group">
            <a className="nav-link caret-down" href="#">
              More
            </a>
            <nav className="dropdown lg:min-w-50 hidden group-hover:block">
              <a className="dropdown-item" href="#">Example link 1</a>
              <a className="dropdown-item" href="#">Example link 2</a>
              <a className="dropdown-item" href="#">Get Ecomerce UI</a>
            </nav>
          </li>
          <li className="ml-auto relative group">
            <a className="nav-link caret-down" href="#">
              <GlobeIcon />
              Germany, € EUR
            </a>
            <nav className="dropdown right-0 lg:min-w-50 hidden group-hover:block">
              <a className="dropdown-item" href="#">USA, $ USD</a>
              <a className="dropdown-item" href="#">Russia, ₽ RUB</a>
            </nav>
          </li>
        </ul>
      </Container>
    </nav>
  );
}
