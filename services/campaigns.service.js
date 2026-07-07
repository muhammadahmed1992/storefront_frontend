/**
 * services/campaigns.service.js
 * API service for Campaign management
 */
import { api } from '../components/api.js';

const CampaignsService = {
  /**
   * Get all campaigns for current tenant
   */
  async getAll() {
    const response = await fetch(`${api.BASE_URL}/api/campaigns`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${api.getAuthToken()}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to fetch campaigns' }));
      throw new Error(error.message || 'Failed to fetch campaigns');
    }

    return response.json();
  },

  /**
   * Get campaign by ID
   */
  async getById(id) {
    const response = await fetch(`${api.BASE_URL}/api/campaigns/${id}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${api.getAuthToken()}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to fetch campaign' }));
      throw new Error(error.message || 'Failed to fetch campaign');
    }

    return response.json();
  },

  /**
   * Create new campaign
   */
  async create(data) {
    const response = await fetch(`${api.BASE_URL}/api/campaigns`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${api.getAuthToken()}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to create campaign' }));
      throw new Error(error.message || 'Failed to create campaign');
    }

    return response.json();
  },

  /**
   * Update campaign
   */
  async update(id, data) {
    const response = await fetch(`${api.BASE_URL}/api/campaigns/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${api.getAuthToken()}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to update campaign' }));
      throw new Error(error.message || 'Failed to update campaign');
    }

    return response.json();
  },

  /**
   * Delete campaign
   */
  async delete(id) {
    const response = await fetch(`${api.BASE_URL}/api/campaigns/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${api.getAuthToken()}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to delete campaign' }));
      throw new Error(error.message || 'Failed to delete campaign');
    }

    return response.json();
  },
};

export default CampaignsService;
