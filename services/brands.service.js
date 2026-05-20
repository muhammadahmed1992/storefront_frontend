/**
 * services/brands.service.js
 * Full CRUD for /api/brands
 */
import http from './http.js';

const BrandsService = {

  /** GET /api/brands */
  list() {
    return http.get('/api/brands');
  },

  /** GET /api/brands (alias for list) */
  getAll() {
    return this.list();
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

  /** DELETE /api/brands/:id (soft-delete) */
  delete(id) {
    return http.delete(`/api/brands/${id}`);
  },
};

export default BrandsService;
