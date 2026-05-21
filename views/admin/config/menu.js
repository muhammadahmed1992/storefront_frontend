/**
 * Menu configuration utilities
 * Handles loading and saving menu configuration from localStorage
 */

import {
  ADMIN_NAV_STORAGE_KEY,
  setAdminMenuConfig,
} from "../../../components/nav-catalog.js";

let inMemoryMenuConfig = null;

export function loadMenuConfig() {
  // Always read from localStorage so we pick up data written by hydrateMegaMenuFromApi
  try {
    const raw = localStorage.getItem(ADMIN_NAV_STORAGE_KEY);
    console.log('[loadMenuConfig] localStorage raw:', raw ? raw.substring(0, 200) : 'null');
    if (!raw) return inMemoryMenuConfig || null;
    const parsed = JSON.parse(raw);
    console.log('[loadMenuConfig] Parsed config:', parsed.length, 'items');
    parsed.forEach((item, i) => {
      console.log(`  [${i}] brand_id=${item.brand_id}, label="${item.label}", show_in_nav=${item.show_in_nav}, nav_order=${item.nav_order}`);
    });
    inMemoryMenuConfig = parsed;
    return parsed;
  } catch (err) {
    console.error('[loadMenuConfig] Parse error:', err);
    return inMemoryMenuConfig || null;
  }
}

export function saveMenuConfig(cfg) {
  console.log('[saveMenuConfig] Saving config:', cfg ? cfg.length : 'null', 'items');
  if (cfg) {
    cfg.forEach((item, i) => {
      console.log(`  [${i}] brand_id=${item.brand_id}, label="${item.label}", show_in_nav=${item.show_in_nav}, nav_order=${item.nav_order}`);
    });
  }
  inMemoryMenuConfig = cfg;
  try {
    localStorage.setItem(ADMIN_NAV_STORAGE_KEY, JSON.stringify(cfg));
    setAdminMenuConfig(cfg);
  } catch (err) {
    console.error("Failed to save menu config:", err);
  }
}

export function getDefaultMenuConfig() {
  return [];
}
