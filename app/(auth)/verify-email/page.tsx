import { Suspense } from "react";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import VerifyEmailForm from "@/components/auth/VerifyEmailForm";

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
