import { getApiBaseUrl, getTenantDomain } from "@/lib/api-config";
import type { ApiEnvelope } from "@/services/helpers";
import type { PaginationMeta } from "@/lib/api-types";
import { buildQuery } from "@/services/helpers";

export interface ServerFetchResult<T> {
  data: T;
  pagination: PaginationMeta | null;
}

/** Server-side GET against the NestJS API (App Router RSC / layout). */
export async function serverGet<T>(
  path: string,
  params?: Record<string, string | number | boolean | null | undefined>
): Promise<ServerFetchResult<T>> {
  const url = `${getApiBaseUrl()}${path}${buildQuery(params ?? {})}`;

  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      "X-Tenant-Domain": getTenantDomain(),
    },
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(8_000),
  });

  if (!response.ok) {
    throw new Error(`API ${path} failed: ${response.status}`);
  }

  const body = (await response.json()) as ApiEnvelope<T>;
  return {
    data: body.data,
    pagination: body.meta?.pagination ?? null,
  };
}

/** Fetch a paginated list; `data` is the item array. */
export async function serverGetList<T>(
  path: string,
  params?: Record<string, string | number | boolean | null | undefined>
): Promise<{ items: T[]; pagination: PaginationMeta | null }> {
  const result = await serverGet<T[]>(path, params);
  return { items: result.data, pagination: result.pagination };
}
