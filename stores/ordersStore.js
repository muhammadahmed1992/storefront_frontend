/**
 * Orders Store - Order management state
 * Manages: orders list, filters, selected order, loading states
 */
import { createStore } from 'zustand/vanilla';
import { devtools, persist } from 'zustand/middleware';
import { api } from '../components/api.js';
import { normalizeList } from '../views/admin/utils/helpers.js';
import { ORDER_STATUS_VALUE_TO_ID } from '../utils/order-lifecycle.js';

export const ordersStore = createStore(
  devtools(
    persist(
      (set, get) => ({
        // ─── State ───────────────────────────────────────────────────
        orders: [],
        financialStats: null,
        selectedOrder: null,
        filters: {
          status: 'all',
          search: '',
        },
        loading: false,
        statsLoading: false,
        error: null,
        lastFetch: null,
        statsLastFetch: null,
        statsInflight: null,

        // ─── Actions ─────────────────────────────────────────────────

        /**
         * Load derived financial stats (completed orders only)
         * @param {boolean} force - Force refresh
         */
        loadFinancialStats: async (force = false) => {
          const { financialStats, statsLastFetch, statsInflight } = get();

          if (statsInflight && !force) {
            return statsInflight;
          }

          const now = Date.now();
          if (!force && financialStats && statsLastFetch && (now - statsLastFetch) < 30000) {
            return financialStats;
          }

          const promise = (async () => {
            set({ statsLoading: true }, false, 'loadFinancialStats/start');

            try {
              const stats = await api.orders.stats();
              set({
                financialStats: stats,
                statsLastFetch: Date.now(),
                statsLoading: false,
                statsInflight: null,
              }, false, 'loadFinancialStats/success');
              return stats;
            } catch (error) {
              set({
                error: error.message || 'Failed to load financial stats',
                statsLoading: false,
                statsInflight: null,
              }, false, 'loadFinancialStats/error');
              throw error;
            }
          })();

          set({ statsInflight: promise }, false, 'loadFinancialStats/inflight');
          return promise;
        },

        /**
         * Load all orders from API
         * @param {boolean} force - Force refresh even if recently fetched
         */
        loadOrders: async (force = false) => {
          const { lastFetch, loading } = get();
          
          if (loading) return;

          const now = Date.now();
          if (!force && lastFetch && (now - lastFetch) < 30000) {
            return;
          }

          set({ loading: true, error: null }, false, 'loadOrders/start');

          try {
            const response = await api.orders.list({ page: 1, pageSize: 100 });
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
         * @param {number} statusId - New status ID
         */
        updateOrderStatus: async (orderId, statusId) => {
          const { orders } = get();
          const targetId = Number(orderId);

          try {
            const updated = await api.orders.updateStatus(orderId, statusId);
            const updatedOrders = orders.map((o) => {
              const oid = Number(o.id ?? o.orderId);
              if (oid !== targetId) return o;
              return {
                ...o,
                ...updated,
                id: updated?.id ?? o.id ?? updated?.orderId ?? o.orderId,
                orderId: updated?.orderId ?? updated?.id ?? o.orderId ?? o.id,
                status_id: updated?.status_id ?? updated?.statusId ?? statusId,
                statusId: updated?.statusId ?? updated?.status_id ?? statusId,
                status: updated?.status ?? updated?.status_label ?? o.status,
              };
            });

            set({ orders: updatedOrders }, false, 'updateOrderStatus');
            await get().loadFinancialStats(true);

            return true;
          } catch (error) {
            set({ error: error.message || 'Failed to update order status' }, false, 'updateOrderStatus/error');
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
              status: 'all',
              search: '',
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
            if (filters.status !== 'all') {
              const statusId = Number(order.status_id || order.statusId || 1);
              const filterStatusId = ORDER_STATUS_VALUE_TO_ID[filters.status];
              if (filterStatusId && statusId !== filterStatusId) {
                return false;
              }
            }

            // Search filter (order number, customer name)
            if (filters.search) {
              const search = filters.search.toLowerCase();
              const matchesOrderNumber = String(order.order_number || order.orderId || '').toLowerCase().includes(search);
              const matchesCustomer = String(order.customer_name || order.customerName || '').toLowerCase().includes(search);
              
              if (!matchesOrderNumber && !matchesCustomer) {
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
         * Reset orders store
         */
        reset: () => {
          set({
            orders: [],
            financialStats: null,
            selectedOrder: null,
            filters: {
              status: 'all',
              search: '',
            },
            loading: false,
            statsLoading: false,
            error: null,
            lastFetch: null,
            statsLastFetch: null,
            statsInflight: null,
          }, false, 'reset');
        },
      }),
      {
        name: 'orders-storage',
        partialize: (state) => ({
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
