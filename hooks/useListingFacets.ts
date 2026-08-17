import { useEffect, useRef, useState } from "react";
import {
  shouldFetchListingCategoryFacets,
  type ListingFacetIds,
} from "@/lib/listing-facets";
import type { ListingScope, ProductListingParams } from "@/lib/product-listing";
import { fetchListingFacetIds } from "@/services/listingFacets";

const FACET_DEBOUNCE_MS = 300;

function facetRequestKey(scope: ListingScope, params: ProductListingParams): string {
  return JSON.stringify({
    scope:
      scope.type === "campaign"
        ? `campaign:${scope.slug}`
        : scope.type === "category"
          ? `category:${scope.slug}`
          : scope.type === "brand"
            ? `brand:${scope.slug}`
            : "products",
    categoryId: params.categoryId ?? null,
    brandIds: params.brandIds,
    minPrice: params.minPrice ?? null,
    maxPrice: params.maxPrice ?? null,
    onSale: params.onSale ?? false,
    includeUnavailable: params.includeUnavailable ?? false,
  });
}

export interface UseListingFacetsResult {
  facetCategoryIds: number[] | undefined;
  status: "idle" | "loading" | "succeeded" | "failed";
}

/** Loads backend category facets when brand filter(s) are active. */
export function useListingFacets(
  scope: ListingScope,
  params: ProductListingParams
): UseListingFacetsResult {
  const [facetCategoryIds, setFacetCategoryIds] = useState<number[] | undefined>();
  const [status, setStatus] = useState<UseListingFacetsResult["status"]>("idle");
  const lastKeyRef = useRef<string | null>(null);
  const cachedFacetsRef = useRef<ListingFacetIds | null>(null);

  useEffect(() => {
    if (!shouldFetchListingCategoryFacets(params)) {
      setFacetCategoryIds(undefined);
      setStatus("idle");
      lastKeyRef.current = null;
      cachedFacetsRef.current = null;
      return;
    }

    const requestKey = facetRequestKey(scope, params);
    if (requestKey === lastKeyRef.current && cachedFacetsRef.current) {
      setFacetCategoryIds(cachedFacetsRef.current.categoryIds);
      setStatus("succeeded");
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      setStatus((current) => (current === "succeeded" ? "succeeded" : "loading"));

      try {
        const facets = await fetchListingFacetIds(scope, params, controller.signal);
        if (cancelled) return;

        lastKeyRef.current = requestKey;
        cachedFacetsRef.current = facets;
        setFacetCategoryIds(facets.categoryIds);
        setStatus("succeeded");
      } catch {
        if (cancelled || controller.signal.aborted) return;
        setStatus("failed");
      }
    }, FACET_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [scope, params]);

  return { facetCategoryIds, status };
}
