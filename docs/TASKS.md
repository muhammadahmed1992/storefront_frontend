# Storefront Frontend — UX & Responsiveness Work Description

## 1. Fix Mobile Navigation (Critical Issue)

**Problem**

- Navbar is hidden on small screens (`max-sm:hidden`)
- Hamburger button exists but has no functionality
- Mobile users cannot access navigation

**Requirements**

- Implement a fully functional mobile navigation menu
- Clicking hamburger should open a slide-in drawer (or full-screen overlay menu) including:
  - Categories
  - Main navigation links
  - Optional: user actions (cart, wishlist)

**UX rules**

- Smooth open/close animation (use the existing animation system)
- Close on outside click and on navigation click
- Must be fully responsive and accessible

**Architecture**

- Reusable component: `components/layout/MobileMenu.tsx`

## 2. Global Responsiveness Enforcement

- Audit and fix responsiveness across the homepage, all existing pages, and all
  reusable components
- Mobile-first approach; no overflow issues; proper spacing at all breakpoints;
  consistent grid behavior
- Changes must be reusable so future pages automatically stay responsive

## 3. Wishlist & Cart Enhancements

**A. Icon counters** — dynamic count badges on the cart icon and wishlist icon.

**B. Product card enhancements**

- Wishlist button (top-right corner overlay) with toggle state (active/inactive)
- Add to Cart CTA button that dispatches a Redux action

**Architecture** — update the reusable `components/ui/ProductCard.tsx`; no
duplication; works everywhere product cards are used.

## 4. Replace Emojis with Icon Library

- Remove ALL emojis from the UI
- Replace with a single consistent icon library: **lucide-react**
- Same icon system across navbar, buttons, product cards, and all UI elements —
  do not mix multiple icon libraries

## 5. Code Quality & Modularity

- Keep components reusable and modular; no inline hacks or hardcoded values
- Follow the existing folder structure
- Suggested additions: `components/ui/IconButton.tsx`,
  `components/layout/MobileMenu.tsx`

## 6. Data & State Integration

- Connect cart and wishlist counts to global Redux state
- Ensure the UI updates reactively

## 7. Testing & Validation

- Test responsiveness manually across mobile, tablet, and desktop
- Validate: navigation works on mobile, product card actions work everywhere,
  no layout breaks

## 8. Output Expectations

- Updated Navbar / Header
- MobileMenu component
- Updated ProductCard
- Icon integration changes
- Example usage across pages

**Goal** — fix critical UX gaps by making the application fully responsive,
interactive, and production-ready, ensuring consistent behavior across all
pages with clean, reusable, and scalable code.
