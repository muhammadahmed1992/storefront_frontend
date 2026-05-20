/**
 * services/admin.service.js
 * Storefront navigation / Menu Manager persistence (GET + PUT /api/admin/navigation).
 */
import http from './http.js';

const AdminService = {
  /** GET /api/admin/navigation — { items: [...], updatedAt? } */
  getNavigation() {
    return http.get('/api/admin/navigation');
  },

  /**
   * PUT /api/admin/navigation
   * @param {Array<object>} items — full Menu Manager config (same shape as localStorage admin_nav_menu)
   */
  saveNavigation(items) {
    return http.patch('/api/admin/navigation', { items });
  },
};

export default AdminService;
