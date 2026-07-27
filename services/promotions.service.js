/**
 * services/promotions.service.js
 * API service for Promo Code management
 */
import http from './http.js';

const PromotionsService = {
  async getAll(status = 'active') {
    return http.get('/api/promotions', { params: { status } });
  },

  async getById(id) {
    return http.get(`/api/promotions/${id}`);
  },

  async create(data) {
    return http.post('/api/promotions', data);
  },

  async update(id, data) {
    return http.put(`/api/promotions/${id}`, data);
  },

  /** Archives the promo code (soft delete). */
  async delete(id) {
    return http.delete(`/api/promotions/${id}`);
  },

  async restore(id) {
    return http.post(`/api/promotions/${id}/restore`);
  },
};

export default PromotionsService;
