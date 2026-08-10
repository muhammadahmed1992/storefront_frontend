"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { resetPassword } from "@/services/auth";
import { getErrorMessage } from "@/services/helpers";

/** Sets a new password with the emailed code — POST /auth/reset-password. */
export default function ResetPasswordForm() {
  const router = useRouter();
  const emailFromUrl = useSearchParams().get("email") ?? "";
  const [email, setEmail] = useState(emailFromUrl);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        email: email.trim(),
        otp: otp.trim(),
        newPassword: password,
      });
      router.push("/signin?reset=1");
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <label className="grid gap-1">
        <span className="text-sm text-secondary">Email address</span>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
          className="form-control"
        />
      </label>
      <label className="grid gap-1">
        <span className="text-sm text-secondary">Reset code</span>
        <input
          type="text"
          value={otp}
          onChange={(event) => setOtp(event.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="Code from your inbox"
          required
          className="form-control text-center tracking-[0.3em]"
        />
      </label>
      <label className="grid gap-1">
        <span className="text-sm text-secondary">New password</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          required
          minLength={6}
          className="form-control"
        />
      </label>
      <label className="grid gap-1">
        <span className="text-sm text-secondary">Confirm new password</span>
        <input
          type="password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          autoComplete="new-password"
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
        {submitting ? "Resetting…" : "Reset password"}
      </button>
    </form>
  );
}
