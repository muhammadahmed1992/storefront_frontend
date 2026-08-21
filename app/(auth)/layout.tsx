import type { ReactNode } from "react";
import type { Metadata } from "next";
import AuthLayout from "@/components/auth/AuthLayout";
import Providers from "@/components/providers";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: "Brandname — Online marketplace",
  description: "Ecommerce storefront built with Next.js and Tailwind CSS",
};

interface AuthGroupLayoutProps {
  children: ReactNode;
}

/**
 * Auth route group layout - bypasses root layout to remove header/footer.
 * Provides its own HTML shell with minimal Providers (Redux only, no nav data).
 */
export default function AuthGroupLayout({ children }: AuthGroupLayoutProps) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col overflow-x-clip">
        <Providers
          categoryTree={[]}
          navCategories={[]}
          categoryBrandIds={{}}
          brands={[]}
          currencyCode="PKR"
        >
          <AuthLayout>{children}</AuthLayout>
        </Providers>
      </body>
    </html>
  );
}
