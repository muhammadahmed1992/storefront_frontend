/**
 * services/campaigns.service.js
 * API service for Campaign management
 */
import http from './http.js';

const CampaignsService = {
  async getAll(status = 'active') {
    return http.get('/api/campaigns', { params: { status } });
  },

  async getById(id) {
    return http.get(`/api/campaigns/${id}`);
  },

  async create(data) {
    return http.post('/api/campaigns', data);
  },

  async update(id, data) {
    return http.put(`/api/campaigns/${id}`, data);
  },

  /** Archives the campaign (soft delete). */
  async delete(id) {
    return http.delete(`/api/campaigns/${id}`);
  },

  async restore(id) {
    return http.post(`/api/campaigns/${id}/restore`);
  },
};

export default CampaignsService;
