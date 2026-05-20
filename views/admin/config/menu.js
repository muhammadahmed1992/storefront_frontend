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
  if (inMemoryMenuConfig) return inMemoryMenuConfig;
  try {
    const raw = localStorage.getItem(ADMIN_NAV_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    inMemoryMenuConfig = parsed;
    return parsed;
  } catch {
    return null;
  }
}

export function saveMenuConfig(cfg) {
  inMemoryMenuConfig = cfg;
  try {
    localStorage.setItem(ADMIN_NAV_STORAGE_KEY, JSON.stringify(cfg));
    setAdminMenuConfig(cfg);
  } catch (err) {
    console.error("Failed to save menu config:", err);
  }
}

export function getDefaultMenuConfig() {
  return [
    {
      id: 1,
      label: "Skin Care",
      icon: "🧴",
      tagline: "Cleansers, Serums & Moisturizers",
      order: 1,
      featured: { label: "Shop All Skin Care", href: "/skin-care" },
      groups: [
        {
          title: "By Concern",
          links: [
            { label: "Acne & Blemishes", href: "/skin-care/acne", itemCount: 24 },
            { label: "Anti-Aging", href: "/skin-care/anti-aging", itemCount: 18 },
            { label: "Hydration", href: "/skin-care/hydration", itemCount: 32 },
          ],
        },
        {
          title: "By Product Type",
          links: [
            { label: "Cleansers", href: "/skin-care/cleansers", itemCount: 15 },
            { label: "Serums", href: "/skin-care/serums", itemCount: 22 },
            { label: "Moisturizers", href: "/skin-care/moisturizers", itemCount: 28 },
          ],
        },
      ],
    },
    {
      id: 2,
      label: "Hair Care",
      icon: "💇",
      tagline: "Shampoos, Conditioners & Treatments",
      order: 2,
      featured: { label: "Shop All Hair Care", href: "/hair-care" },
      groups: [
        {
          title: "By Concern",
          links: [
            { label: "Hair Loss", href: "/hair-care/hair-loss", itemCount: 16 },
            { label: "Dandruff", href: "/hair-care/dandruff", itemCount: 12 },
            { label: "Dry Hair", href: "/hair-care/dry-hair", itemCount: 20 },
          ],
        },
      ],
    },
  ];
}
