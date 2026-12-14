import { errorResponse, ok } from "@/lib/errors";
import { clampLimit } from "@/lib/pagination";
import { listStores } from "@/lib/domain/store-service";
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limit = clampLimit(url.searchParams.get("limit"), 50, 100);
    const stores = await listStores({ q: url.searchParams.get("q") ?? undefined, category: url.searchParams.get("category") ?? undefined, limit });
    return ok(stores, 200, { total: stores.length });
  } catch (e) { return errorResponse(e); }
}
