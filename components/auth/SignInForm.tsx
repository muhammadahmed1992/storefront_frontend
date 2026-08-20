"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { login } from "@/services/thunks/userThunks";
import {
  fetchWishlistCount,
  fetchWishlistProductIds,
} from "@/services/thunks/wishlistThunks";
import { mergeGuestCart } from "@/services/thunks/cartThunks";

export default function SignInForm() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const notice = searchParams.get("verified")
    ? "Email verified — you can sign in now."
    : searchParams.get("reset")
      ? "Password reset — sign in with your new password."
      : null;

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");

    const result = await dispatch(login({ email, password }));
    if (login.fulfilled.match(result)) {
      dispatch(fetchWishlistProductIds());
      dispatch(fetchWishlistCount());
      dispatch(mergeGuestCart());
      router.push("/");
    } else {
      setSubmitting(false);
      setError(result.payload ?? "Sign in failed — please try again.");
    }
  };

  return (
    <form onSubmit={signIn} className="grid gap-4">
      {notice && <p className="text-sm text-green-600">{notice}</p>}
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
      <p className="text-right text-sm">
        <Link href="/forgot-password" className="text-primary">
          Forgot password?
        </Link>
      </p>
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
