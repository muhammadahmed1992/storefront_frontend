import axios from "axios";
import { getApiBaseUrl, getTenantDomain } from "@/lib/api-config";
import { normalizeApiError } from "@/services/helpers";

export const AUTH_TOKEN_KEY = "auth_token";

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15_000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  config.headers["X-Tenant-Domain"] = getTenantDomain();

  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error))
);
