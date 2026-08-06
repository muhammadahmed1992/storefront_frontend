import { createAsyncThunk } from "@reduxjs/toolkit";
import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import { getErrorMessage, unwrap, type ApiEnvelope } from "@/services/helpers";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  locale: string;
  currency: string;
}

export const fetchCurrentUser = createAsyncThunk<
  UserProfile,
  void,
  { rejectValue: string }
>("user/fetchCurrent", async (_, { rejectWithValue }) => {
  try {
    const response = await apiClient.get<ApiEnvelope<UserProfile>>(
      ENDPOINTS.CURRENT_USER
    );
    return unwrap(response);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});
