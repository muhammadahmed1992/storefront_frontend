# API Migration Fix - Configuration Files

**Date**: 2026-05-20  
**Issue**: Frontend still sending requests to port 5113  
**Status**: ✅ **FIXED**

---

## Problem

After updating `services/http.js` and `vite.config.js`, the frontend was still sending requests to `http://localhost:5113` instead of `http://localhost:3000`.

**Root Cause**: Two configuration files were overriding the default base URL:
1. `config/app-config.js` - Sets `window.__APP_CONFIG__.apiBaseUrl`
2. `index.html` - Has `<meta name="api-base-url">` tag

---

## Files Fixed

### 1. config/app-config.js ✅

**Before**:
```javascript
window.__APP_CONFIG__ = {
  apiBaseUrl: 'http://localhost:5113',
};
```

**After**:
```javascript
window.__APP_CONFIG__ = {
  apiBaseUrl: 'http://localhost:3000',
};
```

### 2. index.html ✅

**Before**:
```html
<meta name="api-base-url" content="http://localhost:5113" />
```

**After**:
```html
<meta name="api-base-url" content="http://localhost:3000" />
```

---

## Configuration Priority

The `services/http.js` file checks for the base URL in this order:

1. **`window.__APP_CONFIG__.apiBaseUrl`** (from `config/app-config.js`) ← **Highest priority**
2. **`<meta name="api-base-url">`** (from `index.html`)
3. **Default fallback** (from `services/http.js`)

```javascript
// services/http.js
const appConfigBaseUrl = window?.__APP_CONFIG__?.apiBaseUrl;  // Priority 1
const metaTag = document.querySelector('meta[name="api-base-url"]');  // Priority 2
export const BASE_URL = (appConfigBaseUrl || metaTag?.content || 'http://localhost:3000').replace(/\/$/, '');  // Priority 3
```

---

## All Files Updated

| File | Change | Status |
|------|--------|--------|
| `services/http.js` | Default fallback: 5113 → 3000 | ✅ Done |
| `vite.config.js` | Proxy target: 5113 → 3000 | ✅ Done |
| `config/app-config.js` | apiBaseUrl: 5113 → 3000 | ✅ Done |
| `index.html` | meta tag: 5113 → 3000 | ✅ Done |
| All service files | PUT → PATCH | ✅ Done |

---

## Build Status

```bash
✓ 98 modules transformed.
✓ built in 8.23s
```

✅ **Build successful!**

---

## Testing

### 1. Clear Browser Cache

**Important**: Clear browser cache or do a hard refresh to ensure the new configuration is loaded:

- **Chrome/Edge**: `Ctrl + Shift + R` or `Ctrl + F5`
- **Firefox**: `Ctrl + Shift + R` or `Ctrl + F5`
- **Safari**: `Cmd + Shift + R`

Or clear cache manually:
- Chrome: DevTools → Network tab → Check "Disable cache"
- Firefox: DevTools → Network tab → Check "Disable HTTP cache"

### 2. Verify Base URL

Open browser console and check:

```javascript
// Should show: http://localhost:3000
console.log(window.__APP_CONFIG__.apiBaseUrl);

// Should show: http://localhost:3000
console.log(document.querySelector('meta[name="api-base-url"]').content);
```

### 3. Check Network Requests

1. Open DevTools → Network tab
2. Reload the page
3. Check API requests
4. Verify they go to `http://localhost:3000/api/...`

---

## Restart Dev Server

If the frontend dev server is running, restart it to pick up the changes:

```bash
# Stop the dev server (Ctrl + C)
# Then restart:
npm run dev
```

---

## Production Deployment

For production, update these files with your production API URL:

### config/app-config.js
```javascript
window.__APP_CONFIG__ = {
  apiBaseUrl: 'https://api.yourdomain.com',  // Production API
};
```

### index.html
```html
<meta name="api-base-url" content="https://api.yourdomain.com" />
```

### Environment Variables (Optional)

You can also use environment variables:

**Create `.env` file**:
```env
VITE_API_BASE_URL=http://localhost:3000
```

**Update `config/app-config.js`**:
```javascript
window.__APP_CONFIG__ = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000',
};
```

---

## Verification Checklist

- [x] `config/app-config.js` updated to port 3000
- [x] `index.html` meta tag updated to port 3000
- [x] `services/http.js` default updated to port 3000
- [x] `vite.config.js` proxy updated to port 3000
- [x] All service files updated (PUT → PATCH)
- [x] Build successful
- [ ] Browser cache cleared
- [ ] Dev server restarted
- [ ] Network requests go to port 3000
- [ ] Backend running on port 3000
- [ ] API calls successful

---

## Troubleshooting

### Still seeing port 5113?

1. **Hard refresh**: `Ctrl + Shift + R`
2. **Clear cache**: DevTools → Application → Clear storage
3. **Restart dev server**: Stop and start `npm run dev`
4. **Check console**: Verify `window.__APP_CONFIG__.apiBaseUrl`

### CORS errors?

Ensure backend CORS is configured:
```typescript
// storefront_backend/src/main.ts
app.enableCors({
  origin: ['http://localhost:3002', 'http://localhost:3000'],
  credentials: true,
});
```

### 404 errors?

1. Verify backend is running: `http://localhost:3000/health`
2. Check Swagger docs: `http://localhost:3000/docs`
3. Verify endpoint paths match backend routes

---

## Summary

✅ **All configuration files updated**  
✅ **Build successful**  
✅ **Ready for testing**

**Next Steps**:
1. Clear browser cache
2. Restart dev server
3. Test API calls
4. Verify requests go to port 3000

---

**Date**: 2026-05-20  
**Status**: ✅ **FIXED - Ready for Testing**
