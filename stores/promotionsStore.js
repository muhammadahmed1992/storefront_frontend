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
      // ─── State ───────────────────────────────────────────────────
      promoCodes: [],
      loading: false,
      error: null,

      // ─── Actions ─────────────────────────────────────────────────

      loadPromoCodes: async () => {
        set({ loading: true, error: null });
        try {
          const response = await PromotionsService.getAll();
          const promoCodes = response?.data || response || [];
          set({ promoCodes: Array.isArray(promoCodes) ? promoCodes : [], loading: false });
        } catch (error) {
          console.error('[PromotionsStore] Failed to load promo codes:', error);
          set({ error: error.message, loading: false, promoCodes: [] });
        }
      },

      createPromoCode: async (data) => {
        set({ loading: true, error: null });
        try {
          const response = await PromotionsService.create(data);
          const newPromoCode = response?.data || response;
          set((state) => ({
            promoCodes: [
              newPromoCode,
              ...state.promoCodes.filter((p) => Number(p.id) !== Number(newPromoCode?.id)),
            ],
            loading: false,
          }));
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
          set((state) => ({
            promoCodes: state.promoCodes.map(p => Number(p.id) === Number(id) ? updated : p),
            loading: false,
          }));
          return updated;
        } catch (error) {
          console.error('[PromotionsStore] Failed to update promo code:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      deletePromoCode: async (id) => {
        set({ loading: true, error: null });
        try {
          await PromotionsService.delete(id);
          set((state) => ({
            promoCodes: state.promoCodes.filter(p => Number(p.id) !== Number(id)),
            loading: false,
          }));
        } catch (error) {
          console.error('[PromotionsStore] Failed to delete promo code:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      clearError: () => set({ error: null }),

      reset: () => set({
        promoCodes: [],
        loading: false,
        error: null,
      }),
    }),
    { name: 'PromotionsStore' }
  )
);

export const usePromotionsStore = {
  getState: () => promotionsStore.getState(),
  setState: (state) => promotionsStore.setState(state),
  subscribe: (listener) => promotionsStore.subscribe(listener),
};
