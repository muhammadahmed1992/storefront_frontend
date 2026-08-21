"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import StoreProvider from "@/store/StoreProvider";
import AppInitializer from "@/components/providers/AppInitializer";
import AppToaster from "@/components/ui/AppToaster";
import { NavigationProvider } from "@/components/layout/NavigationContext";
import type {
  BrandListItem,
  CategoryListItem,
  CategoryTreeNode,
} from "@/lib/api-types";

interface ProvidersProps {
  children: ReactNode;
  categoryTree?: CategoryTreeNode[];
  navCategories?: CategoryListItem[];
  categoryBrandIds?: Record<number, number[]>;
  brands?: BrandListItem[];
  currencyCode?: string;
}

export default function Providers({
  children,
  categoryTree = [],
  navCategories = [],
  categoryBrandIds = {},
  brands = [],
  currencyCode = "EUR",
}: ProvidersProps) {
  return (
    <StoreProvider>
      <NavigationProvider
        categoryTree={categoryTree}
        navCategories={navCategories}
        categoryBrandIds={categoryBrandIds}
        brands={brands}
        currencyCode={currencyCode}
      >
        <AppInitializer initialCurrency={currencyCode}>
          <MotionConfig reducedMotion="user">
            {children}
            <AppToaster />
          </MotionConfig>
        </AppInitializer>
      </NavigationProvider>
    </StoreProvider>
  );
}
