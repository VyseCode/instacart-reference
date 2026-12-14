import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { forbidden } from "@/lib/errors";
import { clampLimit } from "@/lib/pagination";
import { listShopperOrders } from "@/lib/domain/order-service";
export async function GET(req: Request) {
  try {
    const u = await requireUser();
    if (u.role !== "shopper") throw forbidden("Shopper role required");
    const url = new URL(req.url);
    return ok(await listShopperOrders(clampLimit(url.searchParams.get("limit"), 30, 100)));
  } catch (e) { return errorResponse(e); }
}
