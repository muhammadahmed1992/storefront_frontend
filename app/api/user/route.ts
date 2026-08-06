import { ok, simulateLatency } from "@/app/api/_lib/respond";

/** GET /api/user — mock current-user profile. */
export async function GET() {
  await simulateLatency();
  return ok({
    id: "user-1",
    name: "Alex Morgan",
    email: "alex@example.com",
    locale: "de-DE",
    currency: "EUR",
  });
}
