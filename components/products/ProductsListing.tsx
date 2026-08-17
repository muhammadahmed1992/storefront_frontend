"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Container from "@/components/ui/Container";
import Pagination from "@/components/ui/Pagination";
import ProductCard from "@/components/ui/ProductCard";
import { FilterIcon, SearchIcon } from "@/components/ui/icons";
import { useNavigation } from "@/components/layout/NavigationContext";
import {
  brandsForListingFiltersWithSelection,
  categoriesForListingFilters,
} from "@/lib/listing-facets";
import { useListingFacets } from "@/hooks/useListingFacets";
import ProductListingFilterDrawer from "@/components/products/listing/ProductListingFilterDrawer";
import ProductListingFilters from "@/components/products/listing/ProductListingFilters";
import ProductListingSkeleton from "@/components/products/listing/ProductListingSkeleton";
import ProductListingSort from "@/components/products/listing/ProductListingSort";
import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import {
  buildQuery,
  unwrapPaginated,
  type ApiEnvelope,
} from "@/services/helpers";
import type {
  BrandListItem,
  CategoryTreeNode,
  ProductListItem,
} from "@/lib/api-types";
import {
  buildListingUrl,
  countActiveListingFilters,
  getCanonicalListingRedirectUrl,
  getLegacyListingRedirectUrl,
  listingNavigationToUrl,
  listingScopeFromProps,
  resolveListingFetch,
  resolveListingNavigation,
  resolveProductListingParams,
  resolveScopeBrandId,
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

  const routeScope = useMemo(
    (): ListingScope => listingScopeFromProps({ campaignSlug, categorySlug, brandSlug }),
    [campaignSlug, categorySlug, brandSlug]
  );

  const params = useMemo(
    () =>
      resolveProductListingParams(
        searchParams,
        routeScope,
        categoryTree,
        brandOptions
      ),
    [searchParams, routeScope, categoryTree, brandOptions]
  );

  const lockedBrandId =
    routeScope.type === "brand" ? resolveScopeBrandId(routeScope, brandOptions) : undefined;

  const { facetCategoryIds } = useListingFacets(routeScope, params);

  const filterCategoryTree = useMemo(
    () =>
      categoriesForListingFilters(
        categoryTree,
        facetCategoryIds,
        params.categoryId
      ),
    [categoryTree, facetCategoryIds, params.categoryId]
  );

  const filterBrands = useMemo(
    () =>
      brandsForListingFiltersWithSelection(
        params,
        categoryBrandIds,
        brandOptions
      ),
    [params, categoryBrandIds, brandOptions]
  );

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [catalogPriceMax, setCatalogPriceMax] = useState<number | null>(null);

  const activeFilterCount = countActiveListingFilters(routeScope, params);

  useEffect(() => {
    if (routeScope.type === "products") {
      const legacyUrl = getLegacyListingRedirectUrl(
        searchParams,
        categoryTree,
        brandOptions
      );
      if (legacyUrl) {
        router.replace(legacyUrl, { scroll: false });
        return;
      }
    }

    const canonicalUrl = getCanonicalListingRedirectUrl(
      routeScope,
      params,
      categoryTree,
      brandOptions
    );
    if (canonicalUrl) {
      router.replace(canonicalUrl, { scroll: false });
    }
  }, [routeScope, params, searchParams, categoryTree, brandOptions, router]);

  useEffect(() => {
    const fetchTarget = resolveListingFetch(routeScope, params);
    if (fetchTarget.kind === "campaign") {
      dispatch(
        fetchCampaignProducts({ slug: fetchTarget.slug, ...fetchTarget.params })
      );
      return;
    }
    dispatch(fetchProducts(fetchTarget.params));
  }, [dispatch, routeScope, params]);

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

    const url =
      routeScope.type === "campaign"
        ? ENDPOINTS.STOREFRONT_CAMPAIGN_PRODUCTS(routeScope.slug) + priceQuery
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
  }, [routeScope]);

  const navContext = useMemo(
    () => ({ scope: routeScope, categoryTree, brands: brandOptions }),
    [routeScope, categoryTree, brandOptions]
  );

  const applyParams = (
    updates: ProductListingParamUpdates,
    resetPage = false
  ) => {
    const target = resolveListingNavigation(
      routeScope,
      params,
      updates,
      navContext,
      resetPage
    );

    const url = listingNavigationToUrl(target, categoryTree, brandOptions);
    if (target.kind === "push") {
      router.push(url);
      return;
    }
    router.replace(url, { scroll: false });
  };

  const clearAllFilters = () => {
    if (routeScope.type === "campaign") {
      router.replace(
        buildListingUrl(routeScope, {
          page: 1,
          sortBy: "created_at",
          sortDir: "desc",
        }),
        { scroll: false }
      );
      return;
    }

    router.replace(
      buildListingUrl({ type: "products" }, {
        page: 1,
        sortBy: "created_at",
        sortDir: "desc",
      }),
      { scroll: false }
    );
  };

  const title = listingTitle;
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
              lockedBrandId={lockedBrandId}
              onApply={applyParams}
              categoryTree={filterCategoryTree}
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
                    const fetchTarget = resolveListingFetch(routeScope, params);
                    if (fetchTarget.kind === "campaign") {
                      dispatch(
                        fetchCampaignProducts({
                          slug: fetchTarget.slug,
                          ...fetchTarget.params,
                        })
                      );
                      return;
                    }
                    dispatch(fetchProducts(fetchTarget.params));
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
        lockedBrandId={lockedBrandId}
        onApply={applyParams}
        categoryTree={filterCategoryTree}
        brands={filterBrands}
        catalogPriceMax={catalogPriceMax}
      />
    </section>
  );
}
