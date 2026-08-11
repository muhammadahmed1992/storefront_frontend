"use client";

import { useRef } from "react";
import Container from "@/components/ui/Container";
import CategoryMenu from "@/components/layout/CategoryMenu";
import NavCategoryLinks from "@/components/layout/NavCategoryLinks";
import { useNavigation } from "@/components/layout/NavigationContext";

export default function NavBar() {
  const { navCategories } = useNavigation();
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <nav className="py-1 bg-white border-b max-sm:hidden">
      <Container>
        <div
          ref={containerRef}
          className="relative flex min-w-0 items-center"
        >
          <CategoryMenu />
          <NavCategoryLinks
            categories={navCategories}
            containerRef={containerRef}
          />
        </div>
      </Container>
    </nav>
  );
}
