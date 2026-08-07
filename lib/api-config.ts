/** Shared API configuration for browser and server fetchers. */
export function getApiBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api"
  ).replace(/\/$/, "");
}

export function getTenantDomain(): string {
  return process.env.NEXT_PUBLIC_TENANT_DOMAIN ?? "localhost";
}

export function getApiOrigin(): string {
  const base = getApiBaseUrl();
  return base.replace(/\/api\/?$/, "");
}
