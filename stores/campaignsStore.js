/**
 * stores/campaignsStore.js
 * Campaign state management
 */
import { createStore } from 'zustand/vanilla';
import { devtools } from 'zustand/middleware';
import CampaignsService from '../services/campaigns.service.js';

export const campaignsStore = createStore(
  devtools(
    (set, get) => ({
      campaigns: [],
      loading: false,
      error: null,
      campaignStatusFilter: 'active',

      loadCampaigns: async (status) => {
        const filter = status ?? get().campaignStatusFilter ?? 'active';
        set({ loading: true, error: null, campaignStatusFilter: filter });
        try {
          const response = await CampaignsService.getAll(filter);
          const campaigns = response?.data || response || [];
          set({
            campaigns: Array.isArray(campaigns) ? campaigns : [],
            loading: false,
          });
        } catch (error) {
          console.error('[CampaignsStore] Failed to load campaigns:', error);
          set({ error: error.message, loading: false, campaigns: [] });
        }
      },

      setCampaignStatusFilter: async (status) => {
        await get().loadCampaigns(status);
      },

      createCampaign: async (data) => {
        set({ loading: true, error: null });
        try {
          const response = await CampaignsService.create(data);
          const newCampaign = response?.data || response;
          await get().loadCampaigns();
          return newCampaign;
        } catch (error) {
          console.error('[CampaignsStore] Failed to create campaign:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      updateCampaign: async (id, data) => {
        set({ loading: true, error: null });
        try {
          const response = await CampaignsService.update(id, data);
          const updated = response?.data || response;
          await get().loadCampaigns();
          return updated;
        } catch (error) {
          console.error('[CampaignsStore] Failed to update campaign:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      archiveCampaign: async (id) => {
        set({ loading: true, error: null });
        try {
          await CampaignsService.delete(id);
          await get().loadCampaigns();
        } catch (error) {
          console.error('[CampaignsStore] Failed to archive campaign:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      restoreCampaign: async (id) => {
        set({ loading: true, error: null });
        try {
          const response = await CampaignsService.restore(id);
          const restored = response?.data || response;
          await get().loadCampaigns();
          return restored;
        } catch (error) {
          console.error('[CampaignsStore] Failed to restore campaign:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      clearError: () => set({ error: null }),

      reset: () =>
        set({
          campaigns: [],
          loading: false,
          error: null,
          campaignStatusFilter: 'active',
        }),
    }),
    { name: 'CampaignsStore' },
  ),
);

export const useCampaignsStore = {
  getState: () => campaignsStore.getState(),
  setState: (state) => campaignsStore.setState(state),
  subscribe: (listener) => campaignsStore.subscribe(listener),
};
