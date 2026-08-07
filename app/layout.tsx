import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/components/providers";
import Header from "@/components/layout/Header";
import NavBar from "@/components/layout/NavBar";
import Footer from "@/components/layout/Footer";
import {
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
  let currencyCode = "EUR";

  try {
    const [tree, categories, settings] = await Promise.all([
      getCategoryTree(),
      getCategories(12),
      getStorefrontSettings(),
    ]);
    categoryTree = tree;
    navCategories = topNavCategories(categories);
    currencyCode = settings.currencyCode;
  } catch {
    // Backend unavailable — shell renders with empty nav; client may retry settings.
  }

  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col">
        <Providers
          categoryTree={categoryTree}
          navCategories={navCategories}
          currencyCode={currencyCode}
        >
          <Header />
          <NavBar />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
