import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import BrandsDirectory from "@/components/brands/BrandsDirectory";

export const metadata: Metadata = {
  title: "All brands — Brandname",
  description: "Browse all brands available on the Brandname marketplace",
};

export default function BrandsPage() {
  return (
    <section className="my-5">
      <Container>
        <header className="mb-6">
          <h3>All brands</h3>
          <p className="text-secondary">
            Official brand stores on Brandname
          </p>
        </header>
        <BrandsDirectory />
      </Container>
    </section>
  );
}
