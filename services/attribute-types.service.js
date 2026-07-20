/**
 * services/attribute-types.service.js
 * Attribute types (master list) + their predefined values
 *
 * Attribute types  → /api/attributeTypes   (note: backend uses camelCase route)
 * Attribute values → /api/attribute-values
 */
import http from './http.js';

const AttributeTypesService = {

  // ── Attribute Types ─────────────────────────────────────────────────────────

  /** GET /api/attributeTypes */
  list(params = {}) {
    return http.get('/api/attributeTypes', { params });
  },

  /** GET /api/attributeTypes/:id */
  get(id) {
    return http.get(`/api/attributeTypes/${id}`);
  },

  /**
   * POST /api/attributeTypes
   * @param {Object} payload — { name, dataType: 'text'|'number'|'boolean'|'select', categoryId?, isSearchable, isFilterable }
   */
  create(payload) {
    return http.post('/api/attributeTypes', payload);
  },

  /**
   * PUT /api/attributeTypes/:id
   * @param {number} id
   * @param {Object} payload
   */
  update(id, payload) {
    return http.patch(`/api/attributeTypes/${id}`, payload);
  },

  /** DELETE /api/attributeTypes/:id */
  delete(id) {
    return http.delete(`/api/attributeTypes/${id}`);
  },

  // ── Attribute Values (predefined options for a type) ───────────────────────

  /**
   * GET /api/attribute-values/by-attribute/:attributeTypeId
   * Returns all predefined values for a given type.
   */
  listValues(attributeTypeId) {
    return http.get(`/api/attribute-values/by-attribute/${attributeTypeId}`);
  },

  /**
   * PUT /api/attribute-values/by-attribute/:attributeTypeId
   * Full-replace all predefined values for a type (used by admin "Manage Values" drawer).
   * @param {number} attributeTypeId
   * @param {Array<{ value: string, displayName?: string, displayOrder?: number }>} values
   */
  saveValues(attributeTypeId, values) {
    return http.patch(`/api/attribute-values/by-attribute/${attributeTypeId}`, { values });
  },

  /**
   * POST /api/attribute-values
   * Create a single predefined value.
   * @param {Object} payload — { attributeTypeId, value, displayName?, displayOrder? }
   */
  createValue(payload) {
    return http.post('/api/attribute-values', payload);
  },

  /** DELETE /api/attribute-values/:id */
  deleteValue(id) {
    return http.delete(`/api/attribute-values/${id}`);
  },
};

export default AttributeTypesService;
