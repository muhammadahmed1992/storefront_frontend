import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  addAsyncCases,
  initialAsyncState,
  type AsyncState,
} from "@/store/asyncState";
import {
  fetchCurrentUser,
  type UserProfile,
} from "@/services/thunks/userThunks";
import type { RootState } from "@/store";

interface UserState {
  profile: AsyncState<UserProfile | null>;
  locale: string;
  currency: string;
}

const initialState: UserState = {
  profile: initialAsyncState<UserProfile | null>(null),
  locale: "de-DE",
  currency: "EUR",
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setLocale(state, action: PayloadAction<string>) {
      state.locale = action.payload;
    },
    setCurrency(state, action: PayloadAction<string>) {
      state.currency = action.payload;
    },
    signOut(state) {
      state.profile = initialAsyncState<UserProfile | null>(null);
    },
  },
  extraReducers: (builder) => {
    addAsyncCases(builder, fetchCurrentUser, (s) => s.profile);
  },
});

export const { setLocale, setCurrency, signOut } = userSlice.actions;
export default userSlice.reducer;

/* ---- Selectors ---- */
export const selectUserProfile = (state: RootState) => state.user.profile;
export const selectLocale = (state: RootState) => state.user.locale;
export const selectCurrency = (state: RootState) => state.user.currency;
