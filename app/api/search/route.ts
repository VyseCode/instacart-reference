import { errorResponse, ok } from "@/lib/errors";
import { clampLimit } from "@/lib/pagination";
import { searchProducts } from "@/lib/domain/store-service";
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const q = url.searchParams.get("q") ?? "";
    return ok(await searchProducts(q, clampLimit(url.searchParams.get("limit"), 30, 50)));
  } catch (e) { return errorResponse(e); }
}
