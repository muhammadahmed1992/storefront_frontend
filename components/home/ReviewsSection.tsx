import Container from "@/components/ui/Container";
import Carousel from "@/components/ui/Carousel";
import ReviewCard from "@/components/ui/ReviewCard";
import { Reveal } from "@/components/ui/Reveal";
import { reviews } from "@/lib/home-data";

export default function ReviewsSection() {
  return (
    <section className="my-5 py-8 bg-white border-y">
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
            spacing={16}
            loop
            autoplay
            autoplayInterval={7000}
            ariaLabel="Customer reviews"
          >
            {reviews.map((review) => (
              <ReviewCard key={review.name} review={review} />
            ))}
          </Carousel>
        </Reveal>
      </Container>
    </section>
  );
}
