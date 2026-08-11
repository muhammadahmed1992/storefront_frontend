"use client";

import { useEffect, useMemo, useState } from "react";
import MediaImage from "@/components/ui/MediaImage";
import Link from "next/link";
import Container from "@/components/ui/Container";
import IconButton from "@/components/ui/IconButton";
import QuantityStepper from "@/components/ui/QuantityStepper";
import ProductReviews from "@/components/reviews/ProductReviews";
import {
  CartIcon,
  ChevronLeftIcon,
  HeartIcon,
} from "@/components/ui/icons";
import { resolveMediaUrl } from "@/lib/media";
import {
  formatMoney,
  getDefaultVariant,
  toCartRef,
  toWishlistRef,
} from "@/lib/product-display";
import type { ProductDetailItem } from "@/lib/api-types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addToCart,
  clearProductDetail,
  selectFeatureEnabled,
  selectProductDetail,
} from "@/store/slices";
import { selectCurrency } from "@/store/slices/userSlice";
import {
  selectIsWishlisted,
  toggleWishlistLocal,
} from "@/store/slices/wishlistSlice";
import { selectIsAuthenticated } from "@/store/slices/userSlice";
import { fetchProductById } from "@/services/thunks/productThunks";
import {
  checkWishlistApi,
  toggleWishlistApi,
} from "@/services/thunks/wishlistThunks";

function DetailSkeleton() {
  return (
    <div aria-busy className="card grid gap-8 p-5 lg:grid-cols-2 lg:p-8 animate-pulse">
      <div className="h-90 rounded-base bg-neutral-200" />
      <div className="grid content-start gap-4">
        <div className="h-6 w-2/3 rounded-full bg-neutral-200" />
        <div className="h-4 w-1/3 rounded-full bg-neutral-200" />
        <div className="h-8 w-1/4 rounded-full bg-neutral-200" />
        <div className="h-4 w-full rounded-full bg-neutral-200" />
        <div className="h-11 w-1/2 rounded-base bg-neutral-200" />
      </div>
    </div>
  );
}

/** Loaded product view — mounted with key={product.id} so state resets per product. */
function DetailBody({ product }: { product: ProductDetailItem }) {
  const dispatch = useAppDispatch();
  const currencyCode = useAppSelector(selectCurrency);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const showDiscounts = useAppSelector(selectFeatureEnabled("discounts"));
  const wishlisted = useAppSelector(selectIsWishlisted(product.id));
  const [quantity, setQuantity] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    null
  );
  const [activeImage, setActiveImage] = useState<string | null>(null);

  // Confirm wishlist membership from the API — GET /wishlist/check/:productId.
  useEffect(() => {
    if (isAuthenticated) dispatch(checkWishlistApi(product.id));
  }, [dispatch, isAuthenticated, product.id]);

  const activeVariants = useMemo(
    () => product.variants.filter((entry) => entry.isActive),
    [product]
  );

  const variant =
    activeVariants.find((entry) => entry.id === selectedVariantId) ??
    getDefaultVariant(product);

  const gallery = useMemo(() => {
    const urls = (product.images ?? [])
      .slice()
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      .map((image) => image.url);
    if (product.primaryImageUrl && !urls.includes(product.primaryImageUrl)) {
      urls.unshift(product.primaryImageUrl);
    }
    return urls;
  }, [product]);

  const mainImage = activeImage ?? gallery[0] ?? product.primaryImageUrl;

  const inStock = (variant?.stockQuantity ?? 0) > 0;
  const canBuy = Boolean(product.isPurchasable && variant && inStock);
  const hasDiscount =
    showDiscounts &&
    Boolean(
      product.showMrp &&
        variant &&
        variant.price > (variant.finalPrice ?? variant.price)
    );

  const addLine = () => {
    if (!variant) return;
    dispatch(
      addToCart({ ...toCartRef(product, currencyCode, variant), quantity })
    );
  };

  const toggleWishlist = () => {
    if (isAuthenticated) {
      dispatch(
        toggleWishlistApi({ productId: product.id, variantId: variant?.id })
      );
    } else {
      dispatch(toggleWishlistLocal(toWishlistRef(product, currencyCode)));
    }
  };

  if (!variant) {
    return (
      <div className="card p-10 text-center">
        <h5>{product.name}</h5>
        <p className="mt-1 text-secondary">
          This product has no available variants right now.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="card grid gap-8 p-5 lg:grid-cols-2 lg:p-8">
        <div className="grid content-start gap-3">
          <div className="relative overflow-hidden rounded-base bg-neutral-200">
            {hasDiscount && variant.discountPercent != null && (
              <span className="absolute top-3 left-3 z-10 rounded-full bg-red-500 px-2 py-1 text-xs font-semibold text-white">
                −{variant.discountPercent}%
              </span>
            )}
            <MediaImage
              src={resolveMediaUrl(mainImage)}
              alt={product.name}
              width={600}
              height={600}
              priority
              className="w-full object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {gallery.map((url) => (
                <button
                  key={url}
                  type="button"
                  aria-label={`Show image of ${product.name}`}
                  aria-pressed={url === mainImage}
                  onClick={() => setActiveImage(url)}
                  className={`h-16 w-16 overflow-hidden rounded-base border-2 ${
                    url === mainImage ? "border-primary" : "border-transparent"
                  }`}
                >
                  <MediaImage
                    src={resolveMediaUrl(url)}
                    alt=""
                    width={64}
                    height={64}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid content-start gap-4">
          <div>
            <h3>{product.name}</h3>
            <p className="mt-1 text-secondary">
              {[product.brandName, product.categoryName]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>

          <p className="text-2xl">
            <strong>
              {formatMoney(variant.finalPrice ?? variant.price, currencyCode)}
            </strong>{" "}
            {hasDiscount && (
              <del className="text-lg text-secondary">
                {formatMoney(variant.price, currencyCode)}
              </del>
            )}
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="text-secondary">
              SKU: <span className="text-neutral-1000">{variant.sku}</span>
            </span>
            {inStock ? (
              <span className="font-semibold text-green-600">
                In stock ({variant.stockQuantity})
              </span>
            ) : (
              <span className="font-semibold text-red-600">Out of stock</span>
            )}
          </div>

          {activeVariants.length > 1 && (
            <div className="grid gap-2">
              <span className="text-sm text-secondary">Variant</span>
              <div className="flex flex-wrap gap-2">
                {activeVariants.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={entry.id === variant.id}
                    onClick={() => {
                      setSelectedVariantId(entry.id);
                      setQuantity(1);
                    }}
                    className={`btn ${
                      entry.id === variant.id ? "btn-primary" : "btn-default"
                    }`}
                  >
                    {entry.sku}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(product.shortDescription || product.description) && (
            <p className="text-secondary">
              {product.shortDescription || product.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              max={inStock ? variant.stockQuantity : 1}
              label={`quantity of ${product.name}`}
            />
            <button
              type="button"
              onClick={addLine}
              disabled={!canBuy}
              className="btn btn-primary btn-lg disabled:opacity-50"
            >
              <CartIcon />
              {canBuy ? "Add to cart" : "Unavailable"}
            </button>
            <IconButton
              label={
                wishlisted
                  ? `Remove ${product.name} from wishlist`
                  : `Save ${product.name} for later`
              }
              aria-pressed={wishlisted}
              onClick={toggleWishlist}
              className="rounded-full"
            >
              <HeartIcon
                className={wishlisted ? "fill-red-500 text-red-500" : undefined}
              />
            </IconButton>
          </div>

          {product.ingredients && product.ingredients.length > 0 && (
            <div className="grid gap-2">
              <h6>Ingredients</h6>
              <ul className="flex flex-wrap gap-2">
                {product.ingredients.map((ingredient) => (
                  <li
                    key={ingredient.id}
                    className="rounded-full border bg-neutral-100 px-3 py-1 text-sm"
                  >
                    {ingredient.name}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {product.attributes && product.attributes.length > 0 && (
            <div className="grid gap-2">
              <h6>Details</h6>
              <dl className="grid gap-1">
                {product.attributes.map((attribute) => (
                  <div
                    key={attribute.id}
                    className="flex justify-between gap-4 border-b py-1 text-sm last:border-b-0"
                  >
                    <dt className="text-secondary">{attribute.name}</dt>
                    <dd className="text-right">{attribute.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {product.description && product.shortDescription && (
        <div className="card mt-6 p-5 lg:p-8">
          <h4 className="mb-3">About this product</h4>
          <p className="whitespace-pre-line text-secondary">
            {product.description}
          </p>
        </div>
      )}

      <ProductReviews productId={product.id} />
    </>
  );
}

export default function ProductDetail({ id }: { id: string }) {
  const dispatch = useAppDispatch();
  const { data: product, status, error } = useAppSelector(selectProductDetail);

  useEffect(() => {
    dispatch(fetchProductById(id));
    return () => {
      dispatch(clearProductDetail());
    };
  }, [id, dispatch]);

  return (
    <section className="my-5">
      <Container>
        <Link href="/products" className="nav-link mb-4 -ml-3">
          <ChevronLeftIcon />
          Back to all products
        </Link>

        {status === "failed" ? (
          <div className="card p-10 text-center">
            <h5>Product not found</h5>
            <p className="mt-1 text-secondary">{error}</p>
            <div className="mt-4">
              <Link href="/products" className="btn btn-primary">
                Browse the catalog
              </Link>
            </div>
          </div>
        ) : status === "succeeded" && product ? (
          <DetailBody key={product.id} product={product} />
        ) : (
          <DetailSkeleton />
        )}
      </Container>
    </section>
  );
}
