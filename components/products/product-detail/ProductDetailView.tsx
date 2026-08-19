"use client";

import { useRouter } from "next/navigation";
import Container from "@/components/ui/Container";
import ProductReviews from "@/components/reviews/ProductReviews";
import ProductBreadcrumb from "@/components/products/product-detail/ProductBreadcrumb";
import ProductGallery from "@/components/products/product-detail/ProductGallery";
import ProductInfo from "@/components/products/product-detail/ProductInfo";
import ProductVariantSelector from "@/components/products/product-detail/ProductVariantSelector";
import ProductPurchasePanel from "@/components/products/product-detail/ProductPurchasePanel";
import ProductDetailsSection from "@/components/products/product-detail/ProductDetailsSection";
import ProductRelated from "@/components/products/product-detail/ProductRelated";
import { useProductDetailState } from "@/hooks/useProductDetailState";
import type { ProductDetailItem, ProductListItem } from "@/lib/api-types";

/**
 * Main Product Detail Page component.
 * 
 * Data-driven architecture:
 * - All sections render conditionally based on available data
 * - Specifications: from product.attributes (generic attribute system)
 * - Ingredients: from special "Ingredients" attribute parsed by backend
 * - Reviews: only shown when reviews exist
 * - Related products: only shown when available
 * - No hardcoded shipping/warranty/return sections (backend data doesn't exist yet)
 * 
 * Supports varied product types (electronics, skincare, apparel, etc.) without
 * product-specific conditionals. Gracefully handles sparse and rich products.
 */
interface ProductDetailViewProps {
  product: ProductDetailItem;
  initialSku: string;
  relatedProducts?: ProductListItem[];
}

export default function ProductDetailView({
  product,
  initialSku,
  relatedProducts = [],
}: ProductDetailViewProps) {
  const router = useRouter();
  const state = useProductDetailState(product, initialSku);

  const handleBuyNow = () => {
    state.addLineToCart();
    router.push("/checkout");
  };

  if (!state.variant) {
    return (
      <section className="my-5">
        <ProductBreadcrumb product={product} />
        <Container>
          <div className="card p-10 text-center">
            <h2 className="text-lg font-semibold">{product.name}</h2>
            <p className="mt-1 text-secondary">
              This product has no available variants right now.
            </p>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <>
      <ProductBreadcrumb product={product} />

      <section className="py-6 lg:py-10">
        <Container>
          <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <ProductGallery
                productName={product.name}
                gallery={state.gallery}
                mainImage={state.mainImage}
                onSelectImage={state.setActiveImage}
                discountPercent={state.discountPercent}
              />
            </div>

            <div className="grid content-start gap-5 lg:col-span-4">
              <ProductInfo
                product={product}
                variant={state.variant}
                inStock={state.inStock}
                ratingSummary={state.ratingSummary}
              />
              <ProductVariantSelector
                variants={state.activeVariants}
                selectedVariantId={state.variant?.id}
                variantOptionGroups={state.variantOptionGroups}
                useAttributeSelector={state.useAttributeSelector}
                optionSelection={state.optionSelection}
                onSelectVariant={state.selectVariant}
                onSelectOption={state.selectOption}
              />
            </div>

            <div className="lg:col-span-3">
              <ProductPurchasePanel
                productName={product.name}
                variant={state.variant}
                pricing={state.pricing}
                quantity={state.quantity}
                onQuantityChange={state.setQuantity}
                inStock={state.inStock}
                canBuy={state.canBuy}
                wishlisted={state.wishlisted}
                onAddToCart={() => state.addLineToCart()}
                onBuyNow={handleBuyNow}
                onToggleWishlist={state.toggleWishlist}
              />
            </div>
          </div>

          <div className="mt-8 grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-8">
              <ProductDetailsSection product={product} variant={state.variant} />
            </div>
            <div className="lg:col-span-4">
              <ProductReviews productId={product.id} layout="sidebar" />
            </div>
          </div>

          <ProductRelated products={relatedProducts} />
        </Container>
      </section>
    </>
  );
}
