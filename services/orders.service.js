/**
 * services/orders.service.js
 * Order management endpoints for /api/orders
 */
import http from './http.js';

const OrdersService = {

  /**
   * POST /api/orders
   * @param {Object} payload — CreateOrderDto
   */
  create(payload) {
    return http.post('/api/orders', payload);
  },

  /** POST /api/orders/preview — server-calculated checkout totals */
  preview(payload) {
    return http.post('/api/orders/preview', payload);
  },

  /** GET /api/orders/:id */
  get(id) {
    return http.get(`/api/orders/${id}`);
  },

  /**
   * GET /api/orders — admin: list all with optional filters
   * @param {Object} params — { page, pageSize, statusId, userId, ... }
   */
  list(params = {}) {
    return http.get('/api/orders', { params });
  },

  /**
   * GET /api/orders/user/:userId — orders for a specific customer
   * @param {number} userId
   */
  byUser(userId) {
    return http.get(`/api/orders/user/${userId}`);
  },

  /**
   * PUT /api/orders/:id/status
   * @param {number} id
   * @param {number} statusId — FK to order_status.id
   */
  updateStatus(id, statusId) {
    return http.patch(`/api/orders/${id}/status`, { statusId });
  },

  /**
   * GET /api/orders/stats — derived revenue from completed orders only
   */
  stats() {
    return http.get('/api/orders/stats');
  },

  /** DELETE /api/orders/:id */
  delete(id) {
    return http.delete(`/api/orders/${id}`);
  },
};

export default OrdersService;
