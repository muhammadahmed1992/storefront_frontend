"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { register } from "@/services/auth";
import { getErrorMessage } from "@/services/helpers";

/** Registration via POST /auth/register, then on to email verification. */
export default function RegisterForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get("password") !== form.get("confirmPassword")) {
      setError("Passwords do not match.");
      return;
    }

    const email = String(form.get("email") ?? "").trim();
    setSubmitting(true);
    setError(null);
    try {
      await register({
        firstName: String(form.get("firstName") ?? "").trim(),
        lastName: String(form.get("lastName") ?? "").trim(),
        email,
        password: String(form.get("password") ?? ""),
      });
      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1">
          <span className="text-sm text-secondary">First name</span>
          <input
            type="text"
            name="firstName"
            autoComplete="given-name"
            required
            className="form-control"
          />
        </label>
        <label className="grid gap-1">
          <span className="text-sm text-secondary">Last name</span>
          <input
            type="text"
            name="lastName"
            autoComplete="family-name"
            required
            className="form-control"
          />
        </label>
      </div>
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
          autoComplete="new-password"
          required
          minLength={6}
          className="form-control"
        />
      </label>
      <label className="grid gap-1">
        <span className="text-sm text-secondary">Confirm password</span>
        <input
          type="password"
          name="confirmPassword"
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
        {submitting ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
