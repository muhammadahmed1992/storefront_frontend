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
  console.log('[loadAdminMenuConfig] Starting, adminMenuMemory:', adminMenuMemory ? 'has data' : 'null');
  try {
    // First try in-memory cache
    let raw = adminMenuMemory;
    
    // If not in memory, try loading from localStorage
    if (!Array.isArray(raw) || !raw.length) {
      console.log('[loadAdminMenuConfig] Memory empty, checking localStorage...');
      try {
        const stored = localStorage.getItem(ADMIN_NAV_STORAGE_KEY);
        console.log('[loadAdminMenuConfig] localStorage key:', ADMIN_NAV_STORAGE_KEY);
        console.log('[loadAdminMenuConfig] localStorage raw:', stored ? stored.substring(0, 200) + '...' : 'null');
        if (stored) {
          raw = JSON.parse(stored);
          console.log('[loadAdminMenuConfig] Parsed from localStorage:', raw.length, 'items');
          adminMenuMemory = raw; // Cache it in memory
        }
      } catch (err) {
        console.error('[loadAdminMenuConfig] localStorage read error:', err);
      }
    }
    
    if (!Array.isArray(raw) || !raw.length) {
      console.log('[loadAdminMenuConfig] No data found, returning null');
      return null;
    }

    console.log('[loadAdminMenuConfig] Processing', raw.length, 'items');

    // New brand-driven format (entries have brand_id)
    if (raw[0]?.brand_id !== undefined) {
      console.log('[loadAdminMenuConfig] Brand-driven format detected');
      const active = raw
        .filter(e => e.show_in_nav)
        .sort((a, b) => (a.nav_order ?? 99) - (b.nav_order ?? 99));
      console.log('[loadAdminMenuConfig] Filtered to', active.length, 'active items');
      active.forEach((item, i) => {
        console.log(`  [${i}] brand_id=${item.brand_id}, label="${item.label}", show_in_nav=${item.show_in_nav}`);
      });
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

    console.log('[loadAdminMenuConfig] Legacy format detected');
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
  } catch (err) {
    console.error('[loadAdminMenuConfig] Error:', err);
    return null;
  }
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
      
      // CRITICAL FIX: Validate that items are proper objects with brand_id before saving
      const validItems = items.filter(item => 
        item && 
        typeof item === 'object' && 
        !Array.isArray(item) &&
        item.brand_id !== undefined &&
        typeof item.brand_id === 'number'
      );
      
      if (validItems.length === 0) {
        console.warn('[hydrateMegaMenuFromApi] API returned invalid items (empty arrays or missing brand_id), skipping localStorage write');
        return; // Don't overwrite localStorage with corrupted data
      }
      
      if (validItems.length !== items.length) {
        console.warn(`[hydrateMegaMenuFromApi] Filtered out ${items.length - validItems.length} invalid items`);
      }
      
      // #region agent log
      fetch('http://127.0.0.1:7914/ingest/00ea54aa-b3c9-4b0e-a7a1-5483371a12ca',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'a371e4'},body:JSON.stringify({sessionId:'a371e4',location:'nav-catalog.js:162',message:'Frontend: Before localStorage write in hydrateMegaMenuFromApi',data:{itemCount:validItems.length,firstItem:validItems[0],items:validItems},timestamp:Date.now(),hypothesisId:'H5'})}).catch(()=>{});
      // #endregion
      
      adminMenuMemory = validItems;
      // Also persist to localStorage so admin panel buildCfg() sees the latest
      try {
        localStorage.setItem(ADMIN_NAV_STORAGE_KEY, JSON.stringify(validItems));
        console.log('[hydrateMegaMenuFromApi] Wrote', validItems.length, 'valid items to localStorage');
        
        // #region agent log
        const stored = localStorage.getItem(ADMIN_NAV_STORAGE_KEY);
        fetch('http://127.0.0.1:7914/ingest/00ea54aa-b3c9-4b0e-a7a1-5483371a12ca',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'a371e4'},body:JSON.stringify({sessionId:'a371e4',location:'nav-catalog.js:156',message:'Frontend: After localStorage write verification',data:{storedLength:stored?stored.length:0,storedPreview:stored?stored.substring(0,200):'null'},timestamp:Date.now(),hypothesisId:'H5'})}).catch(()=>{});
        // #endregion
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
