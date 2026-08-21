"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { resendVerification, verifyEmail } from "@/services/auth";
import { getUserFacingErrorMessage } from "@/services/helpers";
import { toast } from "@/lib/toast";

/** OTP entry — POST /auth/verify-email, with POST /auth/resend-verification. */
export default function VerifyEmailForm() {
  const router = useRouter();
  const emailFromUrl = useSearchParams().get("email") ?? "";
  const [email, setEmail] = useState(emailFromUrl);
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await verifyEmail({ email: email.trim(), otp: otp.trim() });
      router.push("/signin?verified=1");
    } catch (err) {
      setError(getUserFacingErrorMessage(err, "Unable to verify your email. Please check the code and try again."));
      setSubmitting(false);
    }
  };

  const resend = async () => {
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      const result = await resendVerification({ email: email.trim() });
      setNotice(result.message || "A new code is on its way to your inbox.");
      toast.success("Verification code sent");
    } catch (err) {
      setError(getUserFacingErrorMessage(err, "Unable to verify your email. Please check the code and try again."));
    } finally {
      setResending(false);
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
        <span className="text-sm text-secondary">Verification code</span>
        <input
          type="text"
          value={otp}
          onChange={(event) => setOtp(event.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="6-digit code from your inbox"
          required
          className="form-control text-center tracking-[0.3em]"
        />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {notice && <p className="text-sm text-green-600">{notice}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="btn btn-primary btn-lg w-full disabled:opacity-60"
      >
        {submitting ? "Verifying…" : "Verify email"}
      </button>
      <button
        type="button"
        onClick={resend}
        disabled={resending}
        className="btn btn-default w-full disabled:opacity-60"
      >
        {resending ? "Sending…" : "Resend code"}
      </button>
    </form>
  );
}
