/**
 * stores/reviewsStore.js
 * Admin reviews list state
 */
import { createStore } from 'zustand/vanilla';
import { devtools } from 'zustand/middleware';
import ReviewsService from '../services/reviews.service.js';

export const reviewsStore = createStore(
  devtools(
    (set, get) => ({
      reviews: [],
      pagination: null,
      loading: false,
      error: null,
      filters: {
        status: '',
        rating: '',
        productId: '',
        search: '',
        page: 1,
        limit: 20,
      },

      loadReviews: async (overrides = {}) => {
        const filters = { ...get().filters, ...overrides };
        set({ loading: true, error: null, filters });

        try {
          const params = {
            page: filters.page,
            limit: filters.limit,
          };
          if (filters.status) params.status = filters.status;
          if (filters.rating) params.rating = Number(filters.rating);
          if (filters.productId) params.productId = Number(filters.productId);
          if (filters.search) params.search = filters.search;

          const { data, pagination } = await ReviewsService.adminList(params);
          set({
            reviews: Array.isArray(data) ? data : [],
            pagination,
            loading: false,
          });
        } catch (error) {
          set({
            error: error.message || 'Failed to load reviews',
            loading: false,
            reviews: [],
          });
        }
      },

      setFilters: (patch) => {
        set((state) => ({
          filters: { ...state.filters, ...patch },
        }));
      },

      updateReviewStatus: async (id, status) => {
        await ReviewsService.adminUpdateStatus(id, status);
        await get().loadReviews({ page: get().filters.page });
      },

      bulkUpdateStatus: async (ids, status) => {
        await ReviewsService.adminBulkUpdateStatus(ids, status);
        await get().loadReviews({ page: get().filters.page });
      },

      deleteReview: async (id) => {
        await ReviewsService.adminDelete(id);
        await get().loadReviews({ page: get().filters.page });
      },

      bulkDelete: async (ids) => {
        await ReviewsService.adminBulkDelete(ids);
        await get().loadReviews({ page: get().filters.page });
      },

      reset: () => {
        set({
          reviews: [],
          pagination: null,
          loading: false,
          error: null,
          filters: {
            status: '',
            rating: '',
            productId: '',
            search: '',
            page: 1,
            limit: 20,
          },
        });
      },
    }),
    { name: 'ReviewsStore' },
  ),
);

export const useReviewsStore = {
  getState: () => reviewsStore.getState(),
  setState: (state) => reviewsStore.setState(state),
  subscribe: (listener) => reviewsStore.subscribe(listener),
};
