import AuthLayout from "@/components/auth/AuthLayout";
import AuthGuestGate from "@/components/auth/AuthGuestGate";

export default function AuthGroupLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthLayout>
      <AuthGuestGate>{children}</AuthGuestGate>
    </AuthLayout>
  );
}
