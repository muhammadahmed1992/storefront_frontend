import HeroSection from "@/components/home/HeroSection";
import CategoryShowcase from "@/components/home/CategoryShowcase";
import NewArrivals from "@/components/home/NewArrivals";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import RecommendedProducts from "@/components/home/RecommendedProducts";
import BrandsSection from "@/components/home/BrandsSection";
import ReviewsSection from "@/components/home/ReviewsSection";
import { homeAndOutdoorItems, electronicsItems } from "@/lib/home-data";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <CategoryShowcase
        title={
          <>
            Home and <br /> outdoor items
          </>
        }
        bannerImage="/images/banners/category-interior.jpg"
        items={homeAndOutdoorItems}
      />
      <CategoryShowcase
        title={
          <>
            Consumer electronics <br /> and gadgets
          </>
        }
        bannerImage="/images/banners/category-tech.jpg"
        items={electronicsItems}
      />
      <NewArrivals />
      <BrandsSection />
      <FeaturedProducts />
      <RecommendedProducts />
      <ReviewsSection />
    </>
  );
}
