import axios, { type AxiosResponse } from "axios";

/** Envelope every API route returns: { success, data, message }. */
export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
}

/** Normalized error shape used across thunks and interceptors. */
export interface ApiError {
  message: string;
  status?: number;
}

/** Unwrap the standard envelope from an axios response. */
export function unwrap<T>(response: AxiosResponse<ApiEnvelope<T>>): T {
  return response.data.data;
}

/** Convert any thrown value into a predictable ApiError. */
export function normalizeApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const envelope = error.response?.data as ApiEnvelope<unknown> | undefined;
    return {
      message: envelope?.message ?? error.message ?? "Request failed",
      status: error.response?.status,
    };
  }
  if (error instanceof Error) return { message: error.message };
  return { message: "Unexpected error" };
}

export function getErrorMessage(error: unknown): string {
  return normalizeApiError(error).message;
}

/** Build a query string, skipping empty values: buildQuery({search: "x"}) → "?search=x" */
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
