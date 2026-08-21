"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import {
  selectAuthInitializing,
  selectAuthResolved,
  selectIsAuthenticated,
} from "@/store/slices/userSlice";

/** Redirect unauthenticated users once session restoration has finished. */
export function useRequireAuth(nextPath: string) {
  const router = useRouter();
  const initializing = useAppSelector(selectAuthInitializing);
  const resolved = useAppSelector(selectAuthResolved);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  useEffect(() => {
    if (!resolved || isAuthenticated) return;
    router.replace(`/signin?next=${encodeURIComponent(nextPath)}`);
  }, [resolved, isAuthenticated, nextPath, router]);

  return { initializing, resolved, isAuthenticated };
}
