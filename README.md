# StoreFront — Mobile-First Web Components E-Commerce Frontend

A fully built, **zero-dependency** frontend template using native **Web Components** (Custom Elements v1 + Shadow DOM). Built for the [pharmaceris_backend](https://github.com/muhammadahmed1992/pharmaceris_backend) .NET 8 REST API.

Supports **Pharmaceris**, **Rivaj**, **Stationery** — and any future category with minimal config changes.

---

## Project Structure

```
pharmaceris_frontend/
├── ecom-components/          ← All Web Components (ecom- prefix)
│   ├── api.js                ← API service + cartStore + wishStore
│   ├── ecom-header.js        ← <ecom-header>
│   ├── ecom-hero.js          ← <ecom-hero>
│   ├── ecom-product-card.js  ← <ecom-product-card>
│   ├── ecom-cart-drawer.js   ← <ecom-cart-drawer>
│   ├── ecom-notification.js  ← <ecom-notification>
│   └── ecom-filters.js       ← <ecom-filters>
├── pages/
│   ├── index.html            ← Homepage
│   ├── products.html         ← Product listing + filters
│   └── product.html          ← Product detail
└── styles/
    ├── tokens.css            ← Design tokens (colors, fonts, spacing)
    └── main.css              ← Mobile-first utility CSS
```

---

## Web Components Reference

| Tag | File | Description |
|-----|------|-------------|
| `<ecom-header>` | `ecom-header.js` | Sticky navbar — desktop dropdowns, mobile hamburger drawer, animated search bar, cart badge |
| `<ecom-hero>` | `ecom-hero.js` | Full-width hero banner with product showcase tiles and trust badges |
| `<ecom-product-card>` | `ecom-product-card.js` | Product tile — line colour badge (H/T/W/R/S/A/F/DS), wishlist, add-to-cart |
| `<ecom-cart-drawer>` | `ecom-cart-drawer.js` | Slide-in cart panel — qty controls, promo code, checkout |
| `<ecom-notification>` | `ecom-notification.js` | Auto-dismiss toast notifications (success / error / warning / info) |
| `<ecom-filters>` | `ecom-filters.js` | Desktop sticky sidebar + mobile bottom-sheet (search, category, brand, price) |

---

## Quick Start

### Option 1 — Direct browser (no server)
Double-click `pages/index.html` — demo products load automatically when the API is offline.

### Option 2 — Local HTTP server
```bash
# Using Node.js
npx serve . -p 3000
# → http://localhost:3000/pages/index.html

# Using Python
python3 -m http.server 3000
# → http://localhost:3000/pages/index.html
```

---

## Connect to Backend

Set the API base URL in one place:

```js
// config/app-config.js
window.__APP_CONFIG__ = {
  apiBaseUrl: 'http://localhost:5113',
};
```

`services/http.js` reads this value first, so changing `apiBaseUrl` updates all API calls across the app.

Legacy fallback (still supported) is page `<head>` meta:

```html
<meta name="api-base-url" content="http://localhost:5113" />
```

For production:
```html
<meta name="api-base-url" content="https://your-api-domain.com" />
```

### Backend endpoints consumed

| Action | Endpoint |
|--------|----------|
| Product list + filter | `GET /api/products?search&categoryId&brandId&minPrice&maxPrice&page&pageSize` |
| Product detail | `GET /api/products/{id}` |
| Add to cart (server-side) | `POST /api/products/{id}/cart` |
| Create order | `POST /api/orders` |
| Register/login user | `POST /api/users` |

---

## Triggering Notifications

From anywhere in your JavaScript:

```js
window.dispatchEvent(new CustomEvent('ecom-notification:show', {
  detail: {
    message: 'Product added to cart!',
    type: 'success',   // 'success' | 'error' | 'warning' | 'info'
    title: '',         // optional custom title
    duration: 3500,    // ms before auto-dismiss
  }
}));
```

---

## Adding a New Category

1. Add to `CATEGORIES` array in `ecom-components/ecom-filters.js`
2. Add a category card in `pages/index.html`
3. Add a nav link in `NAV_LINKS` in `ecom-components/ecom-header.js`

No other changes needed — the product grid, filters, and API calls adapt automatically.

---

## Design Tokens

Key colours defined in `styles/tokens.css`:

| Token | Value | Usage |
|-------|-------|-------|
| `--color-navy` | `#1a2a4a` | Primary brand colour |
| `--color-gold` | `#b89a5a` | Accent / CTA colour |
| `--color-line-h` | `#4a7c8e` | Pharmaceris H badge |
| `--color-line-t` | `#7e4a8e` | Pharmaceris T badge |
| `--color-line-w` | `#8e7a4a` | Pharmaceris W badge |

---

## Tech Stack

- **Vanilla Web Components** — Custom Elements v1 + Shadow DOM, no React/Vue/Angular
- **ES Modules** — native `import`/`export`, zero bundler required
- **CSS Custom Properties** — full design token system
- **Mobile-first CSS** — 320px baseline, breakpoints at 640 / 768 / 1024 / 1280px
- **localStorage** — cart and wishlist persist across page reloads
