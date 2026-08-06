import HeroSection from "@/components/home/HeroSection";
import BrandsSection from "@/components/home/BrandsSection";
import CategoryShowcase from "@/components/home/CategoryShowcase";
import RecommendedProducts from "@/components/home/RecommendedProducts";
import QuoteRequestBanner from "@/components/home/QuoteRequestBanner";
import { homeAndOutdoorItems, electronicsItems } from "@/lib/home-data";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <BrandsSection />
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
      <RecommendedProducts />
      <QuoteRequestBanner />
    </>
  );
}
