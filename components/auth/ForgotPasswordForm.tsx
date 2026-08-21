"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircleIcon } from "@/components/ui/icons";
import { forgotPassword } from "@/services/auth";
import { getUserFacingErrorMessage } from "@/services/helpers";

/** Requests a reset link — POST /auth/forgot-password. */
export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await forgotPassword({ email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(getUserFacingErrorMessage(err, "Unable to send the reset link. Please try again."));
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="grid gap-5 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <CheckCircleIcon className="h-8 w-8 text-green-600" />
        </div>
        <div>
          <h5 className="mb-2">Check your email</h5>
          <p className="text-sm text-secondary">
            If an account exists for <strong>{email.trim()}</strong>, we sent a
            password reset link to that address.
          </p>
          <p className="mt-2 text-sm text-secondary">
            Check your inbox and follow the link to reset your password.
          </p>
        </div>
        <Link href="/signin" className="btn btn-primary btn-lg w-full">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <div className="grid gap-1.5">
        <label htmlFor="email" className="text-sm font-medium">
          Email address
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
          className="form-control"
        />
        <p className="text-xs text-secondary">
          Enter the email address associated with your account
        </p>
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
        {submitting ? "Sending…" : "Send reset link"}
      </button>
    </form>
  );
}
