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
      // ─── State ───────────────────────────────────────────────────
      campaigns: [],
      loading: false,
      error: null,

      // ─── Actions ─────────────────────────────────────────────────

      loadCampaigns: async () => {
        set({ loading: true, error: null });
        try {
          const response = await CampaignsService.getAll();
          const campaigns = response?.data || response || [];
          set({ campaigns: Array.isArray(campaigns) ? campaigns : [], loading: false });
        } catch (error) {
          console.error('[CampaignsStore] Failed to load campaigns:', error);
          set({ error: error.message, loading: false, campaigns: [] });
        }
      },

      createCampaign: async (data) => {
        set({ loading: true, error: null });
        try {
          const response = await CampaignsService.create(data);
          const newCampaign = response?.data || response;
          set((state) => ({
            campaigns: [
              newCampaign,
              ...state.campaigns.filter((c) => Number(c.id) !== Number(newCampaign?.id)),
            ],
            loading: false,
          }));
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
          set((state) => ({
            campaigns: state.campaigns.map(c => Number(c.id) === Number(id) ? updated : c),
            loading: false,
          }));
          return updated;
        } catch (error) {
          console.error('[CampaignsStore] Failed to update campaign:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      deleteCampaign: async (id) => {
        set({ loading: true, error: null });
        try {
          await CampaignsService.delete(id);
          set((state) => ({
            campaigns: state.campaigns.filter(c => Number(c.id) !== Number(id)),
            loading: false,
          }));
        } catch (error) {
          console.error('[CampaignsStore] Failed to delete campaign:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      clearError: () => set({ error: null }),

      reset: () => set({
        campaigns: [],
        loading: false,
        error: null,
      }),
    }),
    { name: 'CampaignsStore' }
  )
);

export const useCampaignsStore = {
  getState: () => campaignsStore.getState(),
  setState: (state) => campaignsStore.setState(state),
  subscribe: (listener) => campaignsStore.subscribe(listener),
};
