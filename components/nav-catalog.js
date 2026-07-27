/**
 * Storefront mega-menu category tree.
 */
import { SPA, Routes } from '../utils/routing/navigation.js';
import { navCacheKey } from '../utils/storefront-catalog.js';

export { SPA, Routes };

export const ADMIN_NAV_STORAGE_KEY = 'admin_nav_menu';
let adminMenuMemory = null;

/** Canonical brand slug for nav items — never fall back to numeric brand_id. */
export function resolveNavBrandSlug(navItem) {
  const slug = String(navItem?.brand_slug || '').trim();
  if (!slug || /^\d+$/.test(slug)) return '';
  return slug;
}

/** Shop-all href for a nav brand — never emit /brands/:numericId. */
export function resolveNavBrandShopHref(navItem) {
  const slug = resolveNavBrandSlug(navItem);
  if (!slug) return Routes.products();

  const featuredHref = String(navItem?.featured?.href || '').trim();
  const brandPathMatch = featuredHref.match(/^\/brands\/([^/?#]+)/);
  if (brandPathMatch && !/^\d+$/.test(brandPathMatch[1])) {
    return featuredHref;
  }
  if (featuredHref && !brandPathMatch) {
    return featuredHref;
  }
  return Routes.brandListing(slug);
}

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
    return active.map((e) => {
      const slug = resolveNavBrandSlug(e);
      return {
      id: `brand-${e.brand_id}`,
      brand_id: e.brand_id,
      brand_slug: slug,
      label: e.label || 'Brand',
      tagline: e.tagline || '',
      icon: e.icon || '🏷️',
      thumbnailUrl: e.thumbnailUrl || e.thumbnail_url || e.logoUrl || e.logo_url || '',
      featured: e.featured || (slug
        ? { label: `Shop all ${e.label || ''}`, href: Routes.brandListing(slug) }
        : { label: `Shop all ${e.label || ''}`, href: Routes.products() }),
      groups: (e.groups || []).map((g) => ({
        title: g.title || 'Group',
        links: (g.links || []).map((l) => ({
          label: l.label || '',
          href: l.href || Routes.products(),
          thumbnailUrl: l.thumbnailUrl || l.thumbnail_url || l.imageUrl || l.image_url || '',
          itemCount: l.itemCount ?? l.item_count ?? null,
        })),
      })),
      // Preserve auto-discovered categories from backend
      categories: Array.isArray(e.categories) ? e.categories : [],
    };
    });
  }

  return raw.map((e) => ({
    ...e,
    featured: e.featured || { label: `Shop all ${e.label || ''}`, href: e.href || Routes.products() },
    groups: (e.groups || []).map((g) => ({
      ...g,
      links: (g.links || []).map((l) => ({
        label: l.label || '',
        href: l.href || Routes.products(),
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
