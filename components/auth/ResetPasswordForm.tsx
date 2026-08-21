"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { resetPassword } from "@/services/auth";
import { getUserFacingErrorMessage } from "@/services/helpers";
import PasswordInput from "@/components/ui/PasswordInput";

/** Sets a new password with the emailed link token — POST /auth/reset-password. */
export default function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!tokenFromUrl) {
    return (
      <div className="grid gap-4 text-center">
        <div className="rounded-base bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          <p className="font-medium">Invalid or expired reset link</p>
          <p className="mt-1">
            This password reset link is invalid or has expired. Please request
            a new one.
          </p>
        </div>
        <Link href="/forgot-password" className="btn btn-primary btn-lg w-full">
          Request a new link
        </Link>
      </div>
    );
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await resetPassword({
        token: tokenFromUrl,
        newPassword: password,
      });
      router.push("/signin?reset=1");
    } catch (err) {
      setError(getUserFacingErrorMessage(err, "Unable to reset your password. Please try again."));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-5">
      <div className="grid gap-1.5">
        <label htmlFor="password" className="text-sm font-medium">
          New password
        </label>
        <PasswordInput
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
        />
        <p className="text-xs text-secondary">
          Must be at least 8 characters long
        </p>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="confirm" className="text-sm font-medium">
          Confirm new password
        </label>
        <PasswordInput
          id="confirm"
          name="confirm"
          autoComplete="new-password"
          required
          minLength={8}
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
        />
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
        {submitting ? "Resetting password…" : "Reset password"}
      </button>
    </form>
  );
}
