import axios, { type AxiosResponse } from "axios";
import type { PaginationMeta } from "@/lib/api-types";

/** NestJS TransformInterceptor envelope. */
export interface ApiEnvelope<T> {
  statusCode: number;
  message: string;
  data: T;
  meta: {
    page: unknown;
    pagination: PaginationMeta | null;
    validationObject: unknown;
  };
}

/** Normalized error shape used across thunks and interceptors. */
export interface ApiError {
  message: string;
  status?: number;
}

/** Unwrap the `data` field from a NestJS API response. */
export function unwrap<T>(response: AxiosResponse<ApiEnvelope<T>>): T {
  return response.data.data;
}

/** Unwrap a paginated list — items in `data`, pagination in `meta.pagination`. */
export function unwrapPaginated<T>(
  response: AxiosResponse<ApiEnvelope<T[]>>
): { items: T[]; pagination: PaginationMeta | null } {
  return {
    items: response.data.data,
    pagination: response.data.meta?.pagination ?? null,
  };
}

/** Convert any thrown value into a predictable ApiError. */
export function normalizeApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as ApiEnvelope<unknown> | undefined;
    return {
      message: body?.message ?? error.message ?? "Request failed",
      status: error.response?.status,
    };
  }
  if (error instanceof Error) return { message: error.message };
  return { message: "Unexpected error" };
}

export function getErrorMessage(error: unknown): string {
  return normalizeApiError(error).message;
}

/** Build a query string, skipping empty values. */
export function buildQuery(
  params: Record<string, string | number | boolean | null | undefined>
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  }
  const s = query.toString();
  return s ? `?${s}` : "";
}
