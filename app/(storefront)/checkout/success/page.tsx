import type { Metadata } from "next";
import OrderConfirmationView from "@/components/checkout/OrderConfirmationView";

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

  return <OrderConfirmationView orderReference={order} />;
}
