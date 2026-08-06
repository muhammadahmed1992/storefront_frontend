import { NextResponse } from "next/server";

/** Standard success envelope: { success, data, message } */
export function ok<T>(data: T, message = "OK") {
  return NextResponse.json({ success: true, data, message });
}

export function notFound(message = "Resource not found") {
  return NextResponse.json(
    { success: false, data: null, message },
    { status: 404 }
  );
}

/** Small artificial latency so loading states are visible in the demo. */
export function simulateLatency(ms = 400) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
