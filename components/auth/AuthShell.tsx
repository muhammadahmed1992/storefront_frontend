import type { ReactNode } from "react";
import Container from "@/components/ui/Container";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Line under the form, e.g. a link to the other auth page. */
  footer: ReactNode;
}

/** Centered card layout shared by the sign-in and register pages. */
export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  return (
    <section className="my-10">
      <Container className="max-w-110">
        <div className="card p-6 sm:p-8">
          <header className="mb-5 text-center">
            <h4>{title}</h4>
            <p className="mt-1 text-secondary">{subtitle}</p>
          </header>
          {children}
          <p className="mt-5 text-center text-sm text-secondary">{footer}</p>
        </div>
      </Container>
    </section>
  );
}
