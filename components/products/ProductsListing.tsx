"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Container from "@/components/ui/Container";
import Pagination from "@/components/ui/Pagination";
import ProductCard from "@/components/ui/ProductCard";
import { FilterIcon, SearchIcon } from "@/components/ui/icons";
import { useNavigation } from "@/components/layout/NavigationContext";
import { brandsForListingFilters } from "@/lib/category-menu";
import ProductListingFilterDrawer from "@/components/products/listing/ProductListingFilterDrawer";
import ProductListingFilters from "@/components/products/listing/ProductListingFilters";
import ProductListingSkeleton from "@/components/products/listing/ProductListingSkeleton";
import ProductListingSort from "@/components/products/listing/ProductListingSort";
import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import {
  buildQuery,
  unwrap,
  unwrapPaginated,
  type ApiEnvelope,
} from "@/services/helpers";
import type {
  BrandListItem,
  CategoryListItem,
  CategoryTreeNode,
  ProductListItem,
} from "@/lib/api-types";
import {
  buildListingUrl,
  countActiveListingFilters,
  flattenCategoryTree,
  getLegacyListingRedirectUrl,
  paramsToQueryState,
  productListingParamsToFetchParams,
  resolveProductListingParams,
  roundCatalogPriceMax,
  type ListingScope,
  type ProductListingParamUpdates,
} from "@/lib/product-listing";
import { getProductListingPrice } from "@/lib/product-display";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectAllBrands,
  selectAllProducts,
  selectProductsPagination,
} from "@/store/slices";
import { fetchBrands } from "@/services/thunks/brandThunks";
import {
  fetchCampaignProducts,
  fetchProducts,
} from "@/services/thunks/productThunks";

interface ProductsListingProps {
  campaignSlug?: string;
  categorySlug?: string;
  brandSlug?: string;
  listingTitle?: string;
}

/**
 * Catalog listing with sidebar filters, sort, and pagination.
 * Canonical routes: /products, /categories/[slug], /brands/[slug], /campaigns/[slug].
 */
export default function ProductsListing({
  campaignSlug,
  categorySlug,
  brandSlug,
  listingTitle = "All products",
}: ProductsListingProps = {}) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { categoryTree, brands: navBrands, categoryBrandIds } = useNavigation();
  const brandsState = useAppSelector(selectAllBrands);
  const { data: products, status, error } = useAppSelector(selectAllProducts);
  const pagination = useAppSelector(selectProductsPagination);

  const brandOptions: BrandListItem[] =
    brandsState.data.length > 0 ? brandsState.data : navBrands;

  const scope = useMemo((): ListingScope => {
    if (campaignSlug) return { type: "campaign", slug: campaignSlug };
    if (categorySlug) return { type: "category", slug: categorySlug };
    if (brandSlug) return { type: "brand", slug: brandSlug };
    return { type: "products" };
  }, [campaignSlug, categorySlug, brandSlug]);

  const params = useMemo(
    () =>
      resolveProductListingParams(
        searchParams,
        scope,
        categoryTree,
        brandOptions
      ),
    [searchParams, scope, categoryTree, brandOptions]
  );

  const categoryOptions = useMemo(
    () => flattenCategoryTree(categoryTree),
    [categoryTree]
  );

  const filterBrands = useMemo(
    () =>
      brandsForListingFilters(
        params.categoryId,
        categoryBrandIds,
        brandOptions
      ),
    [params.categoryId, categoryBrandIds, brandOptions]
  );

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [catalogPriceMax, setCatalogPriceMax] = useState<number | null>(null);
  const [fetchedCategory, setFetchedCategory] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const [fetchedBrand, setFetchedBrand] = useState<{
    id: number;
    name: string;
  } | null>(null);

  const activeFilterCount = countActiveListingFilters(scope, params);

  useEffect(() => {
    if (scope.type !== "products") return;
    const redirectUrl = getLegacyListingRedirectUrl(
      searchParams,
      categoryTree,
      brandOptions
    );
    if (redirectUrl) {
      router.replace(redirectUrl, { scroll: false });
    }
  }, [scope.type, searchParams, categoryTree, brandOptions, router]);

  useEffect(() => {
    const fetchParams = productListingParamsToFetchParams(params);
    if (campaignSlug) {
      dispatch(fetchCampaignProducts({ slug: campaignSlug, ...fetchParams }));
      return;
    }
    dispatch(fetchProducts(fetchParams));
  }, [dispatch, params, campaignSlug]);

  useEffect(() => {
    if (brandsState.status === "idle") dispatch(fetchBrands());
  }, [dispatch, brandsState.status]);

  useEffect(() => {
    let cancelled = false;

    const priceQuery = buildQuery({
      page: 1,
      pageSize: 1,
      purchasable: true,
      sortBy: "price",
      sortDir: "desc",
    });

    const url = campaignSlug
      ? ENDPOINTS.STOREFRONT_CAMPAIGN_PRODUCTS(campaignSlug) + priceQuery
      : ENDPOINTS.PRODUCTS + priceQuery;

    apiClient
      .get<ApiEnvelope<ProductListItem[]>>(url)
      .then((response) => {
        if (cancelled) return;
        const [topProduct] = unwrapPaginated(response).items;
        if (!topProduct) return;
        setCatalogPriceMax(roundCatalogPriceMax(getProductListingPrice(topProduct)));
      })
      .catch(() => {
        // Slider falls back to a sensible default until data is available.
      });

    return () => {
      cancelled = true;
    };
  }, [campaignSlug]);

  useEffect(() => {
    if (!params.categoryId) {
      setFetchedCategory(null);
      return;
    }
    let cancelled = false;
    apiClient
      .get<ApiEnvelope<CategoryListItem>>(
        ENDPOINTS.CATEGORY_DETAIL(params.categoryId)
      )
      .then((response) => {
        if (!cancelled) {
          setFetchedCategory({
            id: params.categoryId!,
            name: unwrap(response).name,
          });
        }
      })
      .catch(() => {
        // Tree fallback covers this.
      });
    return () => {
      cancelled = true;
    };
  }, [params.categoryId]);

  useEffect(() => {
    if (!params.brandId) {
      setFetchedBrand(null);
      return;
    }
    let cancelled = false;
    apiClient
      .get<ApiEnvelope<BrandListItem>>(ENDPOINTS.BRAND_DETAIL(params.brandId))
      .then((response) => {
        if (!cancelled) {
          setFetchedBrand({
            id: params.brandId!,
            name: unwrap(response).name,
          });
        }
      })
      .catch(() => {
        // Brand list fallback covers this.
      });
    return () => {
      cancelled = true;
    };
  }, [params.brandId]);

  const activeCategoryName = params.categoryId
    ? fetchedCategory?.id === params.categoryId
      ? fetchedCategory.name
      : categoryOptions.find((c) => c.id === params.categoryId)?.name ?? null
    : null;
  const activeBrandName = params.brandId
    ? fetchedBrand?.id === params.brandId
      ? fetchedBrand.name
      : brandOptions.find((b) => b.id === params.brandId)?.name ?? null
    : null;

  const applyParams = (
    updates: ProductListingParamUpdates,
    resetPage = false
  ) => {
    const merged: typeof params = {
      ...params,
      ...updates,
      page: resetPage ? 1 : updates.page ?? params.page,
    };

    if ("categoryId" in updates) {
      if (updates.categoryId == null) {
        router.push(
          buildListingUrl(
            { type: "products" },
            paramsToQueryState(
              { ...merged, categoryId: undefined, brandId: params.brandId },
              { type: "products" },
              categoryTree,
              brandOptions
            )
          )
        );
        return;
      }

      const category = categoryOptions.find(
        (item) => item.id === updates.categoryId
      );
      if (category?.slug) {
        router.push(
          buildListingUrl(
            { type: "category", slug: category.slug },
            paramsToQueryState(
              { ...merged, categoryId: category.id, brandId: undefined },
              { type: "category", slug: category.slug },
              categoryTree,
              brandOptions
            )
          )
        );
      }
      return;
    }

    if ("brandId" in updates) {
      if (updates.brandId == null) {
        router.replace(
          buildListingUrl(
            scope,
            paramsToQueryState(
              { ...merged, brandId: undefined },
              scope,
              categoryTree,
              brandOptions
            )
          ),
          { scroll: false }
        );
        return;
      }

      const brand = brandOptions.find((item) => item.id === updates.brandId);
      if (!brand?.slug) return;

      if (scope.type === "category") {
        router.replace(
          buildListingUrl(scope, {
            ...paramsToQueryState(merged, scope, categoryTree, brandOptions),
            brandSlug: brand.slug,
            page: resetPage ? 1 : merged.page,
          }),
          { scroll: false }
        );
        return;
      }

      if (scope.type === "brand") {
        router.push(
          buildListingUrl(
            { type: "brand", slug: brand.slug },
            paramsToQueryState(
              { ...merged, brandId: brand.id, categoryId: params.categoryId },
              { type: "brand", slug: brand.slug },
              categoryTree,
              brandOptions
            )
          )
        );
        return;
      }

      router.push(
        buildListingUrl(
          { type: "brand", slug: brand.slug },
          paramsToQueryState(
            { ...merged, brandId: brand.id, categoryId: undefined },
            { type: "brand", slug: brand.slug },
            categoryTree,
            brandOptions
          )
        )
      );
      return;
    }

    router.replace(
      buildListingUrl(
        scope,
        paramsToQueryState(merged, scope, categoryTree, brandOptions)
      ),
      { scroll: false }
    );
  };

  const clearAllFilters = () => {
    if (scope.type === "category") {
      router.replace(buildListingUrl(scope, { page: 1, sortBy: "created_at", sortDir: "desc" }), {
        scroll: false,
      });
      return;
    }

    if (scope.type === "brand") {
      router.replace(buildListingUrl(scope, { page: 1, sortBy: "created_at", sortDir: "desc" }), {
        scroll: false,
      });
      return;
    }

    router.replace(
      buildListingUrl(
        scope,
        { page: 1, sortBy: "created_at", sortDir: "desc" }
      ),
      { scroll: false }
    );
  };

  const title =
    scope.type === "category" || scope.type === "brand"
      ? listingTitle
      : activeCategoryName ?? activeBrandName ?? listingTitle;
  const productCount =
    status === "succeeded" ? pagination?.total ?? products.length : null;

  return (
    <section className="my-5">
      <Container>
        <header className="mb-6">
          <h3>{title}</h3>
          <p className="text-secondary">
            {productCount != null
              ? `${productCount} ${productCount === 1 ? "product" : "products"}`
              : "Browsing the catalog"}
          </p>
        </header>

        <div className="mb-4 flex flex-wrap items-center gap-2 lg:hidden">
          <button
            type="button"
            className="btn btn-default inline-flex items-center gap-2"
            onClick={() => setFiltersOpen(true)}
          >
            <FilterIcon aria-hidden className="h-4 w-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div className="min-w-0 flex-1 sm:max-w-60 sm:ml-auto">
            <ProductListingSort params={params} onApply={applyParams} />
          </div>
        </div>

        <div className="flex items-start gap-6 lg:gap-8">
          <aside className="hidden w-65 shrink-0 border-r lg:block">
            <ProductListingFilters
              params={params}
              onApply={applyParams}
              categoryTree={categoryTree}
              brands={filterBrands}
              catalogPriceMax={catalogPriceMax}
            />
            {activeFilterCount > 0 && (
              <div className="border-t p-4">
                <button
                  type="button"
                  className="btn btn-default w-full"
                  onClick={clearAllFilters}
                >
                  Clear filters
                </button>
              </div>
            )}
          </aside>

          <div className="min-w-0 flex-1">
            <div className="mb-4 hidden items-center justify-end lg:flex">
              <label htmlFor="listing-sort" className="mr-2 text-sm text-secondary">
                Sort by
              </label>
              <ProductListingSort
                id="listing-sort"
                params={params}
                onApply={applyParams}
                className="w-auto min-w-45"
              />
            </div>

            {status === "failed" ? (
              <div className="card p-10 text-center">
                <p className="mb-4 text-secondary">
                  Could not load products: {error}
                </p>
                <button
                  type="button"
                  className="btn btn-default"
                  onClick={() => {
                    const fetchParams = productListingParamsToFetchParams(params);
                    if (campaignSlug) {
                      dispatch(
                        fetchCampaignProducts({ slug: campaignSlug, ...fetchParams })
                      );
                      return;
                    }
                    dispatch(fetchProducts(fetchParams));
                  }}
                >
                  Try again
                </button>
              </div>
            ) : status === "succeeded" && products.length === 0 ? (
              <div className="card p-10 text-center">
                <span
                  aria-hidden
                  className="mx-auto text-neutral-300 [&>svg]:h-14 [&>svg]:w-14"
                >
                  <SearchIcon />
                </span>
                <h5 className="mt-3">No products found</h5>
                <p className="mt-1 text-secondary">
                  Try adjusting your filters or browse the full catalog.
                </p>
                {activeFilterCount > 0 && (
                  <div className="mt-4">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={clearAllFilters}
                    >
                      Clear filters
                    </button>
                  </div>
                )}
              </div>
            ) : status === "succeeded" ? (
              <>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                {pagination && (
                  <Pagination
                    pagination={pagination}
                    onPageChange={(page) => applyParams({ page }, false)}
                  />
                )}
              </>
            ) : (
              <ProductListingSkeleton />
            )}
          </div>
        </div>
      </Container>

      <ProductListingFilterDrawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        params={params}
        onApply={applyParams}
        categoryTree={categoryTree}
        brands={filterBrands}
        catalogPriceMax={catalogPriceMax}
      />
    </section>
  );
}
