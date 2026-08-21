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

const GENERIC_ERROR_MESSAGES = new Set([
  "Request failed",
  "Network Error",
  "Unexpected error",
  "Error",
]);

function extractApiMessage(body: unknown): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const record = body as Record<string, unknown>;
  const message = record.message;
  if (typeof message === "string" && message.trim()) return message.trim();
  if (Array.isArray(message)) {
    const parts = message.filter((part): part is string => typeof part === "string");
    if (parts.length > 0) return parts.join(" ");
  }
  return undefined;
}

function isMeaningfulApiMessage(message: string): boolean {
  if (!message.trim()) return false;
  if (GENERIC_ERROR_MESSAGES.has(message)) return false;
  if (/^Request failed with status code \d+$/.test(message)) return false;
  return true;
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
    const body = error.response?.data;
    const message =
      extractApiMessage(body) ?? error.message ?? "Request failed";
    return {
      message,
      status: error.response?.status,
    };
  }
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof (error as ApiError).message === "string"
  ) {
    const apiError = error as ApiError;
    return {
      message: apiError.message,
      status: apiError.status,
    };
  }
  if (error instanceof Error) return { message: error.message };
  return { message: "Unexpected error" };
}

export function getErrorMessage(error: unknown): string {
  return normalizeApiError(error).message;
}

/** User-facing message — prefers backend text, with safe fallbacks. */
export function getUserFacingErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  const { message, status } = normalizeApiError(error);

  if (isMeaningfulApiMessage(message)) {
    return message;
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "You appear to be offline. Check your connection and try again.";
  }

  switch (status) {
    case 400:
    case 422:
      return "Please check your input and try again.";
    case 401:
      return "Please sign in to continue.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "The requested item could not be found.";
    case 409:
      return "This action could not be completed because something changed. Please refresh and try again.";
    case 429:
      return "Too many requests. Please wait a moment and try again.";
    case 502:
    case 503:
    case 504:
      return "The server is temporarily unavailable. Please try again shortly.";
    default:
      return fallback;
  }
}

export function isUnauthorizedError(error: unknown): boolean {
  return normalizeApiError(error).status === 401;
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
