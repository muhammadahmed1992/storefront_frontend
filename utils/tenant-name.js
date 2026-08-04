/**
 * Get tenant name from bootstrap or localStorage
 */

let cachedTenantName = null;

export function getTenantName() {
  if (cachedTenantName) return cachedTenantName;
  
  // Try to get from bootstrap
  const bootstrap = window.__STOREFRONT_BOOTSTRAP__;
  if (bootstrap?.tenantSettings?.name || bootstrap?.tenantSettings?.tenantName) {
    cachedTenantName = bootstrap.tenantSettings.name || bootstrap.tenantSettings.tenantName;
    return cachedTenantName;
  }
  
  // Try to get from document title or meta tags
  const titleMatch = document.title.match(/^(.+?)\s*[—-]\s*/);
  if (titleMatch) {
    cachedTenantName = titleMatch[1];
    return cachedTenantName;
  }
  
  // Default fallback
  return 'Admin Panel';
}

export function setTenantName(name) {
  cachedTenantName = name;
}
