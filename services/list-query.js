/**
 * Canonical list API query helpers — matches backend ParsedQuery contract.
 */

/** Build GET list params: page, pageSize, sortBy, sortDir, search, filter, status, purchasable. */
export function buildListQueryParams(options = {}) {
  const {
    page,
    pageSize,
    sortBy,
    sortDir,
    search,
    filter,
    status,
    purchasable,
  } = options;

  const params = {};
  if (page != null) params.page = page;
  if (pageSize != null) params.pageSize = pageSize;
  if (sortBy) params.sortBy = sortBy;
  if (sortDir) params.sortDir = sortDir;
  if (search) params.search = search;
  if (status) params.status = status;
  if (purchasable != null) params.purchasable = purchasable;
  if (filter && Object.keys(filter).length > 0) params.filter = filter;
  return params;
}

/** Product list filter branch for ParsedQuery filter param. */
export function productListFilter({ categoryId, brandId, minPrice, maxPrice, onSale } = {}) {
  const filter = {};
  if (categoryId) filter.categoryId = { eq: categoryId };
  if (brandId) filter.brandId = { eq: brandId };
  if (minPrice != null && minPrice !== '') filter.minPrice = { gte: Number(minPrice) };
  if (maxPrice != null && maxPrice !== '') filter.maxPrice = { lte: Number(maxPrice) };
  if (onSale === true || onSale === 'true') filter.onSale = { eq: true };
  return filter;
}
