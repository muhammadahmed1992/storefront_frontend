import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset password — Brandname",
  description: "Set a new password for your Brandname account",
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Set a new password"
      subtitle="Enter the code from your inbox and choose a new password"
      footer={
        <>
          Didn&apos;t get a code?{" "}
          <Link href="/forgot-password" className="text-primary">
            Request a new one
          </Link>
        </>
      }
    >
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
