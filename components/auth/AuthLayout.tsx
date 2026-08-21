import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";

interface AuthLayoutProps {
  children: ReactNode;
}

/**
 * Dedicated auth layout with centered content and subtle branding.
 * No header/footer chrome to maintain focus on the auth flow.
 */
export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-neutral-50 via-primary-50 to-neutral-50 px-4 py-8">
      {/* Decorative background elements */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-80 w-80 rounded-full bg-primary-100 opacity-20 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-blue-100 opacity-20 blur-3xl" />
      </div>

      {/* Auth card container */}
      <div className="relative w-full max-w-112 sm:max-w-120">
        {/* Floating brand */}
        <Link
          href="/"
          className="mb-8 flex items-center justify-center no-underline transition-opacity hover:opacity-80"
        >
          <Image
            src="/images/logo-shape.svg"
            alt="Brandname"
            width={48}
            height={48}
            className="h-12 w-auto"
          />
          <span className="ml-3 text-2xl font-semibold text-neutral-1000">
            Brand<span className="text-primary">name</span>
          </span>
        </Link>

        {/* Auth content with elevated card */}
        <div className="rounded-xl bg-white shadow-xl ring-1 ring-neutral-900/5">
          {children}
        </div>

        {/* Subtle footer link */}
        <p className="mt-6 text-center text-sm text-secondary">
          <Link href="/" className="hover:text-neutral-800 hover:underline">
            ← Back to store
          </Link>
        </p>
      </div>
    </div>
  );
}
