/**
 * services/brands.service.js
 * Full CRUD for /api/brands
 */
import http, { fetchPaginated } from './http.js';
import { buildListQueryParams } from './list-query.js';

const BrandsService = {

  /** GET /api/brands — returns { data, pagination } */
  list(params = {}) {
    return fetchPaginated('/api/brands', buildListQueryParams({
      status: 'active',
      sortBy: 'name',
      sortDir: 'asc',
      ...params,
    }));
  },

  /** GET /api/brands (alias for list) */
  getAll(params = {}) {
    return this.list(params);
  },

  /** GET /api/brands/:id */
  get(id) {
    return http.get(`/api/brands/${id}`);
  },

  /**
   * POST /api/brands
   * @param {Object} payload — { name, slug?, description?, logoUrl? }
   */
  create(payload, options = {}) {
    const headers = { ...(options.idempotencyKey ? { 'Idempotency-Key': options.idempotencyKey } : {}) };
    if (payload instanceof FormData) headers['Content-Type'] = 'multipart/form-data';
    return http.post('/api/brands', payload, { headers });
  },

  /**
   * PUT /api/brands/:id
   * @param {number} id
   * @param {Object} payload
   */
  update(id, payload, options = {}) {
    const headers = { ...(options.idempotencyKey ? { 'Idempotency-Key': options.idempotencyKey } : {}) };
    if (payload instanceof FormData) headers['Content-Type'] = 'multipart/form-data';
    return http.patch(`/api/brands/${id}`, payload, { headers });
  },

  /** DELETE /api/brands/:id (archive) */
  delete(id) {
    return http.delete(`/api/brands/${id}`);
  },

  archive(id) {
    return this.delete(id);
  },

  restore(id) {
    return http.post(`/api/brands/${id}/restore`);
  },
};

export default BrandsService;
