"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import type { CategoryListItem, CategoryTreeNode } from "@/lib/api-types";

interface NavigationContextValue {
  categoryTree: CategoryTreeNode[];
  navCategories: CategoryListItem[];
  currencyCode: string;
}

const NavigationContext = createContext<NavigationContextValue>({
  categoryTree: [],
  navCategories: [],
  currencyCode: "EUR",
});

export function NavigationProvider({
  categoryTree,
  navCategories,
  currencyCode,
  children,
}: NavigationContextValue & { children: ReactNode }) {
  return (
    <NavigationContext.Provider
      value={{ categoryTree, navCategories, currencyCode }}
    >
      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigation() {
  return useContext(NavigationContext);
}

const CURRENCY_LABELS: Record<string, string> = {
  PKR: "Pakistan, Rs. PKR",
  USD: "USA, $ USD",
  EUR: "Germany, € EUR",
  GBP: "UK, £ GBP",
  AED: "UAE, AED",
  SAR: "Saudi Arabia, SAR",
};

export function formatCurrencyLabel(currencyCode: string): string {
  return CURRENCY_LABELS[currencyCode.toUpperCase()] ?? currencyCode;
}
