"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Container from "@/components/ui/Container";
import Pagination from "@/components/ui/Pagination";
import ProductCard from "@/components/ui/ProductCard";
import { FilterIcon, SearchIcon } from "@/components/ui/icons";
import { useNavigation } from "@/components/layout/NavigationContext";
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
  countActiveListingFilters,
  parseProductListingParams,
  productListingParamsToFetchParams,
  productListingParamsToSearchParams,
  roundCatalogPriceMax,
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
  /** When set, loads from GET /storefront/campaigns/:slug/products. */
  campaignSlug?: string;
  /** Default heading when no category/brand filter is active. */
  listingTitle?: string;
}

function flattenTree(nodes: CategoryTreeNode[]): CategoryTreeNode[] {
  return nodes.flatMap((node) => [node, ...flattenTree(node.children ?? [])]);
}

/**
 * Catalog listing with sidebar filters, sort, and pagination.
 * Supports the main catalog (/products) and campaign product listings.
 */
export default function ProductsListing({
  campaignSlug,
  listingTitle = "All products",
}: ProductsListingProps = {}) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = useMemo(
    () => parseProductListingParams(searchParams),
    [searchParams]
  );

  const { data: products, status, error } = useAppSelector(selectAllProducts);
  const pagination = useAppSelector(selectProductsPagination);
  const brandsState = useAppSelector(selectAllBrands);
  const { categoryTree, brands: navBrands } = useNavigation();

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

  const categoryOptions = useMemo(
    () => flattenTree(categoryTree),
    [categoryTree]
  );
  const brandOptions: BrandListItem[] =
    brandsState.data.length > 0 ? brandsState.data : navBrands;
  const activeFilterCount = countActiveListingFilters(params);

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
    const nextParams = {
      ...params,
      ...updates,
      page: resetPage ? 1 : updates.page ?? params.page,
    };
    const query = productListingParamsToSearchParams(nextParams);
    const queryString = query.toString();
    router.replace(
      queryString ? `${pathname}?${queryString}` : pathname,
      { scroll: false }
    );
  };

  const clearAllFilters = () => {
    applyParams(
      {
        categoryId: undefined,
        brandId: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        page: 1,
      },
      true
    );
  };

  const title = activeCategoryName ?? activeBrandName ?? listingTitle;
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
              brands={brandOptions}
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
        brands={brandOptions}
        catalogPriceMax={catalogPriceMax}
      />
    </section>
  );
}
