import type { Metadata } from "next";
import CheckoutForm from "@/components/checkout/CheckoutForm";

export const metadata: Metadata = {
  title: "Checkout — Brandname",
  description: "Complete your Brandname order",
};

export default function CheckoutPage() {
  return <CheckoutForm />;
}
