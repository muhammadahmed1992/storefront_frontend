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
import type { AuthUser } from "@/lib/api-types";
import type { RootState } from "@/store";

interface UserState {
  profile: AsyncState<AuthUser | null>;
  currency: string;
  isAuthenticated: boolean;
  /** Tenant feature flags; null until loaded (treated as "all enabled"). */
  features: string[] | null;
}

const initialState: UserState = {
  profile: initialAsyncState<AuthUser | null>(null),
  currency: "EUR",
  isAuthenticated: false,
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
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        state.profile.status = "failed";
        state.profile.error =
          action.payload ?? action.error.message ?? "Request failed";
        state.isAuthenticated = false;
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
      })
      .addCase(logout.fulfilled, (state) => {
        state.profile = initialAsyncState<AuthUser | null>(null);
        state.isAuthenticated = false;
      });
  },
});

export const { setCurrency, signOut } = userSlice.actions;
export default userSlice.reducer;

export const selectUserProfile = (state: RootState) => state.user.profile;
export const selectCurrency = (state: RootState) => state.user.currency;
export const selectIsAuthenticated = (state: RootState) =>
  state.user.isAuthenticated;

/**
 * Feature flag check ("campaigns" | "promotions" | "discounts" | …).
 * Before flags load (or when the backend is down) everything is treated
 * as enabled so core shopping UI never disappears by accident.
 */
export const selectFeatureEnabled =
  (feature: string) => (state: RootState) =>
    state.user.features === null || state.user.features.includes(feature);
