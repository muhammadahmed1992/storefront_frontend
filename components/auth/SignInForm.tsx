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
import PasswordInput from "@/components/ui/PasswordInput";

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
      const next = searchParams.get("next");
      router.push(next && next.startsWith("/") ? next : "/");
    } else {
      setSubmitting(false);
      setError(result.payload ?? "Sign in failed — please try again.");
    }
  };

  return (
    <form onSubmit={signIn} className="grid gap-5">
      {notice && (
        <div className="rounded-base bg-green-50 border border-green-200 p-3 text-sm text-green-700">
          {notice}
        </div>
      )}
      <div className="grid gap-1.5">
        <label htmlFor="email" className="text-sm font-medium">
          Email address
        </label>
        <input
          id="email"
          type="email"
          name="email"
          autoComplete="email"
          required
          className="form-control"
        />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="password" className="text-sm font-medium">
          Password
        </label>
        <PasswordInput
          name="password"
          autoComplete="current-password"
          required
          minLength={6}
        />
      </div>
      <div className="flex items-center justify-end">
        <Link
          href="/forgot-password"
          className="text-sm text-primary hover:underline"
        >
          Forgot your password?
        </Link>
      </div>
      {error && (
        <div className="rounded-base bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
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
