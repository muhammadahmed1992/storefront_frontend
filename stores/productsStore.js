/**
 * Products Store - Product management state
 * Manages: products list, filters, selected product, loading states
 */
import { createStore } from 'zustand/vanilla';
import { devtools, persist } from 'zustand/middleware';
import { api } from '../components/api.js';
import { normalizeList } from '../views/admin/utils/helpers.js';

export const productsStore = createStore(
  devtools(
    persist(
      (set, get) => ({
        // ─── State ───────────────────────────────────────────────────
        products: [],
        selectedProduct: null,
        filters: {
          category: 'all',
          brand: 'all',
          search: '',
          status: 'all', // active, inactive, all
        },
        loading: false,
        error: null,
        lastFetch: null,

        // ─── Actions ─────────────────────────────────────────────────

        /**
         * Load all products from API
         * @param {boolean} force - Force refresh even if recently fetched
         */
        loadProducts: async (force = false) => {
          const { lastFetch, loading } = get();

          if (loading) {
            console.log('[ProductsStore] Already loading, skipping');
            return;
          }

          const now = Date.now();
          if (!force && lastFetch && (now - lastFetch) < 30000) {
            console.log('[ProductsStore] Using cached products');
            return;
          }

          console.log('[ProductsStore] Fetching products from API...');
          set({ loading: true, error: null }, false, 'loadProducts/start');

          try {
            // Admin needs all products (active + inactive), not the storefront default filter
            const response = await api.products.getAll({
              pageSize: 500,
              isActive: null,
            });
            const products = normalizeList(response);
            console.log('[ProductsStore] Loaded products:', products.length);

            set({
              products,
              loading: false,
              lastFetch: Date.now(),
            }, false, 'loadProducts/success');
          } catch (error) {
            console.error('[ProductsStore] Failed to load products:', error);
            set({
              error: error.message || 'Failed to load products',
              loading: false,
            }, false, 'loadProducts/error');
          }
        },

        /**
         * Select a product by ID
         * @param {number} productId - Product ID
         */
        selectProduct: (productId) => {
          const { products } = get();
          const product = products.find(p => Number(p.id) === Number(productId));
          set({ selectedProduct: product || null }, false, 'selectProduct');
        },

        /**
         * Clear selected product
         */
        clearSelection: () => {
          set({ selectedProduct: null }, false, 'clearSelection');
        },

        /**
         * Add a new product
         * @param {object} product - Product data
         */
        addProduct: async (product) => {
          try {
            const response = await api.products.create(product);
            const newProduct = response.data || response;

            set((state) => ({
              products: [...state.products, newProduct],
            }), false, 'addProduct');

            return newProduct;
          } catch (error) {
            set({ error: error.message || 'Failed to add product' }, false, 'addProduct/error');
            throw error;
          }
        },

        /**
         * Update an existing product
         * @param {number} productId - Product ID
         * @param {object} updates - Product updates
         */
        updateProduct: async (productId, updates) => {
          const { products, selectedProduct } = get();

          try {
            const response = await api.products.update(productId, updates);
            const updatedProduct = response.data || response;

            // Update products list
            const updatedProducts = products.map(p =>
              Number(p.id) === Number(productId)
                ? { ...p, ...updatedProduct }
                : p
            );

            // Update selected product if it's the one being updated
            const updatedSelected = selectedProduct && Number(selectedProduct.id) === Number(productId)
              ? { ...selectedProduct, ...updatedProduct }
              : selectedProduct;

            set({
              products: updatedProducts,
              selectedProduct: updatedSelected,
            }, false, 'updateProduct');

            return updatedProduct;
          } catch (error) {
            set({ error: error.message || 'Failed to update product' }, false, 'updateProduct/error');
            throw error;
          }
        },

        /**
         * Delete a product
         * @param {number} productId - Product ID
         */
        deleteProduct: async (productId) => {
          const { products, selectedProduct } = get();

          try {
            await api.products.delete(productId);

            // Remove from products list
            const updatedProducts = products.filter(p => Number(p.id) !== Number(productId));

            // Clear selection if deleted product was selected
            const updatedSelected = selectedProduct && Number(selectedProduct.id) === Number(productId)
              ? null
              : selectedProduct;

            set({
              products: updatedProducts,
              selectedProduct: updatedSelected,
            }, false, 'deleteProduct');

            return true;
          } catch (error) {
            set({ error: error.message || 'Failed to delete product' }, false, 'deleteProduct/error');
            throw error;
          }
        },

        /**
         * Set filters
         * @param {object} filters - Filter object
         */
        setFilters: (filters) => {
          set((state) => ({
            filters: { ...state.filters, ...filters },
          }), false, 'setFilters');
        },

        /**
         * Reset filters to default
         */
        resetFilters: () => {
          set({
            filters: {
              category: 'all',
              brand: 'all',
              search: '',
              status: 'all',
            },
          }, false, 'resetFilters');
        },

        /**
         * Get filtered products based on current filters
         * @returns {Array} Filtered products
         */
        getFilteredProducts: () => {
          const { products, filters } = get();
          
          return products.filter(product => {
            // Category filter
            if (filters.category !== 'all' && Number(product.categoryId) !== Number(filters.category)) {
              return false;
            }

            // Brand filter
            if (filters.brand !== 'all' && Number(product.brandId) !== Number(filters.brand)) {
              return false;
            }

            // Status filter
            if (filters.status !== 'all') {
              const isActive = product.isActive || product.is_active;
              if (filters.status === 'active' && !isActive) return false;
              if (filters.status === 'inactive' && isActive) return false;
            }

            // Search filter (name, SKU, description)
            if (filters.search) {
              const search = filters.search.toLowerCase();
              const matchesName = product.name?.toLowerCase().includes(search);
              const matchesSku = product.sku?.toLowerCase().includes(search);
              const matchesDescription = product.description?.toLowerCase().includes(search);
              
              if (!matchesName && !matchesSku && !matchesDescription) {
                return false;
              }
            }

            return true;
          });
        },

        /**
         * Clear error message
         */
        clearError: () => {
          set({ error: null }, false, 'clearError');
        },

        /**
         * Reset products store
         */
        reset: () => {
          set({
            products: [],
            selectedProduct: null,
            filters: {
              category: 'all',
              brand: 'all',
              search: '',
              status: 'all',
            },
            loading: false,
            error: null,
            lastFetch: null,
          }, false, 'reset');
        },
      }),
      {
        name: 'products-storage',
        partialize: (state) => ({
          filters: state.filters,
        }),
      }
    ),
    { name: 'ProductsStore' }
  )
);

// Export a hook-like interface for compatibility
export const useProductsStore = {
  getState: () => productsStore.getState(),
  setState: (state) => productsStore.setState(state),
  subscribe: (listener) => productsStore.subscribe(listener),
};
