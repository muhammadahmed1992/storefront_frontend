import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import VerifyEmailForm from "@/components/auth/VerifyEmailForm";

export const metadata: Metadata = {
  title: "Verify email — Brandname",
  description: "Confirm your email address to activate your Brandname account",
};

export default function VerifyEmailPage() {
  return (
    <AuthShell
      title="Check your inbox"
      subtitle="Enter the verification code we emailed you"
      footer={
        <>
          Already verified?{" "}
          <Link href="/signin" className="text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <Suspense>
        <VerifyEmailForm />
      </Suspense>
    </AuthShell>
  );
}
