import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Brandname — Online marketplace",
  description: "Ecommerce storefront built with Next.js and Tailwind CSS",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
