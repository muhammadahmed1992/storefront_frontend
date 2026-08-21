import { describe, expect, it, vi, beforeEach } from "vitest";
import userReducer, {
  selectAuthInitializing,
  selectAuthResolved,
  selectIsAuthenticated,
} from "@/store/slices/userSlice";
import {
  fetchCurrentUser,
  login,
  logout,
} from "@/services/thunks/userThunks";
import type { AuthUser } from "@/lib/api-types";
import type { RootState } from "@/store";

const storage = new Map<string, string>();

beforeEach(() => {
  storage.clear();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
    },
  });
});

function asRoot(userState: ReturnType<typeof userReducer>): RootState {
  return { user: userState } as RootState;
}

const sampleUser: AuthUser = {
  id: 1,
  email: "user@example.com",
  firstName: "Jane",
  lastName: "Doe",
  role: "customer",
  roleId: 2,
  isPlatformAdmin: false,
  enabledFeatures: [],
};

describe("userSlice auth session", () => {
  it("starts unresolved until session check completes", () => {
    const state = asRoot(userReducer(undefined, { type: "@@INIT" }));
    expect(selectAuthInitializing(state)).toBe(true);
    expect(selectAuthResolved(state)).toBe(false);
    expect(selectIsAuthenticated(state)).toBe(false);
  });

  it("marks authenticated after successful session restore", () => {
    let userState = userReducer(undefined, { type: "@@INIT" });
    userState = userReducer(
      userState,
      fetchCurrentUser.fulfilled(sampleUser, "", undefined)
    );
    const state = asRoot(userState);
    expect(selectAuthResolved(state)).toBe(true);
    expect(selectIsAuthenticated(state)).toBe(true);
    expect(state.user.profile.data?.email).toBe("user@example.com");
  });

  it("clears stale token and marks unauthenticated on failed restore", () => {
    storage.set("auth_token", "stale-token");
    let userState = userReducer(undefined, { type: "@@INIT" });
    userState = userReducer(
      userState,
      fetchCurrentUser.rejected(new Error("Unauthorized"), "", undefined, {
        message: "Unauthorized",
        status: 401,
      })
    );
    const state = asRoot(userState);
    expect(selectIsAuthenticated(state)).toBe(false);
    expect(selectAuthResolved(state)).toBe(true);
    expect(state.user.profile.error).toBeNull();
    expect(storage.get("auth_token")).toBeUndefined();
  });

  it("stores a user-facing error for non-401 session restore failures", () => {
    let userState = userReducer(undefined, { type: "@@INIT" });
    userState = userReducer(
      userState,
      fetchCurrentUser.rejected(new Error("Server error"), "", undefined, {
        message: "Request failed",
        status: 500,
      })
    );
    const state = asRoot(userState);
    expect(selectIsAuthenticated(state)).toBe(false);
    expect(state.user.profile.error).toContain("restore your session");
  });

  it("sets authenticated user on login", () => {
    let userState = userReducer(undefined, { type: "@@INIT" });
    userState = userReducer(
      userState,
      login.fulfilled(
        { token: "abc", user: sampleUser, message: "ok" },
        "",
        { email: "user@example.com", password: "secret" }
      )
    );
    const state = asRoot(userState);
    expect(selectIsAuthenticated(state)).toBe(true);
    expect(selectAuthResolved(state)).toBe(true);
  });

  it("clears auth state on logout", () => {
    let userState = userReducer(undefined, { type: "@@INIT" });
    userState = userReducer(
      userState,
      login.fulfilled(
        { token: "abc", user: sampleUser, message: "ok" },
        "",
        { email: "user@example.com", password: "secret" }
      )
    );
    userState = userReducer(userState, logout.fulfilled(undefined, "", undefined));
    const state = asRoot(userState);
    expect(selectIsAuthenticated(state)).toBe(false);
    expect(state.user.profile.data).toBeNull();
  });
});
