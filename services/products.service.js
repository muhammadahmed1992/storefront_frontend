/**
 * services/products.service.js
 * Full CRUD + variants sub-resource for /api/products
 */
import http from './http.js';

const ProductsService = {

  // ── listing / search ────────────────────────────────────────────────────────

  /**
   * GET /api/products
   * @param {Object} filter — { search, categoryId, brandId, minPrice, maxPrice, isActive, page, pageSize }
   */
  list(filter = {}) {
    const params = { isActive: true, page: 1, pageSize: 24, ...filter };
    // strip falsy keys so the query-string stays clean
    Object.keys(params).forEach(k => (params[k] == null || params[k] === '') && delete params[k]);
    console.log('[ProductsService.list] Calling API with params:', params);
    return http.get('/api/products', { params }).then(response => {
      console.log('[ProductsService.list] API response:', response);
      return response;
    });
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
   * PATCH /api/products/:id
   * @param {number} id
   * @param {Object} payload — UpdateProductDto shape
   */
  update(id, payload) {
    return http.patch(`/api/products/${id}`, payload);
  },

  /** DELETE /api/products/:id (soft-delete) */
  delete(id) {
    return http.delete(`/api/products/${id}`);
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
   * PATCH /api/products/:productId/variants/:variantId
   * @param {number} productId
   * @param {number} variantId
   * @param {Object} payload — UpdateVariantDto
   */
  updateVariant(productId, variantId, payload) {
    return http.patch(`/api/products/${productId}/variants/${variantId}`, payload);
  },

  /** DELETE /api/products/:productId/variants/:variantId */
  deleteVariant(productId, variantId) {
    return http.delete(`/api/products/${productId}/variants/${variantId}`);
  },
};

export default ProductsService;
