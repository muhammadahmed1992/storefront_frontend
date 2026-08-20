import type { AsyncStatus } from "@/store/asyncState";

/** True while cart contents are unknown — do not show the empty-cart state yet. */
export function isCartHydrating(
  syncStatus: AsyncStatus,
  lineCount: number
): boolean {
  return (
    (syncStatus === "idle" || syncStatus === "loading") && lineCount === 0
  );
}

export function isCartReady(syncStatus: AsyncStatus): boolean {
  return syncStatus === "succeeded" || syncStatus === "failed";
}
