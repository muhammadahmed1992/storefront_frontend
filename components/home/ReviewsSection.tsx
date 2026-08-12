import Container from "@/components/ui/Container";
import Carousel from "@/components/ui/Carousel";
import ReviewCard from "@/components/ui/ReviewCard";
import { Reveal } from "@/components/ui/Reveal";
import type { StorefrontReviewItem } from "@/lib/api-types";

interface ReviewsSectionProps {
  reviews?: StorefrontReviewItem[];
}

export default function ReviewsSection({ reviews = [] }: ReviewsSectionProps) {
  if (reviews.length === 0) {
    return null;
  }

  return (
    <section className="my-5 py-6 sm:py-8 bg-white border-y">
      <Container>
        <Reveal>
          <header className="mb-6 text-center">
            <h4>What our customers say</h4>
            <p className="text-secondary">
              Real feedback from shoppers around the world
            </p>
          </header>

          <Carousel
            perView={{ base: 1, sm: 2, lg: 3 }}
            spacing={20}
            loop
            autoplay
            autoplayInterval={7000}
            ariaLabel="Customer reviews"
          >
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </Carousel>
        </Reveal>
      </Container>
    </section>
  );
}
