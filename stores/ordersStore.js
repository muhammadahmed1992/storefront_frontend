/**
 * Orders Store - Order management state
 * Manages: orders list, filters, selected order, loading states
 */
import { createStore } from 'zustand/vanilla';
import { devtools, persist } from 'zustand/middleware';
import { api } from '../components/api.js';
import { normalizeList } from '../views/admin/utils/helpers.js';

export const ordersStore = createStore(
  devtools(
    persist(
      (set, get) => ({
        // ─── State ───────────────────────────────────────────────────
        orders: [],
        selectedOrder: null,
        filters: {
          status: 'all',
          search: '',
          dateFrom: '',
          dateTo: '',
        },
        loading: false,
        error: null,
        lastFetch: null,

        // ─── Actions ─────────────────────────────────────────────────

        /**
         * Load all orders from API
         * @param {boolean} force - Force refresh even if recently fetched
         */
        loadOrders: async (force = false) => {
          const { lastFetch, loading } = get();
          
          // Skip if already loading
          if (loading) return;

          // Skip if fetched recently (within 30 seconds) unless forced
          const now = Date.now();
          if (!force && lastFetch && (now - lastFetch) < 30000) {
            return;
          }

          set({ loading: true, error: null }, false, 'loadOrders/start');

          try {
            const response = await api.orders.getAll();
            const orders = normalizeList(response);
            
            set({
              orders,
              loading: false,
              lastFetch: Date.now(),
            }, false, 'loadOrders/success');
          } catch (error) {
            set({
              error: error.message || 'Failed to load orders',
              loading: false,
            }, false, 'loadOrders/error');
          }
        },

        /**
         * Select an order by ID
         * @param {number} orderId - Order ID
         */
        selectOrder: (orderId) => {
          const { orders } = get();
          const order = orders.find(o => Number(o.id) === Number(orderId));
          set({ selectedOrder: order || null }, false, 'selectOrder');
        },

        /**
         * Clear selected order
         */
        clearSelection: () => {
          set({ selectedOrder: null }, false, 'clearSelection');
        },

        /**
         * Update order status
         * @param {number} orderId - Order ID
         * @param {string} status - New status
         */
        updateOrderStatus: async (orderId, status) => {
          const { orders, selectedOrder } = get();

          try {
            await api.orders.updateStatus(orderId, { status });

            // Update orders list
            const updatedOrders = orders.map(o =>
              Number(o.id) === Number(orderId)
                ? { ...o, status }
                : o
            );

            // Update selected order if it's the one being updated
            const updatedSelected = selectedOrder && Number(selectedOrder.id) === Number(orderId)
              ? { ...selectedOrder, status }
              : selectedOrder;

            set({
              orders: updatedOrders,
              selectedOrder: updatedSelected,
            }, false, 'updateOrderStatus');

            return true;
          } catch (error) {
            set({ error: error.message || 'Failed to update order status' }, false, 'updateOrderStatus/error');
            return false;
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
              status: 'all',
              search: '',
              dateFrom: '',
              dateTo: '',
            },
          }, false, 'resetFilters');
        },

        /**
         * Get filtered orders based on current filters
         * @returns {Array} Filtered orders
         */
        getFilteredOrders: () => {
          const { orders, filters } = get();
          
          return orders.filter(order => {
            // Status filter
            if (filters.status !== 'all' && order.status !== filters.status) {
              return false;
            }

            // Search filter (customer name, order ID)
            if (filters.search) {
              const search = filters.search.toLowerCase();
              const matchesId = String(order.id).includes(search);
              const matchesCustomer = order.customerName?.toLowerCase().includes(search);
              const matchesEmail = order.customerEmail?.toLowerCase().includes(search);
              
              if (!matchesId && !matchesCustomer && !matchesEmail) {
                return false;
              }
            }

            // Date filters
            if (filters.dateFrom) {
              const orderDate = new Date(order.createdAt);
              const fromDate = new Date(filters.dateFrom);
              if (orderDate < fromDate) return false;
            }

            if (filters.dateTo) {
              const orderDate = new Date(order.createdAt);
              const toDate = new Date(filters.dateTo);
              if (orderDate > toDate) return false;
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
         * Reset orders store
         */
        reset: () => {
          set({
            orders: [],
            selectedOrder: null,
            filters: {
              status: 'all',
              search: '',
              dateFrom: '',
              dateTo: '',
            },
            loading: false,
            error: null,
            lastFetch: null,
          }, false, 'reset');
        },
      }),
      {
        name: 'orders-storage',
        partialize: (state) => ({
          // Only persist filters, not the actual orders data
          filters: state.filters,
        }),
      }
    ),
    { name: 'OrdersStore' }
  )
);

// Export a hook-like interface for compatibility
export const useOrdersStore = {
  getState: () => ordersStore.getState(),
  setState: (state) => ordersStore.setState(state),
  subscribe: (listener) => ordersStore.subscribe(listener),
};
