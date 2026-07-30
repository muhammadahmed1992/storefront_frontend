/**
 * components/api.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Backward-compatible re-export layer.
 *
 * All existing views import from this file — they continue to work unchanged.
 * Internally everything now delegates to the Axios-based service layer in
 * /services/*.service.js.
 *
 * New code should import directly from '/services/index.js' instead.
 */

import ProductsService       from '../services/products.service.js';
import CategoriesService     from '../services/categories.service.js';
import BrandsService         from '../services/brands.service.js';
import OrdersService         from '../services/orders.service.js';
import UsersService          from '../services/users.service.js';
import IngredientsService    from '../services/ingredients.service.js';
import AttributeTypesService from '../services/attribute-types.service.js';
import AdminService          from '../services/admin.service.js';
import UploadsService        from '../services/uploads.service.js';
import AuthService           from '../services/auth.service.js';
import ReviewsService        from '../services/reviews.service.js';
import StorefrontService     from '../services/storefront.service.js';
import { getTenantCurrency } from '../utils/tenant-currency.js';
import { BASE_URL }          from '../services/http.js';

/* ── Legacy-shaped objects so old call-sites keep working ─────────────────── */

const products = {
  list:          (f)           => ProductsService.list(f),
  getAll:        (f)           => ProductsService.getAll(f),
  get:           (id)          => ProductsService.get(id),
  create:        (d)           => ProductsService.create(d),
  bulkCreate:    (items)       => ProductsService.bulkCreate(items),
  update:        (id, d)       => ProductsService.update(id, d),
  delete:        (id)          => ProductsService.delete(id),
  archive:       (id)          => ProductsService.archive(id),
  restore:       (id)          => ProductsService.restore(id),
  getVariants:   (pid)         => ProductsService.getVariants(pid),
  addVariant:    (pid, d)      => ProductsService.createVariant(pid, d),
  updateVariant: (pid, vid, d) => ProductsService.updateVariant(pid, vid, d),
  deleteVariant: (pid, vid)    => ProductsService.deleteVariant(pid, vid),
};

const categories = {
  list:    (p)     => CategoriesService.list(p),
  getAll:  (p)     => CategoriesService.getAll(p),
  get:     (id)    => CategoriesService.get(id),
  create:  (d)     => CategoriesService.create(d),
  update:  (id, d) => CategoriesService.update(id, d),
  delete:  (id)    => CategoriesService.delete(id),
  archive: (id)    => CategoriesService.archive(id),
  restore: (id)    => CategoriesService.restore(id),
};

const brands = {
  list:    (p)           => BrandsService.list(p),
  getAll:  (p)           => BrandsService.getAll(p),
  get:     (id)          => BrandsService.get(id),
  create:  (d, opts)    => BrandsService.create(d, opts),
  update:  (id, d, opts) => BrandsService.update(id, d, opts),
  delete:  (id)          => BrandsService.delete(id),
  archive: (id)          => BrandsService.archive(id),
  restore: (id)          => BrandsService.restore(id),
};

const orders = {
  create:       (d)          => OrdersService.create(d),
  preview:      (d)          => OrdersService.preview(d),
  get:          (id)         => OrdersService.get(id),
  list:         (p)          => OrdersService.list(p),
  byUser:       (uid)        => OrdersService.byUser(uid),
  updateStatus: (id, sid)    => OrdersService.updateStatus(id, sid),
  stats:        ()           => OrdersService.stats(),
  delete:       (id)         => OrdersService.delete(id),
};

const users = {
  register: (d)     => UsersService.register(d),
  get:      (id)    => UsersService.get(id),
  byEmail:  (email) => UsersService.byEmail(email),
  update:   (id, d) => UsersService.update(id, d),
  list:     (p)     => UsersService.list(p),
  delete:   (id)    => UsersService.delete(id),
};

const ingredients = {
  list:   ()      => IngredientsService.list(),
  get:    (id)    => IngredientsService.get(id),
  create: (d)     => IngredientsService.create(d),
  update: (id, d) => IngredientsService.update(id, d),
  delete: (id)    => IngredientsService.delete(id),
};

const attributeTypes = {
  list:        (params)        => AttributeTypesService.list(params),
  get:         (id)            => AttributeTypesService.get(id),
  create:      (d)             => AttributeTypesService.create(d),
  update:      (id, d)         => AttributeTypesService.update(id, d),
  delete:      (id)            => AttributeTypesService.delete(id),
  valuesByType:(atid)          => AttributeTypesService.listValues(atid),
  saveValues:  (atid, values)  => AttributeTypesService.saveValues(atid, values),
};

const admin = {
  getNavigation: () => AdminService.getNavigation(),
  saveNavigation: (items) => AdminService.saveNavigation(items),
};

const uploads = {
  uploadImage: (file, opts) => UploadsService.uploadImage(file, opts),
  deleteImage: (relativePath) => UploadsService.deleteImage(relativePath),
};

const auth = {
  login: (email, password) => AuthService.login(email, password),
  register: (d) => AuthService.register(d),
  me: () => AuthService.me(),
  logout: () => AuthService.logout(),
};

const reviews = {
  listByProduct: (productId, p) => ReviewsService.listByProduct(productId, p),
  stats: (productId) => ReviewsService.stats(productId),
  getUserContext: (productId) => ReviewsService.getUserContext(productId),
  create: (d) => ReviewsService.create(d),
  update: (id, d) => ReviewsService.update(id, d),
  delete: (id) => ReviewsService.delete(id),
  adminList: (p) => ReviewsService.adminList(p),
  adminUpdateStatus: (id, status) => ReviewsService.adminUpdateStatus(id, status),
  adminBulkUpdateStatus: (ids, status) => ReviewsService.adminBulkUpdateStatus(ids, status),
  adminDelete: (id) => ReviewsService.adminDelete(id),
  adminBulkDelete: (ids) => ReviewsService.adminBulkDelete(ids),
};

export const api = {
  products, categories, brands, orders, users, ingredients, attributeTypes, admin, uploads, auth, reviews,
  storefront: StorefrontService,
  BASE_URL,
};

/* ─── Cart store (localStorage-based) ─────────────────────────────────────── */
const CART_KEY = 'pharma_cart';
const PROMO_KEY = 'pharma_promo';

function loadCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch { return []; }
}

function loadPromo() {
  try { return JSON.parse(localStorage.getItem(PROMO_KEY)) || null; }
  catch { return null; }
}

function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent('cart:updated', { detail: { items } }));
}

function savePromo(promo) {
  if (promo) localStorage.setItem(PROMO_KEY, JSON.stringify(promo));
  else localStorage.removeItem(PROMO_KEY);
  window.dispatchEvent(new CustomEvent('cart:updated', { detail: { promo } }));
}

function buildPreviewPayload(items, promoCode) {
  return {
    items: items.map((i) => ({
      productId: i.id,
      variantId: i.variantId || undefined,
      quantity: i.quantity,
    })),
    promoCode: promoCode || undefined,
  };
}

function syncCartPricesFromPreview(items, preview) {
  if (!preview?.lineItems?.length) return;
  for (const line of preview.lineItems) {
    const cartItem = items.find(
      (i) =>
        Number(i.id) === Number(line.productId)
        && Number(i.variantId || 0) === Number(line.variantId || 0),
    );
    if (cartItem) {
      cartItem.price = Number(line.unitPrice);
      cartItem.referencePrice = Number(line.referencePrice);
    }
  }
}

export const cartStore = {
  items: loadCart(),
  promo: loadPromo(),
  pricingPreview: null,
  pricingPreviewLoading: false,

  async refreshPricingPreview(promoCode) {
    if (!this.items.length) {
      this.pricingPreview = null;
      return null;
    }

    this.pricingPreviewLoading = true;
    try {
      const code = promoCode !== undefined ? promoCode : this.promo?.code;
      let preview;
      try {
        preview = await OrdersService.preview(buildPreviewPayload(this.items, code));
      } catch (err) {
        if (code && (err.status === 403 || err.status === 400)) {
          this.promo = null;
          savePromo(null);
          preview = await OrdersService.preview(buildPreviewPayload(this.items, undefined));
        } else {
          throw err;
        }
      }
      this.pricingPreview = preview;
      syncCartPricesFromPreview(this.items, preview);
      saveCart(this.items);

      if (preview.discountSource === 'promo' && preview.appliedPromoCode) {
        this.promo = {
          code: preview.appliedPromoCode,
          discountAmount: preview.promoDiscount,
          subtotal: preview.subtotal,
          totalAfterDiscount: preview.total,
        };
        savePromo(this.promo);
      } else if (code && preview.discountSource !== 'promo') {
        this.promo = null;
        savePromo(null);
      }

      window.dispatchEvent(new CustomEvent('cart:pricing-updated', { detail: { preview } }));
      return preview;
    } finally {
      this.pricingPreviewLoading = false;
    }
  },

  add(product, quantity = 1, variant = null) {
    const itemId = variant ? `${product.id}-v${variant.id}` : String(product.id);
    const existing = this.items.find((i) => i.itemId === itemId);

    const unitPrice = Number(
      variant?.finalPrice
      ?? variant?.price
      ?? product?.finalPrice
      ?? product?.price
      ?? 0,
    );
    const referencePrice = Number(
      variant?.price
      ?? variant?.sellingPrice
      ?? product?.referencePrice
      ?? unitPrice,
    );
    const stock = variant?.stockQuantity ?? variant?.stock_quantity ?? product.stockQuantity ?? 99;

    if (existing) {
      existing.quantity = Math.min(existing.quantity + quantity, stock);
    } else {
      this.items.push({
        itemId,
        id: product.id,
        variantId: variant?.id ?? null,
        variantSku: variant?.sku ?? null,
        name: variant?.displayName || product.name,
        sku: variant?.sku ?? product.sku,
        price: unitPrice,
        referencePrice,
        currency: product.currency || getTenantCurrency(),
        image: product.primaryImageUrl || product.image || product.images?.[0]?.imageUrl || null,
        stockQuantity: stock,
        quantity,
      });
    }
    saveCart(this.items);
    this.refreshPricingPreview().catch(() => {});
  },

  remove(itemId) {
    this.items = this.items.filter((i) => i.itemId !== String(itemId) && String(i.id) !== String(itemId));
    saveCart(this.items);
    this.refreshPricingPreview().catch(() => {});
  },

  updateQty(itemId, quantity) {
    const item = this.items.find((i) => i.itemId === String(itemId) || String(i.id) === String(itemId));
    if (!item) return;
    if (quantity <= 0) { this.remove(itemId); return; }
    const stock = item.stockQuantity ?? 99;
    item.quantity = Math.min(quantity, stock);
    saveCart(this.items);
    this.refreshPricingPreview().catch(() => {});
  },

  async applyPromo(code) {
    try {
      const preview = await this.refreshPricingPreview(code);
      return preview;
    } catch (err) {
      this.promo = null;
      savePromo(null);
      throw err;
    }
  },

  clearPromo() {
    this.promo = null;
    savePromo(null);
    this.refreshPricingPreview().catch(() => {});
  },

  clear() {
    this.items = [];
    this.promo = null;
    this.pricingPreview = null;
    saveCart(this.items);
    savePromo(null);
  },

  get count() { return this.items.reduce((s, i) => s + i.quantity, 0); },
  get subtotal() { return Number(this.pricingPreview?.subtotal ?? 0); },
  get campaignDiscount() { return Number(this.pricingPreview?.campaignDiscount ?? 0); },
  get discount() {
    const preview = this.pricingPreview;
    if (!preview) return 0;
    return Number(preview.promoDiscount || preview.campaignDiscount || 0);
  },
  get shipping() { return Number(this.pricingPreview?.shipping ?? 0); },
  get total() { return Number(this.pricingPreview?.total ?? 0); },
  get isEmpty() { return this.items.length === 0; },
};

/* ─── Wishlist store (localStorage-based) ─────────────────────────────────── */
export const wishStore = {
  ids: new Set(JSON.parse(localStorage.getItem('pharma_wish')) || []),

  toggle(id) {
    this.ids.has(id) ? this.ids.delete(id) : this.ids.add(id);
    localStorage.setItem('pharma_wish', JSON.stringify([...this.ids]));
    window.dispatchEvent(new CustomEvent('wish:updated', { detail: { ids: [...this.ids] } }));
  },

  has(id) { return this.ids.has(id); },
};
