/**
 * services/users.service.js
 * User management endpoints for /api/users
 */
import http from './http.js';

const UsersService = {

  /**
   * POST /api/users — register a new user
   * @param {Object} payload — { email, password, firstName, lastName, phone }
   */
  register(payload) {
    return http.post('/api/users', payload);
  },

  /** GET /api/users/:id */
  get(id) {
    return http.get(`/api/users/${id}`);
  },

  /**
   * GET /api/users/email/:email — find user by email
   * @param {string} email
   */
  byEmail(email) {
    return http.get(`/api/users/email/${encodeURIComponent(email)}`);
  },

  /**
   * PUT /api/users/:id
   * @param {number} id
   * @param {Object} payload
   */
  update(id, payload) {
    return http.patch(`/api/users/${id}`, payload);
  },

  /**
   * GET /api/users — admin: list all users
   * @param {Object} params — { page, pageSize, roleId, ... }
   */
  list(params = {}) {
    return http.get('/api/users', { params });
  },

  /** DELETE /api/users/:id */
  delete(id) {
    return http.delete(`/api/users/${id}`);
  },
};

export default UsersService;
