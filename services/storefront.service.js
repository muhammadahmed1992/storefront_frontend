/**
 * Public storefront API helpers
 */
import http, { fetchPaginated } from '../services/http.js';

const StorefrontService = {
  getNavigation() {
    return http.get('/api/storefront/navigation');
  },

  getFeatures() {
    return http.get('/api/storefront/features');
  },

  listCampaigns(params = {}) {
    return fetchPaginated('/api/storefront/campaigns', {
      page: 1,
      limit: 12,
      ...params,
    });
  },

  validatePromo(code, subtotal) {
    return http.post('/api/promotions/validate', { code, subtotal });
  },
};

export default StorefrontService;
