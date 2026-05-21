/**
 * Storefront mega-menu category tree.
 *
 * URL scheme (matching spa-router.js):
 *   /brands/:brandSlug         → brand landing page
 *   /:categorySlug             → category listing
 *   /:categorySlug/:productSlug?sku=SKU  → product detail / variant
 *
 * Admin can override the menu via Menu Manager (in-memory for now).
 */

import { buildUrl } from './spa-router.js';

/* ─── SPA URL helpers (used by product-card, home-view, etc.) ──── */
export const SPA = {
  home:     ()                    => buildUrl('home'),
  products: (params = {})         => buildUrl('products', params),
  category: (slug, params = {})   => buildUrl('category', { category: slug, ...params }),
  brand:    (slug)                => buildUrl('brands',   { brand: slug }),
  product:  (params = {})         => buildUrl('product',  params),
};

/* ─── Admin-saved dynamic menu config ──────────────────────────── */
export const ADMIN_NAV_STORAGE_KEY = 'admin_nav_menu';
let adminMenuMemory = null;
export function setAdminMenuConfig(items) {
  adminMenuMemory = Array.isArray(items) && items.length ? items : null;
}

function loadAdminMenuConfig() {
  try {
    const raw = adminMenuMemory;
    if (!Array.isArray(raw) || !raw.length) return null;

    // New brand-driven format (entries have brand_id)
    if (raw[0]?.brand_id !== undefined) {
      const active = raw
        .filter(e => e.show_in_nav)
        .sort((a, b) => (a.nav_order ?? 99) - (b.nav_order ?? 99));
      if (!active.length) return null;
      const brandSlug = (e) => e.brand_slug || String(e.brand_id);
      return active.map(e => ({
        id:       `brand-${e.brand_id}`,
        brand_id: e.brand_id,
        label:    e.label || 'Brand',
        tagline:  e.tagline || '',
        icon:     e.icon || '🏷️',
        thumbnailUrl: e.thumbnailUrl || e.thumbnail_url || e.logoUrl || e.logo_url || '',
        featured: e.featured || { label: `Shop all ${e.label || ''}`, href: `/brands/${brandSlug(e)}` },
        groups:   (e.groups || []).map(g => ({
          title: g.title || 'Group',
          links: (g.links || []).map(l => ({
            label: l.label || '',
            href: l.href || '/products',
            thumbnailUrl: l.thumbnailUrl || l.thumbnail_url || l.imageUrl || l.image_url || '',
            itemCount: l.itemCount ?? l.item_count ?? null,
          })),
        })),
      }));
    }

    // Legacy flat format — normalize to ensure required fields exist
    return raw.map(e => ({
      ...e,
      featured: e.featured || { label: `Shop all ${e.label || ''}`, href: e.href || '/products' },
      groups: (e.groups || []).map(g => ({
        ...g,
        links: (g.links || []).map(l => ({
          label: l.label || '',
          href: l.href || '/products',
          thumbnailUrl: l.thumbnailUrl || l.thumbnail_url || l.imageUrl || l.image_url || '',
          itemCount: l.itemCount ?? l.item_count ?? null,
          ...l,
        })),
      })),
    }));
  } catch { return null; }
}

/* ─── No static fallback menu (real backend/admin config only) ─── */
const STATIC_MEGA_CATEGORIES = [];

/**
 * Live array used by the header mega-menu (mutable so API + Menu Manager can refresh it).
 */
export let MEGA_CATEGORIES = loadAdminMenuConfig() || STATIC_MEGA_CATEGORIES;

/** Re-read localStorage and refresh MEGA_CATEGORIES (after admin save or sync). */
export function refreshMegaCategoriesFromStorage() {
  MEGA_CATEGORIES = loadAdminMenuConfig() || STATIC_MEGA_CATEGORIES;
}

/**
 * Pull the latest menu from GET /api/admin/navigation, mirror to localStorage,
 * then rebuild MEGA_CATEGORIES. Safe to call on startup — fails quietly offline.
 */
export async function hydrateMegaMenuFromApi() {
  console.log('[hydrateMegaMenuFromApi] Fetching navigation from API...');
  try {
    const { default: AdminService } = await import('../services/admin.service.js');
    const remote = await AdminService.getNavigation();
    const items = remote?.items;
    console.log('[hydrateMegaMenuFromApi] API returned:', items ? items.length : 'null', 'items');
    if (Array.isArray(items) && items.length > 0) {
      items.forEach((item, i) => {
        console.log(`  [${i}] brand_id=${item.brand_id}, label="${item.label}", show_in_nav=${item.show_in_nav}, nav_order=${item.nav_order}`);
      });
      adminMenuMemory = items;
      // Also persist to localStorage so admin panel buildCfg() sees the latest
      try {
        localStorage.setItem(ADMIN_NAV_STORAGE_KEY, JSON.stringify(items));
        console.log('[hydrateMegaMenuFromApi] Wrote to localStorage');
      } catch (err) {
        console.error('[hydrateMegaMenuFromApi] localStorage write failed:', err);
      }
    } else {
      console.log('[hydrateMegaMenuFromApi] No items to save');
    }
  } catch (err) {
    console.error('[hydrateMegaMenuFromApi] API fetch failed:', err);
  }
  refreshMegaCategoriesFromStorage();
}

/** Quick-access chip rail beneath the mega-menu row. */
export const QUICK_RAIL = [
  { label: 'All', href: SPA.products() },
];
