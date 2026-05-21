# API Migration Plan: storefront_backend Integration

**Date**: 2026-05-20  
**Status**: 🔄 **Ready to Execute**

---

## Overview

Migrate the `storefront_frontend` from the old C# backend (port 5113) to the new NestJS `storefront_backend` (port 3000).

---

## Current vs New Backend

### Current Backend (pharmaceris_backend)
- **Technology**: C# / ASP.NET Core
- **Port**: 5113
- **Base URL**: `http://localhost:5113`
- **API Prefix**: `/api`
- **Status**: ❌ Being replaced

### New Backend (storefront_backend)
- **Technology**: NestJS + Kysely + PostgreSQL
- **Port**: 3000
- **Base URL**: `http://localhost:3000`
- **API Prefix**: `/api`
- **Status**: ✅ Production-ready

---

## API Endpoint Mapping

### Products

| Frontend Method | Old Endpoint | New Endpoint | Status |
|----------------|--------------|--------------|--------|
| `products.list()` | `GET /api/products` | `GET /api/products` | ✅ Compatible |
| `products.get(id)` | `GET /api/products/:id` | `GET /api/products/:id` | ✅ Compatible |
| `products.create(data)` | `POST /api/products` | `POST /api/products` | ⚠️ Check DTO |
| `products.update(id, data)` | `PUT /api/products/:id` | `PATCH /api/products/:id` | ⚠️ Method change |
| `products.delete(id)` | `DELETE /api/products/:id` | `DELETE /api/products/:id` | ✅ Compatible |

### Categories

| Frontend Method | Old Endpoint | New Endpoint | Status |
|----------------|--------------|--------------|--------|
| `categories.list()` | `GET /api/categories` | `GET /api/categories` | ✅ Compatible |
| `categories.get(id)` | `GET /api/categories/:id` | `GET /api/categories/:id` | ✅ Compatible |
| `categories.create(data)` | `POST /api/categories` | `POST /api/categories` | ⚠️ Check DTO |
| `categories.update(id, data)` | `PUT /api/categories/:id` | `PATCH /api/categories/:id` | ⚠️ Method change |
| `categories.delete(id)` | `DELETE /api/categories/:id` | `DELETE /api/categories/:id` | ✅ Compatible |

### Brands

| Frontend Method | Old Endpoint | New Endpoint | Status |
|----------------|--------------|--------------|--------|
| `brands.list()` | `GET /api/brands` | `GET /api/brands` | ✅ Compatible |
| `brands.get(id)` | `GET /api/brands/:id` | `GET /api/brands/:id` | ✅ Compatible |
| `brands.create(data)` | `POST /api/brands` | `POST /api/brands` | ⚠️ Check DTO |
| `brands.update(id, data)` | `PUT /api/brands/:id` | `PATCH /api/brands/:id` | ⚠️ Method change |
| `brands.delete(id)` | `DELETE /api/brands/:id` | `DELETE /api/brands/:id` | ✅ Compatible |

### Orders

| Frontend Method | Old Endpoint | New Endpoint | Status |
|----------------|--------------|--------------|--------|
| `orders.list()` | `GET /api/orders` | `GET /api/orders` | ✅ Compatible |
| `orders.get(id)` | `GET /api/orders/:id` | `GET /api/orders/:id` | ✅ Compatible |
| `orders.create(data)` | `POST /api/orders` | `POST /api/orders` | ⚠️ Check DTO |
| `orders.updateStatus(id, status)` | `PATCH /api/orders/:id/status` | `PATCH /api/orders/:id/status` | ✅ Compatible |
| `orders.delete(id)` | `DELETE /api/orders/:id` | `DELETE /api/orders/:id` | ✅ Compatible |

### Users/Auth

| Frontend Method | Old Endpoint | New Endpoint | Status |
|----------------|--------------|--------------|--------|
| `users.register(data)` | `POST /api/users/register` | `POST /api/auth/register` | ⚠️ Path change |
| `users.login(data)` | `POST /api/users/login` | `POST /api/auth/login` | ⚠️ Path change |
| `users.get(id)` | `GET /api/users/:id` | `GET /api/users/:id` | ✅ Compatible |
| `users.update(id, data)` | `PUT /api/users/:id` | `PATCH /api/users/:id` | ⚠️ Method change |

---

## Migration Steps

### Step 1: Update Base URL ✅

**File**: `storefront_frontend/services/http.js`

**Change**:
```javascript
// OLD
export const BASE_URL = (appConfigBaseUrl || metaTag?.content || 'http://localhost:5113').replace(/\/$/, '');

// NEW
export const BASE_URL = (appConfigBaseUrl || metaTag?.content || 'http://localhost:3000').replace(/\/$/, '');
```

### Step 2: Update HTTP Methods (PUT → PATCH)

**Files to Update**:
- `services/products.service.js`
- `services/categories.service.js`
- `services/brands.service.js`
- `services/users.service.js`
- `services/ingredients.service.js`
- `services/attribute-types.service.js`

**Change Pattern**:
```javascript
// OLD
update(id, data) {
  return http.put(`/api/resource/${id}`, data);
}

// NEW
update(id, data) {
  return http.patch(`/api/resource/${id}`, data);
}
```

### Step 3: Update Auth Endpoints

**File**: `services/users.service.js`

**Changes**:
```javascript
// OLD
register(data) {
  return http.post('/api/users/register', data);
}

login(credentials) {
  return http.post('/api/users/login', credentials);
}

// NEW
register(data) {
  return http.post('/api/auth/register', data);
}

login(credentials) {
  return http.post('/api/auth/login', credentials);
}
```

### Step 4: Update Vite Proxy Configuration

**File**: `storefront_frontend/vite.config.js`

**Change**:
```javascript
// OLD
proxy: {
  '/api': {
    target: 'http://localhost:5113',
    changeOrigin: true,
    secure: false,
  },
},

// NEW
proxy: {
  '/api': {
    target: 'http://localhost:3000',
    changeOrigin: true,
    secure: false,
  },
},
```

### Step 5: Verify Response Format

**Backend Response Format** (NestJS):
```json
{
  "success": true,
  "statusCode": 200,
  "data": { ... },
  "meta": {
    "timestamp": "2026-05-20T...",
    "path": "/api/products",
    "messages": []
  }
}
```

**Frontend Expectation** (Already handled in `http.js`):
```javascript
// Response interceptor unwraps the envelope
response => {
  if (response.status === 204) return null;
  return response.data?.data !== undefined ? response.data.data : response.data;
}
```

✅ **Already compatible!**

### Step 6: Update Environment Variables

**File**: `storefront_frontend/.env` (create if doesn't exist)

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_API_TIMEOUT=15000
```

**File**: `storefront_frontend/index.html`

```html
<meta name="api-base-url" content="http://localhost:3000">
```

---

## Testing Checklist

### Backend Verification

- [ ] storefront_backend is running on port 3000
- [ ] Swagger docs accessible at `http://localhost:3000/docs`
- [ ] Health check accessible at `http://localhost:3000/health`
- [ ] Database is seeded with test data
- [ ] CORS is configured for `http://localhost:3002` (frontend dev server)

### Frontend Verification

- [ ] Base URL updated to `http://localhost:3000`
- [ ] All service files updated (PUT → PATCH)
- [ ] Auth endpoints updated
- [ ] Vite proxy updated
- [ ] Build successful
- [ ] Dev server starts

### Integration Testing

- [ ] Products list loads
- [ ] Product detail loads
- [ ] Product creation works
- [ ] Product update works
- [ ] Product deletion works
- [ ] Categories CRUD works
- [ ] Brands CRUD works
- [ ] Orders list loads
- [ ] Order creation works
- [ ] Order status update works
- [ ] User registration works
- [ ] User login works
- [ ] Image uploads work
- [ ] No CORS errors
- [ ] No 404 errors

---

## Rollback Plan

If issues occur:

1. **Revert Base URL**:
   ```javascript
   export const BASE_URL = 'http://localhost:5113';
   ```

2. **Revert HTTP Methods**:
   ```javascript
   // Change PATCH back to PUT
   update(id, data) {
     return http.put(`/api/resource/${id}`, data);
   }
   ```

3. **Revert Auth Endpoints**:
   ```javascript
   register(data) {
     return http.post('/api/users/register', data);
   }
   ```

4. **Revert Vite Proxy**:
   ```javascript
   proxy: {
     '/api': {
       target: 'http://localhost:5113',
     },
   },
   ```

---

## Potential Issues & Solutions

### Issue 1: CORS Errors

**Symptom**: `Access-Control-Allow-Origin` errors in console

**Solution**: Ensure storefront_backend CORS is configured:
```typescript
// storefront_backend/src/main.ts
app.enableCors({
  origin: ['http://localhost:3002', 'http://localhost:3000'],
  credentials: true,
});
```

### Issue 2: 404 Not Found

**Symptom**: API endpoints return 404

**Solution**: Verify endpoint paths match backend routes:
```bash
# Check available routes
curl http://localhost:3000/api/products
```

### Issue 3: DTO Validation Errors

**Symptom**: 400 Bad Request with validation messages

**Solution**: Update request payloads to match backend DTOs:
```typescript
// Check backend DTO structure
// storefront_backend/src/modules/products/dto/create-product.dto.ts
```

### Issue 4: Authentication Errors

**Symptom**: 401 Unauthorized

**Solution**: Verify JWT token format and storage:
```javascript
// Check token in localStorage
console.log(localStorage.getItem('pharma_token'));
```

---

## Timeline

| Step | Task | Estimated Time | Status |
|------|------|----------------|--------|
| 1 | Update base URL | 5 min | ⏳ Pending |
| 2 | Update HTTP methods | 15 min | ⏳ Pending |
| 3 | Update auth endpoints | 10 min | ⏳ Pending |
| 4 | Update Vite proxy | 5 min | ⏳ Pending |
| 5 | Test backend | 10 min | ⏳ Pending |
| 6 | Test frontend | 15 min | ⏳ Pending |
| 7 | Integration testing | 30 min | ⏳ Pending |
| 8 | Fix issues | 30 min | ⏳ Pending |

**Total Estimated Time**: 2 hours

---

## Success Criteria

✅ All API calls return successful responses  
✅ No CORS errors  
✅ No 404 errors  
✅ CRUD operations work for all resources  
✅ Authentication works  
✅ Image uploads work  
✅ No console errors  
✅ Build successful  

---

**Status**: 🔄 **Ready to Execute**  
**Next**: Execute Step 1 - Update Base URL
