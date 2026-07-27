/**
 * services/categories.service.js
 * Full CRUD for /api/categories
 */
import http, { fetchPaginated } from './http.js';
import { buildListQueryParams } from './list-query.js';

const CategoriesService = {

  /**
   * GET /api/categories — returns { data, pagination }
   * @param {Object} params — { page, pageSize, sortBy, sortDir, search, status }
   */
  list(params = {}) {
    return fetchPaginated('/api/categories', buildListQueryParams({
      status: 'active',
      sortBy: 'display_order',
      sortDir: 'asc',
      ...params,
    }));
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
