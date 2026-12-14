import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/errors";
import { reorder } from "@/lib/domain/order-service";
import { objectId } from "@/lib/domain/validation";
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const u = await requireUser();
    const { id } = await ctx.params;
    objectId.parse(id);
    return ok(await reorder(u.id, id));
  } catch (e) { return errorResponse(e); }
}
