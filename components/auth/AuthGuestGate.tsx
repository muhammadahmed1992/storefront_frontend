"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import {
  selectAuthInitializing,
  selectIsAuthenticated,
} from "@/store/slices/userSlice";

/** Redirect signed-in users away from auth pages (sign in, register, etc.). */
export default function AuthGuestGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const initializing = useAppSelector(selectAuthInitializing);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  useEffect(() => {
    if (!initializing && isAuthenticated) {
      router.replace("/");
    }
  }, [initializing, isAuthenticated, router]);

  if (initializing) {
    return (
      <div
        className="flex min-h-[280px] items-center justify-center"
        aria-busy="true"
        aria-label="Loading"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (isAuthenticated) return null;

  return children;
}
