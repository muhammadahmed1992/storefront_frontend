import type { Metadata } from "next";
import CartView from "@/components/cart/CartView";

export const metadata: Metadata = {
  title: "Shopping cart — Brandname",
  description: "Review the items in your Brandname cart",
};

export default function CartPage() {
  return <CartView />;
}
