import HeroSection from "@/components/home/HeroSection";
import CategoryShowcase from "@/components/home/CategoryShowcase";
import NewArrivals from "@/components/home/NewArrivals";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import RecommendedProducts from "@/components/home/RecommendedProducts";
import BrandsSection from "@/components/home/BrandsSection";
import ReviewsSection from "@/components/home/ReviewsSection";
import {
  getBrands,
  getCampaigns,
  getCategoryTree,
  getCategories,
  getNewestProducts,
  getPopularProducts,
  getProductsByCategory,
  getStorefrontReviews,
  getStorefrontSettings,
  rootCategories,
  topNavCategories,
} from "@/services/home.server";

export default async function HomePage() {
  let currencyCode = "EUR";
  let categoryTree: Awaited<ReturnType<typeof getCategoryTree>> = [];
  let showcaseCategories: Awaited<ReturnType<typeof getCategories>> = [];
  let campaigns: Awaited<ReturnType<typeof getCampaigns>> = [];
  let brands: Awaited<ReturnType<typeof getBrands>> = [];
  let newestProducts: Awaited<ReturnType<typeof getNewestProducts>> = [];
  let popularProducts: Awaited<ReturnType<typeof getPopularProducts>> = [];
  let reviews: Awaited<ReturnType<typeof getStorefrontReviews>> = [];
  const showcaseProducts: [
    Awaited<ReturnType<typeof getProductsByCategory>>,
    Awaited<ReturnType<typeof getProductsByCategory>>,
  ] = [[], []];

  try {
    const [settings, tree, categories, campaignList, brandList, newest, popular, reviewList] =
      await Promise.all([
        getStorefrontSettings(),
        getCategoryTree(),
        getCategories(8),
        getCampaigns(1),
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

    const roots = topNavCategories(categories).slice(0, 2);
    showcaseCategories = roots;

    if (roots[0]) {
      showcaseProducts[0] = await getProductsByCategory(roots[0].id, 8);
    }
    if (roots[1]) {
      showcaseProducts[1] = await getProductsByCategory(roots[1].id, 8);
    }
  } catch {
    // Individual sections render empty states when backend is unavailable.
  }

  const featuredProducts = newestProducts.slice(0, 5);
  const newArrivals = newestProducts.slice(0, 8);

  return (
    <>
      <HeroSection
        campaign={campaigns[0] ?? null}
        categoryTree={categoryTree}
        currencyCode={currencyCode}
      />
      {showcaseCategories[0] && (
        <CategoryShowcase
          category={showcaseCategories[0]}
          products={showcaseProducts[0]}
          currencyCode={currencyCode}
        />
      )}
      {showcaseCategories[1] && (
        <CategoryShowcase
          category={showcaseCategories[1]}
          products={showcaseProducts[1]}
          currencyCode={currencyCode}
        />
      )}
      <NewArrivals products={newArrivals} />
      <BrandsSection brands={brands} />
      <FeaturedProducts products={featuredProducts} />
      <RecommendedProducts products={popularProducts} />
      <ReviewsSection reviews={reviews} />
    </>
  );
}
