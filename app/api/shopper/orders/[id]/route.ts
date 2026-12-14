import { requireUser } from "@/lib/auth";
import { errorResponse, forbidden, ok } from "@/lib/errors";
import { advanceShopperOrder } from "@/lib/domain/order-service";
import { objectId, shopperAdvanceSchema } from "@/lib/domain/validation";
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const u = await requireUser();
    if (u.role !== "shopper") throw forbidden("Shopper role required");
    const { id } = await ctx.params;
    objectId.parse(id);
    const body = shopperAdvanceSchema.parse(await req.json());
    return ok(await advanceShopperOrder(id, body.status));
  } catch (e) { return errorResponse(e); }
}
