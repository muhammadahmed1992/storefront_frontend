/**
 * stores/wishlistStore.js
 * Customer wishlist state — server-backed, optimistic toggles.
 */
import { createStore } from 'zustand/vanilla';
import { devtools } from 'zustand/middleware';
import WishlistService from '../services/wishlist.service.js';

export const wishlistStore = createStore(
  devtools(
    (set, get) => ({
      productIds: [],
      count: 0,
      items: [],
      pagination: null,
      loading: false,
      syncing: false,
      error: null,

      isWishlisted: (productId) => {
        const id = Number(productId);
        return get().productIds.includes(id);
      },

      /** Load product IDs + count for header/cards (lightweight). */
      syncIds: async () => {
        set({ syncing: true, error: null });
        try {
          const [idsResult, countResult] = await Promise.all([
            WishlistService.productIds(),
            WishlistService.count(),
          ]);
          const productIds = Array.isArray(idsResult?.productIds)
            ? idsResult.productIds.map(Number)
            : [];
          set({
            productIds,
            count: Number(countResult?.count ?? productIds.length),
            syncing: false,
          });
          window.dispatchEvent(new CustomEvent('wishlist:updated', {
            detail: { count: get().count, productIds: get().productIds },
          }));
        } catch (error) {
          set({
            syncing: false,
            error: error.message || 'Failed to load wishlist',
            productIds: [],
            count: 0,
          });
        }
      },

      loadWishlist: async (overrides = {}) => {
        const page = overrides.page ?? 1;
        const limit = overrides.limit ?? 20;
        set({ loading: true, error: null });

        try {
          const { data, pagination } = await WishlistService.list({ page, limit });
          const items = Array.isArray(data) ? data : [];
          const productIds = items.map((item) => Number(item.productId));
          set({
            items,
            pagination,
            productIds,
            count: pagination?.total ?? items.length,
            loading: false,
          });
          window.dispatchEvent(new CustomEvent('wishlist:updated', {
            detail: { count: get().count, productIds: get().productIds },
          }));
        } catch (error) {
          set({
            loading: false,
            error: error.message || 'Failed to load wishlist',
            items: [],
          });
        }
      },

      toggle: async (productId, variantId) => {
        const id = Number(productId);
        const wasWishlisted = get().isWishlisted(id);
        const prevIds = [...get().productIds];
        const prevCount = get().count;

        const nextIds = wasWishlisted
          ? prevIds.filter((x) => x !== id)
          : [...prevIds, id];
        const nextCount = Math.max(0, prevCount + (wasWishlisted ? -1 : 1));

        set({ productIds: nextIds, count: nextCount, error: null });
        window.dispatchEvent(new CustomEvent('wishlist:updated', {
          detail: { count: nextCount, productIds: nextIds },
        }));

        try {
          const result = await WishlistService.toggle(id, variantId);
          const inWishlist = !!result?.inWishlist;
          const syncedIds = inWishlist
            ? [...new Set([...get().productIds, id])]
            : get().productIds.filter((x) => x !== id);
          set({
            productIds: syncedIds,
            count: inWishlist
              ? Math.max(get().count, syncedIds.length)
              : Math.max(0, get().count - (wasWishlisted && !inWishlist ? 1 : 0)),
          });
          window.dispatchEvent(new CustomEvent('wishlist:updated', {
            detail: { count: get().count, productIds: get().productIds },
          }));
          return inWishlist;
        } catch (error) {
          set({ productIds: prevIds, count: prevCount, error: error.message });
          window.dispatchEvent(new CustomEvent('wishlist:updated', {
            detail: { count: prevCount, productIds: prevIds },
          }));
          throw error;
        }
      },

      remove: async (productId) => {
        const id = Number(productId);
        const prevIds = [...get().productIds];
        const prevCount = get().count;
        const prevItems = [...get().items];

        set({
          productIds: prevIds.filter((x) => x !== id),
          count: Math.max(0, prevCount - 1),
          items: prevItems.filter((item) => Number(item.productId) !== id),
        });
        window.dispatchEvent(new CustomEvent('wishlist:updated', {
          detail: { count: get().count, productIds: get().productIds },
        }));

        try {
          await WishlistService.remove(id);
          return true;
        } catch (error) {
          set({ productIds: prevIds, count: prevCount, items: prevItems, error: error.message });
          window.dispatchEvent(new CustomEvent('wishlist:updated', {
            detail: { count: prevCount, productIds: prevIds },
          }));
          throw error;
        }
      },

      reset: () => {
        set({
          productIds: [],
          count: 0,
          items: [],
          pagination: null,
          loading: false,
          syncing: false,
          error: null,
        });
        window.dispatchEvent(new CustomEvent('wishlist:updated', {
          detail: { count: 0, productIds: [] },
        }));
      },
    }),
    { name: 'WishlistStore' },
  ),
);

export const useWishlistStore = {
  getState: () => wishlistStore.getState(),
  setState: (state) => wishlistStore.setState(state),
  subscribe: (listener) => wishlistStore.subscribe(listener),
};
