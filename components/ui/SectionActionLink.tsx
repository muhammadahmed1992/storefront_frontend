import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "@/components/ui/icons";

interface SectionActionLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
}

/** Compact section header link — replaces heavy bordered buttons for "View all" actions. */
export default function SectionActionLink({
  href,
  children,
  className = "",
}: SectionActionLinkProps) {
  return (
    <Link
      href={href}
      className={`section-action group inline-flex shrink-0 items-center gap-1 ${className}`.trim()}
    >
      {children}
      <ArrowRightIcon
        aria-hidden
        className="transition-transform duration-150 group-hover:translate-x-0.5"
      />
    </Link>
  );
}
