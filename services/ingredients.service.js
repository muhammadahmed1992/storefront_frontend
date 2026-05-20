/**
 * services/ingredients.service.js
 * Full CRUD for /api/ingredients
 */
import http from './http.js';

const IngredientsService = {

  /** GET /api/ingredients */
  list() {
    return http.get('/api/ingredients');
  },

  /** GET /api/ingredients (alias for list) */
  getAll() {
    return this.list();
  },

  /** GET /api/ingredients/:id */
  get(id) {
    return http.get(`/api/ingredients/${id}`);
  },

  /**
   * POST /api/ingredients
   * @param {Object} payload — { name, slug?, description?, concentrationType? }
   */
  create(payload) {
    return http.post('/api/ingredients', payload);
  },

  /**
   * PUT /api/ingredients/:id
   * @param {number} id
   * @param {Object} payload
   */
  update(id, payload) {
    return http.patch(`/api/ingredients/${id}`, payload);
  },

  /** DELETE /api/ingredients/:id */
  delete(id) {
    return http.delete(`/api/ingredients/${id}`);
  },
};

export default IngredientsService;
