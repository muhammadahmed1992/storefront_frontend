/**
 * stores/superAdminStore.js
 * Super Admin state management - tenants and features
 */
import { createStore } from 'zustand/vanilla';
import { devtools } from 'zustand/middleware';
import SuperAdminService from '../services/super-admin.service.js';

export const superAdminStore = createStore(
  devtools(
    (set, get) => ({
      // ─── State ───────────────────────────────────────────────────
      tenants: [],
      selectedTenant: null,
      platformFeatures: [],
      tenantFeatures: [],
      loading: false,
      error: null,

      // ─── Tenant Actions ──────────────────────────────────────────

      loadTenants: async () => {
        set({ loading: true, error: null });
        try {
          const tenants = await SuperAdminService.getAllTenants();
          set({ tenants, loading: false });
        } catch (error) {
          console.error('[SuperAdminStore] Failed to load tenants:', error);
          set({ error: error.message, loading: false });
        }
      },

      selectTenant: async (tenantId) => {
        if (!tenantId) {
          set({ selectedTenant: null, tenantFeatures: [] });
          return;
        }
        
        const tenant = get().tenants.find(t => t.id === tenantId);
        set({ selectedTenant: tenant || null, loading: true });
        
        if (tenant) {
          try {
            await get().loadTenantFeatures(tenantId);
          } catch (error) {
            console.error('[SuperAdminStore] Failed to load tenant features on select:', error);
          }
        }
        set({ loading: false });
      },

      createTenant: async (tenantData) => {
        set({ loading: true, error: null });
        try {
          const newTenant = await SuperAdminService.createTenant(tenantData);
          set((state) => ({
            tenants: [newTenant, ...state.tenants],
            loading: false,
          }));
          return newTenant;
        } catch (error) {
          console.error('[SuperAdminStore] Failed to create tenant:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      updateTenant: async (tenantId, updates) => {
        set({ loading: true, error: null });
        try {
          const updated = await SuperAdminService.updateTenant(tenantId, updates);
          set((state) => ({
            tenants: state.tenants.map(t => t.id === tenantId ? updated : t),
            selectedTenant: state.selectedTenant?.id === tenantId ? updated : state.selectedTenant,
            loading: false,
          }));
          return updated;
        } catch (error) {
          console.error('[SuperAdminStore] Failed to update tenant:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      deleteTenant: async (tenantId) => {
        set({ loading: true, error: null });
        try {
          await SuperAdminService.deleteTenant(tenantId);
          set((state) => ({
            tenants: state.tenants.filter(t => t.id !== tenantId),
            selectedTenant: state.selectedTenant?.id === tenantId ? null : state.selectedTenant,
            loading: false,
          }));
        } catch (error) {
          console.error('[SuperAdminStore] Failed to delete tenant:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      // ─── Platform Features Actions ───────────────────────────────

      loadPlatformFeatures: async () => {
        set({ loading: true, error: null });
        try {
          const features = await SuperAdminService.getAllFeatures();
          set({ platformFeatures: features, loading: false });
        } catch (error) {
          console.error('[SuperAdminStore] Failed to load platform features:', error);
          set({ error: error.message, loading: false });
        }
      },

      // ─── Tenant Features Actions ─────────────────────────────────

      loadTenantFeatures: async (tenantId) => {
        set({ loading: true, error: null });
        try {
          const features = await SuperAdminService.getTenantFeatures(tenantId);
          set({ tenantFeatures: features, loading: false });
        } catch (error) {
          console.error('[SuperAdminStore] Failed to load tenant features:', error);
          set({ error: error.message, loading: false });
        }
      },

      updateTenantFeatures: async (tenantId, features) => {
        set({ loading: true, error: null });
        try {
          const updated = await SuperAdminService.updateTenantFeatures(tenantId, features);
          set({ tenantFeatures: updated, loading: false });
          return updated;
        } catch (error) {
          console.error('[SuperAdminStore] Failed to update tenant features:', error);
          set({ error: error.message, loading: false });
          throw error;
        }
      },

      // ─── Utility Actions ─────────────────────────────────────────

      clearError: () => set({ error: null }),

      reset: () => set({
        tenants: [],
        selectedTenant: null,
        platformFeatures: [],
        tenantFeatures: [],
        loading: false,
        error: null,
      }),
    }),
    { name: 'SuperAdminStore' }
  )
);

export const useSuperAdminStore = {
  getState: () => superAdminStore.getState(),
  setState: (state) => superAdminStore.setState(state),
  subscribe: (listener) => superAdminStore.subscribe(listener),
};
