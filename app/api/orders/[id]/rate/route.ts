import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { rateOrder } from "@/lib/domain/order-service";
import { objectId, rateSchema } from "@/lib/domain/validation";
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const u = await requireUser();
    const { id } = await ctx.params;
    objectId.parse(id);
    const body = rateSchema.parse(await req.json());
    return ok(await rateOrder(u.id, id, body.rating, body.comment));
  } catch (e) { return errorResponse(e); }
}
