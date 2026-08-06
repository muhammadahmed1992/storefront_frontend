import Header from "@/components/layout/Header";
import NavBar from "@/components/layout/NavBar";
import Footer from "@/components/layout/Footer";
import HeroSection from "@/components/home/HeroSection";
import DealsSection from "@/components/home/DealsSection";
import CategoryShowcase from "@/components/home/CategoryShowcase";
import RecommendedProducts from "@/components/home/RecommendedProducts";
import QuoteRequestBanner from "@/components/home/QuoteRequestBanner";
import { homeAndOutdoorItems, electronicsItems } from "@/lib/home-data";

export default function HomePage() {
  return (
    <>
      <Header />
      <NavBar />

      <HeroSection />
      <DealsSection />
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

      <Footer />
    </>
  );
}
