import type { ReactNode } from "react";
import Link from "next/link";

interface EmptyStateProps {
  /** Large icon rendered muted above the title. */
  icon: ReactNode;
  title: string;
  message?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

/** Centered empty-state card used by cart, wishlist, search, and orders. */
export default function EmptyState({
  icon,
  title,
  message,
  ctaLabel,
  ctaHref,
}: EmptyStateProps) {
  return (
    <div className="card p-10 text-center">
      <span aria-hidden className="mx-auto text-neutral-300 [&>svg]:h-14 [&>svg]:w-14">
        {icon}
      </span>
      <h5 className="mt-3">{title}</h5>
      {message && <p className="mt-1 text-secondary">{message}</p>}
      {ctaLabel && ctaHref && (
        <div className="mt-4">
          <Link href={ctaHref} className="btn btn-primary">
            {ctaLabel}
          </Link>
        </div>
      )}
    </div>
  );
}
