"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { fetchCurrentUser } from "@/services/thunks/userThunks";

/** Demo sign-in: loads the mock profile from /api/user, then goes home. */
export default function SignInForm() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const result = await dispatch(fetchCurrentUser());
    if (fetchCurrentUser.fulfilled.match(result)) {
      router.push("/");
    } else {
      setSubmitting(false);
      setError(result.payload ?? "Sign in failed — please try again.");
    }
  };

  return (
    <form onSubmit={signIn} className="grid gap-4">
      <label className="grid gap-1">
        <span className="text-sm text-secondary">Email address</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          className="form-control"
        />
      </label>
      <label className="grid gap-1">
        <span className="text-sm text-secondary">Password</span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
          minLength={6}
          className="form-control"
        />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="btn btn-primary btn-lg w-full disabled:opacity-60"
      >
        {submitting ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
