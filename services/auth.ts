import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import { unwrap, type ApiEnvelope } from "@/services/helpers";

/**
 * One-shot auth mail flows (register, OTP verification, password reset).
 * These never touch Redux state — callers keep local submit/error state
 * and surface failures via getErrorMessage().
 */

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface AuthMessage {
  message: string;
}

export async function register(
  payload: RegisterPayload
): Promise<AuthMessage> {
  const response = await apiClient.post<ApiEnvelope<AuthMessage>>(
    ENDPOINTS.AUTH_REGISTER,
    payload
  );
  return unwrap(response);
}

export async function verifyEmail(payload: {
  email: string;
  otp: string;
}): Promise<AuthMessage> {
  const response = await apiClient.post<ApiEnvelope<AuthMessage>>(
    ENDPOINTS.AUTH_VERIFY_EMAIL,
    payload
  );
  return unwrap(response);
}

export async function resendVerification(payload: {
  email: string;
}): Promise<AuthMessage> {
  const response = await apiClient.post<ApiEnvelope<AuthMessage>>(
    ENDPOINTS.AUTH_RESEND_VERIFICATION,
    payload
  );
  return unwrap(response);
}

export async function forgotPassword(payload: {
  email: string;
}): Promise<AuthMessage> {
  const response = await apiClient.post<ApiEnvelope<AuthMessage>>(
    ENDPOINTS.AUTH_FORGOT_PASSWORD,
    payload
  );
  return unwrap(response);
}

export async function resetPassword(payload: {
  email: string;
  otp: string;
  newPassword: string;
}): Promise<AuthMessage> {
  const response = await apiClient.post<ApiEnvelope<AuthMessage>>(
    ENDPOINTS.AUTH_RESET_PASSWORD,
    payload
  );
  return unwrap(response);
}
