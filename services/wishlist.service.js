/**
 * services/wishlist.service.js
 * Authenticated customer wishlist endpoints.
 */
import http, { fetchPaginated } from './http.js';

const WishlistService = {
  /** GET /api/wishlist */
  list(params = {}) {
    return fetchPaginated('/api/wishlist', params);
  },

  /** GET /api/wishlist/count */
  count() {
    return http.get('/api/wishlist/count');
  },

  /** GET /api/wishlist/check/:productId */
  check(productId) {
    return http.get(`/api/wishlist/check/${productId}`);
  },

  /** GET /api/wishlist/product-ids */
  productIds() {
    return http.get('/api/wishlist/product-ids');
  },

  /** POST /api/wishlist */
  add(productId, variantId) {
    const body = { productId: Number(productId) };
    if (variantId != null) body.variantId = Number(variantId);
    return http.post('/api/wishlist', body);
  },

  /** DELETE /api/wishlist/:productId */
  remove(productId) {
    return http.delete(`/api/wishlist/${productId}`);
  },

  /** POST /api/wishlist/toggle */
  toggle(productId, variantId) {
    const body = { productId: Number(productId) };
    if (variantId != null) body.variantId = Number(variantId);
    return http.post('/api/wishlist/toggle', body);
  },
};

export default WishlistService;
