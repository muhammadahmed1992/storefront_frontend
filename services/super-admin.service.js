/**
 * services/super-admin.service.js
 * API service for Super Admin operations (tenant and feature management)
 */
import http from './http.js';

const SuperAdminService = {
  // ── Tenant Management ─────────────────────────────────────────────────────
  
  getAllTenants(status = 'active') {
    return http.get('/api/admin/tenants', { params: { status } });
  },

  getTenantById(id) {
    return http.get(`/api/admin/tenants/${id}`);
  },

  createTenant(data) {
    return http.post('/api/admin/tenants', data);
  },

  updateTenant(id, data) {
    return http.put(`/api/admin/tenants/${id}`, data);
  },

  deleteTenant(id) {
    return http.delete(`/api/admin/tenants/${id}`);
  },

  restoreTenant(id) {
    return http.post(`/api/admin/tenants/${id}/restore`);
  },

  // ── Platform Features Management ──────────────────────────────────────────

  getAllFeatures() {
    return http.get('/api/admin/features');
  },

  getFeatureById(id) {
    return http.get(`/api/admin/features/${id}`);
  },

  createFeature(data) {
    return http.post('/api/admin/features', data);
  },

  updateFeature(id, data) {
    return http.put(`/api/admin/features/${id}`, data);
  },

  deleteFeature(id) {
    return http.delete(`/api/admin/features/${id}`);
  },

  // ── Tenant Features Management ────────────────────────────────────────────

  getTenantFeatures(tenantId) {
    return http.get(`/api/admin/tenants/${tenantId}/features`);
  },

  updateTenantFeatures(tenantId, features) {
    return http.put(`/api/admin/tenants/${tenantId}/features`, { features });
  },
};

export default SuperAdminService;
