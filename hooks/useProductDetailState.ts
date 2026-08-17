"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getDefaultVariant,
  getProductHrefForVariant,
  getVariantDiscountPercent,
  getVariantDisplayPrice,
  pickVariantBySku,
  toCartRef,
  toWishlistRef,
} from "@/lib/product-display";
import type { ProductDetailItem, ProductVariant } from "@/lib/api-types";
import { resolveMediaUrl } from "@/lib/media";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addToCart, selectFeatureEnabled } from "@/store/slices";
import {
  selectCurrency,
  selectIsAuthenticated,
} from "@/store/slices/userSlice";
import {
  selectIsWishlisted,
  toggleWishlistLocal,
} from "@/store/slices/wishlistSlice";
import {
  checkWishlistApi,
  toggleWishlistApi,
} from "@/services/thunks/wishlistThunks";

export function useProductDetailState(
  product: ProductDetailItem,
  initialSku: string
) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const currencyCode = useAppSelector(selectCurrency);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const showDiscounts = useAppSelector(selectFeatureEnabled("discounts"));
  const wishlisted = useAppSelector(selectIsWishlisted(product.id));

  const activeVariants = useMemo(
    () => product.variants.filter((entry) => entry.isActive),
    [product.variants]
  );

  const initialVariant =
    pickVariantBySku(product, initialSku) ?? getDefaultVariant(product);

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    initialVariant?.id ?? null
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState<string | null>(null);

  const variant =
    activeVariants.find((entry) => entry.id === selectedVariantId) ??
    initialVariant;

  const gallery = useMemo(() => {
    const urls = (product.images ?? [])
      .slice()
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      .map((image) => image.url);
    if (product.primaryImageUrl && !urls.includes(product.primaryImageUrl)) {
      urls.unshift(product.primaryImageUrl);
    }
    return urls.map((url) => resolveMediaUrl(url));
  }, [product]);

  const mainImage = activeImage ?? gallery[0] ?? resolveMediaUrl(product.primaryImageUrl);
  const inStock = (variant?.stockQuantity ?? 0) > 0;
  const canBuy = Boolean(product.isPurchasable && variant && inStock);

  const pricing = getVariantDisplayPrice(
    variant,
    product.showMrp,
    currencyCode,
    showDiscounts
  );

  const discountPercent = getVariantDiscountPercent(variant, showDiscounts);

  useEffect(() => {
    if (isAuthenticated) dispatch(checkWishlistApi(product.id));
  }, [dispatch, isAuthenticated, product.id]);

  const selectVariant = useCallback(
    (entry: ProductVariant) => {
      setSelectedVariantId(entry.id);
      setQuantity(1);
      setActiveImage(null);
      router.replace(getProductHrefForVariant(product, entry), { scroll: false });
    },
    [product, router]
  );

  const addLineToCart = useCallback(
    (qty = quantity) => {
      if (!variant) return;
      dispatch(
        addToCart({ ...toCartRef(product, currencyCode, variant), quantity: qty })
      );
    },
    [dispatch, product, currencyCode, variant, quantity]
  );

  const toggleWishlist = useCallback(() => {
    if (isAuthenticated) {
      dispatch(
        toggleWishlistApi({ productId: product.id, variantId: variant?.id })
      );
      return;
    }
    dispatch(toggleWishlistLocal(toWishlistRef(product, currencyCode)));
  }, [dispatch, isAuthenticated, product, currencyCode, variant?.id]);

  return {
    activeVariants,
    variant,
    quantity,
    setQuantity,
    gallery,
    mainImage,
    setActiveImage,
    inStock,
    canBuy,
    pricing,
    discountPercent,
    wishlisted,
    selectVariant,
    addLineToCart,
    toggleWishlist,
  };
}
