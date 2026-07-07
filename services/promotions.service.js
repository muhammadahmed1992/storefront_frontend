/**
 * services/promotions.service.js
 * API service for Promo Code management
 */
import http from './http.js';

const PromotionsService = {
  /**
   * Get all promo codes for current tenant
   */
  async getAll() {
    return http.get('/api/promotions');
  },

  /**
   * Get promo code by ID
   */
  async getById(id) {
    return http.get(`/api/promotions/${id}`);
  },

  /**
   * Create new promo code
   */
  async create(data) {
    return http.post('/api/promotions', data);
  },

  /**
   * Update promo code
   */
  async update(id, data) {
    return http.put(`/api/promotions/${id}`, data);
  },

  /**
   * Delete promo code
   */
  async delete(id) {
    return http.delete(`/api/promotions/${id}`);
  },
};

export default PromotionsService;
