"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import StoreProvider from "@/store/StoreProvider";

/**
 * App-wide providers: Redux store + animation config that honors
 * the user's OS-level "reduce motion" preference.
 */
export default function Providers({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </StoreProvider>
  );
}
