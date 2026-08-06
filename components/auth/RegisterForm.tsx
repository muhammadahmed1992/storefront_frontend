"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

/** Demo registration: validates locally, then hands off to sign-in. */
export default function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const register = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get("password") !== form.get("confirmPassword")) {
      setError("Passwords do not match.");
      return;
    }
    router.push("/signin");
  };

  return (
    <form onSubmit={register} className="grid gap-4">
      <label className="grid gap-1">
        <span className="text-sm text-secondary">Full name</span>
        <input
          type="text"
          name="name"
          autoComplete="name"
          required
          className="form-control"
        />
      </label>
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
      <button type="submit" className="btn btn-primary btn-lg w-full">
        Create account
      </button>
    </form>
  );
}
