import type { ReactNode } from "react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Line under the form, e.g. a link to the other auth page. */
  footer: ReactNode;
}

/** Elegant card content for auth pages within AuthLayout. */
export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  return (
    <>
      <div className="border-b px-6 py-6 sm:px-8 sm:py-8">
        <h3 className="text-center text-2xl">{title}</h3>
        <p className="mt-2 text-center text-base text-secondary">{subtitle}</p>
      </div>
      <div className="p-6 sm:p-8">{children}</div>
      <div className="border-t bg-neutral-50 px-6 py-4 text-center text-sm sm:px-8">
        {footer}
      </div>
    </>
  );
}
