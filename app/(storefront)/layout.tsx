import Header from "@/components/layout/Header";
import NavBar from "@/components/layout/NavBar";
import Footer from "@/components/layout/Footer";
import { NavigationProvider } from "@/components/layout/NavigationContext";
import { buildCategoryBrandIds } from "@/lib/category-menu";
import {
  getBrands,
  getCategoryTree,
  getCategories,
  getStorefrontSettings,
  topNavCategories,
} from "@/services/home.server";

export default async function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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
    <NavigationProvider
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
    </NavigationProvider>
  );
}
