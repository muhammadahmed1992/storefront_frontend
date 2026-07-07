/**
 * services/promotions.service.js
 * API service for Promo Code management
 */
import { api } from '../components/api.js';

const PromotionsService = {
  /**
   * Get all promo codes for current tenant
   */
  async getAll() {
    const response = await fetch(`${api.BASE_URL}/api/promotions`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${api.getAuthToken()}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to fetch promo codes' }));
      throw new Error(error.message || 'Failed to fetch promo codes');
    }

    return response.json();
  },

  /**
   * Get promo code by ID
   */
  async getById(id) {
    const response = await fetch(`${api.BASE_URL}/api/promotions/${id}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${api.getAuthToken()}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to fetch promo code' }));
      throw new Error(error.message || 'Failed to fetch promo code');
    }

    return response.json();
  },

  /**
   * Create new promo code
   */
  async create(data) {
    const response = await fetch(`${api.BASE_URL}/api/promotions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${api.getAuthToken()}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to create promo code' }));
      throw new Error(error.message || 'Failed to create promo code');
    }

    return response.json();
  },

  /**
   * Update promo code
   */
  async update(id, data) {
    const response = await fetch(`${api.BASE_URL}/api/promotions/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${api.getAuthToken()}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to update promo code' }));
      throw new Error(error.message || 'Failed to update promo code');
    }

    return response.json();
  },

  /**
   * Delete promo code
   */
  async delete(id) {
    const response = await fetch(`${api.BASE_URL}/api/promotions/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${api.getAuthToken()}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to delete promo code' }));
      throw new Error(error.message || 'Failed to delete promo code');
    }

    return response.json();
  },
};

export default PromotionsService;
