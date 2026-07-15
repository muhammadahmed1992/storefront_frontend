/**
 * Storefront mega-menu category tree.
 */
import { buildUrl } from './spa-router.js';
import { navCacheKey } from '../utils/storefront-catalog.js';

export const SPA = {
  home: () => buildUrl('home'),
  products: (params = {}) => buildUrl('products', params),
  category: (slug, params = {}) => buildUrl('category', { category: slug, ...params }),
  brand: (slug) => buildUrl('brands', { brand: slug }),
  product: (params = {}) => buildUrl('product', params),
};

export const ADMIN_NAV_STORAGE_KEY = 'admin_nav_menu';
let adminMenuMemory = null;

export function setAdminMenuConfig(items) {
  adminMenuMemory = Array.isArray(items) && items.length ? items : null;
}

function mapNavItems(raw) {
  if (!Array.isArray(raw) || !raw.length) return null;

  if (raw[0]?.brand_id !== undefined) {
    const active = raw
      .filter((e) => e.show_in_nav)
      .sort((a, b) => (a.nav_order ?? 99) - (b.nav_order ?? 99));
    if (!active.length) return null;
    const brandSlug = (e) => e.brand_slug || String(e.brand_id);
    return active.map((e) => ({
      id: `brand-${e.brand_id}`,
      brand_id: e.brand_id,
      label: e.label || 'Brand',
      tagline: e.tagline || '',
      icon: e.icon || '🏷️',
      thumbnailUrl: e.thumbnailUrl || e.thumbnail_url || e.logoUrl || e.logo_url || '',
      featured: e.featured || { label: `Shop all ${e.label || ''}`, href: `/brands/${brandSlug(e)}` },
      groups: (e.groups || []).map((g) => ({
        title: g.title || 'Group',
        links: (g.links || []).map((l) => ({
          label: l.label || '',
          href: l.href || '/products',
          thumbnailUrl: l.thumbnailUrl || l.thumbnail_url || l.imageUrl || l.image_url || '',
          itemCount: l.itemCount ?? l.item_count ?? null,
        })),
      })),
    }));
  }

  return raw.map((e) => ({
    ...e,
    featured: e.featured || { label: `Shop all ${e.label || ''}`, href: e.href || '/products' },
    groups: (e.groups || []).map((g) => ({
      ...g,
      links: (g.links || []).map((l) => ({
        label: l.label || '',
        href: l.href || '/products',
        thumbnailUrl: l.thumbnailUrl || l.thumbnail_url || l.imageUrl || l.image_url || '',
        itemCount: l.itemCount ?? l.item_count ?? null,
        ...l,
      })),
    })),
  }));
}

function loadAdminMenuConfig() {
  try {
    let raw = adminMenuMemory;
    const cacheKey = navCacheKey();

    if (!Array.isArray(raw) || !raw.length) {
      const cached = localStorage.getItem(cacheKey) || localStorage.getItem(ADMIN_NAV_STORAGE_KEY);
      if (cached) {
        raw = JSON.parse(cached);
        adminMenuMemory = raw;
      }
    }

    return mapNavItems(raw);
  } catch {
    return null;
  }
}

const STATIC_MEGA_CATEGORIES = [];
export let MEGA_CATEGORIES = loadAdminMenuConfig() || STATIC_MEGA_CATEGORIES;

export function refreshMegaCategoriesFromStorage() {
  MEGA_CATEGORIES = loadAdminMenuConfig() || STATIC_MEGA_CATEGORIES;
}

export async function hydrateMegaMenuFromApi() {
  try {
    const StorefrontService = (await import('../services/storefront.service.js')).default;
    const remote = await StorefrontService.getNavigation();
    const items = remote?.items;
    if (!Array.isArray(items) || !items.length) {
      refreshMegaCategoriesFromStorage();
      return;
    }

    const validItems = items.filter(
      (item) => item && typeof item === 'object' && !Array.isArray(item) && item.brand_id !== undefined,
    );
    if (!validItems.length) {
      refreshMegaCategoriesFromStorage();
      return;
    }

    adminMenuMemory = validItems;
    const cacheKey = navCacheKey();
    try {
      localStorage.setItem(cacheKey, JSON.stringify(validItems));
      localStorage.setItem(ADMIN_NAV_STORAGE_KEY, JSON.stringify(validItems));
    } catch {
      // ignore storage errors
    }
  } catch {
    // fall back to cached menu for this tenant/domain
  }
  refreshMegaCategoriesFromStorage();
}

export const QUICK_RAIL = [{ label: 'All', href: SPA.products() }];
