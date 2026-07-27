/**
 * Dev-only: proxy cacheable storefront HTML routes to Nest SSR (port 3000).
 * Vite serves index.html, legacy *.html stubs, CSR-only routes, and assets on :8080.
 */

const ASSET_PATH_RE = /\.(json|js|mjs|cjs|css|png|jpe?g|gif|webp|svg|ico|woff2?|map|pdf|txt)$/i;

const VITE_DEV_PREFIXES = [
  '/@',
  '/__vite',
  '/node_modules/',
  '/api/',
  '/api',
];

const VITE_STATIC_PREFIXES = [
  '/styles/',
  '/components/',
  '/views/',
  '/utils/',
  '/services/',
  '/config/',
  '/images/',
  '/spa-app.js',
  '/favicon',
];

/** Mirrors storefront_backend .../reserved-segments.ts */
const RESERVED_SEGMENTS = new Set([
  'products',
  'brands',
  'categories',
  'campaigns',
  'cart',
  'checkout',
  'confirmation',
  'login',
  'signup',
  'saved',
  'admin',
  'product',
]);

function normalizePathname(pathname) {
  let path = pathname || '/';
  if (!path.startsWith('/')) path = `/${path}`;
  if (path.length > 1 && path.endsWith('/')) {
    path = path.slice(0, -1);
  }
  return path;
}

function decodeSegment(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Matches storefront_backend isStorefrontHtmlRoute() — cacheable SSR pages only.
 */
function isCacheableSsrRoute(pathname) {
  const path = normalizePathname(pathname);

  if (
    path === '/cart'
    || path === '/checkout'
    || path === '/confirmation'
    || path === '/login'
    || path === '/signup'
    || path === '/saved'
    || path === '/admin'
    || path.startsWith('/admin/')
  ) {
    return false;
  }

  if (path === '/') {
    return true;
  }

  if (path === '/products') {
    return true;
  }

  if (path === '/categories' || path === '/brands' || path === '/campaigns') {
    return false;
  }

  if (/^\/campaigns\/[^/]+$/.test(path)) {
    return true;
  }

  if (/^\/brands\/[^/]+$/.test(path)) {
    return true;
  }

  const categoryMatch = path.match(/^\/categories\/([^/]+)$/);
  if (categoryMatch) {
    const slug = decodeSegment(categoryMatch[1]);
    return !RESERVED_SEGMENTS.has(slug);
  }

  if (/^\/product\/.+$/.test(path)) {
    return true;
  }

  const canonicalProductMatch = path.match(/^\/([^/]+)\/([^/]+)$/);
  if (canonicalProductMatch) {
    const categorySlug = decodeSegment(canonicalProductMatch[1]);
    return !RESERVED_SEGMENTS.has(categorySlug);
  }

  return false;
}

function shouldServeFromVite(pathname) {
  if (!pathname) {
    return true;
  }

  if (pathname === '/index.html' || pathname.endsWith('.html')) {
    return true;
  }

  if (VITE_DEV_PREFIXES.some((p) => pathname === p || pathname.startsWith(p))) {
    return true;
  }

  if (VITE_STATIC_PREFIXES.some((p) => pathname.startsWith(p) || pathname === p.replace(/\/$/, ''))) {
    return true;
  }

  if (ASSET_PATH_RE.test(pathname)) {
    return true;
  }

  if (!isCacheableSsrRoute(pathname)) {
    return true;
  }

  return false;
}

export function storefrontSsrHtmlProxy(options = {}) {
  const backendOrigin = options.backendOrigin || 'http://localhost:3000';
  const tenantDomain = options.tenantDomain || 'localhost';

  return {
    name: 'storefront-ssr-html-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'GET') {
          return next();
        }

        const pathname = (req.url || '/').split('?')[0] || '/';
        if (shouldServeFromVite(pathname)) {
          return next();
        }

        try {
          const targetUrl = `${backendOrigin}${req.url}`;
          const response = await fetch(targetUrl, {
            method: 'GET',
            headers: {
              accept: 'text/html',
              host: new URL(backendOrigin).host,
              'x-tenant-domain': tenantDomain,
            },
          });

          const contentType = response.headers.get('content-type') || '';
          if (response.ok && contentType.includes('text/html')) {
            res.statusCode = response.status;
            for (const [key, value] of response.headers.entries()) {
              if (key === 'transfer-encoding') continue;
              res.setHeader(key, value);
            }
            res.end(await response.text());
            return;
          }
        } catch {
          // Backend unavailable — fall back to Vite SPA shell.
        }

        return next();
      });
    },
  };
}
