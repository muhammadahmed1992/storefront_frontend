/**
 * Dev-only: proxy storefront HTML document requests to Nest SSR (port 3000).
 * Vite still serves JS/CSS/assets on :8080; Nest returns SSR HTML + __SSR_DEBUG__.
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

function shouldServeFromVite(pathname) {
  if (!pathname || pathname === '/') {
    return false;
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
