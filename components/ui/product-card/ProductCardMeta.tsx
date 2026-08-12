import type { ProductCardLayout } from "@/components/ui/product-card/product-card-config";

interface ProductCardMetaProps {
  brandName: string | null;
  categoryName: string | null;
  layout: ProductCardLayout;
}

export default function ProductCardMeta({
  brandName,
  categoryName,
  layout,
}: ProductCardMetaProps) {
  if (!brandName && !categoryName) return null;

  return (
    <p
      className={`${layout.metaClass} line-clamp-1 text-secondary`}
      title={[brandName, categoryName].filter(Boolean).join(" · ")}
    >
      {brandName && (
        <span className="bg-neutral-200 px-1 py-1.5 rounded-full font-bold uppercase tracking-wide">
          {brandName}
        </span>
      )}
      {brandName && categoryName && (
        <span aria-hidden className="mx-1.5 text-neutral-400">
          ·
        </span>
      )}
      {categoryName && (
        <span className="text-primary-700">{categoryName}</span>
      )}
    </p>
  );
}
