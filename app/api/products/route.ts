import type { NextRequest } from "next/server";
import { searchCatalog } from "@/lib/catalog";
import { ok, simulateLatency } from "@/app/api/_lib/respond";

/** GET /api/products?search=term — full catalog, optionally filtered. */
export async function GET(request: NextRequest) {
  await simulateLatency();
  const search = request.nextUrl.searchParams.get("search") ?? "";
  return ok(searchCatalog(search));
}
