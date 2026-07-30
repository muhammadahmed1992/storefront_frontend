/**
 * services/reviews.service.js
 * Product reviews endpoints for /api/reviews
 */
import http, { fetchPaginated } from './http.js';

const ReviewsService = {
  /** GET /api/reviews/product/:productId — paginated approved reviews */
  listByProduct(productId, params = {}) {
    return fetchPaginated(`/api/reviews/product/${productId}`, params);
  },

  /** GET /api/reviews/product/:productId/stats */
  stats(productId) {
    return http.get(`/api/reviews/product/${productId}/stats`);
  },

  /** GET /api/reviews/user/product/:productId — { review, canReview } */
  getUserContext(productId) {
    return http.get(`/api/reviews/user/product/${productId}`);
  },

  /** POST /api/reviews */
  create(payload) {
    return http.post('/api/reviews', payload);
  },

  /** PUT /api/reviews/:id */
  update(id, payload) {
    return http.put(`/api/reviews/${id}`, payload);
  },

  /** DELETE /api/reviews/:id */
  delete(id) {
    return http.delete(`/api/reviews/${id}`);
  },

  /** GET /api/reviews/admin/list */
  adminList(params = {}) {
    return fetchPaginated('/api/reviews/admin/list', params);
  },

  /** PUT /api/reviews/admin/:id/status */
  adminUpdateStatus(id, status) {
    return http.put(`/api/reviews/admin/${id}/status`, { status });
  },

  /** PUT /api/reviews/admin/bulk/status */
  adminBulkUpdateStatus(ids, status) {
    return http.put('/api/reviews/admin/bulk/status', { ids, status });
  },

  /** DELETE /api/reviews/admin/:id */
  adminDelete(id) {
    return http.delete(`/api/reviews/admin/${id}`);
  },

  /** DELETE /api/reviews/admin/bulk */
  adminBulkDelete(ids) {
    return http.delete('/api/reviews/admin/bulk', { data: { ids } });
  },
};

export default ReviewsService;
