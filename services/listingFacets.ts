import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import { buildQuery, unwrap, type ApiEnvelope } from "@/services/helpers";
import type { ListingScope, ProductListingParams } from "@/lib/product-listing";
import { productListingParamsToFacetFetchParams } from "@/lib/product-listing";
import type { ListingFacetIds } from "@/lib/listing-facets";

function buildFacetFilterQuery(
  params: ReturnType<typeof productListingParamsToFacetFetchParams>
): Record<string, string | number | boolean> {
  const query: Record<string, string | number | boolean> = {
    purchasable: params.purchasable !== false,
  };

  if (params.categoryId != null) {
    query["filter[categoryId][eq]"] = params.categoryId;
  }

  if (params.brandIds?.length === 1) {
    query["filter[brandId][eq]"] = params.brandIds[0];
  } else if (params.brandIds && params.brandIds.length > 1) {
    query["filter[brandId][in]"] = params.brandIds.join(",");
  }

  if (params.minPrice != null) {
    query["filter[minPrice][gte]"] = params.minPrice;
  }
  if (params.maxPrice != null) {
    query["filter[maxPrice][lte]"] = params.maxPrice;
  }
  if (params.onSale) {
    query["filter[onSale][eq]"] = true;
  }

  return query;
}

function facetsUrl(scope: ListingScope, params: ProductListingParams): string {
  const query = buildQuery(buildFacetFilterQuery(productListingParamsToFacetFetchParams(params)));

  if (scope.type === "campaign") {
    return ENDPOINTS.STOREFRONT_CAMPAIGN_PRODUCT_FACETS(scope.slug) + query;
  }

  return ENDPOINTS.PRODUCT_FACETS + query;
}

export async function fetchListingFacetIds(
  scope: ListingScope,
  params: ProductListingParams,
  signal?: AbortSignal
): Promise<ListingFacetIds> {
  const response = await apiClient.get<ApiEnvelope<ListingFacetIds>>(
    facetsUrl(scope, params),
    { signal }
  );
  return unwrap(response);
}
