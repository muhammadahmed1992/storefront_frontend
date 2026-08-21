import Link from "next/link";
import Container from "@/components/ui/Container";

export default function NotFound() {
  return (
    <section className="my-16">
      <Container className="max-w-150 text-center">
        <p className="text-sm font-medium uppercase tracking-wide text-secondary">
          404
        </p>
        <h1 className="mt-2">Page not found</h1>
        <p className="mt-3 text-secondary">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            Back to home
          </Link>
          <Link href="/products" className="btn btn-default">
            Browse products
          </Link>
        </div>
      </Container>
    </section>
  );
}
