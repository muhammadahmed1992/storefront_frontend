import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/components/providers";
import Header from "@/components/layout/Header";
import NavBar from "@/components/layout/NavBar";
import Footer from "@/components/layout/Footer";
import { buildCategoryBrandIds } from "@/lib/category-menu";
import {
  getBrands,
  getCategoryTree,
  getCategories,
  getStorefrontSettings,
  topNavCategories,
} from "@/services/home.server";

export const metadata: Metadata = {
  title: "Brandname — Online marketplace",
  description: "Ecommerce storefront built with Next.js and Tailwind CSS",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  let categoryTree: Awaited<ReturnType<typeof getCategoryTree>> = [];
  let navCategories: Awaited<ReturnType<typeof getCategories>> = [];
  let categoryBrandIds: Record<number, number[]> = {};
  let brands: Awaited<ReturnType<typeof getBrands>> = [];
  let currencyCode = "EUR";

  try {
    const [treeResult, categoriesResult, brandsResult, settingsResult] =
      await Promise.allSettled([
        getCategoryTree(),
        getCategories(100),
        getBrands(100),
        getStorefrontSettings(),
      ]);

    if (treeResult.status === "fulfilled") {
      categoryTree = treeResult.value;
    }
    if (categoriesResult.status === "fulfilled") {
      navCategories = topNavCategories(categoriesResult.value);
      categoryBrandIds = buildCategoryBrandIds(categoriesResult.value);
    }
    if (brandsResult.status === "fulfilled") {
      brands = brandsResult.value;
    }
    if (settingsResult.status === "fulfilled") {
      currencyCode = settingsResult.value.currencyCode;
    }
  } catch {
    // Backend unavailable — shell renders with empty nav; client may retry settings.
  }

  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col overflow-x-clip">
        <Providers
          categoryTree={categoryTree}
          navCategories={navCategories}
          categoryBrandIds={categoryBrandIds}
          brands={brands}
          currencyCode={currencyCode}
        >
          <Header />
          <NavBar />
          <main className="min-w-0 flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
