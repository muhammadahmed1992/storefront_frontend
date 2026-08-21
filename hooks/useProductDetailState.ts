"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildVariantOptionGroups,
  cleanStaleSelection,
  getVisibleOptionGroups,
  hasVariantAttributeOptions,
  resolveProductGallery,
  resolveVariantFromOption,
  resolveVariantFromSelection,
  selectionFromVariant,
} from "@/lib/product-detail";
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
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useCartActions } from "@/hooks/useCartActions";
import {
  selectCurrency,
  selectIsAuthenticated,
} from "@/store/slices/userSlice";
import {
  selectIsWishlisted,
  toggleWishlistLocal,
} from "@/store/slices/wishlistSlice";
import { toast } from "@/lib/toast";
import {
  checkWishlistApi,
  toggleWishlistApi,
} from "@/services/thunks/wishlistThunks";
import { selectReviewStats, selectFeatureEnabled } from "@/store/slices";

export function useProductDetailState(
  product: ProductDetailItem,
  initialSku: string
) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { addItem } = useCartActions();
  const currencyCode = useAppSelector(selectCurrency);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const showDiscounts = useAppSelector(selectFeatureEnabled("discounts"));
  const wishlisted = useAppSelector(selectIsWishlisted(product.id));
  const reviewStats = useAppSelector(selectReviewStats);

  const activeVariants = useMemo(
    () => product.variants.filter((entry) => entry.isActive),
    [product.variants]
  );

  const useAttributeSelector = hasVariantAttributeOptions(activeVariants);

  const initialVariant =
    pickVariantBySku(product, initialSku) ?? getDefaultVariant(product);

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    initialVariant?.id ?? null
  );
  const [optionSelection, setOptionSelection] = useState<Record<number, string>>(
    () => selectionFromVariant(initialVariant)
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState<string | null>(null);

  const allOptionGroups = useMemo(
    () => buildVariantOptionGroups(activeVariants),
    [activeVariants]
  );

  const variantOptionGroups = useMemo(
    () => getVisibleOptionGroups(allOptionGroups, activeVariants, optionSelection),
    [allOptionGroups, activeVariants, optionSelection]
  );

  const gallery = useMemo(() => resolveProductGallery(product), [product]);

  const variant = useMemo(() => {
    if (useAttributeSelector && allOptionGroups.length) {
      const resolved = resolveVariantFromSelection(
        activeVariants,
        optionSelection
      );
      if (resolved) return resolved;
    }

    return (
      activeVariants.find((entry) => entry.id === selectedVariantId) ??
      initialVariant
    );
  }, [
    useAttributeSelector,
    allOptionGroups,
    activeVariants,
    optionSelection,
    selectedVariantId,
    initialVariant,
  ]);

  const mainImage = activeImage ?? gallery[0] ?? null;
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

  const applyVariant = useCallback(
    (entry: ProductVariant) => {
      setSelectedVariantId(entry.id);
      const cleanedSelection = cleanStaleSelection(selectionFromVariant(entry), entry);
      setOptionSelection(cleanedSelection);
      setQuantity(1);
      setActiveImage(null);
      router.replace(getProductHrefForVariant(product, entry), { scroll: false });
    },
    [product, router]
  );

  const selectVariant = useCallback(
    (entry: ProductVariant) => {
      applyVariant(entry);
    },
    [applyVariant]
  );

  const selectOption = useCallback(
    (attributeTypeId: number, valueKey: string) => {
      const resolved = resolveVariantFromOption(
        activeVariants,
        attributeTypeId,
        valueKey,
        optionSelection
      );

      if (resolved) {
        applyVariant(resolved);
        return;
      }

      setOptionSelection({ ...optionSelection, [attributeTypeId]: valueKey });
    },
    [optionSelection, activeVariants, applyVariant]
  );

  const addLineToCart = useCallback(
    (qty = quantity) => {
      if (!variant) return;
      addItem({ ...toCartRef(product, currencyCode, variant), quantity: qty });
    },
    [addItem, product, currencyCode, variant, quantity]
  );

  const toggleWishlist = useCallback(() => {
    if (isAuthenticated) {
      dispatch(
        toggleWishlistApi({ productId: product.id, variantId: variant?.id })
      );
      return;
    }
    const wasWishlisted = wishlisted;
    dispatch(toggleWishlistLocal(toWishlistRef(product, currencyCode)));
    toast.success(
      wasWishlisted ? "Removed from wishlist" : "Added to wishlist"
    );
  }, [dispatch, isAuthenticated, product, currencyCode, variant?.id, wishlisted]);

  const ratingSummary = useMemo(() => {
    const averageFromProduct =
      product.averageRating != null && product.averageRating > 0
        ? product.averageRating
        : null;
    const countFromProduct =
      product.reviewCount != null && product.reviewCount > 0
        ? product.reviewCount
        : null;

    if (reviewStats.data?.totalReviews) {
      return {
        averageRating: reviewStats.data.averageRating,
        reviewCount: reviewStats.data.totalReviews,
      };
    }

    if (averageFromProduct != null && countFromProduct != null) {
      return {
        averageRating: averageFromProduct,
        reviewCount: countFromProduct,
      };
    }

    return null;
  }, [product.averageRating, product.reviewCount, reviewStats.data]);

  return {
    activeVariants,
    variantOptionGroups,
    useAttributeSelector,
    optionSelection,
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
    selectOption,
    addLineToCart,
    toggleWishlist,
    ratingSummary,
  };
}
