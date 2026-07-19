/**
 * Public storefront API helpers
 */
import http, { fetchPaginated } from '../services/http.js';
import { buildListQueryParams } from './list-query.js';

const StorefrontService = {
  getNavigation() {
    return http.get('/api/storefront/navigation');
  },

  getFeatures() {
    return http.get('/api/storefront/features');
  },

  listCampaigns(params = {}) {
    return fetchPaginated('/api/storefront/campaigns', buildListQueryParams({
      page: 1,
      pageSize: 12,
      ...params,
    }));
  },

  validatePromo(code, subtotal) {
    return http.post('/api/promotions/validate', { code, subtotal });
  },
};

export default StorefrontService;
