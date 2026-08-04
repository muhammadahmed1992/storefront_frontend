/**
 * services/index.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Central barrel export for the Pharmaceris API service layer.
 *
 * Import individual services:
 *   import { ProductsService, CategoriesService } from '../services/index.js';
 *
 * Or the unified api object (same shape as the old components/api.js):
 *   import { api } from '../services/index.js';
 *   const categories = await api.categories.list();
 */

export { default as http, BASE_URL, ApiError } from './http.js';
export { default as ProductsService }      from './products.service.js';
export { default as CategoriesService }    from './categories.service.js';
export { default as BrandsService }        from './brands.service.js';
export { default as OrdersService }        from './orders.service.js';
export { default as UsersService }         from './users.service.js';
export { default as IngredientsService }   from './ingredients.service.js';
export { default as AttributeTypesService } from './attribute-types.service.js';
export { default as AdminService }         from './admin.service.js';
export { default as UploadsService }       from './uploads.service.js';
export { default as AuthService }          from './auth.service.js';
export { default as ReviewsService }       from './reviews.service.js';
export { default as WishlistService }      from './wishlist.service.js';

import ProductsService      from './products.service.js';
import CategoriesService    from './categories.service.js';
import BrandsService        from './brands.service.js';
import OrdersService        from './orders.service.js';
import UsersService         from './users.service.js';
import IngredientsService   from './ingredients.service.js';
import AttributeTypesService from './attribute-types.service.js';
import AdminService         from './admin.service.js';
import UploadsService       from './uploads.service.js';
import AuthService          from './auth.service.js';
import ReviewsService       from './reviews.service.js';
import WishlistService      from './wishlist.service.js';
import { BASE_URL }         from './http.js';

/** Unified API object — mirrors the shape of the legacy components/api.js */
export const api = {
  products:       ProductsService,
  categories:     CategoriesService,
  brands:         BrandsService,
  orders:         OrdersService,
  users:          UsersService,
  ingredients:    IngredientsService,
  attributeTypes: AttributeTypesService,
  admin:          AdminService,
  uploads:        UploadsService,
  auth:           AuthService,
  reviews:        ReviewsService,
  wishlist:       WishlistService,
  BASE_URL,
};
