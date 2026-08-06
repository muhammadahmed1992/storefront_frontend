import type { ButtonHTMLAttributes, ReactNode } from "react";

interface CountBadgeProps {
  count: number;
  className?: string;
}

/**
 * Small count pill anchored to the top-right corner of a relative parent.
 * Renders nothing when the count is zero, so callers can pass it unconditionally.
 */
export function CountBadge({ count, className = "" }: CountBadgeProps) {
  if (count <= 0) return null;

  return (
    <span
      aria-hidden
      className={`absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold leading-none text-white ${className}`.trim()}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name — icon-only buttons must always have one. */
  label: string;
  /** Optional count badge (hidden when 0). */
  badge?: number;
  children: ReactNode;
}

/**
 * Square icon-only button in the kit's default style.
 * Used by the header hamburger, drawer close button, card wishlist toggle, …
 */
export default function IconButton({
  label,
  badge,
  className = "",
  type = "button",
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`btn btn-default btn-icon relative ${className}`.trim()}
      {...rest}
    >
      {children}
      {badge !== undefined && <CountBadge count={badge} />}
    </button>
  );
}
