# StoreFront Design System — Foundation (Phase 13.1)
This document describes the **canonical design foundation** for the storefront. All future UI work (Phase 13.2+) must consume these tokens — do not introduce new hardcoded hex values.
## Canonical token source
**Single source of truth:** `styles/design-tokens.css`
All color, spacing, typography, radius, shadow, motion, and z-index values are defined on `:root` in that file.
**Runtime load order** (`index.html`):
1. `styles/design-tokens.css` — canonical values
2. `styles/tailwind.css` — Tailwind `@theme` references canonical tokens
3. `views/admin/styles/admin.css`
4. `styles/uikit-final.css` — legacy UI Kit (precompiled utilities)
5. `styles/token-bridge.css` — re-binds UI Kit / legacy variable names to canonical tokens
6. `styles/spa-pages.css` — SPA header, mega-menu, listing, mobile nav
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
| `--color-border` | Borders | `#e0ddd5` |# StoreFront Design System — Foundation (Phase 13.1)
This document describes the **canonical design foundation** for the storefront. All future UI work (Phase 13.2+) must consume these tokens — do not introduce new hardcoded hex values.
## Canonical token source
**Single source of truth:** `styles/design-tokens.css`
All color, spacing, typography, radius, shadow, motion, and z-index values are defined on `:root` in that file.
**Runtime load order** (`index.html`):
1. `styles/design-tokens.css` — canonical values
2. `styles/tailwind.css` — Tailwind `@theme` references canonical tokens
3. `views/admin/styles/admin.css`
4. `styles/uikit-final.css` — legacy UI Kit (precompiled utilities)
5. `styles/token-bridge.css` — re-binds UI Kit / legacy variable names to canonical tokens
6. `styles/spa-pages.css` — SPA header, mega-menu, listing, mobile nav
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
# StoreFront Design System — Foundation (Phase 13.1)
This document describes the **canonical design foundation** for the storefront. All future UI work (Phase 13.2+) must consume these tokens — do not introduce new hardcoded hex values.
## Canonical token source
**Single source of truth:** `styles/design-tokens.css`
All color, spacing, typography, radius, shadow, motion, and z-index values are defined on `:root` in that file.
**Runtime load order** (`index.html`):
1. `styles/design-tokens.css` — canonical values
2. `styles/tailwind.css` — Tailwind `@theme` references canonical tokens
3. `views/admin/styles/admin.css`
4. `styles/uikit-final.css` — legacy UI Kit (precompiled utilities)
5. `styles/token-bridge.css` — re-binds UI Kit / legacy variable names to canonical tokens
6. `styles/spa-pages.css` — SPA header, mega-menu, listing, mobile nav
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

