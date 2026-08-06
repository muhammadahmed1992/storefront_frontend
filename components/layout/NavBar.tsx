import Container from "@/components/ui/Container";
import { MenuIcon } from "@/components/ui/icons";
import { mainNavLinks } from "@/lib/home-data";

export default function NavBar() {
  return (
    <nav className="py-1 bg-white border-b max-sm:hidden">
      <Container>
        <ul className="flex flex-wrap items-center gap-[2px]">
          <li>
            <a className="nav-link" href="#">
              <MenuIcon />
              All categories
            </a>
          </li>
          {mainNavLinks.map((label) => (
            <li key={label}>
              <a className="nav-link" href="#">
                {label}
              </a>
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
              🇩🇪 Germany, € EUR
            </a>
            <nav className="dropdown right-0 lg:min-w-50 hidden group-hover:block">
              <a className="dropdown-item" href="#">🇺🇸 USA, Dollar</a>
              <a className="dropdown-item" href="#">🇷🇺 Russia, RUB</a>
            </nav>
          </li>
        </ul>
      </Container>
    </nav>
  );
}
