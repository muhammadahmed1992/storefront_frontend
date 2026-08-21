import { describe, expect, it } from "vitest";

/** Mirrors POST /auth/reset-password body expected by the backend. */
function buildResetPasswordPayload(token: string, newPassword: string) {
  return { token, newPassword };
}

describe("reset password contract", () => {
  it("uses token and newPassword fields", () => {
    expect(
      buildResetPasswordPayload("reset-token-123", "new-password-1")
    ).toEqual({
      token: "reset-token-123",
      newPassword: "new-password-1",
    });
  });

  it("does not send email or otp fields", () => {
    const payload = buildResetPasswordPayload("token", "password1234");
    expect(payload).not.toHaveProperty("email");
    expect(payload).not.toHaveProperty("otp");
  });
});
