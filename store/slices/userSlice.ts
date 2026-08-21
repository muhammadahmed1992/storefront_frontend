import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  initialAsyncState,
  type AsyncState,
} from "@/store/asyncState";
import {
  fetchCurrentUser,
  fetchStorefrontFeatures,
  fetchStorefrontSettings,
  login,
  logout,
} from "@/services/thunks/userThunks";
import { AUTH_TOKEN_KEY } from "@/services/apiClient";
import type { AuthUser } from "@/lib/api-types";
import type { ApiError } from "@/services/helpers";
import { getUserFacingErrorMessage } from "@/services/helpers";
import type { RootState } from "@/store";

interface UserState {
  profile: AsyncState<AuthUser | null>;
  currency: string;
  isAuthenticated: boolean;
  /** False until the first session check (fetchCurrentUser) completes. */
  authResolved: boolean;
  /** Tenant feature flags; null until loaded (treated as "all enabled"). */
  features: string[] | null;
}

const initialState: UserState = {
  profile: initialAsyncState<AuthUser | null>(null),
  currency: "EUR",
  isAuthenticated: false,
  authResolved: false,
  features: null,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setCurrency(state, action: PayloadAction<string>) {
      state.currency = action.payload;
    },
    signOut(state) {
      state.profile = initialAsyncState<AuthUser | null>(null);
      state.isAuthenticated = false;
      state.authResolved = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.profile.status = "loading";
        state.profile.error = null;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.profile.status = "succeeded";
        state.profile.data = action.payload;
        state.isAuthenticated = true;
        state.authResolved = true;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        const apiError = action.payload as ApiError | undefined;
        const isGuestSession = apiError?.status === 401;

        state.profile.status = isGuestSession ? "succeeded" : "failed";
        state.profile.error = isGuestSession
          ? null
          : getUserFacingErrorMessage(
              apiError,
              "Unable to restore your session. Please sign in again."
            );
        state.profile.data = null;
        state.isAuthenticated = false;
        state.authResolved = true;
        if (typeof window !== "undefined") {
          window.localStorage.removeItem(AUTH_TOKEN_KEY);
        }
      })
      .addCase(fetchStorefrontSettings.fulfilled, (state, action) => {
        state.currency = action.payload.currencyCode;
      })
      .addCase(fetchStorefrontFeatures.fulfilled, (state, action) => {
        state.features = action.payload;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.profile.data = action.payload.user;
        state.profile.status = "succeeded";
        state.isAuthenticated = true;
        state.authResolved = true;
      })
      .addCase(logout.fulfilled, (state) => {
        state.profile = initialAsyncState<AuthUser | null>(null);
        state.isAuthenticated = false;
        state.authResolved = true;
      });
  },
});

export const { setCurrency, signOut } = userSlice.actions;
export default userSlice.reducer;

export const selectUserProfile = (state: RootState) => state.user.profile;
export const selectCurrency = (state: RootState) => state.user.currency;
export const selectIsAuthenticated = (state: RootState) =>
  state.user.isAuthenticated;
export const selectAuthResolved = (state: RootState) => state.user.authResolved;
/** True while the initial session check has not finished. */
export const selectAuthInitializing = (state: RootState) =>
  !state.user.authResolved;

/**
 * Feature flag check ("campaigns" | "promotions" | "discounts" | …).
 * Before flags load (or when the backend is down) everything is treated
 * as enabled so core shopping UI never disappears by accident.
 */
export const selectFeatureEnabled =
  (feature: string) => (state: RootState) =>
    state.user.features === null || state.user.features.includes(feature);
