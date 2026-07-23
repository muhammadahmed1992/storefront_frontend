import { defineConfig } from 'vite';
import { resolve } from 'path';
import { storefrontSsrHtmlProxy } from './vite-ssr-html-proxy.plugin.js';

export default defineConfig({
  plugins: [storefrontSsrHtmlProxy()],

  // Root directory (where index.html is located)
  root: '.',
  appType: 'spa',
  
  // Public directory for static assets
  publicDir: 'images',
  
  // Build configuration
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    
    // Generate sourcemaps for debugging
    sourcemap: true,
    
    // Rollup options for code splitting
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
      output: {
        // Manual chunks for better caching
        manualChunks(id) {
          // Vendor chunk (node_modules)
          if (id.includes('node_modules')) {
            return 'vendor';
          }
          
          // Admin view (lazy load)
          if (id.includes('/views/admin-view.js')) {
            return 'admin';
          }
          
          // Services
          if (id.includes('/services/')) {
            return 'services';
          }
          
          // Components (except router)
          if (id.includes('/components/') && !id.includes('spa-router.js')) {
            return 'components';
          }
        },
      },
    },
    
    // Minification
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: false, // Keep console logs for now
        drop_debugger: true,
      },
    },
    
    // Chunk size warnings
    chunkSizeWarningLimit: 1000,
  },
  
  // Development server configuration
  server: {
    port: 8080,
    open: true,
    cors: true,

    // Proxy API requests to backend
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  
  // Preview server (for testing production build)
  preview: {
    port: 8081,
    open: true,
  },
  
  // Resolve configuration
  resolve: {
    alias: {
      '@': resolve(__dirname, './'),
      '@components': resolve(__dirname, './components'),
      '@views': resolve(__dirname, './views'),
      '@services': resolve(__dirname, './services'),
      '@styles': resolve(__dirname, './styles'),
      '@config': resolve(__dirname, './config'),
    },
  },
  
  // CSS configuration
  css: {
    devSourcemap: true,
  },
  
  // Optimize dependencies
  optimizeDeps: {
    include: ['axios'],
  },
});
