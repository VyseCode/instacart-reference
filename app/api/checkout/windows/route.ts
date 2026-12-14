import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { getWindowsForStore } from "@/lib/domain/order-service";
import { objectId } from "@/lib/domain/validation";
export async function GET(req: Request) {
  try {
    await requireUser();
    const url = new URL(req.url);
    const storeId = objectId.parse(url.searchParams.get("storeId") ?? "");
    return ok(await getWindowsForStore(storeId));
  } catch (e) { return errorResponse(e); }
}
