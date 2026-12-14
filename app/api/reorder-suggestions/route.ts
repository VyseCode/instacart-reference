import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { clampLimit } from "@/lib/pagination";
import { reorderSuggestions } from "@/lib/domain/order-service";
export async function GET(req: Request) {
  try {
    const u = await requireUser();
    const url = new URL(req.url);
    return ok(await reorderSuggestions(u.id, clampLimit(url.searchParams.get("limit"), 12, 50)));
  } catch (e) { return errorResponse(e); }
}
