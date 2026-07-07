/**
 * services/campaigns.service.js
 * API service for Campaign management
 */
import http from './http.js';

const CampaignsService = {
  /**
   * Get all campaigns for current tenant
   */
  async getAll() {
    return http.get('/api/campaigns');
  },

  /**
   * Get campaign by ID
   */
  async getById(id) {
    return http.get(`/api/campaigns/${id}`);
  },

  /**
   * Create new campaign
   */
  async create(data) {
    return http.post('/api/campaigns', data);
  },

  /**
   * Update campaign
   */
  async update(id, data) {
    return http.put(`/api/campaigns/${id}`, data);
  },

  /**
   * Delete campaign
   */
  async delete(id) {
    return http.delete(`/api/campaigns/${id}`);
  },
};

export default CampaignsService;
