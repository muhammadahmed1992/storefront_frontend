/**
 * Admin Store - Main admin panel state
 * Manages: active tab, UI state, loading states
 */
import { createStore } from 'zustand/vanilla';
import { devtools } from 'zustand/middleware';

export const adminStore = createStore(
  devtools(
    (set, get) => ({
      // ─── State ───────────────────────────────────────────────────
      activeTab: 'dashboard',
      sidebarOpen: true,
      drawerOpen: false,
      drawerContent: null,
      modalOpen: false,
      modalContent: null,

      // ─── Actions ─────────────────────────────────────────────────
      
      /**
       * Set the active tab
       * @param {string} tab - Tab key (dashboard, orders, products, etc.)
       */
      setActiveTab: (tab) => {
        set({ activeTab: tab }, false, 'setActiveTab');
      },

      /**
       * Toggle sidebar visibility (mobile)
       */
      toggleSidebar: () => {
        set((state) => ({ sidebarOpen: !state.sidebarOpen }), false, 'toggleSidebar');
      },

      /**
       * Open drawer with content
       * @param {object} content - Drawer content { title, body, footer }
       */
      openDrawer: (content) => {
        set({ drawerOpen: true, drawerContent: content }, false, 'openDrawer');
      },

      /**
       * Close drawer
       */
      closeDrawer: () => {
        set({ drawerOpen: false, drawerContent: null }, false, 'closeDrawer');
      },

      /**
       * Open modal with content
       * @param {object} content - Modal content { title, body, footer }
       */
      openModal: (content) => {
        set({ modalOpen: true, modalContent: content }, false, 'openModal');
      },

      /**
       * Close modal
       */
      closeModal: () => {
        set({ modalOpen: false, modalContent: null }, false, 'closeModal');
      },

      /**
       * Reset admin state (logout, etc.)
       */
      reset: () => {
        set({
          activeTab: 'dashboard',
          sidebarOpen: true,
          drawerOpen: false,
          drawerContent: null,
          modalOpen: false,
          modalContent: null,
        }, false, 'reset');
      },
    }),
    { name: 'AdminStore' }
  )
);

// Export a hook-like interface for compatibility
export const useAdminStore = {
  getState: () => adminStore.getState(),
  setState: (state) => adminStore.setState(state),
  subscribe: (listener) => adminStore.subscribe(listener),
};
