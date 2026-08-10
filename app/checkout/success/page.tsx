import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/ui/Container";
import { CheckCircleIcon } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Order placed — Brandname",
  description: "Your Brandname order was placed successfully",
};

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;

  return (
    <section className="my-10">
      <Container className="max-w-150">
        <div className="card p-10 text-center">
          <CheckCircleIcon
            aria-hidden
            className="mx-auto h-16 w-16 text-green-500"
          />
          <h3 className="mt-4">Thank you for your order!</h3>
          <p className="mt-2 text-secondary">
            {order ? (
              <>
                Order <strong className="text-neutral-1000">{order}</strong> has
                been placed.{" "}
              </>
            ) : (
              "Your order has been placed. "
            )}
            Please keep the total ready in cash — you pay when the courier
            arrives.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/products" className="btn btn-primary">
              Continue shopping
            </Link>
            <Link href="/" className="btn btn-default">
              Back to home
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
