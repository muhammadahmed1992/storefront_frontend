import HeroSection from "@/components/home/HeroSection";
import CategoryShowcasesSection from "@/components/home/CategoryShowcasesSection";
import NewArrivals from "@/components/home/NewArrivals";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import RecommendedProducts from "@/components/home/RecommendedProducts";
import BrandsSection from "@/components/home/BrandsSection";
import ReviewsSection from "@/components/home/ReviewsSection";
import {
  getBrands,
  getCampaigns,
  getCategoryShowcaseItems,
  getCategoryTree,
  getCategories,
  getNewestProducts,
  getPopularProducts,
  getStorefrontReviews,
  getStorefrontSettings,
  rootCategories,
} from "@/services/home.server";

export default async function HomePage() {
  let currencyCode = "EUR";
  let categoryTree: Awaited<ReturnType<typeof getCategoryTree>> = [];
  let campaigns: Awaited<ReturnType<typeof getCampaigns>> = [];
  let brands: Awaited<ReturnType<typeof getBrands>> = [];
  let newestProducts: Awaited<ReturnType<typeof getNewestProducts>> = [];
  let popularProducts: Awaited<ReturnType<typeof getPopularProducts>> = [];
  let reviews: Awaited<ReturnType<typeof getStorefrontReviews>> = [];
  let showcaseItems: Awaited<ReturnType<typeof getCategoryShowcaseItems>> = [];

  try {
    const [settings, tree, categories, campaignList, brandList, newest, popular, reviewList] =
      await Promise.all([
        getStorefrontSettings(),
        getCategoryTree(),
        getCategories(100),
        getCampaigns(6),
        getBrands(12),
        getNewestProducts(20),
        getPopularProducts(10),
        getStorefrontReviews(9),
      ]);

    currencyCode = settings.currencyCode;
    categoryTree = rootCategories(tree);
    campaigns = campaignList;
    brands = brandList;
    newestProducts = newest;
    popularProducts = popular;
    reviews = reviewList;

    showcaseItems = await getCategoryShowcaseItems(categories);
  } catch {
    // Individual sections render empty states when backend is unavailable.
  }

  const featuredProducts = newestProducts.slice(0, 5);
  const newArrivals = newestProducts.slice(0, 8);

  return (
    <>
      <HeroSection
        campaigns={campaigns}
        categoryTree={categoryTree}
        currencyCode={currencyCode}
      />
      <CategoryShowcasesSection
        showcases={showcaseItems}
        currencyCode={currencyCode}
      />
      <NewArrivals products={newArrivals} />
      <BrandsSection brands={brands} />
      <FeaturedProducts products={featuredProducts} />
      <RecommendedProducts products={popularProducts} />
      <ReviewsSection reviews={reviews} />
    </>
  );
}
