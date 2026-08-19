"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  buildVariantOptionGroups,
  cleanStaleSelection,
  getVisibleOptionGroups,
  hasVariantAttributeOptions,
  resolveProductGallery,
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
import { fetchReviewStats } from "@/services/thunks/reviewThunks";
import { selectReviewStats } from "@/store/slices";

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

  useEffect(() => {
    dispatch(fetchReviewStats(product.id));
  }, [dispatch, product.id]);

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
      const nextSelection = { ...optionSelection, [attributeTypeId]: valueKey };
      setOptionSelection(nextSelection);

      const resolved = resolveVariantFromSelection(
        activeVariants,
        nextSelection
      );

      if (resolved) {
        applyVariant(resolved);
        return;
      }

      setOptionSelection(nextSelection);
    },
    [optionSelection, activeVariants, applyVariant]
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
