"use client";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useCartActions } from "@/hooks/useCartActions";
import {
  selectCurrency,
  selectFeatureEnabled,
  selectIsAuthenticated,
} from "@/store/slices/userSlice";
import {
  selectIsWishlisted,
  toggleWishlistLocal,
} from "@/store/slices/wishlistSlice";
import { toast } from "@/lib/toast";
import { toggleWishlistApi } from "@/services/thunks/wishlistThunks";
import type { ProductListItem } from "@/lib/api-types";
import { resolveMediaUrl } from "@/lib/media";
import {
  getDefaultVariant,
  getProductDisplayPrice,
  getProductHref,
  getVariantDiscountPercent,
  isProductPurchasable,
  toCartRef,
  toWishlistRef,
} from "@/lib/product-display";
import { getProductBrandName } from "@/components/ui/product-card/product-card-config";

interface UseProductCardStateOptions {
  product: ProductListItem;
  currencyCode?: string;
}

export function useProductCardState({
  product,
  currencyCode: currencyOverride,
}: UseProductCardStateOptions) {
  const dispatch = useAppDispatch();
  const { addItem } = useCartActions();
  const storeCurrency = useAppSelector(selectCurrency);
  const currencyCode = currencyOverride ?? storeCurrency;
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const wishlisted = useAppSelector(selectIsWishlisted(product.id));
  const showDiscounts = useAppSelector(selectFeatureEnabled("discounts"));

  const variant = getDefaultVariant(product);
  const { price, oldPrice } = getProductDisplayPrice(
    product,
    currencyCode,
    showDiscounts
  );
  const discountPercent = getVariantDiscountPercent(variant, showDiscounts);
  const canPurchase = isProductPurchasable(product);
  const brandName = getProductBrandName(product);

  const handleWishlistClick = () => {
    if (isAuthenticated) {
      dispatch(toggleWishlistApi({ productId: product.id }));
      return;
    }
    const wasWishlisted = wishlisted;
    dispatch(toggleWishlistLocal(toWishlistRef(product, currencyCode)));
    toast.success(
      wasWishlisted ? "Removed from wishlist" : "Added to wishlist"
    );
  };

  const handleAddToCartClick = () => {
    if (!canPurchase) return;
    addItem({ ...toCartRef(product, currencyCode, variant), quantity: 1 });
  };

  return {
    href: getProductHref(product),
    imageSrc: resolveMediaUrl(product.primaryImageUrl),
    brandName,
    price,
    oldPrice,
    discountPercent,
    canPurchase,
    wishlisted,
    handleWishlistClick,
    handleAddToCartClick,
  };
}
