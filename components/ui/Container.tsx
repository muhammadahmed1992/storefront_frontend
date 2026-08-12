import type { ReactNode } from "react";

interface ContainerProps {
  children: ReactNode;
  className?: string;
}

/** Page container matching the template: max-width 1280px, 20px gutters. */
export default function Container({ children, className = "" }: ContainerProps) {
  return (
    <div className={`mx-auto w-full max-w-320 px-4 sm:px-5 ${className}`.trim()}>
      {children}
    </div>
  );
}
