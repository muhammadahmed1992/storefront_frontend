import { createAsyncThunk } from "@reduxjs/toolkit";
import { apiClient, AUTH_TOKEN_KEY } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import {
  getErrorMessage,
  getUserFacingErrorMessage,
  normalizeApiError,
  unwrap,
  type ApiEnvelope,
  type ApiError,
} from "@/services/helpers";
import type {
  AuthUser,
  LoginResponse,
  StorefrontFeatures,
  StorefrontSettings,
} from "@/lib/api-types";

export type { AuthUser as UserProfile };

export const fetchStorefrontSettings = createAsyncThunk<
  StorefrontSettings,
  void,
  { rejectValue: string }
>("user/fetchSettings", async (_, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<StorefrontSettings>>(
      ENDPOINTS.STOREFRONT_SETTINGS
    );
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchStorefrontFeatures = createAsyncThunk<
  string[],
  void,
  { rejectValue: string }
>("user/fetchFeatures", async (_, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<StorefrontFeatures>>(
      ENDPOINTS.STOREFRONT_FEATURES
    );
    return unwrap(response).enabledFeatures ?? [];
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const login = createAsyncThunk<
  LoginResponse,
  { email: string; password: string },
  { rejectValue: string }
>("user/login", async (credentials, { rejectWithValue }) => {
  try {
    const response = await apiClient.post<ApiEnvelope<LoginResponse>>(
      ENDPOINTS.AUTH_LOGIN,
      credentials
    );
    const payload = unwrap(response);
    if (typeof window !== "undefined" && payload.token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, payload.token);
    }
    return payload;
  } catch (error) {
    return rejectWithValue(getUserFacingErrorMessage(error, "Sign in failed. Please check your credentials."));
  }
});

export const fetchCurrentUser = createAsyncThunk<
  AuthUser,
  void,
  { rejectValue: ApiError }
>("user/fetchCurrent", async (_, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<AuthUser>>(
      ENDPOINTS.AUTH_ME
    );
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(normalizeApiError(error));
  }
});

export const logout = createAsyncThunk<void, void, { rejectValue: string }>(
  "user/logout",
  async (_, { rejectWithValue }) => {
    try {
      await apiClient.post(ENDPOINTS.AUTH_LOGOUT);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    } finally {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(AUTH_TOKEN_KEY);
      }
    }
  }
);

export function getDisplayName(user: AuthUser): string {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || user.email;
}
