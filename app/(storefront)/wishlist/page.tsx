import type { Metadata } from "next";
import WishlistView from "@/components/wishlist/WishlistView";

export const metadata: Metadata = {
  title: "Wishlist — Brandname",
  description: "Products you saved for later",
};

export default function WishlistPage() {
  return <WishlistView />;
}
