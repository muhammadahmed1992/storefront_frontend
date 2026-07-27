# StoreFront Design System — Foundation (Phase 13.1)

This document describes the **canonical design foundation** for the storefront. All UI work must consume these tokens — do not introduce new hardcoded hex values.

## Canonical token source

**Single source of truth:** `styles/design-tokens.css`

All color, spacing, typography, radius, shadow, motion, and z-index values are defined on `:root` in that file.

**Runtime load order** (`index.html`):

1. Google Fonts — Inter + Playfair Display
2. `styles/design-tokens.css` — canonical values
3. `styles/tailwind.css` — Tailwind `@theme` references canonical tokens
4. `views/admin/styles/admin.css`
5. `styles/uikit-final.css` — legacy UI Kit (precompiled utilities)
6. `styles/token-bridge.css` — re-binds UI Kit / legacy variable names to canonical tokens
7. `styles/spa-pages.css` — SPA header, mega-menu, listing, mobile nav
8. `styles/visual-language-tokens.css` — Phase 13.3 semantic roles (typography, elevation, components)
9. `styles/visual-language.css` — Phase 13.3 visual language applied to UI Kit classes

See also: [VISUAL_LANGUAGE.md](./VISUAL_LANGUAGE.md) for typography roles, component styling, motion, and interaction principles.

See also: [SHELL.md](./SHELL.md) for header, footer, announcement bar, and SSR shell synchronization (Phase 13.4).

## Color system

| Token | Purpose | Default |
|-------|---------|---------|
| `--color-primary` | Primary brand / CTAs | `#6163fe` (UI Kit baseline) |
| `--color-primary-hover` | Primary hover | `#4f46e5` |
| `--color-neutral-*` | Gray scale (0–1000) | UI Kit neutral scale |
| `--color-brand-navy` | Cart drawer, accent headings | `#1a2a4a` |
| `--color-brand-gold` | Promo / accent buttons | `#b89a5a` |
| `--color-success-muted` | Success states | `#2d7a4a` |
| `--color-error` / `--color-error-muted` | Errors, cart badge | `#ef3232` / `#c0392b` |
| `--color-text` | Body text | `#1a1a1a` |
| `--color-border` | Borders | `#e0ddd5` |
| `--color-bg` | Page background | `#f8fafc` (neutral-50) |

## Typography

| Token | Value |
|-------|-------|
| `--font-display` | Playfair Display, Georgia, serif |
| `--font-heading` | alias of `--font-display` |
| `--font-body` | Inter, system-ui, sans-serif |
| `--text-xs` … `--text-5xl` | Type scale (0.75rem – 3rem) |

## Spacing

`--space-1` (0.25rem) through `--space-24` (6rem). Prefer rhythm tokens from `visual-language-tokens.css` for sections and stacks.

## Breakpoints (JS: `utils/breakpoints.js`)

| Name | Width | Usage |
|------|-------|-------|
| sm | 640px | Mobile utilities |
| md | 921px | UI Kit nav / grids |
| lg | 1201px | UI Kit lg |
| spa-list | 1024px | Listing sidebar (legacy) |

## Shadow DOM components

Web components inject token values at runtime:

- `cart-drawer.js`
- `toast-notification.js`
- `thumbnail.js`

## Shared UI primitives (Phase 13.2)

Located in `ui/`:

- `renderProductCard()` — unified product card HTML
- `renderButton()`, `renderBreadcrumbBar()`, `mountTaxonomyIndex()`
- State helpers: `renderGridError`, `renderGridEmpty`

## Rules for future phases

1. Reference CSS variables — never hardcode colors in views or components.
2. Use `ui/` primitives before duplicating markup.
3. Add new semantic tokens to `design-tokens.css` or `visual-language-tokens.css`.
4. Apply styling in `visual-language.css` — do not patch individual pages for global patterns.
5. SSR template stylesheet lists should stay in sync with `index.html` (deferred — no SSR edits in 13.3).
