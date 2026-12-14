import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { clampLimit, clampPage } from "@/lib/pagination";
import { checkout, listOrders } from "@/lib/domain/order-service";
import { checkoutSchema } from "@/lib/domain/validation";
export async function GET(req: Request) {
  try {
    const u = await requireUser();
    const url = new URL(req.url);
    const limit = clampLimit(url.searchParams.get("limit"), 20, 100);
    const page = clampPage(url.searchParams.get("page"));
    const res = await listOrders(u.id, limit, page);
    return ok(res.orders, 200, { total: res.total, page, limit });
  } catch (e) { return errorResponse(e); }
}
export async function POST(req: Request) {
  try {
    const u = await requireUser();
    const body = checkoutSchema.parse(await req.json());
    return ok(await checkout(u.id, body), 201);
  } catch (e) { return errorResponse(e); }
}
