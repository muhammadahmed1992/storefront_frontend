/**
 * services/categories.service.js
 * Full CRUD for /api/categories
 */
import http, { fetchPaginated } from './http.js';

const CategoriesService = {

  /**
   * GET /api/categories — returns { data, pagination }
   * @param {Object} params — { page, limit, sort, order, search, status }
   */
  list(params = {}) {
    const query = { status: 'active', sort: 'display_order', order: 'asc', ...params };
    return fetchPaginated('/api/categories', query);
  },

  /**
   * GET /api/categories (alias for list)
   */
  getAll(params = {}) {
    return this.list(params);
  },

  /** GET /api/categories/:id */
  get(id) {
    return http.get(`/api/categories/${id}`);
  },

  /**
   * POST /api/categories
   * @param {Object} payload — { name, slug?, description?, imageUrl?, parentId?, displayOrder?, isActive }
   */
  create(payload) {
    return http.post('/api/categories', payload);
  },

  /**
   * PUT /api/categories/:id
   * @param {number} id
   * @param {Object} payload
   */
  update(id, payload) {
    return http.patch(`/api/categories/${id}`, payload);
  },

  /** DELETE /api/categories/:id (archive) */
  delete(id) {
    return http.delete(`/api/categories/${id}`);
  },

  archive(id) {
    return this.delete(id);
  },

  restore(id) {
    return http.post(`/api/categories/${id}/restore`);
  },
};

export default CategoriesService;
