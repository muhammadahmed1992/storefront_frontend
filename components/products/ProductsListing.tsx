"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Container from "@/components/ui/Container";
import Pagination from "@/components/ui/Pagination";
import ProductCard from "@/components/ui/ProductCard";
import { useNavigation } from "@/components/layout/NavigationContext";
import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import { unwrap, type ApiEnvelope } from "@/services/helpers";
import type {
  BrandListItem,
  CategoryListItem,
  CategoryTreeNode,
} from "@/lib/api-types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectAllBrands,
  selectAllProducts,
  selectProductsPagination,
} from "@/store/slices";
import { fetchBrands } from "@/services/thunks/brandThunks";
import { fetchProducts } from "@/services/thunks/productThunks";

const PAGE_SIZE = 24;

const SORT_OPTIONS = [
  { value: "created_at:desc", label: "Sort: Newest" },
  { value: "price:asc", label: "Price: low to high" },
  { value: "price:desc", label: "Price: high to low" },
  { value: "name:asc", label: "Name A–Z" },
  { value: "salesCount:desc", label: "Bestsellers" },
] as const;

function flattenTree(nodes: CategoryTreeNode[]): CategoryTreeNode[] {
  return nodes.flatMap((node) => [node, ...flattenTree(node.children ?? [])]);
}

function ListingSkeleton() {
  return (
    <div
      aria-busy
      className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="card overflow-hidden animate-pulse">
          <div className="h-55 bg-neutral-200" />
          <div className="p-4 grid gap-3">
            <div className="h-4 w-1/3 rounded-full bg-neutral-200" />
            <div className="h-4 w-2/3 rounded-full bg-neutral-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Catalog page: /products?categoryId&brandId&page&sort
 * Fully server-driven — filters, sorting, and pagination map to
 * GET /products query params; page state lives in the URL.
 */
export default function ProductsListing() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const categoryId = Number(searchParams.get("categoryId")) || undefined;
  const brandId = Number(searchParams.get("brandId")) || undefined;
  const sortParam = searchParams.get("sort") ?? "created_at:desc";
  const [sortBy, sortDir] = sortParam.split(":") as [string, "asc" | "desc"];

  const { data: products, status, error } = useAppSelector(selectAllProducts);
  const pagination = useAppSelector(selectProductsPagination);
  const brandsState = useAppSelector(selectAllBrands);
  const { categoryTree } = useNavigation();

  // Names for the active filters — category detail / brand detail endpoints,
  // with the nav tree / brand list as instant fallback. Keyed by id so a
  // stale fetch never labels a different filter.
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

  useEffect(() => {
    dispatch(
      fetchProducts({
        page,
        pageSize: PAGE_SIZE,
        sortBy,
        sortDir,
        categoryId,
        brandId,
      })
    );
  }, [dispatch, page, sortBy, sortDir, categoryId, brandId]);

  useEffect(() => {
    if (brandsState.status === "idle") dispatch(fetchBrands());
  }, [dispatch, brandsState.status]);

  useEffect(() => {
    if (!categoryId) return;
    let cancelled = false;
    apiClient
      .get<ApiEnvelope<CategoryListItem>>(ENDPOINTS.CATEGORY_DETAIL(categoryId))
      .then((response) => {
        if (!cancelled) {
          setFetchedCategory({ id: categoryId, name: unwrap(response).name });
        }
      })
      .catch(() => {
        // Fallback name from the tree covers this.
      });
    return () => {
      cancelled = true;
    };
  }, [categoryId]);

  useEffect(() => {
    if (!brandId) return;
    let cancelled = false;
    apiClient
      .get<ApiEnvelope<BrandListItem>>(ENDPOINTS.BRAND_DETAIL(brandId))
      .then((response) => {
        if (!cancelled) {
          setFetchedBrand({ id: brandId, name: unwrap(response).name });
        }
      })
      .catch(() => {
        // Fallback name from the brand list covers this.
      });
    return () => {
      cancelled = true;
    };
  }, [brandId]);

  const activeCategoryName = categoryId
    ? fetchedCategory?.id === categoryId
      ? fetchedCategory.name
      : categoryOptions.find((c) => c.id === categoryId)?.name ?? null
    : null;
  const activeBrandName = brandId
    ? fetchedBrand?.id === brandId
      ? fetchedBrand.name
      : brandsState.data.find((b) => b.id === brandId)?.name ?? null
    : null;

  const updateParams = (
    updates: Record<string, string | number | undefined>
  ) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined || value === "") next.delete(key);
      else next.set(key, String(value));
    }
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const title = activeCategoryName ?? activeBrandName ?? "All products";
  const subtitle =
    status === "succeeded"
      ? `${pagination?.total ?? products.length} products`
      : "Browsing the catalog";

  return (
    <section className="my-5">
      <Container>
        <header className="mb-6">
          <h3>{title}</h3>
          <p className="text-secondary">{subtitle}</p>
        </header>

        <div className="mb-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <select
            aria-label="Filter by category"
            value={categoryId ?? ""}
            onChange={(event) =>
              updateParams({
                categoryId: event.target.value || undefined,
                page: undefined,
              })
            }
            className="form-select w-full sm:w-auto"
          >
            <option value="">All categories</option>
            {categoryOptions.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by brand"
            value={brandId ?? ""}
            onChange={(event) =>
              updateParams({
                brandId: event.target.value || undefined,
                page: undefined,
              })
            }
            className="form-select w-full sm:w-auto"
          >
            <option value="">All brands</option>
            {brandsState.data.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort products"
            value={sortParam}
            onChange={(event) =>
              updateParams({ sort: event.target.value, page: undefined })
            }
            className="form-select col-span-2 w-full sm:ml-auto sm:w-auto"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {status === "failed" ? (
          <div className="card p-10 text-center">
            <p className="text-secondary mb-4">
              Could not load products: {error}
            </p>
            <button
              type="button"
              className="btn btn-default"
              onClick={() =>
                dispatch(
                  fetchProducts({
                    page,
                    pageSize: PAGE_SIZE,
                    sortBy,
                    sortDir,
                    categoryId,
                    brandId,
                  })
                )
              }
            >
              Try again
            </button>
          </div>
        ) : status === "succeeded" && products.length === 0 ? (
          <div className="card p-10 text-center">
            <h5>No products found</h5>
            <p className="mt-1 text-secondary">
              Try removing a filter or browsing the full catalog.
            </p>
            <div className="mt-4">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  updateParams({
                    categoryId: undefined,
                    brandId: undefined,
                    page: undefined,
                  })
                }
              >
                Clear filters
              </button>
            </div>
          </div>
        ) : status === "succeeded" ? (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            {pagination && (
              <Pagination
                pagination={pagination}
                onPageChange={(value) => updateParams({ page: value })}
              />
            )}
          </>
        ) : (
          <ListingSkeleton />
        )}
      </Container>
    </section>
  );
}
