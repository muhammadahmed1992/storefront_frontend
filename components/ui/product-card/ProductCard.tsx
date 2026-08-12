"use client";

import Link from "next/link";
import ProductCardActions from "@/components/ui/product-card/ProductCardActions";
import ProductCardImage from "@/components/ui/product-card/ProductCardImage";
import ProductCardMeta from "@/components/ui/product-card/ProductCardMeta";
import ProductCardPricing from "@/components/ui/product-card/ProductCardPricing";
import ProductCardRating from "@/components/ui/product-card/ProductCardRating";
import {
  PRODUCT_CARD_LAYOUT,
  getProductCategoryName,
  type ProductCardVariant,
} from "@/components/ui/product-card/product-card-config";
import { useProductCardState } from "@/components/ui/product-card/useProductCardState";
import type { ProductListItem } from "@/lib/api-types";

interface ProductCardProps {
  product: ProductListItem;
  /** @deprecated Use `variant="featured"` instead. */
  large?: boolean;
  /** @deprecated Decorative CTA removed — card uses Add to cart. */
  cta?: string;
  variant?: ProductCardVariant;
  currencyCode?: string;
  className?: string;
}

export default function ProductCard({
  product,
  large = false,
  variant: variantProp,
  currencyCode,
  className = "",
}: ProductCardProps) {
  const variant: ProductCardVariant =
    variantProp ?? (large ? "featured" : "default");
  const layout = PRODUCT_CARD_LAYOUT[variant];

  const {
    href,
    imageSrc,
    brandName,
    price,
    oldPrice,
    discountPercent,
    canPurchase,
    wishlisted,
    handleWishlistClick,
    handleAddToCartClick,
  } = useProductCardState({ product, currencyCode });

  const categoryName = getProductCategoryName(product);
  const averageRating = Number(product.averageRating ?? 0);
  const reviewCount =
    product.reviewCount != null && product.reviewCount > 0
      ? product.reviewCount
      : undefined;

  return (
    <article
      className={`card group relative flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] duration-200 hover:border-primary-300 hover:shadow-card ${className}`.trim()}
    >
      <Link
        href={href}
        aria-label={product.name}
        className="absolute inset-0 z-10 rounded-[inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
      />

      <ProductCardImage
        name={product.name}
        imageSrc={imageSrc}
        layout={layout}
        wishlisted={wishlisted}
        discountPercent={discountPercent}
        onWishlistClick={handleWishlistClick}
      />

      <div
        className={`relative flex flex-1 flex-col ${layout.bodyPadding} ${layout.bodyGap}`.trim()}
      >
        <ProductCardMeta
          brandName={brandName}
          categoryName={categoryName}
          layout={layout}
        />

        <h3
          className={`${layout.nameClass} ${layout.nameMinHeight} line-clamp-2 text-neutral-1000`}
          title={product.name}
        >
          {product.name}
        </h3>

        <ProductCardRating
          averageRating={averageRating}
          reviewCount={reviewCount}
          layout={layout}
        />

        <ProductCardPricing
          price={price}
          oldPrice={oldPrice}
          layout={layout}
        />

        <ProductCardActions
          productName={product.name}
          canPurchase={canPurchase}
          buttonClass={layout.buttonClass}
          onAddToCartClick={handleAddToCartClick}
        />
      </div>
    </article>
  );
}
