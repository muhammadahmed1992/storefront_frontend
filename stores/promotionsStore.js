/**
 * stores/promotionsStore.js
 * Promo Code state management
 */
import { createStore } from 'zustand/vanilla';
import { devtools } from 'zustand/middleware';
import PromotionsService from '../services/promotions.service.js';

export const promotionsStore = createStore(
  devtools(
    (set, get) => ({
      promoCodes: [],
      loading: false,
      error: null,
      promoStatusFilter: 'active',

      loadPromoCodes: async (status) => {
        const filter = status ?? get().promoStatusFilter ?? 'active';
        set({ loading: true, error: null, promoStatusFilter: filter });
        try {
          const response = await PromotionsService.getAll(filter);
          const promoCodes = response?.data || response || [];
          set({
            promoCodes: Array.isArray(promoCodes) ? promoCodes : [],
            loading: false,
          });
        } catch (error) {
          console.error('[PromotionsStore] Failed to load promo codes:', error);
          set({ error: error.message, loading: false, promoCodes: [] });
        }
      },

      setPromoStatusFilter: async (status) => {
        await get().loadPromoCodes(status);
      },

      createPromoCode: async (data) => {
        set({ loading: true, error: null });
        try {
          const response = await PromotionsService.create(data);
          const newPromoCode = response?.data || response;
          await get().loadPromoCodes();
          return newPromoCode;
        } catch (error) {
          console.error('[PromotionsStore] Failed to create promo code:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      updatePromoCode: async (id, data) => {
        set({ loading: true, error: null });
        try {
          const response = await PromotionsService.update(id, data);
          const updated = response?.data || response;
          await get().loadPromoCodes();
          return updated;
        } catch (error) {
          console.error('[PromotionsStore] Failed to update promo code:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      archivePromoCode: async (id) => {
        set({ loading: true, error: null });
        try {
          await PromotionsService.delete(id);
          await get().loadPromoCodes();
        } catch (error) {
          console.error('[PromotionsStore] Failed to archive promo code:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      restorePromoCode: async (id) => {
        set({ loading: true, error: null });
        try {
          const response = await PromotionsService.restore(id);
          const restored = response?.data || response;
          await get().loadPromoCodes();
          return restored;
        } catch (error) {
          console.error('[PromotionsStore] Failed to restore promo code:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      clearError: () => set({ error: null }),

      reset: () =>
        set({
          promoCodes: [],
          loading: false,
          error: null,
          promoStatusFilter: 'active',
        }),
    }),
    { name: 'PromotionsStore' },
  ),
);

export const usePromotionsStore = {
  getState: () => promotionsStore.getState(),
  setState: (state) => promotionsStore.setState(state),
  subscribe: (listener) => promotionsStore.subscribe(listener),
};
