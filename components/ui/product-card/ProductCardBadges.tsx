interface ProductCardBadgesProps {
  discountPercent: number | null;
  className?: string;
}

/** Backend-driven badges — only renders labels supported by product data. */
export default function ProductCardBadges({
  discountPercent,
  className = "",
}: ProductCardBadgesProps) {
  if (discountPercent == null) return null;

  return (
    <div
      className={`absolute left-2.5 top-2.5 z-20 ${className}`.trim()}
    >
      <span className="inline-flex rounded-base bg-red-600 px-2 py-0.5 text-[11px] font-bold leading-none tracking-wide text-white shadow-sm">
        −{discountPercent}%
      </span>
    </div>
  );
}
