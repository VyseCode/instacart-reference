import { errorResponse, ok } from "@/lib/errors";
import { clampLimit } from "@/lib/pagination";
import { listDeals } from "@/lib/domain/store-service";
export async function GET(req: Request) {
  try { const url = new URL(req.url); return ok(await listDeals(clampLimit(url.searchParams.get("limit"), 60, 100))); }
  catch (e) { return errorResponse(e); }
}
