/**
 * Catalog Store - Categories and Brands management
 */
import { createStore } from 'zustand/vanilla';
import { devtools } from 'zustand/middleware';
import { api } from '../components/api.js';
import { normalizeList } from '../views/admin/utils/helpers.js';

export const catalogStore = createStore(
  devtools(
    (set, get) => ({
      // ─── State ───────────────────────────────────────────────────
      categories: [],
      brands: [],
      categoryStatusFilter: 'active',
      brandStatusFilter: 'active',
      loading: {
        categories: false,
        brands: false,
      },
      error: null,
      lastFetch: {
        categories: null,
        brands: null,
      },

      // ─── Categories Actions ──────────────────────────────────────

      /**
       * Load all categories
       * @param {boolean} force - Force refresh
       */
      loadCategories: async (force = false, status) => {
        console.log('[CatalogStore] loadCategories called, force:', force);
        const filter = status ?? get().categoryStatusFilter ?? 'active';
        const { lastFetch, loading } = get();
        
        if (loading.categories) {
          console.log('[CatalogStore] Already loading categories, skipping');
          return;
        }

        const now = Date.now();
        if (!force && lastFetch.categories && (now - lastFetch.categories) < 30000 && filter === get().categoryStatusFilter) {
          console.log('[CatalogStore] Using cached categories (age:', now - lastFetch.categories, 'ms)');
          return;
        }

        console.log('[CatalogStore] Fetching categories from API...');
        set((state) => ({
          loading: { ...state.loading, categories: true },
          error: null,
          categoryStatusFilter: filter,
        }), false, 'loadCategories/start');

        try {
          const response = await api.categories.getAll({ status: filter });
          console.log('[CatalogStore] API response:', response);
          const categories = normalizeList(response);
          console.log('[CatalogStore] Normalized categories:', categories);
          
          set((state) => ({
            categories,
            loading: { ...state.loading, categories: false },
            lastFetch: { ...state.lastFetch, categories: Date.now() },
          }), false, 'loadCategories/success');
          
          console.log('[CatalogStore] Categories loaded successfully:', categories.length);
        } catch (error) {
          console.error('[CatalogStore] Error loading categories:', error);
          set((state) => ({
            error: error.message || 'Failed to load categories',
            loading: { ...state.loading, categories: false },
          }), false, 'loadCategories/error');
        }
      },

      setCategoryStatusFilter: async (status) => {
        await get().loadCategories(true, status);
      },

      /**
       * Add a new category
       */
      addCategory: async (category) => {
        try {
          const response = await api.categories.create(category);
          const newCategory = response.data || response;
          await get().loadCategories(true);
          return newCategory;
        } catch (error) {
          set({ error: error.message || 'Failed to add category' }, false, 'addCategory/error');
          throw error;
        }
      },

      /**
       * Update a category
       */
      updateCategory: async (categoryId, updates) => {
        try {
          const response = await api.categories.update(categoryId, updates);
          const updatedCategory = response.data || response;
          await get().loadCategories(true);
          return updatedCategory;
        } catch (error) {
          set({ error: error.message || 'Failed to update category' }, false, 'updateCategory/error');
          throw error;
        }
      },

      /**
       * Delete a category
       */
      deleteCategory: async (categoryId) => {
        try {
          await api.categories.archive(categoryId);
          await get().loadCategories(true);
          return true;
        } catch (error) {
          set({ error: error.message || 'Failed to archive category' }, false, 'deleteCategory/error');
          throw error;
        }
      },

      restoreCategory: async (categoryId) => {
        try {
          const restored = await api.categories.restore(categoryId);
          await get().loadCategories(true);
          return restored;
        } catch (error) {
          set({ error: error.message || 'Failed to restore category' }, false, 'restoreCategory/error');
          throw error;
        }
      },

      // ─── Brands Actions ──────────────────────────────────────────

      /**
       * Load all brands
       * @param {boolean} force - Force refresh
       */
      loadBrands: async (force = false, status) => {
        console.log('[CatalogStore] loadBrands called, force:', force);
        const filter = status ?? get().brandStatusFilter ?? 'active';
        const { lastFetch, loading } = get();
        
        if (loading.brands) {
          console.log('[CatalogStore] Already loading brands, skipping');
          return;
        }

        const now = Date.now();
        if (!force && lastFetch.brands && (now - lastFetch.brands) < 30000 && filter === get().brandStatusFilter) {
          console.log('[CatalogStore] Using cached brands (age:', now - lastFetch.brands, 'ms)');
          return;
        }

        console.log('[CatalogStore] Fetching brands from API...');
        set((state) => ({
          loading: { ...state.loading, brands: true },
          error: null,
          brandStatusFilter: filter,
        }), false, 'loadBrands/start');

        try {
          const response = await api.brands.getAll({ status: filter });
          console.log('[CatalogStore] API response:', response);
          const brands = normalizeList(response);
          console.log('[CatalogStore] Normalized brands:', brands);
          
          set((state) => ({
            brands,
            loading: { ...state.loading, brands: false },
            lastFetch: { ...state.lastFetch, brands: Date.now() },
          }), false, 'loadBrands/success');
          
          console.log('[CatalogStore] Brands loaded successfully:', brands.length);
        } catch (error) {
          console.error('[CatalogStore] Error loading brands:', error);
          set((state) => ({
            error: error.message || 'Failed to load brands',
            loading: { ...state.loading, brands: false },
          }), false, 'loadBrands/error');
        }
      },

      setBrandStatusFilter: async (status) => {
        await get().loadBrands(true, status);
      },

      /**
       * Add a new brand
       */
      addBrand: async (brand) => {
        try {
          const response = await api.brands.create(brand);
          const newBrand = response.data || response;
          await get().loadBrands(true);
          return newBrand;
        } catch (error) {
          set({ error: error.message || 'Failed to add brand' }, false, 'addBrand/error');
          throw error;
        }
      },

      /**
       * Update a brand
       */
      updateBrand: async (brandId, updates) => {
        try {
          const response = await api.brands.update(brandId, updates);
          const updatedBrand = response.data || response;
          await get().loadBrands(true);
          return updatedBrand;
        } catch (error) {
          set({ error: error.message || 'Failed to update brand' }, false, 'updateBrand/error');
          throw error;
        }
      },

      /**
       * Delete a brand
       */
      deleteBrand: async (brandId) => {
        try {
          await api.brands.archive(brandId);
          await get().loadBrands(true);
          return true;
        } catch (error) {
          set({ error: error.message || 'Failed to archive brand' }, false, 'deleteBrand/error');
          throw error;
        }
      },

      restoreBrand: async (brandId) => {
        try {
          const restored = await api.brands.restore(brandId);
          await get().loadBrands(true);
          return restored;
        } catch (error) {
          set({ error: error.message || 'Failed to restore brand' }, false, 'restoreBrand/error');
          throw error;
        }
      },

      // ─── Utility Actions ─────────────────────────────────────────

      /**
       * Clear error message
       */
      clearError: () => {
        set({ error: null }, false, 'clearError');
      },

      /**
       * Reset catalog store
       */
      reset: () => {
        set({
          categories: [],
          brands: [],
          categoryStatusFilter: 'active',
          brandStatusFilter: 'active',
          loading: {
            categories: false,
            brands: false,
          },
          error: null,
          lastFetch: {
            categories: null,
            brands: null,
          },
        }, false, 'reset');
      },
    }),
    { name: 'CatalogStore' }
  )
);

// Export wrapper for vanilla store
export const useCatalogStore = {
  getState: () => catalogStore.getState(),
  setState: (state) => catalogStore.setState(state),
  subscribe: (listener) => catalogStore.subscribe(listener),
};
