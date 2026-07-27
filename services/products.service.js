/**
 * services/products.service.js
 * Full CRUD + variants sub-resource for /api/products
 */
import http, { fetchPaginated } from './http.js';
import { buildListQueryParams, productListFilter } from './list-query.js';

const ProductsService = {

  // ── listing / search ────────────────────────────────────────────────────────

  /**
   * GET /api/products — returns { data, pagination }
   * @param {Object} filter — { search, sortBy, sortDir, page, pageSize, filter, status, purchasable, categoryId, brandId, minPrice, maxPrice }
   */
  list(filter = {}) {
    const {
      categoryId,
      brandId,
      minPrice,
      maxPrice,
      filter: explicitFilter,
      isActive: _isActive,
      ...rest
    } = filter;

    const mergedFilter = {
      ...productListFilter({ categoryId, brandId, minPrice, maxPrice }),
      ...(explicitFilter || {}),
    };

    return fetchPaginated('/api/products', buildListQueryParams({
      status: 'active',
      page: 1,
      pageSize: 24,
      ...rest,
      filter: Object.keys(mergedFilter).length ? mergedFilter : undefined,
    }));
  },

  /**
   * GET /api/products (alias for list)
   */
  getAll(filter = {}) {
    return this.list(filter);
  },

  // ── single product ──────────────────────────────────────────────────────────

  /** GET /api/products/:id */
  get(id) {
    return http.get(`/api/products/${id}`);
  },

  // ── create / update / delete ────────────────────────────────────────────────

  /**
   * POST /api/products
   * @param {Object} payload — CreateProductDto shape
   *   { name, slug?, description?, categoryId, brandId, isActive, attributes[], images[], ingredients[], variants[] }
   */
  create(payload) {
    return http.post('/api/products', payload);
  },

  /**
   * POST /api/products/bulk
   * @param {Object[]} items — array of CreateProductDto
   */
  bulkCreate(items) {
    return http.post('/api/products/bulk', items);
  },

  /**
   * PUT /api/products/:id
   * @param {number} id
   * @param {Object} payload — UpdateProductDto shape
   */
  update(id, payload) {
    return http.put(`/api/products/${id}`, payload);
  },

  /** DELETE /api/products/:id (archive) */
  delete(id) {
    return http.delete(`/api/products/${id}`);
  },

  archive(id) {
    return this.delete(id);
  },

  restore(id) {
    return http.post(`/api/products/${id}/restore`);
  },

  // ── variants sub-resource ───────────────────────────────────────────────────

  /** GET /api/products/:productId/variants */
  getVariants(productId) {
    return http.get(`/api/products/${productId}/variants`);
  },

  /** GET /api/products/:productId/variants/:variantId */
  getVariant(productId, variantId) {
    return http.get(`/api/products/${productId}/variants/${variantId}`);
  },

  /**
   * POST /api/products/:productId/variants
   * @param {number} productId
   * @param {Object} payload — CreateVariantDto { sku, mrp, tp, stockQuantity, isActive, attributes[] }
   */
  createVariant(productId, payload) {
    return http.post(`/api/products/${productId}/variants`, payload);
  },

  /**
   * PUT /api/products/:productId/variants/:variantId
   * @param {number} productId
   * @param {number} variantId
   * @param {Object} payload — UpdateVariantDto
   */
  updateVariant(productId, variantId, payload) {
    return http.put(`/api/products/${productId}/variants/${variantId}`, payload);
  },

  /** DELETE /api/products/:productId/variants/:variantId */
  deleteVariant(productId, variantId) {
    return http.delete(`/api/products/${productId}/variants/${variantId}`);
  },
};

export default ProductsService;
