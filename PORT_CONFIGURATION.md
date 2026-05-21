# Port Configuration

**Date**: 2026-05-20  
**Status**: ✅ **CONFIGURED**

---

## Port Assignments

| Service | Port | URL | Purpose |
|---------|------|-----|---------|
| **Backend** | 3000 | `http://localhost:3000` | NestJS API server |
| **Frontend (Dev)** | 8080 | `http://localhost:8080` | Vite dev server |
| **Frontend (Preview)** | 8081 | `http://localhost:8081` | Production build preview |

---

## Why Different Ports?

- **Backend (3000)**: NestJS server needs its own port
- **Frontend (8080)**: Vite dev server runs separately with HMR
- **No Conflict**: Different ports prevent port conflicts

---

## Configuration Files Updated

### 1. Frontend Dev Server ✅

**File**: `storefront_frontend/vite.config.js`

```javascript
server: {
  port: 8080,  // Changed from 3000
  open: true,
  cors: true,
  
  proxy: {
    '/api': {
      target: 'http://localhost:3000',  // Backend API
      changeOrigin: true,
      secure: false,
    },
  },
},

preview: {
  port: 8081,  // Changed from 4173
  open: true,
},
```

### 2. Backend CORS ✅

**File**: `storefront_backend/src/main.ts`

```typescript
const corsOrigins = process.env.CORS_ORIGIN?.split(',') || [
  'http://localhost:8080',  // Frontend dev server
  'http://localhost:3002',  // Alternative port
  'http://localhost:3000',  // Same origin
  '*',
];
app.enableCors({
  origin: corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-ID'],
});
```

---

## How It Works

### Development Mode

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  Browser → http://localhost:8080                        │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Vite Dev Server (Frontend)                      │  │
│  │  Port: 8080                                      │  │
│  │                                                  │  │
│  │  /api/* requests proxied to →                   │  │
│  └──────────────────────────────────────────────────┘  │
│                          │                              │
│                          ↓                              │
│  ┌──────────────────────────────────────────────────┐  │
│  │  NestJS API Server (Backend)                     │  │
│  │  Port: 3000                                      │  │
│  │  Endpoints: /api/products, /api/orders, etc.    │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### How Proxy Works

1. **Browser** makes request to `http://localhost:8080/api/products`
2. **Vite Dev Server** intercepts `/api/*` requests
3. **Proxy** forwards to `http://localhost:3000/api/products`
4. **Backend** processes request and returns response
5. **Proxy** forwards response back to browser

---

## Starting the Servers

### 1. Start Backend (Port 3000)

```bash
cd storefront_backend
npm run start:dev
```

**Verify**:
- Backend running: `http://localhost:3000/health`
- Swagger docs: `http://localhost:3000/docs`
- API endpoints: `http://localhost:3000/api/*`

### 2. Start Frontend (Port 8080)

```bash
cd storefront_frontend
npm run dev
```

**Verify**:
- Frontend running: `http://localhost:8080`
- Auto-opens in browser
- HMR working (instant updates)

---

## Testing

### 1. Check Ports

```bash
# Windows
netstat -ano | findstr :3000
netstat -ano | findstr :8080

# Linux/Mac
lsof -i :3000
lsof -i :8080
```

### 2. Test API Proxy

Open browser console at `http://localhost:8080`:

```javascript
// Should proxy to backend
fetch('/api/products')
  .then(r => r.json())
  .then(data => console.log(data));
```

### 3. Check Network Tab

1. Open DevTools → Network tab
2. Make an API call
3. Verify request goes to `/api/products` (proxied)
4. Check response from backend

---

## Environment Variables

### Frontend (.env)

Create `storefront_frontend/.env`:

```env
# Dev server port
VITE_PORT=8080

# Preview server port
VITE_PREVIEW_PORT=8081

# Backend API URL
VITE_API_BASE_URL=http://localhost:3000
```

### Backend (.env)

Update `storefront_backend/.env`:

```env
# Server port
PORT=3000

# CORS origins (comma-separated)
CORS_ORIGIN=http://localhost:8080,http://localhost:3002,http://localhost:3000

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/storefront
```

---

## Production Configuration

### Frontend

For production, build and serve:

```bash
npm run build
npm run preview  # Runs on port 8081
```

Or deploy to a web server (Nginx, Apache, etc.)

### Backend

For production:

```bash
npm run build
npm run start:prod  # Runs on port 3000
```

Or use PM2:

```bash
pm2 start ecosystem.config.js
```

---

## Troubleshooting

### Port Already in Use

**Error**: `Port 8080 is already in use`

**Solution**:
```bash
# Find process using port
netstat -ano | findstr :8080

# Kill process (Windows)
taskkill /PID <PID> /F

# Or change port in vite.config.js
server: {
  port: 8081,  // Use different port
}
```

### CORS Errors

**Error**: `Access-Control-Allow-Origin` error

**Solution**: Ensure backend CORS includes frontend port:
```typescript
// storefront_backend/src/main.ts
const corsOrigins = [
  'http://localhost:8080',  // Add your frontend port
];
```

### Proxy Not Working

**Error**: API requests return 404

**Solution**: Verify proxy configuration:
```javascript
// vite.config.js
proxy: {
  '/api': {
    target: 'http://localhost:3000',  // Backend URL
    changeOrigin: true,
  },
}
```

---

## Summary

✅ **Frontend Dev Server**: Port 8080  
✅ **Backend API Server**: Port 3000  
✅ **Frontend Preview**: Port 8081  
✅ **Proxy Configured**: `/api/*` → `http://localhost:3000`  
✅ **CORS Configured**: Backend allows port 8080  
✅ **Build Successful**: 6.06s  

---

## Quick Start

```bash
# Terminal 1: Start Backend
cd storefront_backend
npm run start:dev

# Terminal 2: Start Frontend
cd storefront_frontend
npm run dev

# Browser opens automatically at http://localhost:8080
```

---

**Date**: 2026-05-20  
**Status**: ✅ **CONFIGURED AND READY**
