import { describe, expect, it } from "vitest";
import {
  getUserFacingErrorMessage,
  normalizeApiError,
} from "@/services/helpers";

describe("getUserFacingErrorMessage", () => {
  it("returns backend message when meaningful", () => {
    expect(
      getUserFacingErrorMessage({ message: "Invalid credentials", status: 401 })
    ).toBe("Invalid credentials");
  });

  it("uses fallback for generic axios messages", () => {
    expect(
      getUserFacingErrorMessage(
        normalizeApiError({ message: "Request failed", status: 500 }),
        "Custom fallback"
      )
    ).toBe("Custom fallback");
  });

  it("maps 403 to a permission message when backend message is generic", () => {
    expect(
      getUserFacingErrorMessage({ message: "Request failed", status: 403 })
    ).toBe("You do not have permission to perform this action.");
  });
});

describe("normalizeApiError guest session", () => {
  it("preserves 401 status for session restore handling", () => {
    const error = normalizeApiError({ message: "Unauthorized", status: 401 });
    expect(error.status).toBe(401);
    expect(error.message).toBe("Unauthorized");
  });
});
